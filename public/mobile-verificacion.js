/* global ReactNativeWebView */
window.addEventListener("load", () => {
  const sitekey = new URL(window.location.href).searchParams.get("sitekey");
  const status = document.getElementById("status");
  const report = (type, token) => {
    if (typeof ReactNativeWebView !== "undefined") {
      ReactNativeWebView.postMessage(JSON.stringify({ type, token }));
    }
  };
  if (!sitekey || !window.turnstile) {
    status.textContent = "No se pudo cargar la verificación.";
    report("error");
    return;
  }
  window.turnstile.render("#captcha", {
    sitekey,
    callback(token) {
      status.textContent = "Verificación completada.";
      report("success", token);
    },
    "error-callback"() {
      status.textContent = "No se pudo completar la verificación.";
      report("error");
    },
  });
  status.textContent = "Completa la verificación para continuar.";
});
