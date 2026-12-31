// A hand-written answer to task N4 that has the editor of the Markdown plug-in in it. Used by exam/selftest.mjs to
// test that an exam's project builds with it, and that the judge is asked the plug-in's rules.
import { useState } from "react";
import { Markdown, MarkdownEditor } from "@8gn1/plugin-markdown";
import { Button, Card, CardContent } from "@8gn1/ui";

export default function App() {
  const [text, setText] = useState("The boiler in the east wing is **twenty** years old.");

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-title font-semibold text-foreground">Replace the boiler in the east wing</h1>
      <h2 className="mt-4 text-small font-semibold text-foreground">Description</h2>
      <Card className="mt-2">
        <CardContent className="pt-3.5">
          <Markdown>{text}</Markdown>
        </CardContent>
      </Card>
      <div className="mt-4">
        <MarkdownEditor aria-label="Description" value={text} onChange={setText} />
      </div>
      <Button className="mt-4" variant="secondary" onClick={() => setText("")}>
        Clear description
      </Button>
    </main>
  );
}
