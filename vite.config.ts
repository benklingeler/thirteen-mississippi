// Has to come first. The Cloudflare plugin registers a module hook, and with that hook in place
// Deno cannot load the native part of lightningcss any more, which Vite needs for the build.
import "lightningcss";

import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), cloudflare()],
});
