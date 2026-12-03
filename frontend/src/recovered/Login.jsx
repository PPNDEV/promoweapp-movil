// Recuperado de Login-BFgQ84_W.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  c as Outlet,
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  C as Icon_C,
  S as Icon_S,
  b as Icon_b,
  n as Icon_n,
  w as Icon_w,
  z as Icon_z,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useLanguage, useAuth } from "./App.jsx";
import AuthLanguageControl from "../components/AuthLanguageControl.jsx";
import "../styles/auth-pages.css";
var p = e(loadReact(), 1),
  m = loadJsxRuntime();
const copy = {
  es: {
    back: "Volver al inicio",
    region: "El Oro · Ecuador",
    eyebrow: "EL DESTINO LO CONSTRUIMOS JUNTOS",
    story: "Comparte lo mejor de Santa Rosa.",
    description:
      "Naturaleza, cultura y experiencias que merecen ser descubiertas. Tú también eres parte de esta historia.",
    location: "Archipiélago de Jambelí",
    place: "Santa Rosa, Ecuador",
    access: "ACCESO AL PORTAL",
    title: "Bienvenido de nuevo",
    intro: "Inicia sesión para gestionar el contenido de Promowebapp.",
    note: "Tu espacio para dar a conocer nuestro destino.",
  },
  en: {
    back: "Back to home",
    region: "El Oro · Ecuador",
    eyebrow: "BUILDING OUR DESTINATION TOGETHER",
    story: "Share the best of Santa Rosa.",
    description:
      "Nature, culture and experiences waiting to be discovered. You are part of this story too.",
    location: "Jambelí Archipelago",
    place: "Santa Rosa, Ecuador",
    access: "PORTAL ACCESS",
    title: "Welcome back",
    intro: "Sign in to manage content on Promowebapp.",
    note: "Your space to share our destination with the world.",
  },
  pt: {
    back: "Voltar ao início",
    region: "El Oro · Equador",
    eyebrow: "CONSTRUINDO NOSSO DESTINO JUNTOS",
    story: "Compartilhe o melhor de Santa Rosa.",
    description:
      "Natureza, cultura e experiências que merecem ser descobertas. Você também faz parte desta história.",
    location: "Arquipélago de Jambelí",
    place: "Santa Rosa, Equador",
    access: "ACESSO AO PORTAL",
    title: "Boas-vindas de volta",
    intro: "Entre para gerenciar o conteúdo do Promowebapp.",
    note: "Seu espaço para apresentar nosso destino ao mundo.",
  },
};
function Login() {
  let [email, setEmail] = (0, p.useState)(""),
    [password, setPassword] = (0, p.useState)(""),
    [showPassword, setShowPassword] = (0, p.useState)(false),
    [error, setError] = (0, p.useState)(""),
    [pending, setPending] = (0, p.useState)(false),
    [resetPending, setResetPending] = (0, p.useState)(false),
    [notice, setNotice] = (0, p.useState)(() => new URLSearchParams(window.location.search).get("expired") === "1" ? "Tu sesión de 24 horas terminó. Inicia sesión nuevamente para continuar." : ""),
    { login, resetPassword } = useAuth(),
    { t, language } = useLanguage(),
    navigate = Outlet(),
    text = copy[language] || copy.es;
  return (
    <main className="auth-page auth-page--login">
      <div className="auth-shell">
        <aside className="auth-story">
          <Link to="/" className="auth-back">
            <Icon_n aria-hidden="true" />
            {text.back}
          </Link>
          <div className="auth-brand">
            <img
              src="/escudo-santa-rosa.png"
              alt={t("login.crestAlt")}
              width="58"
              height="68"
            />
            <div>
              <strong>Promowebapp</strong>
              <span>{text.region}</span>
            </div>
          </div>
          <div className="auth-story-body">
            <span className="auth-eyebrow">{text.eyebrow}</span>
            <h2>{text.story}</h2>
            <p>{text.description}</p>
          </div>
          <div className="auth-story-footer">
            <span>{text.location}</span>
            <span>{text.place}</span>
          </div>
        </aside>
        <section className="auth-panel" aria-labelledby="auth-login-title">
          <header className="auth-panel-header">
            <div className="auth-panel-tools">
              <span className="auth-eyebrow">
                <Icon_z aria-hidden="true" />
                {text.access}
              </span>
              <AuthLanguageControl />
            </div>
            <h1 id="auth-login-title">{text.title}</h1>
            <p>{text.intro}</p>
          </header>
          {error && (
            <div
              className="auth-alert auth-alert--error"
              role="alert"
              id="auth-login-feedback"
            >
              <Icon_S aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="auth-alert auth-alert--success" role="status">
              {notice}
            </div>
          )}
          <form
            className="auth-form"
            aria-busy={pending || resetPending}
            onSubmit={async (event) => {
              event.preventDefault();
              if (pending || resetPending) return;
              setError("");
              setNotice("");
              setPending(true);
              try {
                await login(email, password);
                navigate("/admin");
              } catch (error) {
                setError(error.message || t("login.invalidCredentials"));
              } finally {
                setPending(false);
              }
            }}
          >
            <div className="auth-field">
              <label htmlFor="email">{t("login.emailLabel")}</label>
              <div className="auth-input-wrap auth-input-wrap--icon">
                <Icon_b className="auth-input-icon" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="tucorreo@ejemplo.com"
                  autoComplete="email"
                  required
                  disabled={pending || resetPending}
                />
              </div>
            </div>
            <div className="auth-field">
              <label htmlFor="password">{t("login.passwordLabel")}</label>
              <div className="auth-input-wrap auth-input-wrap--icon">
                <Icon_z className="auth-input-icon" aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  disabled={pending || resetPending}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  onClick={() => setShowPassword((value) => !value)}
                  disabled={pending || resetPending}
                  aria-label={t(
                    showPassword ? "login.hidePassword" : "login.showPassword",
                  )}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <Icon_w aria-hidden="true" />
                  ) : (
                    <Icon_C aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
            <button
              type="button"
              className="auth-reset"
              onClick={async (event) => {
                const emailInput =
                  event.currentTarget.form?.querySelector("#email");
                if (emailInput && !emailInput.reportValidity()) return;
                setError("");
                setNotice("");
                setResetPending(true);
                try {
                  await resetPassword(email);
                  setNotice(t("login.resetSent"));
                } catch (error) {
                  if (
                    ["auth/user-not-found", "auth/invalid-credential"].includes(
                      error?.code,
                    )
                  )
                    setNotice(t("login.resetSent"));
                  else setError(t("login.resetError"));
                } finally {
                  setResetPending(false);
                }
              }}
              disabled={pending || resetPending}
            >
              {t(resetPending ? "login.resetPending" : "login.forgot")}
            </button>
            <button
              type="submit"
              className="auth-submit"
              disabled={pending || resetPending}
            >
              {pending && <span className="auth-spinner" aria-hidden="true" />}
              {t(pending ? "login.loading" : "login.enterButton")}
              {!pending && (
                <Icon_n className="auth-forward" aria-hidden="true" />
              )}
            </button>
          </form>
          <p className="auth-alternate">
            {t("login.merchant")}
            <Link to="/registro-editor">{t("login.requestEditor")}</Link>
          </p>
          <p className="auth-panel-note">{text.note}</p>
        </section>
      </div>
      <footer className="auth-page-footer">
        © {new Date().getFullYear()} Promowebapp
      </footer>
    </main>
  );
}
export { Login as default };
