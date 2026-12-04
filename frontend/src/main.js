import "./styles/site.css";
import "./styles/controls.css";
import "./styles/header.css";
import "./styles/motion.css";
import React from "./vendor/react.js";
import { f as loadReactDOM } from "./vendor/react-vendor-Dn9scbJl.js";
import { App } from "./recovered/App.jsx";
import { isLocalPreview } from "./config/firebase.js";

// El arranque vive fuera del módulo que importan los componentes lazy. Un
// cambio de App recarga la página y conserva una única raíz y sus contextos.
const root = loadReactDOM().createRoot(document.getElementById("root"));
root.render(React.createElement(React.StrictMode, null, React.createElement(App)));
if (import.meta.hot) {
  import.meta.hot.accept("./recovered/App.jsx", () => window.location.reload());
  import.meta.hot.dispose(() => root.unmount());
}

const preloadRecoveryKey = "vite-preload-reload";
window.addEventListener("vite:preloadError", (event) => {
  event.preventDefault();
  if (window.sessionStorage.getItem(preloadRecoveryKey) !== "1") {
    window.sessionStorage.setItem(preloadRecoveryKey, "1");
    window.location.reload();
  }
});
window.setTimeout(() => window.sessionStorage.removeItem(preloadRecoveryKey), 10000);
if ("serviceWorker" in navigator && !isLocalPreview()) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
}
