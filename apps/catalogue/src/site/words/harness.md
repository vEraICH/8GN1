## What is a design harness?

A **design harness** is what a design system must carry so that an AI agent, not only a person, can use it well: guides, checks, proofs and living examples.

The word comes from agents. An agent is a model plus a harness: everything around the model that tells it what to do and checks what it did. A design harness is that idea applied to interfaces.

{{equation}}

A design system gives you parts. A design harness also gives the agent the way to use them, a way to know it used them wrongly, and proof that this works.

## The four parts

{{parts}}

## One mistake, from start to finish

Say an agent builds a settings page and makes the Save button green, because green looks like success.

**The guide says no before it starts.** The button's file has a rule for this: "Do not restyle with `className`. Pick a variant and a size."

**The check catches it if it does so anyway.** The agent wrote this:

```tsx
<Button className="bg-green-600">Save changes</Button>
```

It runs the checker on its work, and the message starts like this in 8GN1 0.2.0:

```text
"bg-green-600" is not allowed on <Button>: <Button> owns its color. Add a variant to <Button> only if the design explicitly calls for this treatment.
```

The message also says where the button's file is. The agent reads there that the main action takes `variant="primary"`, and puts it right without a person:

```tsx
<Button variant="primary">Save changes</Button>
```

**The proof asks whether this works.** Fresh agents get the same requests with the guides and without them, and we count the rules they break.

## Why it matters

Without a harness, an agent guesses, and a person fixes. With one, a person states the intention and approves the result. [What the exam measured](https://8gn1.dev/why/) shows how much the instructions change.

## Questions people ask

### How is it different from a design system?

A design system is the parts, and the rules for using them, often written for people. A design harness adds what an agent needs: guides it can read, checks it can run, and proof that both work. You still need the design system. It is what the harness holds.

### Is an AGENTS.md or CLAUDE.md file a design harness?

It is one part of it. A file like that is a guide: it tells the agent what to do before it builds. It cannot notice that the agent did something else. Checks do that.

### Can I build one for the design system I have?

Yes. Start with the mistakes your agents make most often. Write each one down as a rule, with a right way and a wrong way. Turn the ones a tool can see into a check that the agent runs itself. Then give a fresh agent the same task with your rules and without them, and compare.

### Does it work with any agent?

The guides are plain text and the checks run from the command line, so an agent that can read files and run a command can use them. What we have measured so far is with Claude only.

## Where the words come from

**Harness** comes from agent engineering. Mitchell Hashimoto wrote about [harness engineering](https://mitchellh.com/writing/my-ai-adoption-journey) in February 2026. A paper on arXiv by Sanderson Oliveira de Macedo, [What makes a harness a harness](https://arxiv.org/abs/2606.10106) (June 2026), defines the agent harness.

**Design harness** came up among designers in the same year, and then in research:

- Sami Niemelä, [Design Harness](https://medium.com/@samin/design-harness-c4729b0eb52f), March 2026. The earliest use we found.
- Shinichi Kogiso, [What is Design Harness](https://note.com/kgsi/n/n707d989e1a44), May 2026, in Japanese. It describes four layers around a design system.
- Yaxin Luo and others, [AutoDesign](https://arxiv.org/abs/2608.13560), August 2026, on arXiv. The first paper we found that defines the term.

Our meaning is close to that of the two designers. The paper means something wider: the system around a model that turns a source, such as a report, into a poster, a slide or a web page. We mean what a design system must carry so that an agent can use it well.

## What we do not claim

We did not invent "harness" or "design harness". We say here what we mean by them, and we publish how ours is built so that others can build theirs.
