import { Splash } from "./splash";

/** An invented mark, drawn for this sample. An app passes its own logo. */
const mark =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#6d4fd0"/><path d="M20 44V20h10a8 8 0 010 16H20m14 8l10-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  );

/** The mark in the middle of the screen. In an app it fills the window; this sample is made shorter so it fits a page of samples. */
export const basic = () => <Splash logoSrc={mark} label="Harbour" className="min-h-64" />;
