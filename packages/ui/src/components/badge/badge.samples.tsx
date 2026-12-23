import { Badge } from "./badge";

const row = { display: "flex", flexWrap: "wrap", gap: 8 } as const;

/** The six work states. */
export const states = () => (
  <div style={row}>
    <Badge variant="backlog">Backlog</Badge>
    <Badge variant="todo">To do</Badge>
    <Badge variant="in_progress">In progress</Badge>
    <Badge variant="in_review">In review</Badge>
    <Badge variant="done">Done</Badge>
    <Badge variant="cancelled">Cancelled</Badge>
  </div>
);

/** The four priorities. Medium and low look the same; the word tells them apart. */
export const priorities = () => (
  <div style={row}>
    <Badge variant="urgent">Urgent</Badge>
    <Badge variant="high">High</Badge>
    <Badge variant="medium">Medium</Badge>
    <Badge variant="low">Low</Badge>
  </div>
);

/** With a small mark before the words. */
export const withMark = () => (
  <div style={row}>
    <Badge variant="done">
      <svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
      Done
    </Badge>
    <Badge variant="urgent">
      <span aria-hidden style={{ width: 6, height: 6, borderRadius: 999, background: "currentColor" }} />
      Urgent
    </Badge>
  </div>
);
