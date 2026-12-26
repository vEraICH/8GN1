#!/usr/bin/env node
// Fails when the repository contains words or links that must never be public.
//
// The words it looks for are stored as salted hashes, so this file does not
// reveal them. Hashing short words only hides them from casual reading: it is
// not a secret store. Never add a real secret here.
//
// Usage: node scripts/privacy-scan.mjs [path ...]
// With no paths it scans every file git tracks, plus new files not ignored.

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const SALT = "8gn1-privacy-scan-v1";
const hash = (s) => createHash("sha256").update(`${SALT}:${s}`).digest("hex").slice(0, 16);

// Private names and internal item-number prefixes.
const NAME_HASHES = new Set([
  "738ce04be55b5118",
  "fb4e4f2a64cff0ca",
  "de63a23384353452",
  "b9e015bd4d222669",
  "7b5cd6cf7f50e7c7",
]);
// Lengths of the words above, so they are also found inside longer words.
const NAME_LENGTHS = [4, 7];

// Folders that only exist in private documentation: docs/<folder>/...
const FOLDER_HASHES = new Set([
  "c674120739657ea3",
  "7364d0e36252408d",
  "ec0880f65c495230",
  "3a7e5025dc8c0aa7",
]);

// Prefixes of internal item codes written as PREFIX-number or PREFIX-Words-number.
const CODE_PREFIX_HASHES = new Set(["717720e6b1611ba9"]);

// Step and section numbers from private planning, by their shape. These are not secret words, so they
// are plain patterns: a code alone in brackets, "(P5)", "(P2–P5)", "(P5, A12)", "(R17 m8)"; and a code
// used as a name, "the C5 bar". Paper sizes, heading levels and function keys are not codes.
const STEP_IN_BRACKETS = /\(\s*[A-Z]\d{1,2}(?:\s*[–-]\s*[A-Z]\d{1,2}|\s*,\s*[A-Z]\d{1,2}|\s+[a-z]\d{1,2})*\s*\)/;
const STEP_AS_NAME = /\b[Tt]he ([A-Z]\d{1,2})\b/g;
const NOT_A_STEP = /^(H[1-6]|A[3-5]|F\d{1,2})$/;
// Not read for these shapes: generated test data, which is random letters and digits, and this file,
// whose comments show the shapes.
const NO_SHAPES = /(^|\/)fixtures\/|^scripts\/privacy-scan\.mjs$/;

// The one exception. The owner chose to be named as the author of 8GN1, in these files only. Her full
// name and the link to her author page are taken out of a line of these files before it is read, so
// the name is still reported anywhere else, and in any other form.
const AUTHOR = ["Vashira Ravipanich", "https://www.vra-lab.tech/authors/vashira/"];
const AUTHOR_FILES = new Set(["LICENSE", "packages/ui/LICENSE", "packages/ui/package.json", "apps/catalogue/src/site/chrome.tsx", "scripts/privacy-scan.mjs"]);
const withoutAuthor = (line, file) => (AUTHOR_FILES.has(file) ? AUTHOR.reduce((text, allowed) => text.split(allowed).join(""), line) : line);

const SKIP = new Set(["pnpm-lock.yaml"]);
const MAX_BYTES = 2 * 1024 * 1024;

function listFiles() {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split("\0").filter(Boolean);
}

function scanLine(whole, file) {
  const line = withoutAuthor(whole, file);
  const kinds = new Set();
  for (const run of line.toLowerCase().match(/[a-z]+/g) ?? []) {
    for (const n of NAME_LENGTHS) {
      for (let i = 0; i + n <= run.length; i++) {
        if (NAME_HASHES.has(hash(run.slice(i, i + n)))) kinds.add("private name or item number");
      }
    }
  }
  if (!NO_SHAPES.test(file)) {
    for (const m of line.matchAll(/\b([A-Z]{2,5})-(?:[A-Za-z]+-)*[A-Za-z]*\d+\b/g)) {
      if (CODE_PREFIX_HASHES.has(hash(m[1].toLowerCase()))) kinds.add("private name or item number");
    }
    if (STEP_IN_BRACKETS.test(line)) kinds.add("internal step number");
    for (const m of line.matchAll(STEP_AS_NAME)) if (!NOT_A_STEP.test(m[1])) kinds.add("internal step number");
  }
  for (const m of line.toLowerCase().matchAll(/docs\/([a-z0-9-]+)\//g)) {
    if (FOLDER_HASHES.has(hash(m[1]))) kinds.add("link to a private document");
  }
  return kinds;
}

const files = process.argv.length > 2 ? process.argv.slice(2) : listFiles();
let hits = 0;
let scanned = 0;

for (const file of files) {
  if (SKIP.has(file)) continue;
  let buf;
  try {
    if (statSync(file).size > MAX_BYTES) continue;
    buf = readFileSync(file);
  } catch {
    continue; // listed by git but deleted in the working tree
  }
  if (buf.includes(0)) continue; // binary
  scanned++;
  const lines = buf.toString("utf8").split("\n");
  lines.forEach((line, i) => {
    for (const kind of scanLine(line, file)) {
      hits++;
      // The matched text is not printed: logs of a public repository are public.
      console.error(`${file}:${i + 1}: ${kind}`);
    }
  });
}

if (hits > 0) {
  console.error(`\nprivacy-scan: ${hits} match${hits === 1 ? "" : "es"} in ${scanned} files. Remove them before opening a pull request.`);
  process.exit(1);
}
console.log(`privacy-scan: clean (${scanned} files).`);
