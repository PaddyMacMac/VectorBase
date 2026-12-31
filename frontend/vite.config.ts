import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
const proxy = { "/api": { target: "http://127.0.0.1:8080", timeout: 100000 } };
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "VITE_");
  const indexable = mode === "demo" && env.VITE_PUBLIC_SITE === "true";
  return ({
  plugins: [react(), {
    name: "vectorbase-public-demo-metadata",
    transformIndexHtml(html) {
      return indexable ? html.replace("noindex,follow", "index,follow") : html;
    },
  }, ...(mode === "demo" ? [viteSingleFile()] : [])],
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    proxy,
  },
  preview: { host: "127.0.0.1", cors: false, proxy },
  build: { outDir: mode === "demo" ? "demo" : "dist" },
  });
});
