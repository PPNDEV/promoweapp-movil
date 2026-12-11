import React from "../vendor/react.js";
import { callBackend, loadFirebaseAuth, useLanguage } from "../recovered/App.jsx";

const copy = {
  es: { title: "Verifica tu correo", intro: "Confirma tu dirección antes de solicitar permisos administrativos.", send: "Enviar verificación", check: "Ya verifiqué, comprobar", sent: "Enviamos un enlace a tu correo. Ábrelo y vuelve a comprobar.", pending: "El correo todavía no aparece verificado.", error: "No se pudo completar la solicitud. Intenta nuevamente en unos minutos." },
  en: { title: "Verify your email", intro: "Confirm your email address before requesting administrator access.", send: "Send verification", check: "I verified my email, check", sent: "We sent a link to your email. Open it, then check again.", pending: "Your email address has not been verified yet.", error: "The request could not be completed. Please try again in a few minutes." },
  pt: { title: "Verifique seu e-mail", intro: "Confirme seu endereço antes de solicitar acesso administrativo.", send: "Enviar verificação", check: "Já verifiquei, conferir", sent: "Enviamos um link para seu e-mail. Abra-o e confira novamente.", pending: "Seu e-mail ainda não foi verificado.", error: "Não foi possível concluir a solicitação. Tente novamente em alguns minutos." },
};

export default function EmailVerificationActions({ onVerified }) {
  const { language } = useLanguage();
  const text = copy[language] || copy.es;
  const [verified, setVerified] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState("");
  React.useEffect(() => {
    let active = true;
    loadFirebaseAuth().then(({ auth }) => { if (active) setVerified(auth.currentUser?.emailVerified !== false); }).catch(() => { if (active) setMessage(text.error); });
    return () => { active = false; };
  }, []);
  async function verify(send) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const sdk = await loadFirebaseAuth();
      const account = sdk.auth.currentUser;
      if (!account) throw new Error("Session required");
      if (send) {
        await sdk.sendEmailVerification(account);
        setMessage(text.sent);
      } else {
        await account.reload();
        await account.getIdToken(true);
        if (!account.emailVerified) { setMessage(text.pending); return; }
        await callBackend("sincronizarMiRol");
        await account.getIdToken(true);
        if (onVerified) await onVerified();
        setVerified(true);
        window.location.reload();
      }
    } catch { setMessage(text.error); }
    finally { setBusy(false); }
  }
  if (verified !== false) return null;
  return <section className="email-verification-card" aria-label={text.title}>
    <h2>{text.title}</h2><p>{text.intro}</p>
    <div className="account-verification-actions">
      <button type="button" className="btn btn-primary" disabled={busy} onClick={() => verify(true)}>{text.send}</button>
      <button type="button" className="btn btn-outline" disabled={busy} onClick={() => verify(false)}>{text.check}</button>
    </div>
    {message && <p role="status">{message}</p>}
  </section>;
}
