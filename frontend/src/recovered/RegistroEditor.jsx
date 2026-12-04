import PromoSelect from "../components/PromoSelect.jsx";
// Recuperado de RegistroEditor-_cGUzGsE.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import { m as loadReact, r as Link } from "../vendor/react-vendor-Dn9scbJl.js";
import {
  at as Icon_at,
  f as Icon_f,
  n as Icon_n,
  C as Icon_C,
  w as Icon_w,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { TurnstileChallenge, useLanguage } from "./App.jsx";
import AuthLanguageControl from "../components/AuthLanguageControl.jsx";
import { i as u } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { n as d } from "./firebaseFunctions.jsx";
import "../styles/auth-pages.css";
var f = e(loadReact(), 1);
async function p(e) {
  return (await u(d, `solicitarCuentaEditor`)(e))?.data;
}
var h = [`Jambelí`, `Costa Rica`, `San Gregorio`, `Santa Clara`],
  g = [
    `gastronomia`,
    `hospedajes`,
    `actividades`,
    `eventos`,
    `transporte`,
    `floraFauna`,
    `otro`,
  ],
  _ = {
    nombre: ``,
    email: ``,
    password: ``,
    ruc: ``,
    negocio: ``,
    isla: `Jambelí`,
    categoria: `gastronomia`,
    telefono: ``,
  };
const registrationCopy = {
  es: {
    back: "Volver al inicio",
    brand: "Turismo, cultura y comunidad",
    community: "Comunidad Promowebapp",
    title: "Tu negocio también es parte del destino.",
    story:
      "Comparte lo que hace especial a tu negocio y conecta con quienes quieren descubrir Santa Rosa y el archipiélago de Jambelí.",
    location: "Santa Rosa · El Oro · Ecuador",
    eyebrow: "Registro de editores",
    personal: "Tus datos",
    business: "Tu negocio",
    passwordHint: "Usa al menos 12 caracteres y una contraseña única.",
    sentTitle: "Recibimos tu solicitud",
  },
  en: {
    back: "Back to home",
    brand: "Tourism, culture and community",
    community: "Promowebapp community",
    title: "Your business is part of the destination, too.",
    story:
      "Share what makes your business special and connect with people discovering Santa Rosa and the Jambelí archipelago.",
    location: "Santa Rosa · El Oro · Ecuador",
    eyebrow: "Editor registration",
    personal: "Your details",
    business: "Your business",
    passwordHint: "Use at least 12 characters and a unique password.",
    sentTitle: "We received your request",
  },
  pt: {
    back: "Voltar ao início",
    brand: "Turismo, cultura e comunidade",
    community: "Comunidade Promowebapp",
    title: "Seu negócio também faz parte do destino.",
    story:
      "Compartilhe o que torna seu negócio especial e conecte-se com quem quer descobrir Santa Rosa e o arquipélago de Jambelí.",
    location: "Santa Rosa · El Oro · Equador",
    eyebrow: "Cadastro de editores",
    personal: "Seus dados",
    business: "Seu negócio",
    passwordHint: "Use pelo menos 12 caracteres e uma senha única.",
    sentTitle: "Recebemos sua solicitação",
  },
};
function RegistroEditor() {
  let { t: e, language } = useLanguage(),
    [t, r] = (0, f.useState)(_),
    [u, d] = (0, f.useState)(!1),
    [v, y] = (0, f.useState)(``),
    [b, x] = (0, f.useState)(!1),
    [S, C] = (0, f.useState)(``),
    [showPassword, setShowPassword] = (0, f.useState)(false),
    copy = registrationCopy[language] || registrationCopy.es,
    w = (e, t) => {
      (y(``), r((n) => ({ ...n, [e]: t })));
    };
  return (
    <main className="auth-page auth-page--register">
      <div className="auth-shell auth-shell--register">
        <aside className="auth-story">
          <Link className="auth-back" to="/">
            <Icon_n aria-hidden="true" />
            <span>{copy.back}</span>
          </Link>
          <Link className="auth-brand" to="/" aria-label="Promowebapp">
            <img src="/escudo-santa-rosa.png" alt="" width="56" height="56" />
            <div>
              <strong>Promowebapp</strong>
              <span>{copy.brand}</span>
            </div>
          </Link>
          <div className="auth-story-body">
            <span className="auth-eyebrow">{copy.community}</span>
            <h2>{copy.title}</h2>
            <p>{copy.story}</p>
          </div>
          <div className="auth-story-footer">{copy.location}</div>
        </aside>
        <section className="auth-panel" aria-labelledby="registration-title">
          <header className="auth-panel-header">
            <div className="auth-panel-tools">
              <span className="auth-eyebrow">
                <Icon_at aria-hidden="true" />
                {copy.eyebrow}
              </span>
              <AuthLanguageControl />
            </div>
            <h1 id="registration-title">{e(`register.heading`)}</h1>
            <p>{e(b ? `register.done` : `register.intro`)}</p>
          </header>
          {b ? (
            <div className="auth-success" role="status">
              <Icon_f aria-hidden="true" />
              <h2>{copy.sentTitle}</h2>
              <p>
                {e(`register.doneBefore`)}
                {` `}
                <Link to="/login">{e(`register.doneLink`)}</Link>
                {` `}
                {e(`register.doneAfter`)}
              </p>
            </div>
          ) : (
            <form
              className="auth-form auth-register-form"
              onSubmit={async (n) => {
                (n.preventDefault(), y(``));
                let i = t.ruc.replace(/\D/g, ``);
                if (!t.nombre.trim() || !t.negocio.trim()) {
                  y(e(`register.nameError`));
                  return;
                }
                if (i.length !== 13) {
                  y(e(`register.rucError`));
                  return;
                }
                if (t.password.length < 12) {
                  y(e(`register.passwordError`));
                  return;
                }
                d(!0);
                try {
                  (await p({
                    nombre: t.nombre.trim(),
                    email: t.email.trim().toLowerCase(),
                    password: t.password,
                    ruc: i,
                    negocio: t.negocio.trim(),
                    isla: t.isla,
                    categoria: t.categoria,
                    telefono: t.telefono.trim(),
                    captchaToken: S,
                  }),
                    x(!0),
                    r(_));
                } catch (t) {
                  let n = String(t?.message || ``).trim();
                  y(
                    (n === `already-exists` ? e(`register.existing`) : ``) ||
                      t?.message ||
                      e(`register.genericError`),
                  );
                } finally {
                  d(!1);
                }
              }}
            >
              <fieldset className="auth-fieldset" disabled={u}>
                <legend>{copy.personal}</legend>
                <div className="auth-fields-grid">
                  <label className="auth-field" htmlFor="register-name">
                    <span>{e(`register.name`)}</span>
                    <input
                      id="register-name"
                      name="name"
                      value={t.nombre}
                      onChange={(e) => w(`nombre`, e.target.value)}
                      placeholder={e(`register.namePlaceholder`)}
                      maxLength={120}
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label className="auth-field" htmlFor="register-email">
                    <span>{e(`register.email`)}</span>
                    <input
                      id="register-email"
                      name="email"
                      type="email"
                      value={t.email}
                      onChange={(e) => w(`email`, e.target.value)}
                      placeholder="tucorreo@ejemplo.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                  <div className="auth-field auth-field--wide">
                    <label htmlFor="register-password">
                      {e(`register.password`)}
                    </label>
                    <div className="auth-input-wrap">
                      <input
                        id="register-password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        minLength={12}
                        maxLength={128}
                        value={t.password}
                        onChange={(e) => w(`password`, e.target.value)}
                        placeholder={e(`register.passwordPlaceholder`)}
                        autoComplete="new-password"
                        aria-describedby="register-password-hint"
                        required
                      />
                      <button
                        className="auth-password-toggle"
                        type="button"
                        aria-label={e(
                          showPassword
                            ? `login.hidePassword`
                            : `login.showPassword`,
                        )}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword((value) => !value)}
                      >
                        {showPassword ? (
                          <Icon_w aria-hidden="true" />
                        ) : (
                          <Icon_C aria-hidden="true" />
                        )}
                      </button>
                    </div>
                    <p id="register-password-hint" className="auth-field-hint">
                      {copy.passwordHint}
                    </p>
                  </div>
                </div>
              </fieldset>
              <fieldset className="auth-fieldset" disabled={u}>
                <legend>{copy.business}</legend>
                <div className="auth-fields-grid">
                  <label
                    className="auth-field auth-field--wide"
                    htmlFor="register-business"
                  >
                    <span>{e(`register.business`)}</span>
                    <input
                      id="register-business"
                      name="organization"
                      value={t.negocio}
                      onChange={(e) => w(`negocio`, e.target.value)}
                      placeholder={e(`register.businessPlaceholder`)}
                      maxLength={160}
                      autoComplete="organization"
                      required
                    />
                  </label>
                  <label className="auth-field" htmlFor="register-ruc">
                    <span>{e(`register.ruc`)}</span>
                    <input
                      id="register-ruc"
                      name="ruc"
                      value={t.ruc}
                      onChange={(e) =>
                        w(`ruc`, e.target.value.replace(/\D/g, ``).slice(0, 13))
                      }
                      placeholder="0790000000001"
                      inputMode="numeric"
                      maxLength={13}
                      required
                    />
                  </label>
                  <label className="auth-field" htmlFor="register-phone">
                    <span>{e(`register.phone`)}</span>
                    <input
                      id="register-phone"
                      name="tel"
                      type="tel"
                      value={t.telefono}
                      onChange={(e) => w(`telefono`, e.target.value)}
                      placeholder="+593 ..."
                      maxLength={40}
                      inputMode="tel"
                      autoComplete="tel"
                    />
                  </label>
                  <label className="auth-field" htmlFor="register-island">
                    <span>{e(`register.island`)}</span>
                    <PromoSelect
                      id="register-island"
                      aria-label={e(`register.island`)}
                      name="isla"
                      value={t.isla}
                      onChange={(e) => w(`isla`, e.target.value)}
                    >
                      {h.map((e) => (
                        <option key={e} value={e}>
                          {e}
                        </option>
                      ))}
                    </PromoSelect>
                  </label>
                  <label className="auth-field" htmlFor="register-category">
                    <span>{e(`register.category`)}</span>
                    <PromoSelect
                      id="register-category"
                      aria-label={e(`register.category`)}
                      name="categoria"
                      value={t.categoria}
                      onChange={(e) => w(`categoria`, e.target.value)}
                    >
                      {g.map((t) => (
                        <option key={t} value={t}>
                          {e(`register.categories.${t}`)}
                        </option>
                      ))}
                    </PromoSelect>
                  </label>
                </div>
              </fieldset>
              <div className="auth-captcha">
                <TurnstileChallenge onToken={C} />
              </div>
              {v && (
                <p className="auth-alert auth-alert--error" role="alert">
                  {v}
                </p>
              )}
              <button type="submit" className="auth-submit" disabled={u}>
                {e(u ? `register.sending` : `register.send`)}
              </button>
              <p className="auth-alternate">
                {e(`register.haveAccount`)}
                {` `}
                <Link to="/login">{e(`register.signIn`)}</Link>
              </p>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}
export { RegistroEditor as default };
