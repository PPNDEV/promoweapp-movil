import { getSurveyCaptchaToken } from "./survey-captcha.js";

const siteKey = new URL(location.href).searchParams.get("sitekey") || undefined;
const status = document.getElementById("status");

getSurveyCaptchaToken(siteKey).then((token) => {
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "success", token }));
  status.textContent = "Verificación completada.";
}, () => {
  window.ReactNativeWebView?.postMessage(JSON.stringify({ type: "error" }));
  status.textContent = "No se pudo completar la verificación.";
});
