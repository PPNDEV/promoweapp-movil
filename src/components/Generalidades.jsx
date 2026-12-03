import { createElement } from "react";
import {
  FaClock,
  FaDollarSign,
  FaFlag,
  FaLanguage,
  FaMap,
  FaMountain,
  FaThermometerHalf,
  FaUsers,
} from "react-icons/fa";
import { useContent } from "../context/useContent";
import { useLanguage } from "../context/useLanguage";

const FIELD_CONFIG = {
  altitude: { icon: FaMountain }, population: { icon: FaUsers }, province: { icon: FaMap },
  currency: { icon: FaDollarSign }, temperature: { icon: FaThermometerHalf }, timeZone: { icon: FaClock },
  language: { icon: FaLanguage }, country: { icon: FaFlag },
};

export default function Generalidades() {
  const { t } = useLanguage();
  const { siteSettings } = useContent();
  const place = siteSettings?.place || {};
  const cards = Object.entries(FIELD_CONFIG).flatMap(([key, config]) => {
    const source = place[key];
    if (source === undefined || source === null || source === "") return [];
    const descriptor = source && typeof source === "object" ? source : {};
    const value = descriptor.value ?? source;
    if (value === "") return [];
    return [{ ...config, label: descriptor.label || t(`home.placeFields.${key}`), value }];
  });

  if (cards.length === 0 && !place.description) return null;

  return (
    <section className="generalidades-banner">
      <div className="container">
        <div className="section-header reveal">
          <h2 className="section-title section-title-light">{t("home.destinationInfoTitle")}</h2>
          {place.description && (
            <p className="section-subtitle section-subtitle-muted">
              {place.description}
            </p>
          )}
        </div>
        {cards.length > 0 && (
          <div className="generalidades-grid">
            {cards.map((card) => (
              <div key={card.label} className="general-card reveal">
                <div className="general-icon">
                  {createElement(card.icon, { "aria-hidden": true })}
                </div>
                <div className="general-value">{String(card.value)}</div>
                <div className="general-label">{card.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
