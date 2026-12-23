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

const SKIP = new Set(["pnpm-lock.yaml"]);
const MAX_BYTES = 2 * 1024 * 1024;

function listFiles() {
  const out = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split("\0").filter(Boolean);
}

function scanLine(line) {
  const kinds = new Set();
  for (const run of line.toLowerCase().match(/[a-z]+/g) ?? []) {
    for (const n of NAME_LENGTHS) {
      for (let i = 0; i + n <= run.length; i++) {
        if (NAME_HASHES.has(hash(run.slice(i, i + n)))) kinds.add("private name or item number");
      }
    }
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
    for (const kind of scanLine(line)) {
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
