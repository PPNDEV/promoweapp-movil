import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { FaChevronDown } from "react-icons/fa6";
import { FaCog, FaLock } from "react-icons/fa";
import { useAuth } from "../context/useAuth";
import { useLanguage } from "../context/useLanguage";
import SiteCrest from "./SiteCrest";

const navLinks = [
  { key: "home", to: "/" },
  { key: "destinations", to: "/explorar" },
  { key: "gastronomy", to: "/gastronomia" },
  { key: "lodging", to: "/hospedaje" },
  { key: "transport", to: "/transporte" },
  { key: "events", to: "/eventos" },
  { key: "floraFauna", to: "/flora-fauna" },
  { key: "activities", to: "/actividades" },
  { key: "gallery", to: "/galeria" },
  { key: "reviews", to: "/resenas" },
];


export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false);
  const [isHeaderHidden, setIsHeaderHidden] = useState(false);
  const { user, logout } = useAuth();
  const { availableLanguages, language, setLanguage, t } = useLanguage();
  const location = useLocation();
  const languageMenuRef = useRef(null);
  const isHome = location.pathname === "/";
  const currentLocation = `${location.pathname}${location.hash}`;

  const activeLanguage = useMemo(
    () =>
      availableLanguages.find(
        (languageOption) => languageOption.code === language,
      ) || availableLanguages[0],
    [availableLanguages, language],
  );

  useEffect(() => {
    const onPointerDown = (event) => {
      if (
        languageMenuRef.current &&
        !languageMenuRef.current.contains(event.target)
      ) {
        setLanguageMenuOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setLanguageMenuOpen(false);
        setMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDelta = currentScrollY - lastScrollY;

      if (currentScrollY <= 72 || menuOpen || languageMenuOpen) {
        setIsHeaderHidden(false);
      } else if (scrollDelta > 8) {
        setIsHeaderHidden(true);
      } else if (scrollDelta < -8) {
        setIsHeaderHidden(false);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [languageMenuOpen, menuOpen]);

  return (
    <>

      <header
        className={`header ${isHome ? "header-home" : "header-page"} ${
          isHeaderHidden ? "header-scroll-hidden" : ""
        }`}
      >
        <div className="header-inner">
          {/* Logo */}
          <Link to="/" className="logo">
            <div className="logo-icon">
              <SiteCrest alt={t("header.logoAlt")} eager />
            </div>
            <div className="logo-text">
              <div className="logo-title">{t("header.logoTitle")}</div>
              <div className="logo-subtitle">{t("header.logoSubtitle")}</div>
            </div>
          </Link>

          {/* Nav */}
          <nav id="primary-navigation" className={`nav ${menuOpen ? "open" : ""}`}>
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-link ${
                  link.to === "/"
                    ? location.pathname === "/" && !location.hash
                      ? "active"
                      : ""
                    : currentLocation === link.to
                      ? "active"
                      : ""
                }`}
                onClick={() => setMenuOpen(false)}
              >
                {t(`header.nav.${link.key}`)}
              </Link>
            ))}
          </nav>

          {/* Acciones */}
          <div className="header-actions">
            <div className="language-picker" ref={languageMenuRef}>
              {/* El nombre accesible incluye el texto visible ("ES") porque si
                  no coinciden axe marca label-content-name-mismatch: quien
                  navega por voz dictando "pulsa ES" no hallaría el control. */}
              <button
                type="button"
                className="language-picker-trigger"
                aria-label={`${t("header.languageSwitcherAria")} (${activeLanguage?.code?.toUpperCase() || ""})`}
                aria-expanded={languageMenuOpen}
                aria-haspopup="menu"
                onClick={() => setLanguageMenuOpen((current) => !current)}
              >
                <span className="language-picker-value">
                  <img
                    src={activeLanguage?.flagIcon}
                    alt=""
                    aria-hidden="true"
                    className="language-picker-flag"
                    decoding="async"
                  />
                  <span>{activeLanguage?.code?.toUpperCase()}</span>
                </span>
                <FaChevronDown
                  className="language-picker-chevron"
                  aria-hidden="true"
                />
              </button>

              {languageMenuOpen && <div
                className={`language-picker-menu ${languageMenuOpen ? "open" : ""}`}
                role="menu"
                aria-label={t("header.languageSwitcherAria")}
              >
                {availableLanguages.map((languageOption) => (
                  <button
                    key={languageOption.code}
                    type="button"
                    className={`language-picker-item ${language === languageOption.code ? "active" : ""}`}
                    onClick={() => {
                      setLanguage(languageOption.code);
                      setLanguageMenuOpen(false);
                    }}
                    role="menuitemradio"
                    aria-checked={language === languageOption.code}
                  >
                    <img
                      src={languageOption.flagIcon}
                      alt=""
                      aria-hidden="true"
                      className="language-picker-item-flag"
                      decoding="async"
                    />
                    <span>{languageOption.label}</span>
                  </button>
                ))}
              </div>}
            </div>

            {user ? (
              <>
                <Link to="/admin" className="nav-link admin-link">
                  <FaCog className="inline-icon" aria-hidden="true" />
                  {t("header.admin")}
                </Link>
                <button onClick={logout} className="btn btn-outline btn-outline-light">
                  {t("header.logout")}
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="nav-link nav-link-muted"
              >
                <FaLock className="inline-icon" aria-hidden="true" />
                {t("header.admin")}
              </Link>
            )}
            <button
              className="hamburger"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={t("header.menu")}
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
