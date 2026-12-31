import { Badge } from "./badge";

const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.5 2.5 4.5-5" />
  </svg>
);
const Triangle = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 4 3 19.5h18z" />
    <path d="M12 10v4.5M12 17.2v.1" />
  </svg>
);
const Stop = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8.27 3h7.46L21 8.27v7.46L15.73 21H8.27L3 15.73V8.27z" />
    <path d="M12 7.5v5.5M12 16.2v.1" />
  </svg>
);

/** The five tones, on an invoice list's words. */
export const tones = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Badge>Draft</Badge>
    <Badge tone="success">Paid</Badge>
    <Badge tone="warning">Due soon</Badge>
    <Badge tone="danger">Overdue</Badge>
    <Badge tone="accent">New</Badge>
  </div>
);

/** With a small drawing before the words, for people who cannot tell the colours apart. */
export const withIcon = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Badge tone="success" icon={<Check />}>
      Paid
    </Badge>
    <Badge tone="warning" icon={<Triangle />}>
      Due soon
    </Badge>
    <Badge tone="danger" icon={<Stop />}>
      Overdue
    </Badge>
  </div>
);

/** In a tight place the words are cut with three dots; a badge never wraps. */
export const inATightPlace = () => (
  <div className="w-32">
    <Badge tone="warning">Waiting for the customer's reply</Badge>
  </div>
);
