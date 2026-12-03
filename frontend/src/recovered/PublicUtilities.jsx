import React from "../vendor/react.js";
import { r as Link } from "../vendor/react-vendor-Dn9scbJl.js";
import { Header, Footer, useContent, useLanguage, getModuleItems, callBackend } from "./App.jsx";
import AnonymousSurvey from "./AnonymousSurvey.jsx";
import FavoriteButton from "../components/FavoriteButton.jsx";
import { favoriteKey, readFavorites, visitorInstallationId, webPushPublicKey } from "../lib/visitorPreferences.js";
import "../styles/public-utilities.css";
const modules = ["gastronomia", "hospedaje", "transporte", "eventos", "actividades", "flora-fauna"];
function Shell({ title, children }) { return <><Header /><div className="page-shell"><div className="page-banner"><h1 className="page-banner-title">{title}</h1></div><main className="container utility-page">{children}</main></div><Footer /></>; }
export function FavoritesPage() {
  const content = useContent(), { language, t } = useLanguage();
  const [keys, setKeys] = React.useState(readFavorites);
  React.useEffect(() => { const update = () => setKeys(readFavorites()); window.addEventListener("storage", update); window.addEventListener("promoweapp-favorites", update); return () => { window.removeEventListener("storage", update); window.removeEventListener("promoweapp-favorites", update); }; }, []);
  const copy = { es: ["Mis favoritos", "Guardados en este navegador. Se consultan con conexión y se conservan sus identificadores; no se sincronizan con otro dispositivo.", "Todavía no tienes favoritos disponibles", "Explora el catálogo y guarda una publicación desde su detalle.", "Explorar"], en: ["My favorites", "Saved in this browser. An internet connection is required. Saved identifiers are not synchronized to another device.", "No favorites available yet", "Explore the catalogue and save a publication from its detail page.", "Explore"], pt: ["Meus favoritos", "Salvos neste navegador. Exigem conexão e conservam seus identificadores; não são sincronizados com outro dispositivo.", "Ainda não há favoritos disponíveis", "Explore o catálogo e salve uma publicação em sua página de detalhes.", "Explorar"] }[language];
  const items = modules.flatMap(type => getModuleItems(type, content, t)).filter(entry => keys.includes(favoriteKey(entry.moduleKey, entry.item)));
  return <Shell title={copy[0]}><p className="utility-intro">{copy[1]}</p>{content.loading ? <p role="status">{t("common.loading")}</p> : items.length ? <ul className="favorites-list">{items.map(entry => <li key={favoriteKey(entry.moduleKey, entry.item)}><div><span>{entry.sectionLabel}</span><h2><Link to={entry.href}>{entry.title}</Link></h2><p>{entry.description}</p></div><FavoriteButton moduleKey={entry.moduleKey} item={entry.item} /></li>)}</ul> : <div className="public-empty-state"><h2>{copy[2]}</h2><p>{copy[3]}</p><Link className="btn btn-primary" to="/explorar">{copy[4]}</Link></div>}</Shell>;
}
export function SurveyPage() { const { language } = useLanguage(); return <Shell title={{ es: "Tu experiencia cuenta", en: "Your experience matters", pt: "Sua experiência importa" }[language]}><AnonymousSurvey /></Shell>; }
export function NotificationsPage() {
  const { language } = useLanguage();
  const text = ({
    es: { heading: "Elige si quieres recibir novedades", intro: "Recibe avisos turísticos en este navegador. No necesitas crear una cuenta y puedes retirar el permiso cuando quieras.", unsupported: "Este navegador no admite notificaciones push en este contexto.", config: "La recepción de avisos está pendiente de configuración en este entorno.", consent: "Quiero recibir avisos en este navegador.", activate: "Activar avisos", deactivate: "Desactivar avisos", renew: "Actualizar suscripción", busy: "Confirmando…", enabled: "Avisos activados en este navegador. Puedes desactivarlos aquí cuando quieras.", disabled: "Avisos desactivados en este navegador.", permission: "Los avisos no se activaron. Puedes cambiar el permiso desde la configuración de este sitio en tu navegador.", missingConsent: "Confirma que deseas recibir avisos antes de continuar.", error: "No se pudo confirmar la suscripción. Comprueba la conexión y vuelve a intentar.", unregisterError: "No se pudo confirmar la baja. Conservamos la configuración para que puedas reintentar." },
    en: { heading: "Choose whether to receive updates", intro: "Receive tourism notifications in this browser. No account is needed and you can withdraw permission at any time.", unsupported: "This browser does not support push notifications in this context.", config: "Notifications are awaiting configuration in this environment.", consent: "I want to receive notifications in this browser.", activate: "Enable notifications", deactivate: "Disable notifications", renew: "Update subscription", busy: "Confirming…", enabled: "Notifications enabled in this browser. You can disable them here at any time.", disabled: "Notifications disabled in this browser.", permission: "Notifications were not enabled. You can change permission in your browser's settings for this site.", missingConsent: "Confirm that you want notifications before continuing.", error: "The subscription could not be confirmed. Check your connection and try again.", unregisterError: "Unsubscription could not be confirmed. The settings were preserved so you can try again." },
    pt: { heading: "Escolha se deseja receber novidades", intro: "Receba avisos turísticos neste navegador. Não é necessário criar uma conta e você pode retirar a permissão quando quiser.", unsupported: "Este navegador não oferece notificações push neste contexto.", config: "Os avisos aguardam configuração neste ambiente.", consent: "Quero receber avisos neste navegador.", activate: "Ativar avisos", deactivate: "Desativar avisos", renew: "Atualizar assinatura", busy: "Confirmando…", enabled: "Avisos ativados neste navegador. Você pode desativá-los aqui quando quiser.", disabled: "Avisos desativados neste navegador.", permission: "Os avisos não foram ativados. Você pode alterar a permissão nas configurações deste site no navegador.", missingConsent: "Confirme que deseja receber avisos antes de continuar.", error: "Não foi possível confirmar a assinatura. Verifique a conexão e tente novamente.", unregisterError: "Não foi possível confirmar o cancelamento. As configurações foram preservadas para tentar novamente." },
  })[language] || {};
  const [status, setStatus] = React.useState(""), [busy, setBusy] = React.useState(false), [consent, setConsent] = React.useState(false);
  const key = "promoweapp-webpush-management-v1";
  const read = () => { try { return JSON.parse(localStorage.getItem(key) || "null"); } catch { return null; } };
  const [registered, setRegistered] = React.useState(() => !!read());
  const publicKey = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY;
  const supported = typeof Notification !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && window.isSecureContext;
  const enable = async () => {
    if (busy) return; setBusy(true); setStatus("");
    try {
      if (!supported || !publicKey) throw Error(text.config);
      if (!consent) throw Error(text.missingConsent);
      const permission = await Notification.requestPermission();
      if (permission !== "granted") throw Error(text.permission);
      const worker = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const subscription = await worker.pushManager.getSubscription() || await worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: webPushPublicKey(publicKey) });
      const result = await callBackend("registerPushToken", { provider: "webpush", subscription: subscription.toJSON(), consent: true, installationId: visitorInstallationId(), locale: language });
      if (!result.data?.subscriptionId || !result.data?.manageToken) throw Error(text.error);
      localStorage.setItem(key, JSON.stringify({ subscriptionId: result.data.subscriptionId, manageToken: result.data.manageToken })); setRegistered(true); setStatus(text.enabled);
    } catch (error) { setStatus(error.code ? text.error : error.message || text.error); }
    finally { setBusy(false); }
  };
  const disable = async () => {
    if (busy) return; setBusy(true); setStatus("");
    try { const management = read(); if (management) await callBackend("unregisterPushToken", { provider: "webpush", ...management }); const worker = await navigator.serviceWorker.getRegistration(); const subscription = await worker?.pushManager.getSubscription(); await subscription?.unsubscribe(); localStorage.removeItem(key); setRegistered(false); setConsent(false); setStatus(text.disabled); }
    catch { setStatus(text.unregisterError); }
    finally { setBusy(false); }
  };
  return <Shell title={{ es: "Avisos de Promowebapp", en: "Promowebapp notifications", pt: "Avisos do Promowebapp" }[language]}><section className="utility-notifications"><h2>{text.heading}</h2><p>{text.intro}</p>{(!supported || !publicKey) && <p className="utility-notice">{!supported ? text.unsupported : text.config}</p>}<label className="utility-consent"><input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} disabled={busy} />{text.consent}</label><div className="cd-visitor-actions"><button className="btn btn-primary" type="button" disabled={busy || !supported || !publicKey || !consent} onClick={enable}>{busy ? text.busy : registered ? text.renew : text.activate}</button>{registered && <button className="btn btn-outline" disabled={busy} type="button" onClick={disable}>{text.deactivate}</button>}</div>{status && <p role="status">{status}</p>}</section></Shell>;
}
