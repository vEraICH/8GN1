// Two main buttons, shown under conditions. Which pairs can be on screen together? (button.md rule 1 asks for one at most.)
// ONE: never together, so the verifier must be silent. TWO: together, so it must report. MAYBE: nothing in the code says.
// WRONG: never together, but the code does not show it to the verifier. It says "may be".
import * as React from "react";
import { Button } from "@8gn1/ui";
import { can, useStatus } from "./elsewhere";

type P = { on: boolean; b: boolean; status: "a" | "b" | "c"; n: number; items: { id: string; on: boolean }[]; user?: { name: string }; error?: string; data?: string };

export const Not = ({ on }: P) => <div>{on && <Button>A</Button>}{!on && <Button>B</Button>}</div>; // ONE
export const NotNot = ({ on }: P) => <div>{!!on && <Button>A</Button>}{!on && <Button>B</Button>}</div>; // ONE
export const Choice = ({ on }: P) => <div>{on ? <Button>A</Button> : null}{on ? null : <Button>B</Button>}</div>; // ONE
export const Named = ({ items }: P) => { const none = items.length === 0; return <div>{none && <Button>A</Button>}{!none && <Button>B</Button>}</div>; }; // ONE
export const Length = ({ items }: P) => <div>{items.length === 0 && <Button>A</Button>}{items.length > 0 && <Button>B</Button>}</div>; // ONE
export const LengthAlone = ({ items }: P) => <div>{!items.length && <Button>A</Button>}{items.length >= 1 && <Button>B</Button>}</div>; // ONE
export const Equal = ({ status }: P) => <div>{status === "a" && <Button>A</Button>}{status === "b" && <Button>B</Button>}</div>; // ONE
export const EqualOrNot = ({ status }: P) => <div>{status === "a" && <Button>A</Button>}{status !== "a" && <Button>B</Button>}</div>; // ONE
export const Three = ({ on, b }: P) => <div>{on && <Button>A</Button>}{!on && b && <Button>B</Button>}{!on && !b && <Button>C</Button>}</div>; // ONE
export const NotEither = ({ on, b }: P) => <div>{on && <Button>A</Button>}{!(on || b) && <Button>B</Button>}</div>; // ONE
export const Numbers = ({ n }: P) => <div>{n > 5 && <Button>A</Button>}{n < 3 && <Button>B</Button>}</div>; // ONE
export const Missing = ({ user }: P) => <div>{user && <Button>A</Button>}{user == null && <Button>B</Button>}</div>; // ONE
export const Option = ({ on }: P) => <div><Button variant={on ? "primary" : "ghost"}>A</Button><Button variant={on ? "ghost" : "primary"}>B</Button></div>; // ONE
export const Lookup = ({ status }: P) => <div><Button variant={({ a: "primary", b: "ghost", c: "ghost" } as const)[status]}>A</Button>{status === "b" && <Button>B</Button>}</div>; // ONE
export const Asked = ({ user }: P) => <div>{can(user) && <Button>A</Button>}{!can(user) && <Button>B</Button>}</div>; // ONE
export const Early = ({ on }: P) => { if (on) return <Button>A</Button>; return <div>{on && <Button>B</Button>}<Button>C</Button></div>; }; // ONE
export const Switched = ({ status }: P) => { switch (status) { case "a": return <Button>A</Button>; case "b": return <Button>B</Button>; default: return <Button>C</Button>; } }; // ONE
function Inner({ open }: { open: boolean }) { return open ? null : <Button>B</Button>; }
export const Across = ({ on }: P) => <div>{on && <Button>A</Button>}<Inner open={on} /></div>; // ONE
export const FirstOnly = ({ items }: P) => <div>{items.map((item, i) => <Button key={item.id} variant={i === 0 ? "primary" : "ghost"}>A</Button>)}</div>; // ONE

export const Same = ({ on }: P) => <div>{on && <Button>A</Button>}{on && <Button>B</Button>}</div>; // TWO
export const Beside = ({ on }: P) => <div>{on && <Button>A</Button>}<Button>B</Button></div>; // TWO
export const Overlap = ({ n }: P) => <div>{n > 3 && <Button>A</Button>}{n < 5 && <Button>B</Button>}</div>; // TWO
export const Otherwise = ({ status }: P) => <div>{status !== "a" && <Button>A</Button>}{status !== "b" && <Button>B</Button>}</div>; // TWO
/** One list is of items that are on and one of items that are not: both can be on screen. */
export const TwoLists = ({ items }: P) => <div><div>{items.map((i) => i.on && <Button key={i.id}>A</Button>)}</div><div>{items.map((i) => !i.on && <Button key={i.id}>B</Button>)}</div></div>; // MAYBE
export const Unrelated = ({ on, b }: P) => <div>{on && <Button>A</Button>}{b && <Button>B</Button>}</div>; // MAYBE

export const SetTogether = () => { const s = useStatus(); return <div>{s.loading && <Button>A</Button>}{s.done && <Button>B</Button>}</div>; }; // WRONG
export const ErrorOrData = ({ error, data }: P) => <div>{error && <Button>A</Button>}{data && <Button>B</Button>}</div>; // WRONG
export const Listed = ({ status }: P) => <div>{["a", "b"].includes(status) && <Button>A</Button>}{status === "c" && <Button>B</Button>}</div>; // ONE
export const NotBoth = ({ on, b }: P) => <div>{on && b && <Button>A</Button>}{!(on && b) && <Button>B</Button>}</div>; // ONE
export const Either = ({ status }: P) => <div>{(status === "a" || status === "b") && <Button>A</Button>}{status === "c" && <Button>B</Button>}</div>; // ONE
export const SharedCase = ({ status }: P) => { const top = () => { switch (status) { case "a": case "b": return <Button>A</Button>; default: return null; } }; return <div>{top()}{status === "c" && <Button>B</Button>}</div>; }; // ONE
export const Chosen = ({ items, status }: P) => <div>{items.map((i) => <Button key={i.id} variant={i.id === status ? "primary" : "ghost"}>A</Button>)}</div>; // WRONG

export const Assigned = ({ on }: P) => { let kind: "primary" | "ghost" = "ghost"; if (on) kind = "primary"; return <div><Button variant={kind}>A</Button><Button>B</Button></div>; }; // TWO
export const Pushed = () => { const out = []; out.push(<Button key="a">A</Button>); out.push(<Button key="b">B</Button>); return <div>{out}</div>; }; // TWO
export const PushedIf = ({ on }: P) => { const out = []; if (on) out.push(<Button key="a">A</Button>); else out.push(<Button key="b">B</Button>); return <div>{out}</div>; }; // ONE
export const AssignedElse = ({ on }: P) => { let kind: "primary" | "ghost"; if (on) { kind = "primary"; } else { kind = "ghost"; } return <div><Button variant={kind}>A</Button>{!on && <Button>B</Button>}</div>; }; // ONE
export const PushedEach = ({ items }: P) => { const out = []; for (const i of items) out.push(<Button key={i.id}>A</Button>); return <div>{out}</div>; }; // TWO
export const Counted = () => { const out = []; for (let i = 0; i < 3; i++) { if (i === 1) continue; out.push(<Button key={i}>A</Button>); } return <div>{out}</div>; }; // TWO
export const Stopped = () => { const out = []; for (let i = 0; i < 3; i++) { if (i === 1) break; out.push(<Button key={i}>A</Button>); } return <div>{out}</div>; }; // ONE
