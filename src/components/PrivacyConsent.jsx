import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { recordVisit } from "../services/visitCounter";
import { useLanguage } from "../context/useLanguage";
import {
  CONSENT_KEY as KEY,
  loadAnalytics,
  loadAnalyticsIfConsented,
} from "../services/analyticsConsent";

export default function PrivacyConsent() {
  const { t } = useLanguage();
  const location = useLocation();
  const [decision, setDecision] = useState(() => localStorage.getItem(KEY));

  // Visitantes que ya aceptaron en una sesión anterior: se cargan las métricas
  // en tiempo ocioso, sin volver a mostrar el banner.
  useEffect(() => {
    loadAnalyticsIfConsented();
  }, []);

  useEffect(() => {
    if (decision) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [decision]);

  if (decision) return null;

  const choose = (value) => {
    localStorage.setItem(KEY, value);
    setDecision(value);
    if (value === "accepted") {
      // Recién aceptado: se cargan las métricas ahora, sin esperar otra visita.
      void loadAnalytics();
      if (import.meta.env.VITE_DISABLE_VISIT_TRACKING !== "true") {
        void recordVisit(location.pathname);
      }
    }
  };

  return (
    <div className="privacy-consent-backdrop">
      <section
        className="privacy-consent"
        role="dialog"
        aria-modal="true"
        aria-labelledby="privacy-consent-title"
      >
        <span className="privacy-consent-eyebrow">{t("privacy.eyebrow")}</span>
        <h2 id="privacy-consent-title">{t("privacy.title")}</h2>
        <p>{t("privacy.description")}</p>
        <div className="privacy-consent-actions">
          <button className="btn btn-primary" type="button" onClick={() => choose("accepted")}>
            {t("privacy.accept")}
          </button>
          <button className="btn btn-outline" type="button" onClick={() => choose("declined")}>
            {t("privacy.necessary")}
          </button>
        </div>
      </section>
    </div>
  );
}
