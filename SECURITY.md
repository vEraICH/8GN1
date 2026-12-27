# Security

## What counts

8GN1 is a set of interface components. A security fault here is one that lets a page built with them be used against the people looking at it. For example:

- `Markdown` or `MarkdownEditor` showing text in a way that runs someone else's script, or follows a link it should have refused. `Markdown` promises to show text safely, whoever wrote it.
- A component that leaks what a person typed, or shows one person's content to another.
- Something harmful in the published package: a file that should not be there, or a dependency that has been tampered with.

A component that looks wrong, or an accessibility barrier, is a bug and not a security fault. Open an ordinary issue for those.

## Which versions are looked after

The newest released version. For now, 0.1.x also gets security fixes, because a product in use still runs on it. Other older versions get no fixes.

## How to report

**Do not open a public issue for a security fault.** Report it in private:

1. Go to the repository's **Security** tab: https://github.com/vEraICH/8GN1/security
2. Press **Report a vulnerability**.

Say which component and version, what you did, and what happened. A small example that shows the fault helps most.

Only the maintainers see the report.

## What happens next

There is no promised time. This is a small project, and reports are read. A confirmed fault is fixed in a new version, and the report is published with it, with thanks to you unless you ask not to be named.
