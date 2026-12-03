import { useState } from "react";
import { FaImage } from "react-icons/fa";
import { useLanguage } from "../context/useLanguage";

// El pipeline de imágenes (services/uploadService.js y
// scripts/optimize-storage-images.mjs) guarda cuatro anchos por imagen. Se
// declaran como srcset para que el navegador elija según el hueco real y la
// densidad de pantalla, en lugar de bajar siempre la variante grande.
const WIDTHS = { small: 400, thumbnail: 640, card: 1024, detail: 1600 };

// Anchos medidos sobre el diseño real: una tarjeta ocupa 359 px de un viewport
// de 393 px (≈92vw), la mitad en tablet y unos 380 px en escritorio. Declarar
// `100vw` de más hacía que un móvil con DPR 2,75 pidiera 1080 px y se llevara la
// variante de 1600 px en lugar de la de 1024 px.
const DEFAULT_SIZES = "(max-width: 640px) 92vw, (max-width: 1100px) 46vw, 380px";

/**
 * Anchos de la galería, medidos sobre el diseño real en 412/768/1100/1350/1920 px.
 * La portada tiene una celda destacada que ocupa 2x2 (ver
 * `.homepage-gallery-item:first-child`); el resto y toda la página /galeria son
 * celdas de ~373 px en escritorio. Declarar 640px para todas hacía que se
 * descargaran 640w donde bastan 400w.
 */
export const GALLERY_FEATURED_SIZES =
  "(max-width: 640px) 92vw, (max-width: 900px) 94vw, (max-width: 1200px) 65vw, 780px";
export const GALLERY_TILE_SIZES =
  "(max-width: 640px) 88vw, (max-width: 900px) 46vw, 380px";

function buildSrcSet({ src, card, thumbnail, small }) {
  const candidates = new Map();
  // 400 px es el escalón que necesita un escritorio con DPR 1, donde la tarjeta
  // ocupa ~380 px y antes se descargaba la miniatura de 640 px.
  if (small) candidates.set(small, WIDTHS.small);
  if (thumbnail) candidates.set(thumbnail, WIDTHS.thumbnail);
  if (card) candidates.set(card, WIDTHS.card);
  if (src) candidates.set(src, WIDTHS.detail);
  // Con un único candidato el srcset no aporta nada y añade ruido al HTML.
  if (candidates.size < 2) return undefined;
  return [...candidates].map(([url, width]) => `${url} ${width}w`).join(", ");
}

export default function ContentImage({
  src,
  card = "",
  thumbnail = "",
  small = "",
  alt = "",
  className = "",
  eager = false,
  sizes = DEFAULT_SIZES,
}) {
  const { t } = useLanguage();
  const [failedSrc, setFailedSrc] = useState("");
  const failed = Boolean(src) && failedSrc === src;

  if (!src || failed) {
    return (
      <div
        className={`content-image-placeholder ${className}`.trim()}
        role="img"
        aria-label={alt || t("common.noImage")}
      >
        <FaImage aria-hidden="true" />
        <span>{t("common.noImage")}</span>
      </div>
    );
  }

  const srcSet = buildSrcSet({ src, card, thumbnail, small });

  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? sizes : undefined}
      alt={alt}
      className={className}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={eager ? "high" : "auto"}
      onError={() => setFailedSrc(src)}
    />
  );
}
