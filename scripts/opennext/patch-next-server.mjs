#!/usr/bin/env node
// Build-time patch for the OpenNext Cloudflare adapter, run from `open-next.config.ts` (`buildCommand`).
//
// Why this exists
// ---------------
// Next.js 16.5.0 reads its Node proxy / middleware configuration with a require() whose path is
// computed at run time:
//
//     // node_modules/next/dist/server/next-server.js - NextNodeServer#getMiddlewareConfig()
//     const manifest = require(path.join(this.distDir, "server", "functions-config-manifest.json"));
//
// Wrangler bundles the Worker as an ES module, and a computed require() cannot be bundled: it
// becomes a helper that throws
// `Dynamic require of "/.next/server/functions-config-manifest.json" is not supported`.
// That error carries no `code`, so Next.js rethrows it instead of treating it as "no middleware",
// and every dynamic route answers HTTP 500. The call sits on the main request path
// (normalizeAndAttachMetadata -> handleNextDataRequest -> getMiddleware), so every request is
// affected, not only proxy routes.
//
// @opennextjs/cloudflare 1.20.19 / @opennextjs/aws 4.2.1 (published 2026-11-25) predate Next.js
// 16.5.0 (published 2026-12-02). They rewrite every other manifest read for the Workers runtime,
// but not this one.
//
// What it does
// ------------
// Reads the manifest through Next.js's own `loadManifest()` instead of `require()`. Under Node.js
// the two are equivalent (`loadManifest` is readFileSync + JSON.parse). In the Worker the adapter
// already replaces every `loadManifest` file read with the manifest content inlined at build time,
// so the real configuration is still returned - nothing is skipped or stubbed.
//
// Idempotent: safe to run on every build. Remove it once the adapter supports Next.js >= 16.5.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const nextDir = path.join(process.cwd(), "node_modules", "next");
const serverFile = path.join(nextDir, "dist", "server", "next-server.js");
const tag = "[opennext-patch]";

function fail(message) {
  console.error(`\n${tag} ${message}\n`);
  process.exit(1);
}

let source;
let nextVersion;
try {
  source = readFileSync(serverFile, "utf8");
  nextVersion = JSON.parse(readFileSync(path.join(nextDir, "package.json"), "utf8")).version;
} catch (error) {
  fail(`Cannot read Next.js in ${nextDir} (${error.code ?? error.message}). Run npm install first.`);
}

// `NextNodeServer#getMiddlewareConfig()` - the only place the manifest is loaded at run time.
const methodStart = source.indexOf("getMiddlewareConfig() {");
if (methodStart === -1) {
  console.log(`${tag} Next.js ${nextVersion}: getMiddlewareConfig() not found, nothing to patch.`);
  process.exit(0);
}
const methodEnd = source.indexOf("\n    }", methodStart);
if (methodEnd === -1) fail("Could not find the end of getMiddlewareConfig() in next-server.js.");
const method = source.slice(methodStart, methodEnd);

if (/\.loadManifest\)\(/.test(method)) {
  console.log(`${tag} Next.js ${nextVersion}: next-server.js already patched.`);
  process.exit(0);
}

// require((0, _path.join)(/* turbopackIgnore: true */ this.distDir, 'server', _constants.FUNCTIONS_CONFIG_MANIFEST))
const dynamicRequire =
  /require\(\(0, _path\.join\)\(([^()]*this\.distDir,\s*(['"])server\2,\s*_constants\.FUNCTIONS_CONFIG_MANIFEST)\)\)/;
const loader = source.match(/const (\w+) = require\("\.\/load-manifest\.external"\);/);
if (!dynamicRequire.test(method) || !loader) {
  fail(
    `Next.js ${nextVersion} loads the functions config manifest in a way this patch does not recognise.
Check whether @opennextjs/cloudflare already supports this Next.js version; if it does, remove this
patch (scripts/opennext/patch-next-server.mjs and buildCommand in open-next.config.ts), otherwise
update the patch. Without it the deployed Worker answers HTTP 500 on every dynamic route.`
  );
}

const patchedMethod = method.replace(
  dynamicRequire,
  (_match, manifestPath) =>
    `(0, ${loader[1]}.loadManifest)((0, _path.join)(${manifestPath}))`
);

writeFileSync(serverFile, source.slice(0, methodStart) + patchedMethod + source.slice(methodEnd));
console.log(
  `${tag} Next.js ${nextVersion}: next-server.js#getMiddlewareConfig() now reads the functions ` +
    `config manifest through loadManifest() (computed require() is unsupported in Workers).`
);
