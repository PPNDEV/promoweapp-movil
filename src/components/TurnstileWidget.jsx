import { useEffect, useRef } from "react";

const SITE_KEY = import.meta.env.VITE_CAPTCHA_SITE_KEY || "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js";

function canUseTurnstileInThisHost() {
  if (typeof window === "undefined") return false;
  return !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

/**
 * El desafío de Turnstile pesa ~2,4 MB repartidos en una docena de peticiones a
 * challenges.cloudflare.com. El pie de página aparece en todas las rutas, así
 * que cargarlo al montar suponía pagar ese coste en cada visita aunque nadie
 * escribiera un mensaje. Con `active` el script solo se pide cuando el usuario
 * empieza a rellenar el formulario, que es cuando de verdad hace falta el token.
 */
export default function TurnstileWidget({ onToken, active = true }) {
  const containerRef = useRef(null);
  const widgetRef = useRef(null);
  const enabled = Boolean(SITE_KEY) && canUseTurnstileInThisHost();

  useEffect(() => {
    if (!enabled || !active) return undefined;
    let cancelled = false;
    const render = () => {
      if (cancelled || widgetRef.current !== null || !window.turnstile || !containerRef.current) return;
      widgetRef.current = window.turnstile.render(containerRef.current, {
        sitekey: SITE_KEY,
        callback: onToken,
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
      });
    };
    let script = document.querySelector(`script[src="${SCRIPT_URL}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_URL;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    render();
    return () => {
      cancelled = true;
      script?.removeEventListener("load", render);
      if (widgetRef.current !== null && window.turnstile) window.turnstile.remove(widgetRef.current);
    };
  }, [active, enabled, onToken]);

  if (!enabled) return null;
  // El contenedor se monta siempre para que activar el captcha no desplace el
  // resto del formulario mientras se escribe.
  return <div ref={containerRef} className="survey-captcha" />;
}
