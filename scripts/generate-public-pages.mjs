import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONTENT_MODULE_KEYS,
  normalizeContentNode,
  normalizeHeroSlides,
} from "../src/utils/contentNormalizer.js";
import { getContentDetails } from "../src/utils/contentDetails.js";
import { HERO_SIZES, heroSrcSet } from "../src/utils/heroImage.js";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");
const fixturePath = path.join(rootDir, "scripts", "fixtures", "public-content.json");
const baseUrl = String(process.env.PUBLIC_SITE_URL || "https://promoweapp.web.app").replace(/\/$/, "");

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function readEnvDatabaseUrl() {
  try {
    const env = await readFile(path.join(rootDir, ".env"), "utf8");
    const match = env.match(/^VITE_FIREBASE_DATABASE_URL=(.+)$/m);
    return match?.[1]?.trim() || "";
  } catch {
    return "";
  }
}

async function loadPublicContent() {
  const source = process.env.CI ? "fixture" : process.env.PRERENDER_SOURCE || "fixture";
  if (source !== "rtdb") {
    return JSON.parse(await readFile(process.env.CONTENT_FIXTURE_PATH || fixturePath, "utf8"));
  }

  const databaseUrl =
    process.env.PRERENDER_RTDB_URL ||
    process.env.VITE_FIREBASE_DATABASE_URL ||
    (await readEnvDatabaseUrl());
  if (!databaseUrl) throw new Error("Falta PRERENDER_RTDB_URL o VITE_FIREBASE_DATABASE_URL.");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(`${databaseUrl.replace(/\/$/, "")}/content.json`, {
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`RTDB respondió ${response.status}.`);
    return { content: (await response.json()) || {} };
  } finally {
    clearTimeout(timeout);
  }
}

async function resolveDatabaseUrl() {
  return (
    process.env.PRERENDER_RTDB_URL ||
    process.env.VITE_FIREBASE_DATABASE_URL ||
    (await readEnvDatabaseUrl())
  );
}

/**
 * Primera diapositiva de la portada, leída de RTDB en build.
 *
 * Se usa para dos cosas que atacan el mismo problema: el LCP de la portada
 * medía el arranque de React (TTFB 377 ms + 633 ms de render delay, sin
 * ninguna descarga de por medio), porque hasta que la app no montaba no había
 * nada grande que pintar.
 */
async function resolveFirstHeroSlide() {
  const databaseUrl = await resolveDatabaseUrl();
  if (!databaseUrl) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const base = databaseUrl.replace(/\/$/, "");
    const [heroSlides, portada] = await Promise.all(
      ["heroSlides", "portada"].map(async (node) => {
        const response = await fetch(`${base}/content/${node}.json`, {
          signal: controller.signal,
        });
        return response.ok ? await response.json() : null;
      }),
    );

    // Mismo orden que context/ContentContext.jsx: heroSlides + portada,
    // deduplicado por id/bg y ordenado por `order`.
    const seen = new Set();
    const slides = [
      ...normalizeHeroSlides(heroSlides),
      ...normalizeHeroSlides(portada),
    ]
      .filter((slide) => {
        const key = String(slide.id || slide.bg);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((left, right) => Number(left.order) - Number(right.order));

    return slides[0]?.bg ? slides[0] : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Precarga la foto para que empiece a bajar en paralelo con el bundle.
 * `imagesrcset`/`imagesizes` replican los del <img> (ver utils/heroImage.js)
 * para que el navegador elija el mismo candidato y no descargue dos.
 */
function buildHeroPreload(slide) {
  if (!slide) return "";
  const srcSet = heroSrcSet(slide);
  const attributes = srcSet
    ? `imagesrcset="${escapeHtml(srcSet)}" imagesizes="${HERO_SIZES}"`
    : `href="${escapeHtml(slide.bg)}"`;
  return `  <link rel="preload" as="image" fetchpriority="high" ${attributes} />
`;
}

function buildContext(payload) {
  const content = payload?.content || {};
  const listings = content.listings || {};
  return Object.fromEntries(
    CONTENT_MODULE_KEYS.map((nodeKey) => [
      nodeKey,
      normalizeContentNode(content[nodeKey], nodeKey, listings[nodeKey], "es"),
    ]),
  );
}

const STATIC_ROUTES = [
  ["/", "Promoweapp", "Portal turístico oficial de Santa Rosa."],
  ["/explorar", "Explorar | Promoweapp", "Catálogo turístico publicado."],
  ["/actividades", "Actividades | Promoweapp", "Actividades turísticas publicadas."],
  ["/gastronomia", "Gastronomía | Promoweapp", "Gastronomía publicada."],
  ["/hospedaje", "Hospedaje | Promoweapp", "Alojamientos publicados."],
  ["/transporte", "Transporte | Promoweapp", "Rutas y operadoras publicadas."],
  ["/flora-fauna", "Flora y fauna | Promoweapp", "Biodiversidad publicada."],
  ["/eventos", "Eventos | Promoweapp", "Agenda cultural publicada."],
  ["/informacion", "Información | Promoweapp", "Información para planificar una visita."],
  ["/galeria", "Galería | Promoweapp", "Galería turística oficial."],
  ["/resenas", "Reseñas | Promoweapp", "Reseñas de visitantes."],
];

function renderSnapshot(page) {
  if (page.detail) {
    return `<main class="prerender-snapshot"><article><p>${escapeHtml(page.detail.sectionLabel)}</p><h1>${escapeHtml(page.detail.title)}</h1>${page.detail.image ? `<img src="${escapeHtml(page.detail.image)}" alt="${escapeHtml(page.detail.title)}" />` : ""}${page.description ? `<p>${escapeHtml(page.description)}</p>` : ""}</article></main>`;
  }
  return `<main class="prerender-snapshot"><h1>${escapeHtml(page.title.replace(/ \| Promoweapp$/, ""))}</h1></main>`;
}

function renderHtml(template, page) {
  const canonical = `${baseUrl}${page.route}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": page.detail ? "TouristAttraction" : page.route === "/" ? "TouristDestination" : "CollectionPage",
    name: page.detail?.title || page.title,
    description: page.description,
    url: canonical,
    ...(page.detail?.image ? { image: page.detail.image } : {}),
  };
  return template
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(page.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(page.description)}" />`)
    .replace(/<meta property="og:title"[^>]*>/, `<meta property="og:title" content="${escapeHtml(page.title)}" />`)
    .replace(/<meta property="og:description"[^>]*>/, `<meta property="og:description" content="${escapeHtml(page.description)}" />`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escapeHtml(canonical)}" />`)
    .replace("</head>", `${page.preload || ""}<script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${renderSnapshot(page)}</div>`);
}

async function writeRoute(template, page) {
  const outputPath = page.route === "/"
    ? path.join(distDir, "index.html")
    : path.join(distDir, page.route.replace(/^\//, ""), "index.html");
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, renderHtml(template, page), "utf8");
}

const payload = await loadPublicContent();
const context = buildContext(payload);
const detailTypes = [
  "actividades", "eventos", "gastronomia", "hospedaje", "transporte",
  "flora-fauna", "destinos", "blog", "comoLlegar", "paquetes", "galeria",
];
const detailPages = detailTypes.flatMap((type) =>
  getContentDetails(type, context).map((detail) => ({
    route: detail.href,
    title: `${detail.title} | Promoweapp`,
    description: detail.description || `Información publicada de ${detail.title}.`,
    detail,
  })),
);
const pages = [
  ...STATIC_ROUTES.map(([route, title, description]) => ({ route, title, description })),
  ...detailPages,
];

// Solo la portada: es la única ruta cuyo LCP es la foto del hero.
//
// No se emite preconnect a Realtime Database. Se probó y no aportó nada medible:
// esta precarga ya satura el enlace en la ventana crítica, así que adelantar
// además el handshake de RTDB solo añade una conexión que compite por el mismo
// ancho de banda. Ver PERFORMANCE_GUIDE.md, regla 6.
const heroSlide = await resolveFirstHeroSlide();
const heroPreload = buildHeroPreload(heroSlide);
const homePage = pages.find((page) => page.route === "/");
if (homePage) homePage.preload = heroPreload;

const template = await readFile(path.join(distDir, "index.html"), "utf8");
for (const page of pages) await writeRoute(template, page);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
  .map((page) => `  <url><loc>${escapeHtml(`${baseUrl}${page.route}`)}</loc></url>`)
  .join("\n")}\n</urlset>\n`;
await writeFile(path.join(distDir, "sitemap.xml"), sitemap, "utf8");
console.log(
  `Prerender: ${pages.length} rutas y sitemap generados desde ${process.env.CI ? "fixture CI" : process.env.PRERENDER_SOURCE || "fixture"}.` +
    (heroPreload ? " Preload del hero incluido." : " Sin preload del hero (RTDB no respondió)."),
);
