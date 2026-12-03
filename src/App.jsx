import { lazy, Suspense, useEffect } from "react";
import {
  BrowserRouter,
  Link,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ContentProvider } from "./context/ContentContext";
import { LanguageProvider } from "./context/LanguageContext";
import { useAuth } from "./context/useAuth";
import { useContent } from "./context/useContent";
import { recordVisit } from "./services/visitCounter";
import { getContentDetails } from "./utils/contentDetails";
import ErrorBoundary from "./components/ErrorBoundary";
import PrivacyConsent from "./components/PrivacyConsent";
import Header from "./components/Header";
import Footer from "./components/Footer";
import SiteCrest from "./components/SiteCrest";
import { useLanguage } from "./context/useLanguage";

const Home = lazy(() => import("./pages/Home"));
const ExplorarPage = lazy(() => import("./pages/Explorar"));
const Login = lazy(() => import("./pages/Login"));
const RegistroEditor = lazy(() => import("./pages/RegistroEditor"));
const InformacionTuristica = lazy(() => import("./pages/InformacionTuristica"));
const ActividadesPage = lazy(() => import("./pages/Actividades"));
const GastronomiaPage = lazy(() => import("./pages/Gastronomia"));
const HospedajePage = lazy(() => import("./pages/Hospedaje"));
const TransportePage = lazy(() => import("./pages/Transporte"));
const FloraFaunaPage = lazy(() => import("./pages/FloraFauna"));
const EventosPage = lazy(() => import("./pages/Eventos"));
const ContentDetailPage = lazy(() => import("./pages/ContentDetail"));
const GaleriaPage = lazy(() => import("./pages/Galeria"));
const ResenasPage = lazy(() => import("./pages/Resenas"));
const AdminLayout = lazy(() => import("./admin/AdminLayout"));

function AppLoading({ label }) {
  const { t } = useLanguage();
  return (
    <div className="app-loading-screen" role="status" aria-live="polite">
      <div className="app-loading-card">
        <div className="app-loading-logo">
          <SiteCrest alt="Escudo de Santa Rosa" className="" eager width="72" height="88" />
        </div>
        <div className="app-loading-copy">
          <span>Promoweapp</span>
          <strong>{label || t("common.loading")}</strong>
        </div>
        <div className="app-loading-bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}

function PageWrapper({ title, children }) {
  return (
    <>
      <Header />
      <div className="page-shell">
        <div className="page-banner"><h1 className="page-banner-title">{title}</h1></div>
        <div className="container page-container">{children}</div>
      </div>
      <Footer />
    </>
  );
}

function CuentaEnRevision() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const status = user?.active === false ? "blocked" : user?.requestStatus;
  const copy = {
    blocked: [t("account.blockedTitle"), t("account.blockedMessage")],
    rejected: [t("account.rejectedTitle"), t("account.rejectedMessage")],
    pending: [t("account.pendingTitle"), t("account.pendingMessage")],
  }[status] || [t("account.viewerTitle"), t("account.viewerMessage")];

  return (
    <div className="app-loading-screen" role="status" aria-live="polite">
      <div className="app-loading-card account-status-card">
        <div className="app-loading-logo">
          <SiteCrest alt="Escudo de Santa Rosa" className="" eager width="72" height="88" />
        </div>
        <div className="app-loading-copy"><span>Promoweapp</span><strong>{copy[0]}</strong></div>
        <p>{copy[1]}</p>
        <div className="account-status-actions">
          <Link to="/" className="btn btn-outline">{t("pages.backHome")}</Link>
          <button type="button" className="btn btn-primary" onClick={logout}>{t("header.logout")}</button>
        </div>
      </div>
    </div>
  );
}

function PrivateRoute({ children }) {
  const { user, authReady, profileReady, canEditContent } = useAuth();
  const { t } = useLanguage();
  if (!authReady || (user && !profileReady)) {
    return <AppLoading label={t("account.checking")} />;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!canEditContent) return <CuentaEnRevision />;
  return children;
}

function VisitTracker() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (import.meta.env.VITE_DISABLE_VISIT_TRACKING !== "true" && !pathname.startsWith("/admin")) {
      void recordVisit(pathname).catch(() => {});
    }
  }, [pathname]);
  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);
  return null;
}

function setMeta(attribute, key, value) {
  let element = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!value) {
    element?.remove();
    return;
  }
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", value);
}

const DETAIL_TYPES = [
  "actividades",
  "eventos",
  "gastronomia",
  "hospedaje",
  "transporte",
  "flora-fauna",
  "destinos",
  "blog",
  "comoLlegar",
  "paquetes",
];

function RouteMeta() {
  const { pathname } = useLocation();
  const content = useContent();
  const { t } = useLanguage();

  useEffect(() => {
    const staticMeta = {
      "/": ["Promoweapp", t("explore.subtitle")],
      "/explorar": [`${t("explore.title")} | Promoweapp`, t("explore.subtitle")],
      "/gastronomia": [`${t("modules.gastronomia.title")} | Promoweapp`, t("modules.gastronomia.subtitle")],
      "/hospedaje": [`${t("modules.hospedajes.title")} | Promoweapp`, t("modules.hospedajes.subtitle")],
      "/eventos": [`${t("modules.eventos.title")} | Promoweapp`, t("modules.eventos.subtitle")],
      "/resenas": [`${t("reviews.title")} | Promoweapp`, t("reviews.moderation")],
      "/actividades": [`${t("modules.actividades.title")} | Promoweapp`, t("modules.actividades.subtitle")],
      "/transporte": [`${t("modules.cooperativas.title")} | Promoweapp`, t("modules.cooperativas.subtitle")],
      "/flora-fauna": [`${t("modules.floraFauna.title")} | Promoweapp`, t("modules.floraFauna.subtitle")],
      "/galeria": [`${t("pages.gallery")} | Promoweapp`, t("modules.galeria.subtitle")],
      "/informacion": [`${t("information.title")} | Promoweapp`, t("information.emptyMessage")],
    };
    const detail = DETAIL_TYPES
      .flatMap((type) => getContentDetails(type, content, t))
      .find((item) => item.href === pathname);
    const placeName = content.siteSettings?.place?.name || "Promoweapp";
    const [defaultTitle, defaultDescription] = staticMeta[pathname] || [
      placeName,
      t("explore.subtitle"),
    ];
    const title = detail ? `${detail.title} | ${placeName}` : defaultTitle;
    const description = detail?.description || defaultDescription;
    const canonical = `${window.location.origin}${pathname}`;

    document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", canonical);
    setMeta("property", "og:image", detail?.image || "");
    let canonicalLink = document.querySelector('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement("link");
      canonicalLink.rel = "canonical";
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.href = canonical;

    let structuredData = document.getElementById("route-structured-data");
    if (!structuredData) {
      structuredData = document.createElement("script");
      structuredData.id = "route-structured-data";
      structuredData.type = "application/ld+json";
      document.head.appendChild(structuredData);
    }
    const schema = {
      "@context": "https://schema.org",
      "@type": detail
        ? detail.moduleKey === "eventos" ? "Event" : "TouristAttraction"
        : pathname === "/" ? "TouristDestination" : "CollectionPage",
      name: detail?.title || placeName,
      description,
      url: canonical,
      ...(detail?.image ? { image: detail.image } : {}),
      ...(detail && detail.latitude !== null && detail.longitude !== null
        ? { geo: { "@type": "GeoCoordinates", latitude: detail.latitude, longitude: detail.longitude } }
        : {}),
    };
    structuredData.textContent = JSON.stringify(schema).replace(/</g, "\\u003c");
  }, [content, pathname, t]);
  return null;
}

function NotFound() {
  const { t } = useLanguage();
  return (
    <PageWrapper title={t("pages.notFound")}>
      <p>{t("pages.notFoundMessage")}</p>
      <Link className="btn btn-primary" to="/">{t("pages.backHome")}</Link>
    </PageWrapper>
  );
}

function AppRoutes() {
  return (
    <Suspense fallback={<AppLoading />}>
      <ScrollToTop />
      <VisitTracker />
      <RouteMeta />
      <PrivacyConsent />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/explorar" element={<ExplorarPage />} />
        <Route path="/explorar/:contentType/:slug" element={<ContentDetailPage />} />
        <Route path="/gastronomia" element={<GastronomiaPage />} />
        <Route path="/gastronomia/:slug" element={<ContentDetailPage type="gastronomia" />} />
        <Route path="/hospedaje" element={<HospedajePage />} />
        <Route path="/hospedaje/:slug" element={<ContentDetailPage type="hospedaje" />} />
        <Route path="/transporte" element={<TransportePage />} />
        <Route path="/transporte/:slug" element={<ContentDetailPage type="transporte" />} />
        <Route path="/flora-fauna" element={<FloraFaunaPage />} />
        <Route path="/flora-fauna/:slug" element={<ContentDetailPage type="flora-fauna" />} />
        <Route path="/actividades" element={<ActividadesPage />} />
        <Route path="/actividades/:slug" element={<ContentDetailPage type="actividades" />} />
        <Route path="/eventos" element={<EventosPage />} />
        <Route path="/eventos/:slug" element={<ContentDetailPage type="eventos" />} />
        <Route path="/informacion" element={<InformacionTuristica />} />
        <Route path="/galeria" element={<GaleriaPage />} />
        <Route path="/resenas" element={<ResenasPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro-editor" element={<RegistroEditor />} />
        <Route path="/admin/*" element={<PrivateRoute><AdminLayout /></PrivateRoute>} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <ErrorBoundary>
          <ContentProvider>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </ContentProvider>
        </ErrorBoundary>
      </LanguageProvider>
    </BrowserRouter>
  );
}
