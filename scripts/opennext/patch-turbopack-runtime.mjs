#!/usr/bin/env node
// Build-time patch for the OpenNext Cloudflare adapter, run from `open-next.config.ts` (`buildCommand`)
// right after `npm run build`.
//
// Why this exists
// ---------------
// The Turbopack runtime Next.js emits for the server (`[turbopack]_runtime.js`) loads its chunks with
// `require(resolved)`, which the Workers runtime cannot bundle. On every build the adapter rewrites
// those calls to `requireChunk(chunkPath)` and appends a helper with that name to the runtime file.
//
// Next.js 16.5.0 added a function of its own, `requireChunk(chunkPath, sourceModuleId)`, to the
// runtime. It returns the Promise that tells React a chunk is ready, but the adapter's helper is
// declared later in the file and replaces it. Chunk loads then return a plain module object instead
// of a Promise and rendering fails with `TypeError: ….then is not a function`.
// (@opennextjs/cloudflare 1.20.19 was published before Next.js 16.5.0.)
//
// What it does
// ------------
// Renames Next.js's function in the build output before the adapter reads it, so the two can no
// longer clash. Behaviour is unchanged: same calls, same Promise.
//
// Idempotent, and a no-op on Next.js versions whose runtime has no such function.
// Remove it once the adapter supports Next.js >= 16.5.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const tag = "[opennext-patch]";
const NEW_NAME = "loadChunkModules";
const RUNTIME_PATHS = [
  "server/chunks/[turbopack]_runtime.js",
  "server/chunks/ssr/[turbopack]_runtime.js",
];
// The adapter copies the traced (standalone) build output, so that copy is the one that matters.
const ROOTS = [path.join(".next", "standalone", ".next"), ".next"];

function fail(message) {
  console.error(`\n${tag} ${message}\n`);
  process.exit(1);
}

let nextVersion;
try {
  nextVersion = JSON.parse(
    readFileSync(path.join(process.cwd(), "node_modules", "next", "package.json"), "utf8")
  ).version;
} catch (error) {
  fail(`Cannot read the Next.js version (${error.code ?? error.message}). Run npm install first.`);
}

const files = ROOTS.flatMap((root) =>
  RUNTIME_PATHS.map((relative) => path.join(root, relative))
).filter((file) => {
  try {
    readFileSync(file);
    return true;
  } catch {
    return false;
  }
});
if (files.length === 0) fail("No Turbopack runtime found under .next. Run the Next.js build first.");

let patched = 0;
let skipped = 0;
for (const file of files) {
  const source = readFileSync(file, "utf8");
  if (source.includes(`function ${NEW_NAME}(`)) {
    skipped++;
    continue;
  }
  const uses = source.match(/\brequireChunk\b/g) ?? [];
  if (uses.length === 0) {
    skipped++;
    continue;
  }
  if (!/function requireChunk\([^)]*\)\s*\{/.test(source)) {
    fail(
      `${file} uses "requireChunk" in a way this patch does not recognise.
Check whether @opennextjs/cloudflare already supports Next.js ${nextVersion}; if it does, remove
scripts/opennext/patch-turbopack-runtime.mjs (and its entry in open-next.config.ts), otherwise
update the patch. Without it every page render in the deployed Worker fails.`
    );
  }
  writeFileSync(file, source.replace(/\brequireChunk\b/g, NEW_NAME));
  patched++;
  console.log(
    `${tag} Next.js ${nextVersion}: renamed requireChunk() in ${file.replaceAll("\\", "/")} ` +
      `(${uses.length} occurrence(s)) so it no longer clashes with the adapter's helper.`
  );
}

if (patched === 0) {
  console.log(
    `${tag} Next.js ${nextVersion}: Turbopack runtime ${skipped === 0 ? "not found" : "already patched"}, nothing to do.`
  );
}
