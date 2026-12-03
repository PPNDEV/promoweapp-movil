import { Link } from "react-router-dom";
import { FaInfoCircle, FaMapMarkedAlt, FaRoute } from "react-icons/fa";
import Header from "../components/Header";
import Footer from "../components/Footer";
import ContentImage from "../components/ContentImage";
import { useContent } from "../context/useContent";
import { buildDetailHref } from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

const GROUPS = [
  { key: "comoLlegar", detailType: "comoLlegar" },
  { key: "destinos", detailType: "destinos" },
  { key: "paquetes", detailType: "paquetes" },
];

export default function InformacionTuristica() {
  const { t } = useLanguage();
  const content = useContent();
  const contact = content.siteSettings?.contact || {};
  const hasContent = GROUPS.some(({ key }) => content[key]?.length > 0);

  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner">
          <h1 className="page-banner-title">
            <FaInfoCircle className="inline-icon" aria-hidden="true" />
            {t("information.title")}
          </h1>
        </div>
        <main className="container info-page-content">
          {!hasContent && (
            <section className="info-section-card public-empty-state" role="status">
              <FaMapMarkedAlt aria-hidden="true" />
              <h2>{t("information.emptyTitle")}</h2>
              <p>{t("information.emptyMessage")}</p>
            </section>
          )}

          {GROUPS.map(({ key, detailType }) => {
            const items = Array.isArray(content[key]) ? content[key] : [];
            if (items.length === 0) return null;
            const rawSection = content.sections?.[key] || {};
            return (
              <section className="info-section-card" key={key}>
                <header className="info-section-header">
                  <h2><FaRoute className="inline-icon" aria-hidden="true" />{t(`modules.${key}.title`)}</h2>
                  {(rawSection.descripcion || rawSection.descripcionGeneral) && (
                    <p>{rawSection.descripcion || rawSection.descripcionGeneral}</p>
                  )}
                </header>
                <div className="info-grid">
                  {items.map((item) => (
                    <Link
                      className="content-card-link"
                      key={`${item.origin}-${item.id}`}
                      to={buildDetailHref(
                        detailType,
                        item,
                        item.title,
                        `${key}-${item.origin}`,
                      )}
                    >
                      <article className="info-card unified-tourism-card">
                        <ContentImage src={item.thumbnail || item.image} alt={item.title} />
                        <div className="info-card-body">
                          {(item.category || item.island) && (
                            <span className="badge badge-ocean">
                              {item.category || item.island}
                            </span>
                          )}
                          <h3>{item.title}</h3>
                          {item.description && <p>{item.description}</p>}
                          {(item.location || item.island) && (
                            <div className="info-meta">{item.location || item.island}</div>
                          )}
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}

          {Object.values(contact).some(Boolean) && (
            <section className="info-section-card contact-summary-card">
              <header className="info-section-header"><h2>{t("information.contact")}</h2></header>
              {contact.address && <p>{contact.address}</p>}
              {contact.phone && <p>{contact.phone}</p>}
              {contact.email && <p>{contact.email}</p>}
              {contact.schedule && <p>{contact.schedule}</p>}
            </section>
          )}
        </main>
      </div>
      <Footer />
    </>
  );
}
