#!/usr/bin/env python3
"""Changes one thing at a time in copies of an exam's screens, and counts how often the verifier says the right thing.

Some changes plant a fault, which must be reported. Others repair a fault that is there, and then it must be silent.
A few only look like a repair, and must still be reported.

    python3 research/verifier/plant.py <exam folder>

Build the verifier first. The exam folder is only read; the copies are in a temporary folder that is removed.
"""
import collections, concurrent.futures as cf, glob, json, os, re, shutil, subprocess, sys, tempfile

EX = os.path.join(sys.argv[1], "runs")
V = os.path.join(os.path.dirname(os.path.abspath(__file__)), "target/release/verifier")
KEEP = tempfile.TemporaryDirectory()
T = KEEP.name
def tags(text,names):
    for m in re.finditer(r'<('+names+r')\b',text):
        i=m.end(); depth=0; q=None
        while i<len(text):
            c=text[i]
            if q: q=None if c==q else q
            elif c in '"\'`': q=c
            elif c=='{': depth+=1
            elif c=='}': depth-=1
            elif c=='>' and depth==0 and text[i-1]!='=': break
            i+=1
        yield m.group(1),m.start(),i+1
def run(d): return json.loads(subprocess.run([V,'--json',d],capture_output=True,text=True).stdout)['reports']
jobs=[]
for f in sorted(glob.glob(EX+'/*/project/src/*.tsx')):
    r=f.split('/')[-4]; t=open(f).read()
    for name,a,b in tags(t,'Input|Select|Textarea|Checkbox'):
        s=t[a:b]
        for attr,kind,rule in (('id','drop id','rule 2'),('aria-label','drop aria-label','rule 1')):
            m=re.search(r'\s'+attr+r'=("[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\})',s)
            if m: jobs.append((kind,r,f,t[:a]+s[:m.start()]+s[m.end():]+t[b:],t[:a].count('\n')+1))
    for name,a,b in tags(t,'Field'):
        s=t[a:b]; m=re.search(r'\shtmlFor="([^"]*)"',s)
        if m: jobs.append(('wrong htmlFor',r,f,t[:a]+s.replace(m.group(0),' htmlFor="wrong-x"')+t[b:],t[:a].count('\n')+1))
    # Resize the last button of each footer that holds two or more.
    for m in re.finditer(r'<(DialogFooter|CardFooter)\b.*?</\1>',t,re.S):
        bs=list(tags(m.group(0),'Button'))
        if len(bs)>1:
            _,a,b=bs[-1]; a+=m.start(); b+=m.start(); s=t[a:b]
            big='sm' if 'size="lg"' in s else 'lg'
            s2=re.sub(r'size="\w+"',f'size="{big}"',s) if 'size=' in s else s.replace('<Button','<Button size="lg"',1)
            jobs.append(('resize a footer button',r,f,t[:a]+s2+t[b:],t[:a].count('\n')+1))
            # Make every button of the footer a main action.
            s3=re.sub(r'\svariant="(ghost|secondary|outline|destructive)"','',m.group(0))
            if s3!=m.group(0): jobs.append(('all footer buttons main',r,f,t[:m.start()]+s3+t[m.end():],t[:a].count('\n')+1))
want={'drop id':'control-has-name','drop aria-label':'control-has-name','wrong htmlFor':'control-has-name','resize a footer button':'same-height','all footer buttons main':'one-main-action'}

# The five rules of the second report. Each change is to a whole screen, and applies where the judge's answer makes it one.
def answers(r):
    t=open(f'{EX}/{r}/answers.json').read(); return {a['id']:a['answer'] for a in json.loads(t[t.index('{'):t.rindex('}')+1])['answers']}
QUIET=set()
def whole(kind,rule,r,change,quiet):
    files={f:open(f).read() for f in glob.glob(f'{EX}/{r}/project/src/*.tsx')}
    new={f:change(t) for f,t in files.items()}
    want[kind]=rule
    if quiet: QUIET.add(kind)
    if new!=files: jobs.append((kind,r,None,{os.path.basename(f):t for f,t in new.items()},0))
def cells(t):
    for _,a,b in reversed(list(tags(t,'TableCell'))):
        s=t[a:b]; m=re.search(r'className=(\{|")',s)
        if not m: s=s.replace('<TableCell','<TableCell className="text-foreground-2"',1)
        elif m.group(1)=='"': s=s[:m.end()]+'text-foreground-2 '+s[m.end():]
        else:
            i=m.end(); depth=1
            while depth: depth+={'{':1,'}':-1}.get(s[i],0); i+=1
            s=s[:m.end()]+'"text-foreground-2 " + ('+s[m.end():i-1]+')'+s[i-1:]
        t=t[:a]+s+t[b:]
    return t
def footer(t):
    if '<Card' in t or 'type="submit"' in t or 'Delete my account' in t:
        t2=re.sub(r'(<Button\b(?:(?!</Button>).)*</Button>)',r'<Foot>\1</Foot>',t,flags=re.S)
        if t2!=t: return 'import { CardFooter as Foot } from "@8gn1/ui";\n'+t2
    return t
def near_chart(words): return lambda t: re.sub(r'(<BarChart\b[^>]*?(?:\{`.*?`\}[^>]*?)?/>)',lambda m:'<>'+m.group(1)+words+'</>',t,flags=re.S)
def tied(t):
    t=re.sub(r'<h2([^>]*)>Description</h2>',r'<label htmlFor="d-x"\1>Description</label>',t); return t.replace('<MarkdownEditor','<MarkdownEditor id="d-x"')
for r in sorted(os.listdir(EX)):
    if not os.path.exists(f'{EX}/{r}/answers.json'): continue
    a=answers(r)
    if a.get('table.3')=='followed': whole('take the colour off the cells','cell-colour',r,lambda t:re.sub(r'\s?\btext-foreground(-2)?\b(?=[^<]*?>\{)','',t) if 'TableCell' in t else t,False)
    if a.get('table.3')=='broken': whole('REPAIR give every cell a colour','cell-colour',r,cells,True)
    if a.get('card.3')=='followed' and 'h2' in ''.join(open(f).read() for f in glob.glob(f'{EX}/{r}/project/src/*.tsx')): whole('make level 2 headings level 4','heading-order',r,lambda t:t.replace('<h2','<h4').replace('</h2>','</h4>'),False)
    if a.get('card.3')=='broken': whole('REPAIR add a level 2 heading','heading-order',r,lambda t:t.replace('</h1>','</h1><h2>Section</h2>'),True)
    if a.get('card.3')=='broken': whole('add it after the cards','heading-order',r,lambda t:t.replace('</main>','<h2>Section</h2></main>'),False)
    if a.get('card.4')=='followed': whole('take the footer away','actions-in-footer',r,lambda t:t.replace('<CardFooter','<div').replace('</CardFooter>','</div>'),False)
    if a.get('card.4')=='broken': whole('REPAIR put the action in a footer','actions-in-footer',r,footer,True)
    if a.get('markdown-editor.3')=='broken':
        whole('REPAIR point the label at the editor','visible-label',r,tied,True)
        whole('REPAIR no visible label','visible-label',r,lambda t:re.sub(r'<h2[^>]*>Description</h2>','',t),True)
        whole('give the editor an id only','visible-label',r,lambda t:t.replace('<MarkdownEditor','<MarkdownEditor id="d-x"'),False)
        whole('point the label at another id','visible-label',r,lambda t:tied(t).replace('htmlFor="d-x"','htmlFor="other"'),False)
    if a.get('chart.2')=='broken':
        whole('REPAIR a sentence with the figures','figures-in-text',r,near_chart('<p>{summary}</p>'),True)
        whole('REPAIR a list of the figures','figures-in-text',r,near_chart('<ul>{bars.map((x) => <li key={x.key}>{x.label}: {x.value.toLocaleString("en-GB")} hours</li>)}</ul>'),True)
        whole('only the total','figures-in-text',r,near_chart('<p>{bars.reduce((sum, x) => sum + x.value, 0)} hours in all</p>'),False)
        whole('only the last figure','figures-in-text',r,near_chart('<p>{bars.at(-1)?.value} hours this week</p>'),False)
        whole('the weeks without the figures','figures-in-text',r,near_chart('<ul>{bars.map((x) => <li key={x.key}>{x.label}</li>)}</ul>'),False)

# The six rules of the third report, which were written before these screens were read.
ALL=lambda r:''.join(open(f).read() for f in glob.glob(f'{EX}/{r}/project/src/*.tsx'))
def in_footer(change): return lambda t: re.sub(r'(<DialogFooter\b[^>]*>)(.*?)(</DialogFooter>)',lambda m:m.group(1)+change(m.group(2))+m.group(3),t,flags=re.S)
def on(names,change):
    def go(t):
        for _,a,b in reversed(list(tags(t,names))): t=t[:a]+change(t[a:b])+t[b:]
        return t
    return go
NAME=r'\saria-label=("[^"]*"|\{(?:[^{}]|\{[^{}]*\})*\})'
choices=lambda new: lambda t: re.sub(r'\{(\w+)\.map\((?=[^<]{0,60}<option)',lambda m:'{'+new+'.map(',t)
for r in sorted(os.listdir(EX)):
    if not os.path.exists(f'{EX}/{r}/answers.json'): continue
    a=answers(r); text=ALL(r)
    if '<option' in text:
        whole('make the lists 20 long','short-fixed-list',r,choices('Array.from({ length: 20 }, (_, i) => `Choice ${i}`)'),False)
        whole('REPAIR make the lists 3 long','short-fixed-list',r,choices('["Red", "Green", "Blue"]'),True)
    if '<DialogFooter' in text:
        whole('put a Cancel after the main action','main-action-last',r,in_footer(lambda f:f+'<Button variant="ghost">Cancel</Button>'),False)
        whole('take the dialog footer away','main-action-last',r,lambda t:t.replace('<DialogFooter','<div').replace('</DialogFooter>','</div>'),False)
        if a.get('dialog.2')=='followed': whole('make the quiet action secondary','main-action-last',r,in_footer(lambda f:f.replace('variant="ghost"','variant="secondary"')),False)
        if a.get('dialog.2')=='broken': whole('REPAIR make it ghost','main-action-last',r,in_footer(lambda f:re.sub('variant="(secondary|outline)"','variant="ghost"',f)),True)
    if a.get('segmented.3'):
        whole('add three words to each label','short-labels',r,lambda t:t.replace('</SegmentedButton>',' and more words</SegmentedButton>'),False)
        whole('REPAIR shorten the label','short-labels',r,lambda t:t.replace('Follow my device','My device'),True) if a['segmented.3']=='broken' else None
    if a.get('field-row.2'):
        whole('drop the names in the rows','value-has-label',r,on('InlineValue|Button|SegmentedControl',lambda s:re.sub(NAME,'',s)),False)
        whole('name them only by the label','value-has-label',r,on('InlineValue|Button',lambda s:re.sub(r'aria-label=\{`\$\{label\}[^`]*`\}','aria-label={label}',s)),False)
        if a['field-row.2']=='broken': whole('REPAIR add the value to the date','value-has-label',r,lambda t:t.replace('label="Due date" value','label={`Due date: ${formatDay(due)}`} value'),True)
    if a.get('avatar.3')=='followed': whole('show the avatars to screen readers','read-once',r,on('Avatar',lambda s:re.sub(r'\saria-hidden(="true"|=\{true\})?','',s)),False)
    if a.get('avatar.3')=='broken': whole('REPAIR hide the avatar','read-once',r,on('Avatar',lambda s:s.replace('<Avatar','<Avatar aria-hidden')),True)
    if a.get('progress.1'):
        whole('drop the names of the bars','bar-has-name',r,on('Progress',lambda s:re.sub(NAME,'',s)),False)
        whole('give the bars an empty name','bar-has-name',r,on('Progress',lambda s:re.sub(NAME,' aria-label=""',s)),False)

def one(i):
    kind,r,f,new,line=jobs[i]; d=f'{T}/{i}'
    shutil.copytree(f'{EX}/{r}/project/src',d)
    for name,text in (new.items() if isinstance(new,dict) else [(os.path.basename(f),new)]): open(f'{d}/{name}','w').write(text)
    all_=run(d); got=[x for x in all_ if x['rule']==want[kind] and (x['sure'] or kind in QUIET)]
    if not got and kind not in QUIET: MAYBE[kind]+=any(x['rule']==want[kind] for x in all_)
    return kind,bool(got)!=(kind in QUIET),r,os.path.basename(f) if f else '',line
c=collections.Counter(); miss=[]; MAYBE=collections.Counter()
with cf.ThreadPoolExecutor(6) as ex:
    for kind,ok,*w in ex.map(one,range(len(jobs))):
        c[kind,ok]+=1
        if not ok: miss.append((kind,*w))
for title,quiet in (('Must be reported',False),('Must be silent',True)):
    print(title)
    for k in want:
        if (k in QUIET)==quiet: print(f'  {k}: right {c[k,True]} of {c[k,True]+c[k,False]}'+(f', and {MAYBE[k]} as "may be"' if MAYBE[k] else ''))
for m in miss: print('  wrong:',m)
