/**
 * Optimiza las imágenes estáticas de `public/`.
 *
 * Las imágenes que se versionan en el repositorio se subieron en su resolución
 * original (login-bg.jpg pesaba 1.6 MB a 3840x2561). Este script las reescribe
 * al tamaño real en el que se muestran y genera variantes WebP.
 *
 * Uso: node scripts/optimize-static-images.mjs
 * Requiere `sharp` (npm i -D sharp).
 */
import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import sharp from "sharp";

const PUBLIC_DIR = path.resolve(process.cwd(), "public");

/**
 * Cada entrada describe una imagen de origen y las salidas que necesita.
 * `width` es el ancho máximo al que se renderiza en la interfaz.
 */
const TARGETS = [
  {
    source: "login-bg.jpg",
    outputs: [
      { file: "login-bg.webp", width: 1920, format: "webp", quality: 72 },
      { file: "login-bg-1280.webp", width: 1280, format: "webp", quality: 72 },
      { file: "login-bg.jpg", width: 1920, format: "jpeg", quality: 70 },
    ],
  },
  {
    // Icono maskable del manifest: solo se necesita a 512x512.
    source: "escudo-santa-rosa.png",
    outputs: [
      { file: "escudo-santa-rosa.png", width: 512, format: "png" },
      { file: "escudo-santa-rosa-192.png", width: 192, format: "png" },
    ],
  },
  {
    // Escudo del header, footer, favicon y pantalla de carga. Medido sobre el
    // diseño real: se pinta a 46 px en móvil y 78 px en escritorio, así que el
    // PNG de 176 px que se servía era 15,6 KB para dibujar 46 px.
    //
    //   escudo-128.webp                 → móvil hasta DPR 2,7 y escritorio DPR 1
    //   escudo-vector-02-247x300.webp   → escritorio retina (176 px, el máximo
    //                                     que da el original; no se amplía)
    //
    // El PNG se conserva porque lo necesitan el favicon del HTML y el PDF de
    // encuestas (jsPDF no acepta WebP).
    source: "escudo-vector-02-247x300.png",
    outputs: [
      { file: "escudo-vector-02-247x300.png", width: 176, format: "png" },
      { file: "escudo-vector-02-247x300.webp", width: 176, format: "webp", quality: 82 },
      { file: "escudo-128.webp", width: 128, format: "webp", quality: 80 },
    ],
  },
];

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

function encode(pipeline, output) {
  if (output.format === "webp") {
    return pipeline.webp({ quality: output.quality ?? 75, effort: 6 });
  }
  if (output.format === "jpeg") {
    return pipeline.jpeg({ quality: output.quality ?? 72, mozjpeg: true, progressive: true });
  }
  return pipeline.png({ compressionLevel: 9, palette: true, quality: output.quality ?? 90 });
}

async function run() {
  let before = 0;
  let after = 0;

  for (const target of TARGETS) {
    const sourcePath = path.join(PUBLIC_DIR, target.source);
    if (!(await exists(sourcePath))) {
      console.warn(`· omitido (no existe): ${target.source}`);
      continue;
    }

    // Se lee a memoria porque algunas salidas sobrescriben el propio origen.
    const input = await readFile(sourcePath);
    const metadata = await sharp(input).metadata();
    before += input.length;

    for (const output of target.outputs) {
      const width = Math.min(output.width, metadata.width || output.width);
      const buffer = await encode(
        sharp(input).resize({ width, withoutEnlargement: true }),
        output,
      ).toBuffer();

      await writeFile(path.join(PUBLIC_DIR, output.file), buffer);
      after += buffer.length;
      console.log(
        `${target.source} → ${output.file}  ${width}px  ${(buffer.length / 1024).toFixed(0)} KB`,
      );
    }
  }

  console.log(
    `\nOrigen: ${(before / 1024).toFixed(0)} KB → salida total: ${(after / 1024).toFixed(0)} KB`,
  );
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
