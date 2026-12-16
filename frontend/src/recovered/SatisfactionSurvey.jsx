// Recuperado de la encuesta completa publicada en Firebase el 15 de diciembre de 2026.
import React from "../vendor/react.js";
import {
  it as FaStar,
  Z as FaRedo,
  G as FaPaperPlane,
  P as FaInfoCircle,
  j as FaIdCard,
  x as FaExclamationCircle,
  f as FaCheckCircle,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useLanguage } from "./App.jsx";
import { emulatorFunctionUrl } from "../config/firebase.js";
import { rememberSurveyResponse, surveySectionId } from "../lib/visitorPreferences.js";
const { useState, useRef } = React;
const SURVEY_API_URL = emulatorFunctionUrl("submitSurvey") || "/api/survey";
const SESSION_KEY = "visitSantaRosaSurveySession";
function getSurveySessionId() {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const nextId = window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.sessionStorage.setItem(SESSION_KEY, nextId);
    return nextId;
  } catch {
    return "";
  }
}
async function postSurvey(payload) {
  const response = await fetch(SURVEY_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data?.error || "request-failed");
    error.status = response.status;
    error.data = data;
    throw error;
  }
  return data;
}
function submitSurveyDirect(formData) {
  return postSurvey({
    action: "submit_full",
    session_id: getSurveySessionId(),
    ...formData,
  });
}
const initialForm = {
  nombre: "",
  cedula: "",
  visitor_type: "nacional",
  country: "",
  province: "",
  usability_rating: 0,
  design_rating: 0,
  information_rating: 0,
  found_information: "",
  comment: "",
  phone: "",
  email: "",
};
const visitorTypes = ["nacional", "extranjero"];
const foundOptions = ["si", "parcialmente", "no"];
function normalizeCedula(value) {
  return value
    .trim()
    .toUpperCase()
    .replace(/[\s.-]/g, "");
}
function isValidCedula(cedula, visitorType) {
  if (visitorType === "nacional") return /^\d{10}$/.test(cedula);
  return /^[A-Z0-9]{5,20}$/.test(cedula);
}
function RatingInput({ label, value, onChange, disabled }) {
  const { t } = useLanguage();
  return (
    <div className="survey-rating-field">
      <span>{label}</span>
      <div className="survey-stars" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={star <= value ? "is-active" : ""}
            onClick={() => onChange(star)}
            aria-label={t("survey.ratingAria", {
              count: star,
            })}
            aria-checked={star === value}
            role="radio"
            disabled={disabled}
          >
            <FaStar aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}
function StatusMessage({ status }) {
  if (!status?.text) return null;
  const Icon =
    {
      success: FaCheckCircle,
      info: FaInfoCircle,
      error: FaExclamationCircle,
    }[status.type] || FaExclamationCircle;
  return (
    <div className={`survey-status survey-status-${status.type}`} role="status">
      <Icon className="inline-icon" aria-hidden="true" />
      <span>{status.text}</span>
    </div>
  );
}
export default function SatisfactionSurvey({ requested = false }) {
  const { t } = useLanguage();
  const title = useRef(null);
  React.useEffect(() => {
    if (!requested) return;
    const heading = title.current;
    const align = () => heading.scrollIntoView({ block: "start", behavior: "instant" });
    heading.focus({ preventScroll: true });
    align();

    // Sections above the survey replace their placeholders as they finish loading.
    // Keep the title in view only until the visitor starts interacting.
    const main = heading.closest("main");
    if (!main || !window.ResizeObserver) return;
    const observer = new ResizeObserver(align);
    const controller = new AbortController();
    const release = () => {
      observer.disconnect();
      controller.abort();
    };
    observer.observe(main);
    const options = { signal: controller.signal, passive: true };
    heading.addEventListener("blur", release, options);
    for (const event of ["wheel", "pointerdown", "touchstart", "keydown"]) {
      window.addEventListener(event, release, options);
    }
    return release;
  }, [requested]);
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState("form");
  const [status, setStatus] = useState(null);
  const sending = useRef(false);
  const isBusy = step === "sending";
  const isLocked = step !== "form";
  const cedulaLabel = form.visitor_type === "extranjero" ? t("survey.passport") : t("survey.id");
  const errorMessages = {
    "invalid-survey": t("survey.validationRequired"),
    "invalid-cedula": t("survey.invalidId"),
    "invalid-contact": t("survey.invalidPhone"),
    "duplicate-response": t("survey.duplicate"),
    "captcha-required": t("survey.captchaRequired"),
    "captcha-failed": t("survey.captchaFailed"),
    "rate-limited": t("survey.rateLimited"),
    internal: t("survey.genericError"),
  };
  const updateField = (field, value) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    setStatus(null);
  };
  const getValidationMessage = () => {
    if (
      !form.nombre.trim() ||
      !form.cedula.trim() ||
      !form.country.trim() ||
      !form.province.trim() ||
      form.usability_rating < 1 ||
      form.design_rating < 1 ||
      form.information_rating < 1 ||
      !form.found_information
    )
      return t("survey.validationRequired");
    if (!isValidCedula(normalizeCedula(form.cedula), form.visitor_type))
      return errorMessages["invalid-cedula"];
    const phone = form.phone.trim().replace(/[^\d+]/g, "");
    if (form.phone.trim() && !/^\+?\d{7,15}$/.test(phone)) return t("survey.invalidPhone");
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) return t("survey.invalidEmail");
    return null;
  };
  const handleSubmit = async (event) => {
    event.preventDefault();
    if (sending.current || isLocked) return;
    const validationMessage = getValidationMessage();
    if (validationMessage) {
      setStatus({
        type: "error",
        text: validationMessage,
      });
      return;
    }
    sending.current = true;
    setStep("sending");
    setStatus(null);
    try {
      const captchaModule = new URL("/survey-captcha.js", window.location.origin).href;
      const captchaToken = await import(/* @vite-ignore */ captchaModule)
        .then(({ getSurveyCaptchaToken }) => getSurveyCaptchaToken())
        .catch(() => {
          throw new Error("captcha-failed");
        });
      await submitSurveyDirect({
        ...form,
        cedula: normalizeCedula(form.cedula),
        captchaToken,
      });
      rememberSurveyResponse();
      setStep("registered");
      setStatus({
        type: "success",
        text: t("survey.success"),
      });
    } catch (error) {
      const code = error?.data?.error || error?.message;
      setStep("form");
      if (error?.data?.state === "duplicada" || code === "duplicate-response") {
        rememberSurveyResponse();
        setStatus({
          type: "info",
          text: errorMessages["duplicate-response"],
        });
        return;
      }
      setStatus({
        type: "error",
        text: errorMessages[code] || t("survey.genericError"),
      });
    } finally {
      sending.current = false;
    }
  };
  const resetForm = () => {
    setForm(initialForm);
    setStep("form");
    setStatus(null);
  };
  return (
    <section id={surveySectionId} className="satisfaction-survey-section" aria-labelledby="visitor-survey-title">
      <div className="container">
        <div className="section-header reveal">
          <h2 id="visitor-survey-title" className="section-title" ref={title} tabIndex={-1}>
            {t("survey.titleStart")} <span className="accent">{t("survey.titleAccent")}</span>
          </h2>
          <p className="section-subtitle">{t("survey.subtitle")}</p>
        </div>
        <div className="survey-panel reveal">
          <div className="survey-copy">
            <div className="survey-privacy">
              <FaIdCard className="inline-icon" aria-hidden="true" />
              <p>{t("survey.privacy")}</p>
            </div>
          </div>
          <form className="survey-form" onSubmit={handleSubmit} noValidate={true}>
            <div className="survey-form-grid">
              <label>
                <span>{t("survey.fullName")}</span>
                <input
                  type="text"
                  value={form.nombre}
                  onChange={(event) => updateField("nombre", event.target.value)}
                  placeholder={t("survey.namePlaceholder")}
                  disabled={isLocked}
                />
              </label>
              <label>
                <span>{cedulaLabel}</span>
                <input
                  type="text"
                  value={form.cedula}
                  onChange={(event) => updateField("cedula", event.target.value)}
                  placeholder={
                    form.visitor_type === "extranjero" ? t("survey.documentPlaceholder") : "Ej. 0701234567"
                  }
                  disabled={isLocked}
                />
              </label>
            </div>
            <div className="survey-choice-group">
              <span>{t("survey.visitorType")}</span>
              <div className="survey-segmented">
                {visitorTypes.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={form.visitor_type === option ? "is-active" : ""}
                    onClick={() => updateField("visitor_type", option)}
                    disabled={isLocked}
                  >
                    {t(`survey.${option === "nacional" ? "national" : "foreign"}`)}
                  </button>
                ))}
              </div>
            </div>
            <div className="survey-form-grid">
              <label>
                <span>{t("survey.country")}</span>
                <input
                  type="text"
                  value={form.country}
                  onChange={(event) => updateField("country", event.target.value)}
                  placeholder={t("survey.countryPlaceholder")}
                  disabled={isLocked}
                />
              </label>
              <label>
                <span>{t("survey.province")}</span>
                <input
                  type="text"
                  value={form.province}
                  onChange={(event) => updateField("province", event.target.value)}
                  placeholder={t("survey.provincePlaceholder")}
                  disabled={isLocked}
                />
              </label>
            </div>
            <div className="survey-ratings">
              <RatingInput
                label={t("survey.usability")}
                value={form.usability_rating}
                onChange={(value) => updateField("usability_rating", value)}
                disabled={isLocked}
              />
              <RatingInput
                label={t("survey.design")}
                value={form.design_rating}
                onChange={(value) => updateField("design_rating", value)}
                disabled={isLocked}
              />
              <RatingInput
                label={t("survey.information")}
                value={form.information_rating}
                onChange={(value) => updateField("information_rating", value)}
                disabled={isLocked}
              />
            </div>
            <div className="survey-choice-group">
              <span>{t("survey.found")}</span>
              <div className="survey-segmented">
                {foundOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={form.found_information === option ? "is-active" : ""}
                    onClick={() => updateField("found_information", option)}
                    disabled={isLocked}
                  >
                    {t(`survey.${option === "si" ? "yes" : option === "no" ? "no" : "partially"}`)}
                  </button>
                ))}
              </div>
            </div>
            <label>
              <span>{t("survey.comment")}</span>
              <textarea
                value={form.comment}
                onChange={(event) => updateField("comment", event.target.value)}
                placeholder={t("survey.commentPlaceholder")}
                rows="3"
                disabled={isLocked}
              />
            </label>
            <div className="survey-form-grid">
              <label>
                <span>{t("survey.phone")}</span>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(event) => updateField("phone", event.target.value)}
                  placeholder="+593999999999"
                  disabled={isLocked}
                />
              </label>
              <label>
                <span>{t("survey.email")}</span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  placeholder="nombre@correo.com"
                  disabled={isLocked}
                />
              </label>
            </div>
            <StatusMessage status={status} />
            <div className="survey-actions">
              {step !== "registered" ? (
                <button type="submit" className="btn btn-gold" disabled={isBusy}>
                  <FaPaperPlane className="inline-icon" aria-hidden="true" />
                  {step === "sending" ? t("survey.sending") : t("survey.submit")}
                </button>
              ) : (
                <button type="button" className="btn btn-outline" onClick={resetForm}>
                  <FaRedo className="inline-icon" aria-hidden="true" />
                  {t("survey.newSurvey")}
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
