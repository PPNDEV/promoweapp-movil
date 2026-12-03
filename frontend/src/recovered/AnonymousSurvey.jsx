import React from "../vendor/react.js";
import { functionEndpoint, useLanguage } from "./App.jsx";
import { useFirebaseEmulators } from "../config/firebase.js";
import { visitorInstallationId } from "../lib/visitorPreferences.js";
import "../styles/public-utilities.css";
const endpoint = functionEndpoint("/api/survey", "submitSurvey");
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
  es: { title: "Ayúdanos a mejorar", intro: "Cuatro preguntas sobre tu experiencia. No pedimos nombre, identificación ni datos de contacto. Se admite una respuesta por encuesta en esta instalación del navegador.", questions: ["¿Qué tan fácil fue usar la página?", "¿Cómo valoras el diseño?", "¿Qué tan útil fue la información?", "¿Encontraste la información que buscabas?"], scale: "1: muy poco · 5: mucho", options: ["Sí", "Parcialmente", "No"], send: "Enviar mi opinión", sending: "Confirmando respuesta…", success: "Gracias. Tu respuesta anónima quedó registrada.", duplicate: "Ya recibimos una respuesta a esta encuesta desde esta instalación.", error: "No se pudo confirmar la respuesta. Tus selecciones se conservan; comprueba la conexión y vuelve a intentar.", config: "Esta encuesta está pendiente de configuración de la verificación antiabuso. No se enviarán respuestas hasta que esté disponible.", test: "Entorno local de ensayo: usar verificación de prueba", privacy: "La verificación reCAPTCHA se solicita al enviar. El servidor conserva una referencia protegida para evitar respuestas duplicadas." },
  en: { title: "Help us improve", intro: "Four questions about your experience. No name, identification or contact details are requested. One response per survey is allowed for this browser installation.", questions: ["How easy was the website to use?", "How would you rate the design?", "How useful was the information?", "Did you find the information you needed?"], scale: "1: very little · 5: very much", options: ["Yes", "Partly", "No"], send: "Send my feedback", sending: "Confirming response…", success: "Thank you. Your anonymous response was recorded.", duplicate: "We already received a response to this survey from this installation.", error: "Your response could not be confirmed. Your choices are preserved. Check your connection and try again.", config: "Anti-abuse verification has not been configured yet. Responses cannot be sent until it is available.", test: "Local test environment: use test verification", privacy: "reCAPTCHA verification is requested on submission. The server keeps a protected reference to prevent duplicate responses." },
  pt: { title: "Ajude-nos a melhorar", intro: "Quatro perguntas sobre sua experiência. Não pedimos nome, identificação ou contato. Uma resposta por pesquisa é permitida nesta instalação do navegador.", questions: ["Foi fácil usar a página?", "Como você avalia o design?", "As informações foram úteis?", "Você encontrou a informação que procurava?"], scale: "1: muito pouco · 5: muito", options: ["Sim", "Parcialmente", "Não"], send: "Enviar minha opinião", sending: "Confirmando resposta…", success: "Obrigado. Sua resposta anônima foi registrada.", duplicate: "Já recebemos uma resposta a esta pesquisa desta instalação.", error: "Não foi possível confirmar a resposta. Suas escolhas foram preservadas; verifique a conexão e tente novamente.", config: "A verificação contra abuso ainda não foi configurada. As respostas não serão enviadas até que esteja disponível.", test: "Ambiente local de teste: usar verificação de teste", privacy: "A verificação reCAPTCHA é solicitada no envio. O servidor mantém uma referência protegida para evitar respostas duplicadas." },
};
export default function AnonymousSurvey() {
  const { language } = useLanguage(), text = copy[language] || copy.es;
  const [answers, setAnswers] = React.useState({ usability: 0, design: 0, information: 0, foundInformation: "" });
  const [status, setStatus] = React.useState(""), [busy, setBusy] = React.useState(false), [done, setDone] = React.useState(false), [test, setTest] = React.useState(false);
  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
  const submit = async event => {
    event.preventDefault(); if (busy || done) return; setBusy(true); setStatus("");
    try {
      if (navigator.onLine === false) throw Error("offline");
      const captchaToken = useFirebaseEmulators && test ? "emulator-only-pass" : await recaptchaToken(siteKey);
      const result = await fetch(endpoint, { method: "POST", signal: AbortSignal.timeout(20000), headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "submit_anonymous", surveyId: "satisfaccion-v1", installationId: visitorInstallationId(), answers, captchaToken, locale: language }) });
      const receipt = await result.json();
      if (result.status === 409) { setStatus(text.duplicate); setDone(true); return; }
      if (!result.ok || !receipt.ok || !receipt.responseId) throw Error("unconfirmed");
      setDone(true); setStatus(text.success);
    } catch { setStatus(text.error); } finally { setBusy(false); }
  };
  return <section id="encuesta" className="anonymous-survey" aria-labelledby="anonymous-survey-title"><header><h2 id="anonymous-survey-title">{text.title}</h2><p>{text.intro}</p></header><form onSubmit={submit}>
    {["usability", "design", "information"].map((key, index) => <fieldset key={key} disabled={busy || done}><legend>{text.questions[index]}</legend><p>{text.scale}</p><div className="anonymous-survey-options">{[1, 2, 3, 4, 5].map(value => <label key={value}><input type="radio" required name={key} value={value} checked={answers[key] === value} onChange={() => setAnswers(old => ({ ...old, [key]: value }))} />{value}</label>)}</div></fieldset>)}
    <fieldset disabled={busy || done}><legend>{text.questions[3]}</legend><div className="anonymous-survey-options">{["si", "parcialmente", "no"].map((value, index) => <label key={value}><input type="radio" required name="foundInformation" value={value} checked={answers.foundInformation === value} onChange={() => setAnswers(old => ({ ...old, foundInformation: value }))} />{text.options[index]}</label>)}</div></fieldset>
    {useFirebaseEmulators && <label className="utility-consent"><input type="checkbox" checked={test} disabled={busy || done} onChange={event => setTest(event.target.checked)} />{text.test}</label>}
    {!siteKey && !useFirebaseEmulators && <p className="utility-notice">{text.config}</p>}
    <p>{text.privacy}</p><button type="submit" className="btn btn-primary" disabled={busy || done || (!siteKey && !(useFirebaseEmulators && test))}>{busy ? text.sending : text.send}</button>
    {status && <p className="anonymous-survey-status" role="status">{status}</p>}
  </form></section>;
}
