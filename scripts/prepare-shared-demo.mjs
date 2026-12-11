import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  "functions/.env.demo-promoweapp": [
    "ALLOWED_ORIGINS=https://promoweapp.web.app,https://promoweapp.firebaseapp.com,http://localhost:5173,http://localhost:5175,http://127.0.0.1:5187,http://127.0.0.1:8082,http://localhost:8082",
    "CAPTCHA_PROVIDER=emulator", "SURVEY_CAPTCHA_PROVIDER=emulator",
  ].join("\n") + "\n",
  "functions/.secret.local": [
    `IP_HASH_SECRET=${crypto.randomBytes(32).toString("hex")}`,
    `CAPTCHA_SECRET=${crypto.randomBytes(32).toString("hex")}`,
    `SURVEY_CAPTCHA_SECRET=${crypto.randomBytes(32).toString("hex")}`,
    "MAIL_API_KEY=emulator-never-send", "WEB_PUSH_PRIVATE_KEY=emulator-never-send",
  ].join("\n") + "\n",
};
const result = { project: "demo-promoweapp", created: [], preserved: [] };
for (const [name, value] of Object.entries(files)) {
  try { await fs.writeFile(path.join(root, name), value, { flag: "wx", mode: 0o600 }); result.created.push(name); }
  catch (error) { if (error.code !== "EEXIST") throw error; result.preserved.push(name); }
}
// Never prints secrets and never creates a production env file.
console.log(JSON.stringify(result));
