import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(import.meta.dirname, "../../"), "");
  const backendPort = env.PORT || "5001";
  const adminPort = Number(env.PORT_ADMIN) || 5174;

  return {
    base: env.BASE_PATH || "/",
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": path.resolve(import.meta.dirname, "src") },
      dedupe: ["react", "react-dom"],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      outDir: path.resolve(import.meta.dirname, "dist/public"),
      emptyOutDir: true,
    },
    server: {
      port: adminPort,
      strictPort: true,
      host: "0.0.0.0",
      allowedHosts: true,
      // Same-origin in development so the session cookie just works.
      proxy: { "/api": { target: `http://localhost:${backendPort}`, changeOrigin: true } },
      fs: { strict: true },
    },
    preview: { port: adminPort, host: "0.0.0.0", allowedHosts: true },
  };
});
