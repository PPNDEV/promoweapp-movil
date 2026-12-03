import { Link } from "react-router-dom";
import { FaArrowRight, FaCompass } from "react-icons/fa";
import { useContent } from "../context/useContent";
import ContentImage from "./ContentImage";
import { buildDetailHref } from "../utils/contentDetails";
import { useLanguage } from "../context/useLanguage";

export default function QueHacer() {
  const { t } = useLanguage();
  const { actividades = [], sections, siteSettings } = useContent();
  const visible = actividades.slice(0, 4);
  const editorial = sections?.actividades || {};
  const place = siteSettings?.place || {};

  if (visible.length === 0 && !editorial.descripcion) return null;

  return (
    <section id="que-hacer" className="activities-section activities-teaser">
      <div className="container">
        <div className="activities-teaser-header reveal">
          <div>
            {place.eyebrow && (
              <span className="activities-kicker">{place.eyebrow}</span>
            )}
            <h2 className="section-title">{place.activitiesTitle || t("home.activitiesTitle")}</h2>
            {place.activitiesSubtitle && (
              <p className="section-subtitle">{place.activitiesSubtitle}</p>
            )}
          </div>
          <Link className="btn btn-outline" to="/actividades">
            {t("home.exploreActivities")}
            <FaArrowRight className="inline-icon" aria-hidden="true" />
          </Link>
        </div>

        {editorial.descripcion && (
          <p className="activities-teaser-intro reveal">{editorial.descripcion}</p>
        )}

        {visible.length > 0 && (
          <div className="activities-grid activities-grid-teaser">
            {visible.map((activity, index) => (
              <Link
                className="content-card-link"
                key={`${activity.origin}-${activity.id}`}
                to={buildDetailHref(
                  "actividades",
                  activity,
                  activity.title,
                  `actividades-${activity.origin}`,
                )}
              >
                <article className="activity-card reveal">
                  <div className="activity-card-media">
                    <ContentImage
                      src={activity.image || activity.thumbnail}
                      card={activity.card}
                      thumbnail={activity.thumbnail}
                      small={activity.small}
                      alt={activity.title}
                    />
                  </div>
                  <div className="activity-card-body">
                    <div className="activity-card-meta">
                      {(activity.island || activity.category) && (
                        <span className="badge badge-ocean">
                          {activity.island || activity.category}
                        </span>
                      )}
                      <span className="activity-card-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </div>
                    <h3>
                      <FaCompass className="inline-icon" aria-hidden="true" />
                      {activity.title}
                    </h3>
                    {activity.description && <p>{activity.description}</p>}
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
