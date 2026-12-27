#!/usr/bin/env python3
"""Plants one fault at a time in copies of an exam's screens, and counts how many the verifier finds.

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
def one(i):
    kind,r,f,new,line=jobs[i]; d=f'{T}/{i}'; shutil.copytree(os.path.dirname(f),d); open(d+'/'+os.path.basename(f),'w').write(new)
    got=[x for x in run(d) if x['rule']==want[kind] and x['sure']]; return kind,bool(got),r,os.path.basename(f),line
c=collections.Counter(); miss=[]
with cf.ThreadPoolExecutor(6) as ex:
    for kind,ok,*w in ex.map(one,range(len(jobs))):
        c[kind,ok]+=1
        if not ok: miss.append((kind,*w))
for k in want: print(k,'found',c[k,True],'of',c[k,True]+c[k,False])
for m in miss: print('  missed',m)
