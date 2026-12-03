import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaCompass, FaSearch, FaSlidersH } from "react-icons/fa";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ContentImage from "../components/ContentImage";
import { useContent } from "../context/useContent";
import { buildDetailHref } from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

const DETAIL_TYPES = {
  hospedajes: "hospedaje",
  floraFauna: "flora-fauna",
  cooperativas: "transporte",
};

function normalized(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es");
}

export default function ExplorarPage() {
  const { locale, t } = useLanguage();
  const { allContent = [], loading } = useContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("q") || "";
  const type = searchParams.get("tipo") || "";
  const island = searchParams.get("isla") || "";

  const availableTypes = useMemo(
    () => [...new Set(allContent.map((item) => item.contentType))].filter(Boolean),
    [allContent],
  );
  const availableIslands = useMemo(
    () =>
      [...new Set(allContent.map((item) => item.island).filter(Boolean))].sort(
        (left, right) => left.localeCompare(right, locale),
      ),
    [allContent, locale],
  );
  const results = useMemo(() => {
    const needle = normalized(query.trim());
    return allContent.filter((item) => {
      if (type && item.contentType !== type) return false;
      if (island && item.island !== island) return false;
      if (!needle) return true;
      return normalized(
        [
          item.title,
          item.description,
          item.category,
          item.island,
          item.location,
        ].join(" "),
      ).includes(needle);
    });
  }, [allContent, island, query, type]);

  const update = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <Header />
      <main className="explore-page page-shell">
        <section className="explore-hero">
          <div className="container">
            <span className="activities-kicker">{t("explore.kicker")}</span>
            <h1>{t("explore.title")}</h1>
            <p>{t("explore.subtitle")}</p>
          </div>
        </section>

        <div className="container explore-layout">
          <aside className="explore-filters" aria-label={t("explore.filtersAria")}>
            <h2>
              <FaSlidersH aria-hidden="true" /> {t("common.filters")}
            </h2>
            <label>
              <span>{t("common.search")}</span>
              <div className="explore-search-input">
                <FaSearch aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => update("q", event.target.value)}
                  placeholder={t("explore.queryPlaceholder")}
                />
              </div>
            </label>
            <label>
              <span>{t("explore.type")}</span>
              <select value={type} onChange={(event) => update("tipo", event.target.value)}>
                <option value="">{t("common.all")}</option>
                {availableTypes.map((key) => (
                  <option key={key} value={key}>
                    {t(`modules.${key}.label`)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t("explore.island")}</span>
              <select value={island} onChange={(event) => update("isla", event.target.value)}>
                <option value="">{t("common.allFemale")}</option>
                {availableIslands.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
            {(query || type || island) && (
              <button type="button" className="btn btn-outline" onClick={() => setSearchParams({})}>
                {t("common.clearFilters")}
              </button>
            )}
          </aside>

          <section className="explore-results" aria-live="polite">
            <div className="explore-results-heading">
              <div>
                <span>{loading ? t("explore.loading") : t("explore.results", { count: results.length })}</span>
                <h2>{t("explore.published")}</h2>
              </div>
              <FaCompass aria-hidden="true" />
            </div>

            {!loading && results.length === 0 ? (
              <div className="public-empty-state">
                <ContentImage alt={t("explore.emptyAlt")} />
                <h3>{t("explore.emptyTitle")}</h3>
                <p>{t("explore.emptyMessage")}</p>
              </div>
            ) : (
              <div className="explore-grid">
                {results.map((item) => {
                  const detailType = DETAIL_TYPES[item.contentType] || item.contentType;
                  return (
                    <Link
                      className="explore-card"
                      key={`${item.contentType}-${item.origin}-${item.id}`}
                      to={buildDetailHref(
                        detailType,
                        item,
                        item.title,
                        `${item.contentType}-${item.origin}`,
                      )}
                    >
                      <ContentImage
                        src={item.image || item.thumbnail}
                        card={item.card}
                        thumbnail={item.thumbnail}
                        small={item.small}
                        alt={item.title}
                      />
                      <div className="explore-card-body">
                        <span>{t(`modules.${item.contentType}.label`)}</span>
                        <h3>{item.title}</h3>
                        {item.description && <p>{item.description}</p>}
                        {(item.island || item.location) && (
                          <small>{item.island || item.location}</small>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
