import React from "../vendor/react.js";

// Compartir estos objetos entre App y los componentes lazy también durante HMR.
const contexts = import.meta.hot ? (import.meta.hot.data.contexts ||= {}) : {};
export const AuthContext = contexts.auth ||= React.createContext(null);
export const ContentContext = contexts.content ||= React.createContext(null);
export const LanguageContext = contexts.language ||= React.createContext(null);
if (import.meta.hot) import.meta.hot.accept();
