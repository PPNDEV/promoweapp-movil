import { FaCamera } from "react-icons/fa";
import Header from "../components/Header";
import Footer from "../components/Footer";
import GalleryLightbox from "../components/GalleryLightbox";
import { useContent } from "../context/useContent";
import { useLanguage } from "../context/useLanguage";
import { useState } from "react";
import ContentImage, { GALLERY_TILE_SIZES } from "../components/ContentImage";

export default function GaleriaPage() {
  const [selectedItem, setSelectedItem] = useState(null);
  const { galeria } = useContent();
  const { t } = useLanguage();

  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner">
          <h1 className="page-banner-title">
            <FaCamera className="inline-icon" aria-hidden="true" />
            {t("pages.gallery")}
          </h1>
        </div>

        <main className="container page-container">
          {galeria.length === 0 ? (
            <div className="public-empty-state" role="status">
              <ContentImage alt={t("gallery.empty")} />
              <h2>{t("gallery.empty")}</h2>
            </div>
          ) : <div className="galeria-grid">
            {galeria.map((g) => {
              const translatedTitle = g.title || g.titulo || t("gallery.photo");
              return (
                <button
                  key={g.id}
                  type="button"
                  className="galeria-item"
                  onClick={() =>
                    setSelectedItem({
                      ...g,
                      url: g.image || g.url,
                      translatedTitle,
                    })
                  }
                >
                  <ContentImage
                    src={g.image || g.url}
                    card={g.card}
                    thumbnail={g.thumbnail}
                    small={g.small}
                    sizes={GALLERY_TILE_SIZES}
                    alt={translatedTitle}
                  />
                  <div className="galeria-overlay">
                    <span>{translatedTitle}</span>
                  </div>
                </button>
              );
            })}
          </div>}
        </main>
      </div>
      <GalleryLightbox
        item={selectedItem}
        title={selectedItem?.translatedTitle}
        onClose={() => setSelectedItem(null)}
      />
      <Footer />
    </>
  );
}
