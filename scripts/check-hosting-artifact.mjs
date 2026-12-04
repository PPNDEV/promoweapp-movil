import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../frontend/dist/", import.meta.url));
for (const [file, prefix] of [["index.html", "/assets/"], ["app/index.html", "/app/_expo/"]]) {
  const html = readFileSync(path.join(dist, file), "utf8");
  const entry = Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)).find(match => match[1].startsWith(prefix));
  if (!entry || !existsSync(path.join(dist, entry[1].slice(1)))) {
    throw new Error(`Falta la entrada de ${file}. Ejecuta npm run build:hosting con la configuración pública de producción.`);
  }
}
console.log("Hosting: portal y app web preparados.");
