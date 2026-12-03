#!/usr/bin/env node
/**
 * Checkly — grant (or revoke) administrator access for an existing account.
 *
 *   node scripts/make-admin.mjs you@example.com            -> make admin
 *   node scripts/make-admin.mjs you@example.com --remove   -> revoke admin
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from .env.local in
 * the project root (real environment variables win over the file). Keys are never
 * printed. The account must already exist — register it at /auth/register first.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const values = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    const value = match[2].trim().replace(/^["']|["']$/g, "");
    if (value && !(match[1] in process.env)) values[match[1]] = value;
  }
  return values;
}

function usageAndExit(message) {
  console.error(`\n${message}\n`);
  console.error("Usage:");
  console.error("  node scripts/make-admin.mjs you@example.com");
  console.error("  node scripts/make-admin.mjs you@example.com --remove");
  process.exit(1);
}

async function main() {
  const [emailArg, flag] = process.argv.slice(2);
  const remove = flag === "--remove";
  if (!emailArg || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailArg)) {
    usageAndExit("Provide the account email address.");
  }
  if (flag && !remove) {
    usageAndExit(`Unknown option "${flag}".`);
  }

  const env = loadEnvFile(path.join(projectRoot, ".env.local"));
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    usageAndExit(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env.local."
    );
  }

  const base = supabaseUrl.replace(/\/+$/, "");
  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };

  async function api(route, options = {}) {
    const res = await fetch(`${base}${route}`, {
      ...options,
      headers: { ...headers, ...(options.headers ?? {}) },
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    if (!res.ok) {
      throw new Error(`Supabase responded ${res.status}: ${text.slice(0, 200)}`);
    }
    return json;
  }

  // Find the account (Auth admin API pages through users; projects are small, so this is fine).
  let user = null;
  for (let page = 1; page <= 50 && !user; page++) {
    const data = await api(`/auth/v1/admin/users?page=${page}&per_page=100`);
    const users = Array.isArray(data?.users) ? data.users : [];
    user =
      users.find((u) => String(u.email ?? "").toLowerCase() === emailArg.toLowerCase()) ?? null;
    if (users.length < 100) break;
  }

  if (!user) {
    console.error(`\nNo account found for ${emailArg}.`);
    console.error("Register that email at /auth/register (and confirm it) first, then re-run this script.\n");
    process.exit(1);
  }

  const { data: roles } = await api(
    `/rest/v1/user_roles?select=role&user_id=eq.${encodeURIComponent(user.id)}`
  );
  const current = (roles ?? []).map((r) => r.role);

  if (remove) {
    if (!current.includes("admin")) {
      console.log(`\n${emailArg} does not have the admin role. Nothing to do.\n`);
      return;
    }
    await api(`/rest/v1/user_roles?user_id=eq.${encodeURIComponent(user.id)}&role=eq.admin`, {
      method: "DELETE",
    });
    console.log(`\nAdmin access revoked for ${emailArg}.\n`);
    return;
  }

  if (current.includes("admin")) {
    console.log(`\n${emailArg} already has the admin role.\n`);
    return;
  }

  await api("/rest/v1/user_roles", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates" },
    body: JSON.stringify({ user_id: user.id, role: "admin" }),
  });

  console.log(`\nAdmin access granted to ${emailArg}.`);
  console.log("Sign in at /auth/login, then open /admin.\n");
}

main().catch((error) => {
  console.error(`\nCould not update the admin role: ${error.message}\n`);
  process.exit(1);
});
