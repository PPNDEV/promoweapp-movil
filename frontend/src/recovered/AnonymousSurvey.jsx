import React from "../vendor/react.js";
import { G as SendIcon, it as StarIcon, j as PrivacyIcon } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { functionEndpoint, useLanguage } from "./App.jsx";
import { useFirebaseEmulators } from "../config/firebase.js";
import { visitorInstallationId } from "../lib/visitorPreferences.js";
import "../styles/public-utilities.css";
const endpoint = functionEndpoint("/api/survey", "submitSurvey");
const ratingQuestions = ["usability", "design", "information"];
const stars = [1, 2, 3, 4, 5];
const foundOptions = ["si", "parcialmente", "no"];
let recaptchaReady;
function recaptchaToken(siteKey) {
  if (!siteKey) return Promise.reject(Error("captcha-not-configured"));
  if (!recaptchaReady) recaptchaReady = new Promise((resolve, reject) => {
    if (window.grecaptcha?.execute) { window.grecaptcha.ready(resolve); return; }
    const script = document.createElement("script"); script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`; script.async = true;
    const timeout = setTimeout(() => { recaptchaReady = undefined; script.remove(); reject(Error("captcha-load-failed")); }, 15000);
    script.onload = () => window.grecaptcha?.ready(() => { clearTimeout(timeout); resolve(); }); script.onerror = () => { clearTimeout(timeout); recaptchaReady = undefined; script.remove(); reject(Error("captcha-load-failed")); };
    document.head.appendChild(script);
  });
  return recaptchaReady.then(() => window.grecaptcha.execute(siteKey, { action: "survey_submit" }));
}
const copy = {
  es: { intro: "No pedimos nombre, identificación ni datos de contacto. Se admite una respuesta por encuesta en esta instalación del navegador.", questions: ["¿Qué tan fácil fue usar la página?", "¿Cómo valoras el diseño?", "¿Qué tan útil fue la información?", "¿Encontraste la información que buscabas?"], scale: "1: muy poco · 5: mucho", options: ["Sí", "Parcialmente", "No"], send: "Enviar mi opinión", sending: "Confirmando respuesta…", success: "Gracias. Tu respuesta anónima quedó registrada.", duplicate: "Ya recibimos una respuesta a esta encuesta desde esta instalación.", error: "No se pudo confirmar la respuesta. Tus selecciones se conservan. Comprueba la conexión y vuelve a intentar.", config: "Esta encuesta está pendiente de configuración de la verificación antiabuso. No se enviarán respuestas hasta que esté disponible.", test: "Entorno local de ensayo: usar verificación de prueba", privacy: "La verificación reCAPTCHA se solicita al enviar. El servidor conserva una referencia protegida para evitar respuestas duplicadas." },
  en: { intro: "No name, identification or contact details are requested. One response per survey is allowed for this browser installation.", questions: ["How easy was the website to use?", "How would you rate the design?", "How useful was the information?", "Did you find the information you needed?"], scale: "1: very little · 5: very much", options: ["Yes", "Partly", "No"], send: "Send my feedback", sending: "Confirming response…", success: "Thank you. Your anonymous response was recorded.", duplicate: "We already received a response to this survey from this installation.", error: "Your response could not be confirmed. Your choices are preserved. Check your connection and try again.", config: "Anti-abuse verification has not been configured yet. Responses cannot be sent until it is available.", test: "Local test environment: use test verification", privacy: "reCAPTCHA verification is requested on submission. The server keeps a protected reference to prevent duplicate responses." },
  pt: { intro: "Não pedimos nome, identificação ou contato. Uma resposta por pesquisa é permitida nesta instalação do navegador.", questions: ["Foi fácil usar a página?", "Como você avalia o design?", "As informações foram úteis?", "Você encontrou a informação que procurava?"], scale: "1: muito pouco · 5: muito", options: ["Sim", "Parcialmente", "Não"], send: "Enviar minha opinião", sending: "Confirmando resposta…", success: "Obrigado. Sua resposta anônima foi registrada.", duplicate: "Já recebemos uma resposta a esta pesquisa desta instalação.", error: "Não foi possível confirmar a resposta. Suas escolhas foram preservadas. Verifique a conexão e tente novamente.", config: "A verificação contra abuso ainda não foi configurada. As respostas não serão enviadas até que esteja disponível.", test: "Ambiente local de teste: usar verificação de teste", privacy: "A verificação reCAPTCHA é solicitada no envio. O servidor mantém uma referência protegida para evitar respostas duplicadas." },
};
export default function AnonymousSurvey({ standalone = false }) {
  const { language, t } = useLanguage(), text = copy[language] || copy.es;
  const [answers, setAnswers] = React.useState({ usability: 0, design: 0, information: 0, foundInformation: "" });
  const [status, setStatus] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [test, setTest] = React.useState(false);
  const done = status === "success" || status === "duplicate";
  const Heading = standalone ? "h1" : "h2";
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
  const statusTone = status === "duplicate" ? "info" : status;
  const choose = (key, value) => setAnswers(old => ({ ...old, [key]: value }));
  const submit = async event => {
    event.preventDefault(); if (busy || done) return; setBusy(true); setStatus("");
    try {
      if (navigator.onLine === false) throw Error("offline");
      const captchaToken = useFirebaseEmulators && test ? "emulator-only-pass" : await recaptchaToken(siteKey);
      const result = await fetch(endpoint, { method: "POST", signal: AbortSignal.timeout(20000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit_anonymous", surveyId: "satisfaccion-v1", installationId: visitorInstallationId(), answers, captchaToken, locale: language }) });
      const receipt = await result.json();
      if (result.status === 409) { setStatus("duplicate"); return; }
      if (!result.ok || !receipt.ok || !receipt.responseId) throw Error("unconfirmed");
      setStatus("success");
    } catch { setStatus("error"); } finally { setBusy(false); }
  };
  return (
    <section id="encuesta" className="section satisfaction-survey-section anonymous-survey" aria-labelledby="anonymous-survey-title">
      <div className="container">
        <header className="section-header">
          <Heading id="anonymous-survey-title" className="section-title">
            {t("survey.titleStart")} <span className="accent">{t("survey.titleAccent")}</span>
          </Heading>
          <p className="section-subtitle">{t("survey.subtitle")}</p>
        </header>
        <div className="survey-panel">
          <div className="survey-copy">
            <div className="survey-privacy">
              <PrivacyIcon className="inline-icon" aria-hidden="true" />
              <div>
                <p>{text.intro}</p>
                <p className="anonymous-survey-privacy-note">{text.privacy}</p>
              </div>
            </div>
          </div>
          <form className="survey-form" onSubmit={submit}>
            <p id="anonymous-rating-scale" className="anonymous-survey-scale">{text.scale}</p>
            <div className="survey-ratings">
              {ratingQuestions.map((key, index) => (
                <div key={key} className="survey-rating-field">
                  <fieldset disabled={busy || done} aria-describedby="anonymous-rating-scale">
                    <legend>{text.questions[index]}</legend>
                    <div className="survey-stars">
                      {stars.map(value => (
                        <label key={value} className={value <= answers[key] ? "is-active" : undefined}>
                          <input type="radio" required name={key} value={value} checked={answers[key] === value}
                            aria-label={t("survey.ratingAria", { count: value })} onChange={() => choose(key, value)} />
                          <StarIcon aria-hidden="true" />
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
              ))}
            </div>
            <fieldset className="survey-choice-group" disabled={busy || done}>
              <legend>{text.questions[3]}</legend>
              <div className="survey-segmented">
                {foundOptions.map((value, index) => (
                  <label key={value}>
                    <input type="radio" required name="foundInformation" value={value}
                      checked={answers.foundInformation === value} onChange={() => choose("foundInformation", value)} />
                    {text.options[index]}
                  </label>
                ))}
              </div>
            </fieldset>
            {useFirebaseEmulators && (
              <label className="utility-consent">
                <input type="checkbox" checked={test} disabled={busy || done} onChange={event => setTest(event.target.checked)} />
                {text.test}
              </label>
            )}
            {!siteKey && !useFirebaseEmulators && <p className="utility-notice">{text.config}</p>}
            <div role="status" className={status ? `survey-status survey-status-${statusTone}` : undefined}>
              {status && text[status]}
            </div>
            <div className="survey-actions">
              <button type="submit" className="btn btn-gold" disabled={busy || done || (!siteKey && !(useFirebaseEmulators && test))}>
                <SendIcon className="inline-icon" aria-hidden="true" />
                {busy ? text.sending : text.send}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
