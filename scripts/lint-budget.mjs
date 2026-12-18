#!/usr/bin/env node
/**
 * Lint budget: `any` may not grow beyond BASELINE occurrences in src/ (tests excluded).
 * Part of `npm run lint`. Lower the number when you pay down type debt — never raise it.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const BASELINE = Number(process.env.ANY_BASELINE ?? 176);
const ROOT = new URL("../src", import.meta.url).pathname;
// `test` and `fixtures` are test-only code that never ships; the budget guards production sources.
const SKIP = new Set(["test", "fixtures"]);

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (SKIP.has(name)) return [];
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(p) ? [p] : [];
  });
}

const files = walk(ROOT);
const count = files.reduce((n, f) => n + (readFileSync(f, "utf8").match(/:\s*any\b|as any\b|<any>/g) ?? []).length, 0);
console.log(`lint-budget: ${count} explicit any (baseline ${BASELINE}) across ${files.length} files`);
if (count > BASELINE) {
  console.error(`lint-budget: FAILED — explicit any grew by ${count - BASELINE}. Use a real type instead.`);
  process.exit(1);
}
