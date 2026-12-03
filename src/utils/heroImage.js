/**
 * Fuente única del `srcset` de la portada. Lo consumen dos sitios que tienen que
 * coincidir exactamente:
 *
 *   - `components/HeroCarousel.jsx`, que pinta el <img>, y
 *   - `scripts/generate-public-pages.mjs`, que emite el <link rel="preload">
 *     de la primera diapositiva en el HTML prerenderizado.
 *
 * Si divergen, el navegador precarga un candidato y luego descarga otro
 * distinto: se pagan dos imágenes y el LCP empeora en vez de mejorar.
 */

/** La portada es a sangre completa. */
export const HERO_SIZES = "100vw";

/**
 * Con las tres variantes del pipeline, un móvil de 390 px con DPR 2 pide 780 px
 * y se queda con la de 1024 px en lugar de bajar la de 1920 px.
 */
export function heroSrcSet(slide) {
  const candidates = new Map();
  if (slide.thumbnail && slide.thumbnail !== slide.bg) candidates.set(slide.thumbnail, 640);
  if (slide.card) candidates.set(slide.card, 1024);
  // Escalón para móviles con DPR >= 2,6, que necesitan ~1081 px: sin él saltaban
  // de 1024 a la variante grande y pagaban un 28 % más por diapositiva.
  if (slide.wide) candidates.set(slide.wide, 1152);
  if (slide.bg) candidates.set(slide.bg, 1920);
  // Con un único candidato el srcset no aporta nada y añade ruido al HTML.
  if (candidates.size < 2) return undefined;
  return [...candidates].map(([url, width]) => `${url} ${width}w`).join(", ");
}
