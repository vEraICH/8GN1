#!/usr/bin/env node
// Writes `oxlint.json` at the package's root from the built policy. It is the file a client's `.oxlintrc.json`
// extends, so its place is a promise (docs/decisions/0004-checker.md, "A second door").

import { writeFileSync } from "node:fs";
import { ruleEntries } from "../dist/lint/policy.js";

// The plugin's path is read from the folder this file is in, wherever the client's project is.
const config = { jsPlugins: ["./dist/lint/oxlint.js"], rules: ruleEntries };
writeFileSync(new URL("../oxlint.json", import.meta.url), `${JSON.stringify(config, null, 2)}\n`);
console.log("oxlint: oxlint.json written.");
