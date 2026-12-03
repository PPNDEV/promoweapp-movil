/**
 * Descarga las tipografías de Google Fonts a `public/fonts/` y genera el
 * `src/styles/fonts.css` con las reglas @font-face equivalentes.
 *
 * Motivo: el `@import url(fonts.googleapis.com)` que había al inicio de
 * index.css encadenaba tres viajes de red bloqueantes antes de poder pintar
 * (CSS propio → CSS de Google → woff2). Auto-hospedarlas los sirve desde el
 * mismo origen, con brotli y caché inmutable.
 *
 * Outfit se pide como fuente variable (400..800) para que un solo archivo
 * cubra los cuatro pesos que usa la interfaz.
 *
 * Uso: node scripts/fetch-fonts.mjs
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const FONTS_DIR = path.resolve(process.cwd(), "public", "fonts");
const CSS_OUTPUT = path.resolve(process.cwd(), "src", "styles", "fonts.css");
const GOOGLE_CSS =
  "https://fonts.googleapis.com/css2?family=Outfit:wght@400..800&family=Lato:wght@400;700&display=swap";

// User-Agent moderno para que Google devuelva woff2 en lugar de ttf.
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

// Subconjuntos que necesita el sitio (es / en / pt). El resto solo añade peso.
const KEEP_SUBSETS = new Set(["latin", "latin-ext"]);

function parseFaces(css) {
  const faces = [];
  const blockPattern = /\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]+)\}/g;
  let match;
  while ((match = blockPattern.exec(css)) !== null) {
    const [, subset, body] = match;
    const value = (name) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1]?.trim();
    const url = body.match(/url\(([^)]+)\)/)?.[1];
    if (!url) continue;
    faces.push({
      subset,
      url,
      family: value("font-family")?.replace(/['"]/g, ""),
      style: value("font-style") || "normal",
      weight: value("font-weight") || "400",
      unicodeRange: value("unicode-range"),
    });
  }
  return faces;
}

function fileNameFor(face) {
  const weight = face.weight.replace(/\s+/g, "-");
  return `${face.family.toLowerCase()}-${weight}-${face.subset}.woff2`;
}

async function run() {
  await mkdir(FONTS_DIR, { recursive: true });

  const response = await fetch(GOOGLE_CSS, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`Google Fonts respondió ${response.status}`);
  const faces = parseFaces(await response.text()).filter((face) =>
    KEEP_SUBSETS.has(face.subset),
  );
  if (faces.length === 0) throw new Error("No se pudo interpretar el CSS de Google Fonts");

  const rules = [];
  for (const face of faces) {
    const fileName = fileNameFor(face);
    const fontResponse = await fetch(face.url, { headers: { "User-Agent": UA } });
    if (!fontResponse.ok) throw new Error(`${face.url} respondió ${fontResponse.status}`);
    const buffer = Buffer.from(await fontResponse.arrayBuffer());
    await writeFile(path.join(FONTS_DIR, fileName), buffer);
    console.log(`${fileName}  ${(buffer.length / 1024).toFixed(1)} KB`);

    rules.push(
      [
        `/* ${face.subset} */`,
        "@font-face {",
        `  font-family: "${face.family}";`,
        `  font-style: ${face.style};`,
        `  font-weight: ${face.weight};`,
        "  font-display: swap;",
        `  src: url("/fonts/${fileName}") format("woff2");`,
        face.unicodeRange ? `  unicode-range: ${face.unicodeRange};` : null,
        "}",
      ]
        .filter(Boolean)
        .join("\n"),
    );
  }

  const header = [
    "/* Generado por scripts/fetch-fonts.mjs — no editar a mano. */",
    "/* Tipografías auto-hospedadas: evitan el @import encadenado a Google Fonts. */",
    "",
  ].join("\n");

  await writeFile(CSS_OUTPUT, `${header}${rules.join("\n\n")}\n`);
  console.log(`\n${faces.length} archivos → ${path.relative(process.cwd(), CSS_OUTPUT)}`);
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
