import { useState } from "react";
import { Link } from "react-router-dom";
import { FaCheckCircle, FaStore } from "react-icons/fa";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { solicitarCuentaEditor } from "../services/editorAccount";
import TurnstileWidget from "../components/TurnstileWidget";
import { useLanguage } from "../context/useLanguage";

const ISLANDS = ["Jambelí", "Costa Rica", "San Gregorio", "Santa Clara"];
const CATEGORIES = ["gastronomia", "hospedajes", "actividades", "eventos", "transporte", "floraFauna", "otro"];

const emptyForm = {
  nombre: "",
  email: "",
  password: "",
  ruc: "",
  negocio: "",
  isla: "Jambelí",
  categoria: "gastronomia",
  telefono: "",
};

export default function RegistroEditor() {
  const { t } = useLanguage();
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");

  const update = (key, value) => {
    setError("");
    setForm((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const ruc = form.ruc.replace(/\D/g, "");
    if (!form.nombre.trim() || !form.negocio.trim()) {
      setError(t("register.nameError"));
      return;
    }
    if (ruc.length !== 13) {
      setError(t("register.rucError"));
      return;
    }
    if (form.password.length < 10) {
      setError(t("register.passwordError"));
      return;
    }

    setSubmitting(true);
    try {
      await solicitarCuentaEditor({
        nombre: form.nombre.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        ruc,
        negocio: form.negocio.trim(),
        isla: form.isla,
        categoria: form.categoria,
        telefono: form.telefono.trim(),
        captchaToken,
      });
      setDone(true);
      setForm(emptyForm);
    } catch (err) {
      const code = String(err?.message || "").trim();
      setError(
        (code === "already-exists" ? t("register.existing") : "") ||
          err?.message ||
          t("register.genericError"),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner">
          <h1 className="page-banner-title">
            <FaStore className="inline-icon" aria-hidden="true" />
            {t("register.title")}
          </h1>
        </div>

        <main className="container reviews-page">
          <section className="reviews-form-card">
            <div className="reviews-form-copy">
              <span className="badge badge-ocean">{t("register.badge")}</span>
              <h2>{t("register.heading")}</h2>
              {done ? (
                <p>{t("register.done")}</p>
              ) : (
                <p>{t("register.intro")}</p>
              )}
            </div>

            {done ? (
              <div className="reviews-form-status">
                <FaCheckCircle className="inline-icon" aria-hidden="true" />
                <span>
                  {t("register.doneBefore")} <Link to="/login">{t("register.doneLink")}</Link>{" "}
                  {t("register.doneAfter")}
                </span>
              </div>
            ) : (
              <form className="reviews-form" onSubmit={submit}>
                <label>
                  <span>{t("register.name")}</span>
                  <input
                    value={form.nombre}
                    onChange={(e) => update("nombre", e.target.value)}
                    placeholder={t("register.namePlaceholder")}
                    maxLength={120}
                    autoComplete="name"
                  />
                </label>

                <label>
                  <span>{t("register.business")}</span>
                  <input
                    value={form.negocio}
                    onChange={(e) => update("negocio", e.target.value)}
                    placeholder={t("register.businessPlaceholder")}
                    maxLength={160}
                  />
                </label>

                <label>
                  <span>{t("register.ruc")}</span>
                  <input
                    value={form.ruc}
                    onChange={(e) =>
                      update("ruc", e.target.value.replace(/\D/g, "").slice(0, 13))
                    }
                    placeholder="0790000000001"
                    inputMode="numeric"
                    maxLength={13}
                  />
                </label>

                <div className="reviews-form-row">
                  <label className="reviews-target-field">
                    <span>{t("register.island")}</span>
                    <select
                      value={form.isla}
                      onChange={(e) => update("isla", e.target.value)}
                    >
                      {ISLANDS.map((isla) => (
                        <option key={isla} value={isla}>
                          {isla}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="reviews-target-field">
                    <span>{t("register.category")}</span>
                    <select
                      value={form.categoria}
                      onChange={(e) => update("categoria", e.target.value)}
                    >
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {t(`register.categories.${category}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label>
                  <span>{t("register.phone")}</span>
                  <input
                    value={form.telefono}
                    onChange={(e) => update("telefono", e.target.value)}
                    placeholder="+593 ..."
                    maxLength={40}
                    inputMode="tel"
                  />
                </label>

                <label>
                  <span>{t("register.email")}</span>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => update("email", e.target.value)}
                    placeholder="tucorreo@ejemplo.com"
                    autoComplete="email"
                  />
                </label>

                <label>
                  <span>{t("register.password")}</span>
                  <input
                    type="password"
                    value={form.password}
                    onChange={(e) => update("password", e.target.value)}
                    placeholder={t("register.passwordPlaceholder")}
                    autoComplete="new-password"
                  />
                </label>

                <TurnstileWidget onToken={setCaptchaToken} />

                {error && (
                  <p className="reviews-form-status" role="alert">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={submitting}
                >
                  {submitting ? t("register.sending") : t("register.send")}
                </button>

                <p className="reviews-form-hint">
                  {t("register.haveAccount")} <Link to="/login">{t("register.signIn")}</Link>
                </p>
              </form>
            )}
          </section>
        </main>
      </div>
      <Footer />
    </>
  );
}
