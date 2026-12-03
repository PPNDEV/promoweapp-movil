import { createElement, useState } from "react";
import { Link } from "react-router-dom";
import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
  FaXTwitter,
} from "react-icons/fa6";
import {
  FaCheckCircle,
  FaClock,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPaperPlane,
  FaPhoneAlt,
} from "react-icons/fa";
import { useLanguage } from "../context/useLanguage";
import { useContent } from "../context/useContent";
import SiteCrest from "./SiteCrest";
import TurnstileWidget from "./TurnstileWidget";

const SOCIAL_CONFIG = {
  facebook: { label: "Facebook", icon: FaFacebookF, className: "social-facebook" },
  youtube: { label: "YouTube", icon: FaYoutube, className: "social-youtube" },
  x: { label: "X", icon: FaXTwitter, className: "social-x" },
  twitter: { label: "X", icon: FaXTwitter, className: "social-x" },
  instagram: { label: "Instagram", icon: FaInstagram, className: "social-instagram" },
};


export default function Footer() {
  const [form, setForm] = useState({ nombre: "", email: "", mensaje: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  // El captcha solo se descarga cuando alguien empieza a escribir: ver el
  // comentario de TurnstileWidget.
  const [captchaActive, setCaptchaActive] = useState(false);
  const { t } = useLanguage();
  const { enviarMensajeContacto, siteSettings } = useContent();
  const currentYear = new Date().getFullYear();
  const place = siteSettings?.place || {};
  const contact = siteSettings?.contact || {};
  const socialLinks = Object.entries(siteSettings?.social || {}).flatMap(
    ([key, href]) => {
      const config = SOCIAL_CONFIG[key];
      return config && typeof href === "string" && href.trim()
        ? [{ ...config, href: href.trim() }]
        : [];
    },
  );

  const normalizeText = (value) =>
    String(value || "")
      .replace(/\s+/g, " ")
      .trim();

  const isValidEmail = (value) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (sending) {
      return;
    }

    const nombre = normalizeText(form.nombre).slice(0, 80);
    const email = normalizeText(form.email).slice(0, 120);
    const mensaje = normalizeText(form.mensaje).slice(0, 1000);

    if (!nombre || !email || !mensaje) {
      setError(t("footer.form.required"));
      return;
    }

    if (!isValidEmail(email)) {
      setError(t("footer.form.invalidEmail"));
      return;
    }

    setSending(true);
    try {
      await enviarMensajeContacto({
        remitente: nombre,
        correo: email,
        consulta_sugerencia: mensaje,
        captchaToken,
      });
      setSent(true);
      setForm({ nombre: "", email: "", mensaje: "" });
      setTimeout(() => setSent(false), 4000);
    } catch {
      setError(t("footer.form.error"));
    } finally {
      setSending(false);
    }
  };

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          {/* Brand */}
          <div className="footer-brand">
            <div className="logo footer-logo">
              <div className="logo-icon">
                <SiteCrest alt={t("header.logoAlt")} />
              </div>
              <div className="logo-text">
                <div className="logo-title">{t("header.logoTitle")}</div>
                <div className="logo-subtitle">{t("header.logoSubtitle")}</div>
              </div>
            </div>
            {place.description && <p>{place.description}</p>}
            {socialLinks.length > 0 && <div className="footer-social">
              {socialLinks.map(({ label, href, icon, className }) => (
                <a
                  key={label}
                  href={href}
                  className={`social-btn ${className}`}
                  title={label}
                  aria-label={label}
                  target="_blank"
                  rel="noreferrer"
                >
                  {createElement(icon)}
                </a>
              ))}
            </div>}
          </div>

          {/* Links rápidos */}
          <div>
            <h4>{t("footer.discoverTitle")}</h4>
            <ul className="footer-links">
              <li>
                <Link to="/eventos">{t("footer.links.events").replace(/\b\d{4}\b/, "").trim()}</Link>
              </li>
              <li>
                <Link to="/informacion">{t("footer.links.touristInfo")}</Link>
              </li>
              <li>
                <Link to="/galeria">{t("footer.links.gallery")}</Link>
              </li>
              <li>
                <Link to="/actividades">{t("footer.links.activities")}</Link>
              </li>
            </ul>
          </div>

          {/* Contacto */}
          {Object.values(contact).some(Boolean) && <div>
            <h4>{t("footer.contactTitle")}</h4>
            {contact.address && <div className="footer-contact-item">
              <FaMapMarkerAlt className="inline-icon" aria-hidden="true" />
              {contact.address}
            </div>}
            {contact.phone && <div className="footer-contact-item">
              <FaPhoneAlt className="inline-icon" aria-hidden="true" />
              {contact.phone}
            </div>}
            {contact.email && <div className="footer-contact-item">
              <FaEnvelope className="inline-icon" aria-hidden="true" />
              {contact.email}
            </div>}
            {contact.schedule && <div className="footer-contact-item">
              <FaClock className="inline-icon" aria-hidden="true" />
              {contact.schedule}
            </div>}
          </div>}

          {/* Formulario */}
          <div>
            <h4>{t("footer.writeUsTitle")}</h4>
            {sent ? (
              <div className="footer-success">
                <FaCheckCircle className="inline-icon" aria-hidden="true" />
                {t("footer.messageSent")}
              </div>
            ) : (
              <form
                className="contact-form"
                onSubmit={handleSubmit}
                onFocusCapture={() => setCaptchaActive(true)}
                onPointerDownCapture={() => setCaptchaActive(true)}
              >
                {error && (
                  <div
                    className="login-error form-error"
                    role="alert"
                    aria-live="polite"
                  >
                    {error}
                  </div>
                )}
                <input
                  type="text"
                  placeholder={t("footer.form.namePlaceholder")}
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  required
                  maxLength={80}
                  disabled={sending}
                />
                <input
                  type="email"
                  placeholder={t("footer.form.emailPlaceholder")}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  maxLength={120}
                  disabled={sending}
                />
                <textarea
                  placeholder={t("footer.form.messagePlaceholder")}
                  value={form.mensaje}
                  onChange={(e) =>
                    setForm({ ...form, mensaje: e.target.value })
                  }
                  required
                  maxLength={1000}
                  disabled={sending}
                />
                <TurnstileWidget onToken={setCaptchaToken} active={captchaActive} />
                <button
                  type="submit"
                  className="btn btn-gold btn-full"
                  disabled={sending}
                >
                  <FaPaperPlane className="inline-icon" aria-hidden="true" />
                  {sending ? t("footer.sending") : t("footer.sendMessage")}
                </button>
              </form>
            )}
          </div>
        </div>

        <hr className="footer-divider" />
        <div className="footer-bottom">
          <span>© {currentYear} {place.name || "Promoweapp"}</span>
          <span>{t("footer.developmentCredit")}</span>
        </div>
      </div>
    </footer>
  );
}
