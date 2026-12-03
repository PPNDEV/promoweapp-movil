// Reutiliza el mismo runtime React que la publicación recuperada.
// Evita instalar una segunda copia de React o cambiar su comportamiento.
import { t as loadJsxRuntime } from "./react-vendor-Dn9scbJl.js";
const runtime = loadJsxRuntime();
export const jsx = runtime.jsx;
export const jsxs = runtime.jsxs;
export const Fragment = runtime.Fragment;
export const jsxDEV = (type, props, key) => runtime.jsx(type, props, key);
