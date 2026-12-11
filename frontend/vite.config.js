import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "#recovered-react/jsx-runtime": fileURLToPath(
        new URL("./src/vendor/jsx-runtime.js", import.meta.url),
      ),
      "#recovered-react/jsx-dev-runtime": fileURLToPath(
        new URL("./src/vendor/jsx-runtime.js", import.meta.url),
      ),
      "react/jsx-runtime": fileURLToPath(
        new URL("./src/vendor/jsx-runtime.js", import.meta.url),
      ),
      "react/jsx-dev-runtime": fileURLToPath(
        new URL("./src/vendor/jsx-runtime.js", import.meta.url),
      ),
      "#recovered-react": fileURLToPath(
        new URL("./src/vendor/react.js", import.meta.url),
      ),
    },
  },
  oxc: { jsx: { runtime: "automatic", importSource: "#recovered-react" } },
  server: { host: "127.0.0.1", port: 5173 },
  preview: { host: "127.0.0.1", port: 4173 },
  build: {
    target: "es2022",
    sourcemap: true,
    minify: false,
    chunkSizeWarningLimit: 1100
  },
});
