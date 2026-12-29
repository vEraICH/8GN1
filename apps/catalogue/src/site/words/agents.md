## Check the work

One command reads the code an agent wrote and reports what breaks a rule.

```sh
npx eslint .
```

No output means it found nothing. A message says what broke and what is allowed. For many rules it also names the instruction file and the rule number, so the agent can open it and correct the code by itself. It is set up once, in step 4 of [Get Started](https://veraich.github.io/8GN1/start/).

It cannot judge meaning: whether a title is clear, or whether the right component was chosen. The instruction files say what to do there, and a person looks at the result.

## This site as text

Every address above is plain text, and so is a copy of most pages here. A page names its copy in its head, as `<link rel="alternate">`. A page without one of its own names [llms.txt](https://veraich.github.io/8GN1/llms.txt).

## What there is not

There is no skill to install and no command that writes components into your project. An [MCP server](https://veraich.github.io/8GN1/mcp/) is coming and is not out yet. An agent needs only to read files and run the checker.

## When an instruction leads an agent wrong

That is the report we want most: the instruction is at fault, not the agent. [Open an issue](https://github.com/vEraICH/8GN1/issues) and say what you asked for, what the agent wrote, and which file it had read.
