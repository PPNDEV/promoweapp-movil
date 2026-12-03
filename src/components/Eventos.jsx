import { Link } from "react-router-dom";
import { FaArrowRight, FaLandmark } from "react-icons/fa";
import { useContent } from "../context/useContent";
import ContentImage from "./ContentImage";
import { buildDetailHref } from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

export default function Eventos() {
  const { t } = useLanguage();
  const { eventos = [], sections } = useContent();
  const visible = eventos.slice(0, 3);
  if (visible.length === 0) return null;

  return (
    <section className="section-gray">
      <div className="container">
        <div className="section-header reveal">
          <h2 className="section-title">{t("home.eventsTitle")}</h2>
          {sections?.eventos?.descripcionGeneral && (
            <p className="section-subtitle">
              {sections.eventos.descripcionGeneral}
            </p>
          )}
        </div>

        <div className="eventos-grid">
          {visible.map((item) => (
            <Link
              key={`${item.origin}-${item.id}`}
              className="evento-card reveal"
              to={buildDetailHref(
                "eventos",
                item,
                item.title,
                `eventos-${item.origin}`,
              )}
            >
              <ContentImage
                src={item.image || item.thumbnail}
                card={item.card}
                thumbnail={item.thumbnail}
                small={item.small}
                alt={item.title}
              />
              <div className="evento-body">
                {(item.category || item.island) && (
                  <div className="evento-chip">{item.category || item.island}</div>
                )}
                <h3>{item.title}</h3>
                {item.description && <p>{item.description}</p>}
                <span className="evento-card-cta">
                  {t("home.eventInfo")} <FaArrowRight aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="cta-center">
          <Link to="/eventos" className="btn btn-primary">
            <FaLandmark className="inline-icon" aria-hidden="true" />
            {t("common.viewAll")}
          </Link>
        </div>
      </div>
    </section>
  );
}
