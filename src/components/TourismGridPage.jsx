import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FaSearch } from "react-icons/fa";
import Header from "./Header";
import Footer from "./Footer";
import ContentImage from "./ContentImage";
import { useContent } from "../context/useContent";
import { buildDetailHref } from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

function searchableText(item) {
  return [
    item.title,
    item.description,
    item.category,
    item.island,
    item.location,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("es");
}

export default function TourismGridPage({
  moduleKey,
  detailType,
  title,
  subtitle,
  icon: Icon,
  showImages = true,
}) {
  const { t } = useLanguage();
  const localizedTitle = t(`modules.${moduleKey}.title`);
  const localizedSubtitle = t(`modules.${moduleKey}.subtitle`);
  const pageTitle = localizedTitle.startsWith("modules.") ? title : localizedTitle;
  const pageSubtitle = localizedSubtitle.startsWith("modules.") ? subtitle : localizedSubtitle;
  const content = useContent();
  const items = useMemo(
    () => (Array.isArray(content[moduleKey]) ? content[moduleKey] : []),
    [content, moduleKey],
  );
  const section = content.sections?.[moduleKey] || {};
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("es");
  const visibleItems = useMemo(
    () =>
      normalizedQuery
        ? items.filter((item) => searchableText(item).includes(normalizedQuery))
        : items,
    [items, normalizedQuery],
  );
  const editorialIntro =
    section.descripcionGeneral || section.descripcion || section.introduccion || "";

  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner">
          <h1 className="page-banner-title">
            {Icon && <Icon className="inline-icon" aria-hidden="true" />}
            {pageTitle}
          </h1>
        </div>

        <main className="container info-page-content">
          <section className="info-section-card tourism-module-page">
            <header className="info-section-header">
              <h2>{pageTitle}</h2>
              {pageSubtitle && <p>{pageSubtitle}</p>}
            </header>
            {editorialIntro && <p className="info-lead">{editorialIntro}</p>}

            {items.length > 0 && (
              <label className="module-search-field">
                <FaSearch aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`${t("common.search")} · ${pageTitle}`}
                  aria-label={`${t("common.search")} · ${pageTitle}`}
                />
              </label>
            )}

            {visibleItems.length > 0 ? (
              <div className={`info-grid${showImages ? "" : " tourism-grid--text-only"}`}>
                {visibleItems.map((item) => (
                  <Link
                    className="content-card-link"
                    key={`${item.origin}-${item.id}`}
                    to={buildDetailHref(
                      detailType,
                      item,
                      item.title,
                      `${moduleKey}-${item.origin}`,
                    )}
                    aria-label={t("detail.viewItem", { title: item.title })}
                  >
                    <article className="info-card unified-tourism-card">
                      {showImages && (
                        <ContentImage
                          src={item.image || item.thumbnail}
                          card={item.card}
                          thumbnail={item.thumbnail}
                          small={item.small}
                          alt={item.title}
                        />
                      )}
                      <div className="info-card-body">
                        {(item.category || item.island) && (
                          <span className="badge badge-ocean">
                            {item.category || item.island}
                          </span>
                        )}
                        <h3>{item.title}</h3>
                        {item.description && <p>{item.description}</p>}
                        {(item.island || item.location) && (
                          <div className="info-meta">
                            {item.island || item.location}
                          </div>
                        )}
                        {item.contactText && (
                          <div className="info-meta">{item.contactText}</div>
                        )}
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="public-empty-state" role="status">
                <ContentImage alt={t("common.noContent")} />
                <h3>
                  {items.length === 0
                    ? t("common.firebaseEmptyTitle")
                    : t("common.noSearchResults")}
                </h3>
                <p>
                  {items.length === 0
                    ? t("common.firebaseEmptyMessage")
                    : t("common.tryAnotherSearch")}
                </p>
              </div>
            )}
          </section>
        </main>
      </div>
      <Footer />
    </>
  );
}
