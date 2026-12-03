import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const frontend = path.join(root, "frontend");
const mobile = path.join(root, "mobile");
const require = createRequire(import.meta.url);

if (process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID !== "promoweapp") {
  throw new Error("Carga la configuración pública de Firebase de Promoweapp antes de compilar Hosting.");
}

function run(entry, args, cwd, env) {
  const result = spawnSync(process.execPath, [entry, ...args], { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const env = { ...process.env, NODE_ENV: "production", VITE_USE_FIREBASE_EMULATORS: "false" };
run(path.join(frontend, "node_modules/vite/bin/vite.js"), ["build"], frontend, env);
run(require.resolve("expo/bin/cli", { paths: [mobile] }),
  ["export", "--platform", "web", "--output-dir", path.join(frontend, "dist/app")], mobile,
  { ...env, EXPO_NO_DOTENV: "1", EXPO_PUBLIC_USE_FIREBASE_EMULATORS: "false", PROMOWEAPP_WEB_BASE_PATH: "/app" });
