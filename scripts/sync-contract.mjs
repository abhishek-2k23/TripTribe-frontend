// Copies the API contract (Zod schemas + route table) from the backend repo into src/contract.
//
//   npm run contract:sync     copy it (run after the backend's contract/ changes)
//   npm run contract:check    fail if the copy is out of date
//
// The copy is committed: the app builds on EAS / Vercel without the backend checked out beside
// it. When the backend isn't there, --check warns and passes rather than failing the build.
// CONTRACT_SOURCE overrides where the backend's contract/ folder is.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.resolve(root, process.env.CONTRACT_SOURCE ?? "../TripTribe-backend/contract");
const target = path.join(root, "src/contract");
const check = process.argv.includes("--check");

const HEADER =
  "// GENERATED — copied from TripTribe-backend/contract by `npm run contract:sync`. Edit it there.\n\n";

if (!fs.existsSync(source)) {
  console.warn(`contract: ${source} not found; skipping (src/contract is used as committed).`);
  process.exit(check ? 0 : 1);
}

const expected = new Map(
  fs
    .readdirSync(source)
    .filter((name) => name.endsWith(".ts"))
    .map((name) => [name, HEADER + fs.readFileSync(path.join(source, name), "utf8")]),
);
const existing = fs.existsSync(target) ? fs.readdirSync(target).filter((name) => name.endsWith(".ts")) : [];

if (check) {
  const stale = [
    ...[...expected].filter(([name, text]) => !existing.includes(name) || fs.readFileSync(path.join(target, name), "utf8") !== text).map(([name]) => name),
    ...existing.filter((name) => !expected.has(name)),
  ];
  if (stale.length) {
    console.error(`contract: src/contract is out of date (${stale.join(", ")}). Run npm run contract:sync.`);
    process.exit(1);
  }
  console.log("contract: up to date");
} else {
  fs.mkdirSync(target, { recursive: true });
  for (const name of existing) if (!expected.has(name)) fs.rmSync(path.join(target, name));
  for (const [name, text] of expected) fs.writeFileSync(path.join(target, name), text);
  console.log(`contract: synced ${expected.size} files into src/contract`);
}
