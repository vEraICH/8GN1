// `pnpm verify [paths]`: finds Rust, builds the verifier when needed, and runs it. What it checks and what a report means:
// docs/conventions/verify.md. Without a good Rust it stops with an error, so that "not checked" never looks like "clean".
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url)), project = join(here, "Cargo.toml");
const needed = /^rust-version = "([\d.]+)"/m.exec(readFileSync(project, "utf8"))[1];
// Rust's installer puts it here. A terminal that was open before the install does not know that yet.
const env = { ...process.env, PATH: [process.env.PATH, join(process.env.CARGO_HOME ?? join(homedir(), ".cargo"), "bin")].join(delimiter) };
const stop = (message) => { console.error(`pnpm verify did not run, so nothing was checked.\n\n${message}`); process.exit(2); };

const has = spawnSync("rustc", ["--version"], { env, cwd: here, encoding: "utf8" }), version = /(\d+)\.(\d+)/.exec(has.stdout ?? "");
if (has.error || !version || spawnSync("cargo", ["--version"], { env, cwd: here }).status !== 0) {
  stop(`Rust is missing. It needs Rust ${needed} or newer. To install it:
  Mac or Linux:  curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
  Windows:       download and run rustup-init.exe from https://rustup.rs
Then run pnpm verify again. An agent asks the owner before it installs anything.`);
}
const [major, minor] = needed.split(".").map(Number);
if (Number(version[1]) < major || (Number(version[1]) === major && Number(version[2]) < minor)) {
  stop(`Rust is too old: ${has.stdout.trim()}. It needs ${needed} or newer.
  Installed with rustup:  rustup update stable
  Installed another way:  update it the same way.`);
}
if (!existsSync(join(here, "target/release"))) console.error("The first run builds the verifier. That can take a minute.");
const build = spawnSync("cargo", ["build", "--release", "--locked", "--quiet", "--manifest-path", project], { env, stdio: "inherit" });
if (build.status !== 0) stop("The verifier could not be built. The reason is above.");
// The heights of the controls as they are on this branch. The set named 0.1.1 stays, for screens built on that release.
const args = process.argv.slice(2).includes("--heights") ? process.argv.slice(2) : ["--heights", "develop", ...process.argv.slice(2)];
const run = spawnSync(join(here, "target/release", process.platform === "win32" ? "verifier.exe" : "verifier"), args, { stdio: "inherit" });
process.exit(run.status ?? 2);
