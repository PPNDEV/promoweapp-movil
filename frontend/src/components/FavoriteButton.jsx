import React from "../vendor/react.js";
import { useLanguage } from "../recovered/App.jsx";
import { favoriteKey, readFavorites, toggleFavorite } from "../lib/visitorPreferences.js";
export default function FavoriteButton({ moduleKey, item }) {
  const { language } = useLanguage();
  const text = { es: ["Guardar en favoritos", "Quitar de favoritos", "Conéctate para guardar o quitar favoritos.", "No se pudo guardar la preferencia en este navegador."], en: ["Save to favorites", "Remove from favorites", "Connect to save or remove favorites.", "Could not save preferences in this browser."], pt: ["Salvar nos favoritos", "Remover dos favoritos", "Conecte-se para salvar ou remover favoritos.", "Não foi possível salvar a preferência neste navegador."] }[language] || [];
  const key = favoriteKey(moduleKey, item);
  const [saved, setSaved] = React.useState(() => readFavorites().includes(key)), [error, setError] = React.useState("");
  React.useEffect(() => { const update = () => setSaved(readFavorites().includes(key)); update(); window.addEventListener("storage", update); window.addEventListener("promoweapp-favorites", update); return () => { window.removeEventListener("storage", update); window.removeEventListener("promoweapp-favorites", update); }; }, [key]);
  return <span className="favorite-control"><button type="button" className="btn btn-outline" aria-pressed={saved} onClick={() => { if (navigator.onLine === false) { setError(text[2]); return; } try { setSaved(toggleFavorite(key).includes(key)); window.dispatchEvent(new Event("promoweapp-favorites")); setError(""); } catch { setError(text[3]); } }}>{saved ? text[1] : text[0]}</button>{error && <span role="status">{error}</span>}</span>;
}
