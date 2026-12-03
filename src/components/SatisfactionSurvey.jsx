import { useEffect, useRef, useState } from "react";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaIdCard,
  FaInfoCircle,
  FaPaperPlane,
  FaRedo,
  FaStar,
} from "react-icons/fa";
import { submitSurveyDirect } from "../services/satisfactionSurvey";
import { useLanguage } from "../context/useLanguage";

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

const CAPTCHA_SITE_KEY = import.meta.env.VITE_CAPTCHA_SITE_KEY || "";
const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";

function canUseTurnstileInThisHost() {
  if (typeof window === "undefined") return false;
  return !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

function normalizeCedula(value) {
  return value.trim().toUpperCase().replace(/[\s.-]/g, "");
}

function isValidCedula(cedula, visitorType) {
  if (visitorType === "nacional") {
    return /^\d{10}$/.test(cedula);
  }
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
            aria-label={t("survey.ratingAria", { count: star })}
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

  const icons = {
    success: FaCheckCircle,
    info: FaInfoCircle,
    error: FaExclamationCircle,
  };
  const Icon = icons[status.type] || FaExclamationCircle;
  return (
    <div className={`survey-status survey-status-${status.type}`} role="status">
      <Icon className="inline-icon" aria-hidden="true" />
      <span>{status.text}</span>
    </div>
  );
}

export default function SatisfactionSurvey() {
  const { t } = useLanguage();
  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState("form");
  const [status, setStatus] = useState(null);
  const [captchaToken, setCaptchaToken] = useState("");
  // Igual que en el pie: el desafío de Turnstile son ~2,4 MB, así que se pide
  // en cuanto alguien interactúa con la encuesta y no al renderizar la portada.
  const [captchaActive, setCaptchaActive] = useState(false);
  const captchaRef = useRef(null);
  const captchaWidgetRef = useRef(null);

  const isBusy = step === "sending";
  const isLocked = step !== "form";

  useEffect(() => {
    if (!CAPTCHA_SITE_KEY || !canUseTurnstileInThisHost() || !captchaActive) return undefined;

    let cancelled = false;
    const renderWidget = () => {
      if (cancelled || captchaWidgetRef.current !== null) return;
      if (!captchaRef.current || !window.turnstile) return;
      captchaWidgetRef.current = window.turnstile.render(captchaRef.current, {
        sitekey: CAPTCHA_SITE_KEY,
        callback: (token) => setCaptchaToken(token),
        "expired-callback": () => setCaptchaToken(""),
        "error-callback": () => setCaptchaToken(""),
      });
    };

    let script = document.querySelector(`script[src="${TURNSTILE_SRC}"]`);
    if (window.turnstile) {
      renderWidget();
    } else {
      if (!script) {
        script = document.createElement("script");
        script.src = TURNSTILE_SRC;
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", renderWidget);
    }

    return () => {
      cancelled = true;
      script?.removeEventListener("load", renderWidget);
      if (captchaWidgetRef.current !== null && window.turnstile) {
        window.turnstile.remove(captchaWidgetRef.current);
        captchaWidgetRef.current = null;
      }
    };
  }, [captchaActive]);

  const resetCaptcha = () => {
    setCaptchaToken("");
    if (captchaWidgetRef.current !== null && window.turnstile) {
      window.turnstile.reset(captchaWidgetRef.current);
    }
  };
  const cedulaLabel =
    form.visitor_type === "extranjero" ? t("survey.passport") : t("survey.id");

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
    setForm((current) => ({ ...current, [field]: value }));
    setStatus(null);
  };

  const getValidationMessage = () => {
    const missingRequired = !form.nombre.trim()
      || !form.cedula.trim()
      || !form.country.trim()
      || !form.province.trim()
      || (
      form.usability_rating < 1 ||
      form.design_rating < 1 ||
      form.information_rating < 1
      ) || !form.found_information;
    if (missingRequired) return t("survey.validationRequired");

    if (!isValidCedula(normalizeCedula(form.cedula), form.visitor_type)) {
      return errorMessages["invalid-cedula"];
    }

    const phone = form.phone.trim().replace(/[^\d+]/g, "");
    if (form.phone.trim() && !/^\+?\d{7,15}$/.test(phone)) {
      return t("survey.invalidPhone");
    }

    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return t("survey.invalidEmail");
    }

    if (CAPTCHA_SITE_KEY && !captchaToken) {
      return errorMessages["captcha-required"];
    }

    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (isBusy) return;

    const validationMessage = getValidationMessage();
    if (validationMessage) {
      setStatus({ type: "error", text: validationMessage });
      return;
    }

    setStep("sending");
    setStatus(null);

    try {
      await submitSurveyDirect({
        ...form,
        cedula: normalizeCedula(form.cedula),
        ...(captchaToken ? { captchaToken } : {}),
      });
      setStep("registered");
      setStatus({
        type: "success",
        text: t("survey.success"),
      });
    } catch (error) {
      const code = error?.data?.error || error?.message;
      setStep("form");
      resetCaptcha();
      if (error?.data?.state === "duplicada" || code === "duplicate-response") {
        setStatus({ type: "info", text: errorMessages["duplicate-response"] });
        return;
      }
      setStatus({
        type: "error",
        text: errorMessages[code] || t("survey.genericError"),
      });
    }
  };

  const resetForm = () => {
    setForm(initialForm);
    setStep("form");
    setStatus(null);
    resetCaptcha();
  };

  return (
    <section className="satisfaction-survey-section">
      <div className="container">
        <div className="section-header reveal">
          <h2 className="section-title">
            {t("survey.titleStart")} <span className="accent">{t("survey.titleAccent")}</span>
          </h2>
          <p className="section-subtitle">
            {t("survey.subtitle")}
          </p>
        </div>

        <div className="survey-panel reveal">
          <div className="survey-copy">
            <div className="survey-privacy">
              <FaIdCard className="inline-icon" aria-hidden="true" />
              <p>{t("survey.privacy")}</p>
            </div>
          </div>

          <form
            className="survey-form"
            onSubmit={handleSubmit}
            noValidate
            onFocusCapture={() => setCaptchaActive(true)}
            onPointerDownCapture={() => setCaptchaActive(true)}
          >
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
                    form.visitor_type === "extranjero"
                      ? t("survey.documentPlaceholder")
                      : "Ej. 0701234567"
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
                    className={
                      form.visitor_type === option ? "is-active" : ""
                    }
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
                  onChange={(event) =>
                    updateField("province", event.target.value)
                  }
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
                    className={
                      form.found_information === option ? "is-active" : ""
                    }
                    onClick={() =>
                      updateField("found_information", option)
                    }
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

            {CAPTCHA_SITE_KEY ? (
              <div ref={captchaRef} className="survey-captcha" />
            ) : null}

            <StatusMessage status={status} />

            <div className="survey-actions">
              {step !== "registered" ? (
                <button type="submit" className="btn btn-gold" disabled={isBusy}>
                  <FaPaperPlane className="inline-icon" aria-hidden="true" />
                  {step === "sending" ? t("survey.sending") : t("survey.submit")}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={resetForm}
                >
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
