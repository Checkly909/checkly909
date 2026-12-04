// OpenNext configuration for Cloudflare Workers — https://opennext.js.org/cloudflare
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const cloudflareConfig = defineCloudflareConfig({
  // The app uses no ISR, `use cache` or next/image, so OpenNext's built-in defaults are enough:
  // no KV namespace, R2 bucket, queue or other infrastructure has to be configured.
});

const openNextConfig = {
  ...cloudflareConfig,
  // OpenNext runs this before it bundles the Worker. The two patches make the Next.js 16.5 server
  // work in the Workers runtime (see the scripts/opennext/ folder): one before the build, one after.
  buildCommand:
    "node scripts/opennext/patch-next-server.mjs && npm run build && node scripts/opennext/patch-turbopack-runtime.mjs",
};

export default openNextConfig;
