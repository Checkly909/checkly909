import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

// Cloudflare bindings for `getCloudflareContext()` during local development. Added by
// `opennextjs-cloudflare migrate`; limited to `next dev` so builds (Netlify, Workers) do not start
// a local Workers runtime. The app does not use bindings yet, so this is only for future use.
if (process.env.NODE_ENV === "development") {
  void import("@opennextjs/cloudflare").then((m) => m.initOpenNextCloudflareForDev());
}
