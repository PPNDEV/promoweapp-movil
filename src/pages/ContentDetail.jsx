import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  FaArrowLeft,
  FaArrowRight,
  FaCamera,
  FaInfoCircle,
  FaMapMarkerAlt,
} from "react-icons/fa";
import Header from "../components/Header";
import Footer from "../components/Footer";
import GalleryLightbox from "../components/GalleryLightbox";
import ContentImage from "../components/ContentImage";
import { useContent } from "../context/useContent";
import {
  getContentDetail,
  getContentDetails,
  getSectionBasePath,
} from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

// Divide el contenido extendido en párrafos, respetando saltos de línea del editor.
function getBodyParagraphs(body) {
  return String(body || "")
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export default function ContentDetailPage({ type }) {
  const { t } = useLanguage();
  const { slug, contentType } = useParams();
  const resolvedType = type || contentType;
  const content = useContent();
  const { loading } = content;
  const [openPhoto, setOpenPhoto] = useState(null);
  const detail = useMemo(
    () => getContentDetail(resolvedType, slug, content, t),
    [resolvedType, slug, content, t],
  );
  const bodyParagraphs = useMemo(
    () => getBodyParagraphs(detail?.body),
    [detail?.body],
  );
  const related = useMemo(
    () =>
      getContentDetails(resolvedType, content, t)
        .filter((item) => item.slug !== slug)
        .slice(0, 3),
    [resolvedType, slug, content, t],
  );
  const backPath = getSectionBasePath(resolvedType);

  if (loading) {
    return (
      <>
        <Header />
        <main className="content-detail-shell">
          <div className="content-detail-loading" role="status">
            {t("detail.loading")}
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!detail) {
    return (
      <>
        <Header />
        <main className="content-detail-shell">
          <section className="content-detail-not-found">
            <FaInfoCircle aria-hidden="true" />
            <h1>{t("detail.unavailable")}</h1>
            <p>{t("detail.unavailableMessage")}</p>
            <Link className="btn btn-primary" to={backPath}>
              <FaArrowLeft aria-hidden="true" /> {t("detail.backSection")}
            </Link>
          </section>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="content-detail-shell">
        <article className="content-detail-article">
          <div className={`cd-hero${detail.image ? "" : " cd-hero-route"}`}>
            {detail.image ? (
              <ContentImage
                className="cd-hero-img"
                src={detail.image}
                card={detail.card}
                thumbnail={detail.thumbnail}
                small={detail.small}
                sizes="(max-width: 900px) 100vw, 900px"
                alt={detail.title}
                eager
              />
            ) : (
              <FaMapMarkerAlt className="cd-hero-watermark" aria-hidden="true" />
            )}
            <Link className="cd-hero-back" to={backPath}>
              <FaArrowLeft aria-hidden="true" /> {detail.backLabel}
            </Link>
            <div className="cd-hero-content">
              <span className="cd-hero-kicker">{detail.sectionLabel}</span>
              <span className="badge badge-gold cd-hero-badge">{detail.badge}</span>
              <h1>{detail.title}</h1>
            </div>
          </div>

          <div className="cd-body">
            {detail.description && (
              <p className="cd-lead">{detail.description}</p>
            )}

            {detail.facts.length > 0 && (
              <section className="cd-facts" aria-label={t("detail.informationAria")}>
                {detail.facts.map((fact) => (
                  <div className="cd-fact" key={fact.label}>
                    <span>{fact.label}</span>
                    <strong>{fact.value}</strong>
                  </div>
                ))}
              </section>
            )}

            {bodyParagraphs.length > 0 && (
              <section className="cd-article" aria-label={t("detail.detailedAria")}>
                {bodyParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </section>
            )}

            {detail.gallery.length > 0 && (
              <section className="cd-gallery" aria-label={t("detail.galleryAria")}>
                <div className="cd-gallery-heading">
                  <FaCamera aria-hidden="true" />
                  <span>{t("detail.gallery")}</span>
                </div>
                <div className="cd-gallery-grid">
                  {detail.gallery.map((url, index) => (
                    <button
                      type="button"
                      className="cd-gallery-item"
                      key={`${url}-${index}`}
                      onClick={() => setOpenPhoto({ url })}
                      aria-label={t("detail.viewPhoto", { number: index + 1, title: detail.title })}
                    >
                      <ContentImage src={url} alt="" />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>

        {related.length > 0 && (
          <section className="content-detail-related">
            <div className="content-detail-related-heading">
              <span>{t("detail.continue")}</span>
              <h2>{t("detail.related")}</h2>
            </div>
            <div className="content-detail-related-grid">
              {related.map((item) => (
                <Link
                  className="content-related-card"
                  to={item.href}
                  key={item.slug}
                  aria-label={t("detail.viewItem", { title: item.title })}
                >
                  <ContentImage
                    src={item.image || item.thumbnail}
                    card={item.card}
                    thumbnail={item.thumbnail}
                    small={item.small}
                    alt=""
                  />
                  <div>
                    <span>{item.badge}</span>
                    <h3>{item.title}</h3>
                    <p>
                      {t("detail.viewInformation")} <FaArrowRight aria-hidden="true" />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <GalleryLightbox
        item={openPhoto}
        title={detail?.title}
        onClose={() => setOpenPhoto(null)}
      />
      <Footer />
    </>
  );
}
