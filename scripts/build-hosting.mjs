import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const frontend = path.join(root, "frontend");
const mobile = path.join(root, "mobile");
const appOutput = path.join(frontend, "dist/app");
const require = createRequire(import.meta.url);
const publicConfig = require("../config/promoweapp-public.json");

for (const project of [process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID, process.env.VITE_FIREBASE_PROJECT_ID]) {
  if (project && project !== publicConfig.firebase.projectId) {
    throw new Error("El artefacto de Hosting debe apuntar al proyecto Firebase de Promoweapp.");
  }
}

function run(entry, args, cwd, env) {
  const result = spawnSync(process.execPath, [entry, ...args], { cwd, env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const env = {
  VITE_RECAPTCHA_SITE_KEY: publicConfig.captcha.recaptchaSiteKey,
  VITE_WEB_PUSH_PUBLIC_KEY: publicConfig.webPushPublicKey,
  ...process.env,
  NODE_ENV: "production",
  VITE_USE_FIREBASE_EMULATORS: "false",
};
run(path.join(frontend, "node_modules/vite/bin/vite.js"), ["build"], frontend, env);
run(require.resolve("expo/bin/cli", { paths: [mobile] }),
  ["export", "--platform", "web", "--output-dir", appOutput], mobile,
  { ...env, EXPO_NO_DOTENV: "1", EXPO_PUBLIC_USE_FIREBASE_EMULATORS: "false", PROMOWEAPP_WEB_BASE_PATH: "/app" });

// Expo exports a fixed favicon URL. Version it so browsers pick up updated branding.
const favicon = readFileSync(path.join(appOutput, "favicon.ico"));
const faviconVersion = createHash("sha256").update(favicon).digest("hex").slice(0, 12);
const appIndex = path.join(appOutput, "index.html");
const html = readFileSync(appIndex, "utf8");
writeFileSync(appIndex, html.replace('href="/app/favicon.ico"', `href="/app/favicon.ico?v=${faviconVersion}"`));
