import { useState } from "react";
import { Link } from "react-router-dom";
import { FaCamera } from "react-icons/fa";
import { useContent } from "../context/useContent";
import { useLanguage } from "../context/useLanguage";
import GalleryLightbox from "./GalleryLightbox";
import ContentImage, {
  GALLERY_FEATURED_SIZES,
  GALLERY_TILE_SIZES,
} from "./ContentImage";

export default function Galeria() {
  const [selectedItem, setSelectedItem] = useState(null);
  const { galeria } = useContent();
  const { t } = useLanguage();
  const normalizedGallery = galeria.map((item) => ({
    ...item,
    tipo: item.tipo || item.tipo_archivo || "foto",
    url: item.image || item.url || item.url_archivo || item.imagen || "",
    thumbnail: item.thumbnail || "",
    card: item.card || "",
  }));
  const filtered = normalizedGallery
    .filter((g) => g.url)
    .slice(0, 9);

  if (filtered.length === 0) return null;

  return (
    <section className="homepage-gallery-section">
      <div className="container homepage-gallery-container">
        <div className="section-header homepage-gallery-header reveal">
          <h2 className="section-title">
            {t("galeriaSection.titleStart")}{" "}
            <span className="accent">{t("galeriaSection.titleAccent")}</span>
          </h2>
          <p className="section-subtitle">{t("galeriaSection.subtitle")}</p>
        </div>
        <div className="homepage-gallery-action">
          <Link className="homepage-gallery-link" to="/galeria">
            <FaCamera className="inline-icon" aria-hidden="true" />
            {t("common.viewAll")} · {t("modules.galeria.label")}
          </Link>
        </div>
        <div className="galeria-grid homepage-gallery-grid">
          {filtered.map((g, index) =>
            (() => {
              const translatedTitle = g.title || g.titulo || t("gallery.photo");

              return (
                <button
                  key={g.id}
                  type="button"
                  className="galeria-item homepage-gallery-item reveal"
                  onClick={() => setSelectedItem({ ...g, translatedTitle })}
                >
                  <ContentImage
                    src={g.url}
                    card={g.card}
                    thumbnail={g.thumbnail}
                    small={g.small}
                    sizes={index === 0 ? GALLERY_FEATURED_SIZES : GALLERY_TILE_SIZES}
                    alt={translatedTitle}
                  />
                  <div className="galeria-overlay">
                    <span>{translatedTitle}</span>
                  </div>
                </button>
              );
            })(),
          )}
        </div>
      </div>
      <GalleryLightbox
        item={selectedItem}
        title={selectedItem?.translatedTitle}
        onClose={() => setSelectedItem(null)}
      />
    </section>
  );
}
