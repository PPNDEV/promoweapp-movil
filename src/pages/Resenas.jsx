import { useEffect, useMemo, useState } from "react";
import {
  FaCheckCircle,
  FaCommentDots,
  FaMapMarkerAlt,
  FaStar,
} from "react-icons/fa";
import {
  collection,
  getDocs,
  query,
  where,
} from "firebase/firestore";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useContent } from "../context/useContent";
import { db } from "../services/firestore";
import { getApiUrl } from "../services/apiUrl";
import { useLanguage } from "../context/useLanguage";

const REVIEW_TYPES = ["isla", "establecimiento", "atractivo"];

function Stars({ value, interactive = false, onChange }) {
  const { t } = useLanguage();
  return (
    <span className={`review-stars ${interactive ? "is-interactive" : ""}`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        if (!interactive) {
          return (
            <FaStar
              key={star}
              className={active ? "is-active" : ""}
              aria-hidden="true"
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            className={active ? "is-active" : ""}
            onClick={() => onChange(star)}
            aria-label={t("reviews.stars", { count: star })}
          >
            <FaStar aria-hidden="true" />
          </button>
        );
      })}
    </span>
  );
}

function cleanText(value, maxLength) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function isValidCedula(value) {
  const cedula = String(value || "").replace(/\D/g, "");
  if (!/^\d{10}$/.test(cedula)) return false;

  const province = Number(cedula.slice(0, 2));
  const thirdDigit = Number(cedula[2]);
  if (province < 1 || province > 24 || thirdDigit > 5) return false;

  const coefficients = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  const total = coefficients.reduce((sum, coefficient, index) => {
    const product = Number(cedula[index]) * coefficient;
    return sum + (product >= 10 ? product - 9 : product);
  }, 0);
  const verifier = total % 10 === 0 ? 0 : 10 - (total % 10);

  return verifier === Number(cedula[9]);
}

export default function ResenasPage() {
  const { t } = useLanguage();
  const {
    gastronomia = [],
    hospedajes = [],
    actividades = [],
  } = useContent();
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reviewFilter, setReviewFilter] = useState("todos");
  const [form, setForm] = useState({
    nombre: "",
    cedula: "",
    tipoObjetivo: "isla",
    objetivoId: "",
    calificacion: 5,
    opinion: "",
  });

  const targets = useMemo(() => {
    const islands = [
      ...new Set(
        [
          ...(Array.isArray(gastronomia)
            ? gastronomia.map((item) => item.island || item.isla)
            : []),
          ...(Array.isArray(hospedajes)
            ? hospedajes.map((item) => item.island || item.isla)
            : []),
          ...(Array.isArray(actividades)
            ? actividades.map((item) => item.island || item.isla)
            : []),
        ]
          .filter(Boolean)
          .map((item) => cleanText(item, 80)),
      ),
    ].map((isla) => ({
      id: `isla-${isla.toLowerCase().replace(/\s+/g, "-")}`,
      nombre: isla,
      isla,
      tipoObjetivo: "isla",
    }));

    const safeGastronomia = Array.isArray(gastronomia) ? gastronomia : [];
    const safeHospedajes = Array.isArray(hospedajes) ? hospedajes : [];
    const safeActividades = Array.isArray(actividades) ? actividades : [];

    const establecimientos = [...safeGastronomia, ...safeHospedajes].map((item) => ({
      id: item.id,
      nombre: item.title || item.nombre,
      isla: item.island || item.isla || item.location || item.ubicacion || "",
      tipoObjetivo: "establecimiento",
    }));

    const atractivos = [...safeActividades].map((item) => ({
      id: item.id,
      nombre: item.title || item.nombre,
      isla: item.island || item.isla || "",
      tipoObjetivo: "atractivo",
    }));

    return [...islands, ...establecimientos, ...atractivos].filter(
      (item) => item.id && item.nombre,
    );
  }, [actividades, gastronomia, hospedajes]);

  const targetOptions = targets.filter(
    (target) => target.tipoObjetivo === form.tipoObjetivo,
  );
  const selectedTarget =
    targetOptions.find((target) => target.id === form.objetivoId) ||
    targetOptions[0];
  const filteredReviews =
    reviewFilter === "todos"
      ? reviews
      : reviews.filter((review) => review.tipoObjetivo === reviewFilter);

  const selectReviewType = (tipoObjetivo) => {
    const nextTarget = targets.find(
      (target) => target.tipoObjetivo === tipoObjetivo,
    );
    setStatus("");
    setForm((current) => ({
      ...current,
      tipoObjetivo,
      objetivoId: nextTarget?.id || "",
    }));
  };

  useEffect(() => {
    let mounted = true;

    async function loadReviews() {
      const q = query(
        collection(db, "resenas_turisticas"),
        where("estado", "==", "aprobada"),
      );
      const snapshot = await getDocs(q);
      const nextReviews = snapshot.docs
        .map((docSnap) => ({ id: docSnap.id, ...docSnap.data() }))
        .sort((a, b) => {
          const aDate = a.fecha?.toMillis?.() || 0;
          const bDate = b.fecha?.toMillis?.() || 0;
          return bDate - aDate;
        });

      if (mounted) {
        setReviews(nextReviews);
        setLoading(false);
      }
    }

    void loadReviews().catch(() => {
      if (mounted) {
        setReviews([]);
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  const updateForm = (key, value) => {
    setStatus("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submitReview = async (event) => {
    event.preventDefault();
    const nombre = cleanText(form.nombre, 80);
    const cedula = String(form.cedula || "").replace(/\D/g, "");
    const opinion = cleanText(form.opinion, 600);

    if (!nombre || !isValidCedula(cedula) || opinion.length < 10 || !selectedTarget) {
      setStatus(t("reviews.invalid"));
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(getApiUrl("/api/reviews", "submitReview", import.meta.env.VITE_REVIEWS_API_URL), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
        nombre,
        cedula,
        tipoObjetivo: form.tipoObjetivo,
        objetivoId: selectedTarget.id,
        objetivoNombre: cleanText(selectedTarget.nombre, 120),
        isla: cleanText(selectedTarget.isla, 80),
        calificacion: Number(form.calificacion),
        opinion,
        }),
      });
      if (!response.ok) throw new Error("review-request-failed");

      setForm((current) => ({
        ...current,
        nombre: "",
        cedula: "",
        calificacion: 5,
        opinion: "",
      }));
      setStatus(t("reviews.sent"));
    } catch {
      setStatus(t("reviews.error"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner">
          <h1 className="page-banner-title">
            <FaCommentDots className="inline-icon" aria-hidden="true" />
            {t("reviews.title")}
          </h1>
        </div>

        <main className="container reviews-page">
          <section className="reviews-form-card">
            <div className="reviews-form-copy">
              <span className="badge badge-ocean">{t("reviews.visitorOpinion")}</span>
              <h2>{t("reviews.share")}</h2>
              <p>{t("reviews.moderation")}</p>
            </div>

            <form className="reviews-form" onSubmit={submitReview}>
              <label>
                <span>{t("reviews.name")}</span>
                <input
                  value={form.nombre}
                  onChange={(event) => updateForm("nombre", event.target.value)}
                  placeholder={t("reviews.namePlaceholder")}
                  maxLength={80}
                />
              </label>

              <label>
                <span>{t("reviews.id")}</span>
                <input
                  value={form.cedula}
                  onChange={(event) =>
                    updateForm(
                      "cedula",
                      event.target.value.replace(/\D/g, "").slice(0, 10),
                    )
                  }
                  placeholder={t("reviews.idPlaceholder")}
                  inputMode="numeric"
                  maxLength={10}
                />
              </label>

              <div className="reviews-type-field">
                <span>{t("reviews.reviewBy")}</span>
                <div className="reviews-type-options">
                  {REVIEW_TYPES.map((value) => (
                    <button
                      key={value}
                      type="button"
                      className={form.tipoObjetivo === value ? "active" : ""}
                      onClick={() => selectReviewType(value)}
                    >
                      {t(`reviews.types.${value}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="reviews-form-row">
                <label className="reviews-target-field">
                  <span>{t(`reviews.types.${form.tipoObjetivo}`)}</span>
                  <select
                    value={selectedTarget?.id || ""}
                    onChange={(event) =>
                      updateForm("objetivoId", event.target.value)
                    }
                  >
                    {targetOptions.map((target) => (
                      <option key={`${target.tipoObjetivo}-${target.id}`} value={target.id}>
                        {target.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label>
                <span>{t("reviews.rating")}</span>
                <Stars
                  value={form.calificacion}
                  interactive
                  onChange={(value) => updateForm("calificacion", value)}
                />
              </label>

              <label>
                <span>{t("reviews.opinion")}</span>
                <textarea
                  value={form.opinion}
                  onChange={(event) => updateForm("opinion", event.target.value)}
                  placeholder={t("reviews.opinionPlaceholder")}
                  maxLength={600}
                  rows={5}
                />
              </label>

              {status && (
                <p className="reviews-form-status">
                  <FaCheckCircle className="inline-icon" aria-hidden="true" />
                  {status}
                </p>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? t("reviews.sending") : t("reviews.send")}
              </button>
            </form>
          </section>

          <section className="reviews-list-section">
            <div className="reviews-list-header">
              <div>
                <h2>{t("reviews.approved")}</h2>
                <span>{t("reviews.published", { count: filteredReviews.length })}</span>
              </div>
              <div className="reviews-list-filters" aria-label={t("reviews.filtersAria")}>
                <button
                  type="button"
                  className={reviewFilter === "todos" ? "active" : ""}
                  onClick={() => setReviewFilter("todos")}
                >
                  {t("common.allFemale")}
                </button>
                {REVIEW_TYPES.map((value) => (
                  <button
                    key={value}
                    type="button"
                    className={reviewFilter === value ? "active" : ""}
                    onClick={() => setReviewFilter(value)}
                  >
                    {t(`reviews.types.${value}`)}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="eventos-empty">{t("reviews.loading")}</div>
            ) : reviews.length === 0 ? (
              <div className="eventos-empty">
                {t("reviews.empty")}
              </div>
            ) : filteredReviews.length === 0 ? (
              <div className="eventos-empty">
                {t("reviews.emptyFilter")}
              </div>
            ) : (
              <div className="reviews-grid">
                {filteredReviews.map((review) => (
                  <article key={review.id} className="review-card">
                    <div className="review-card-top">
                      <Stars value={review.calificacion || 0} />
                      <span>{REVIEW_TYPES.includes(review.tipoObjetivo) ? t(`reviews.types.${review.tipoObjetivo}`) : t("reviews.fallback")}</span>
                    </div>
                    <h3>{review.objetivoNombre}</h3>
                    <p>{review.opinion}</p>
                    <div className="review-card-footer">
                      <strong>{review.nombre}</strong>
                      <span>
                        <FaMapMarkerAlt className="inline-icon" aria-hidden="true" />
                        {review.isla || "Santa Rosa"}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
      <Footer />
    </>
  );
}
