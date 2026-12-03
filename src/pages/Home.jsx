import { lazy, Suspense, useEffect, useRef, useState } from "react";
import Header from "../components/Header";
import HeroCarousel from "../components/HeroCarousel";
import QueHacer from "../components/QueHacer";
import Eventos from "../components/Eventos";
import Footer from "../components/Footer";
import { useContent } from "../context/useContent";
import { useLanguage } from "../context/useLanguage";

const MapaGeoreferencial = lazy(() => import("../components/MapaGeoreferencial"));
const Generalidades = lazy(() => import("../components/Generalidades"));
const Galeria = lazy(() => import("../components/Galeria"));
const SatisfactionSurvey = lazy(() => import("../components/SatisfactionSurvey"));

/**
 * `ready` evita una trampa sutil: el contenido llega por RTDB después del primer
 * render, así que durante ese instante la página está casi vacía y todas las
 * secciones diferidas quedan dentro del viewport. El observer se disparaba ahí y
 * montaba el mapa y la galería aunque, con el layout ya asentado, estuvieran a
 * 2000 px de distancia. Solo se observa cuando el layout es el definitivo.
 */
function DeferredSection({
  children,
  minHeight = 320,
  rootMargin = "500px 0px",
  ready = true,
}) {
  const [visible, setVisible] = useState(() => !window.IntersectionObserver);
  const elementRef = useRef(null);

  useEffect(() => {
    if (visible || !ready || !window.IntersectionObserver) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin },
    );
    if (elementRef.current) observer.observe(elementRef.current);
    return () => observer.disconnect();
  }, [ready, rootMargin, visible]);

  return (
    <div ref={elementRef} style={{ minHeight: visible ? undefined : minHeight }}>
      {visible ? <Suspense fallback={null}>{children}</Suspense> : null}
    </div>
  );
}

/**
 * La franja de estadísticas es opcional y se configura desde el panel, así que
 * su altura no se conoce hasta que responde RTDB. Si aparece después del primer
 * pintado empuja toda la página hacia abajo y devuelve el CLS que el esqueleto
 * del hero acaba de eliminar. Se recuerda la altura medida en la visita
 * anterior —por tramo de ancho de viewport, porque la rejilla reflowa— y se
 * reserva ese hueco exacto mientras carga. Si la franja no existe, el valor
 * memorizado es 0 y no se reserva nada.
 */
const STATS_HEIGHT_KEY = "visit-santa-rosa-stats-height";

function viewportBucket() {
  return Math.round(window.innerWidth / 120);
}

function readReservedStatsHeight() {
  try {
    const [bucket, height] = String(
      window.localStorage.getItem(STATS_HEIGHT_KEY) || "",
    ).split(":");
    if (Number(bucket) !== viewportBucket()) return 0;
    const parsed = Number(height);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function rememberStatsHeight(height) {
  try {
    window.localStorage.setItem(STATS_HEIGHT_KEY, `${viewportBucket()}:${height}`);
  } catch {
    // Modo privado: la reserva es solo una optimización.
  }
}

function formatMetric(value, locale) {
  return new Intl.NumberFormat(locale).format(Number(value || 0));
}

function AnimatedStatNumber({ value, suffix = "", locale }) {
  const numericValue = Number(value || 0);
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [displayValue, setDisplayValue] = useState(numericValue);
  const displayValueRef = useRef(numericValue);

  useEffect(() => {
    if (reducedMotion) return undefined;
    const startValue = displayValueRef.current;
    const difference = numericValue - startValue;
    if (difference === 0) return undefined;
    const startedAt = performance.now();
    let frameId;
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / 700, 1);
      const nextValue = startValue + difference * (1 - Math.pow(1 - progress, 3));
      displayValueRef.current = nextValue;
      setDisplayValue(nextValue);
      if (progress < 1) frameId = requestAnimationFrame(tick);
    };
    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [numericValue, reducedMotion]);

  return (
    <span className="stat-number">
      {formatMetric(Math.round(reducedMotion ? numericValue : displayValue), locale)}
      {suffix}
    </span>
  );
}

function SiteStat({ statKey, value }) {
  const { locale, t } = useLanguage();
  const descriptor = value && typeof value === "object" ? value : {};
  const rawValue = descriptor.value ?? value;
  if (rawValue === undefined || rawValue === null || rawValue === "") return null;
  const numericValue = Number(rawValue);
  const translatedLabel = t(`home.stats.${statKey}`);

  return (
    <div className="stat-item">
      {Number.isFinite(numericValue) ? (
        <AnimatedStatNumber value={numericValue} suffix={descriptor.suffix || ""} locale={locale} />
      ) : (
        <span className="stat-number">{String(rawValue)}</span>
      )}
      <div className="stat-label">
        {descriptor.label || (translatedLabel.startsWith("home.stats.") ? statKey : translatedLabel)}
      </div>
    </div>
  );
}

export default function Home() {
  const { siteSettings, loading } = useContent();
  // Hasta que no llega el contenido el layout no es el real: ver DeferredSection.
  const layoutReady = !loading;
  const stats = Object.entries(siteSettings?.stats || {}).filter(([, entry]) => {
    const value = entry && typeof entry === "object" ? entry.value : entry;
    return value !== undefined && value !== null && value !== "";
  });

  const statsRef = useRef(null);
  const [reservedStatsHeight] = useState(readReservedStatsHeight);

  useEffect(() => {
    if (loading) return;
    rememberStatsHeight(
      Math.round(statsRef.current?.getBoundingClientRect().height || 0),
    );
  }, [loading, stats.length]);

  return (
    <>
      <Header />
      <main>
        <HeroCarousel />
        {loading ? (
          reservedStatsHeight > 0 && (
            <div
              className="quick-stats quick-stats-reserve"
              style={{ height: reservedStatsHeight }}
              aria-hidden="true"
            />
          )
        ) : (
          stats.length > 0 && (
            <div className="quick-stats" ref={statsRef}>
              <div className="container">
                <div className="stats-grid">
                  {stats.map(([key, value]) => (
                    <SiteStat key={key} statKey={key} value={value} />
                  ))}
                </div>
              </div>
            </div>
          )
        )}
        <QueHacer />
        {/* Leaflet más sus teselas eran 21 peticiones que se pedían con el
            margen de 500 px aunque el visitante nunca bajara hasta el mapa. */}
        <DeferredSection minHeight={560} rootMargin="120px 0px" ready={layoutReady}>
          <MapaGeoreferencial />
        </DeferredSection>
        <Eventos />
        <DeferredSection ready={layoutReady}>
          <Generalidades />
        </DeferredSection>
        <DeferredSection ready={layoutReady}>
          <Galeria />
        </DeferredSection>
        <DeferredSection ready={layoutReady}>
          <SatisfactionSurvey />
        </DeferredSection>
      </main>
      <Footer />
    </>
  );
}
