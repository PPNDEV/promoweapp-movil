import { useCallback, useEffect, useState } from "react";
import { FaPause, FaPlay } from "react-icons/fa";
import { useContent } from "../context/useContent";
import { useLanguage } from "../context/useLanguage";
import { HERO_SIZES, heroSrcSet } from "../utils/heroImage";

const SLIDE_AUTO_ADVANCE_MS = 5000;

/**
 * El navegador descarga toda imagen presente en el DOM dentro del viewport, y
 * las diapositivas del hero lo están todas a la vez porque van superpuestas.
 * Con loading="lazy" no se ahorraba nada: montar las cuatro costaba ~3 MB en la
 * primera carga.
 *
 * La activa se renderiza siempre; las demás solo entran al DOM cuando se han
 * precargado. La siguiente se precarga en cuanto la actual termina de cargar y
 * el navegador está ocioso, así que la transición se mantiene instantánea sin
 * competir con el LCP.
 */
/**
 * Quien navega con ahorro de datos activado o por una red 2G no debería pagar
 * las diapositivas que quizá no llegue a ver: son ~80 KB cada una. La activa se
 * pinta igual; solo se renuncia a que la transición sea instantánea.
 */
function prefersFrugalData() {
  const connection = navigator.connection;
  if (!connection) return false;
  return Boolean(connection.saveData) || /(^|-)2g$/.test(connection.effectiveType || "");
}

function useHeroSlidePreload(activeIndex, total) {
  const [preloaded, setPreloaded] = useState(() => new Set());
  const [loadedIndexes, setLoadedIndexes] = useState(() => new Set());

  const markLoaded = useCallback((index) => {
    setLoadedIndexes((previous) => {
      if (previous.has(index)) return previous;
      const next = new Set(previous);
      next.add(index);
      return next;
    });
  }, []);

  useEffect(() => {
    if (total <= 1 || !loadedIndexes.has(activeIndex) || prefersFrugalData()) {
      return undefined;
    }
    const upcoming = (activeIndex + 1) % total;
    if (upcoming === activeIndex || preloaded.has(upcoming)) return undefined;

    const preloadUpcoming = () => {
      setPreloaded((previous) => {
        if (previous.has(upcoming)) return previous;
        const next = new Set(previous);
        next.add(upcoming);
        return next;
      });
    };

    if (typeof window.requestIdleCallback === "function") {
      const handle = window.requestIdleCallback(preloadUpcoming, { timeout: 1200 });
      return () => window.cancelIdleCallback(handle);
    }
    const handle = window.setTimeout(preloadUpcoming, 600);
    return () => window.clearTimeout(handle);
  }, [activeIndex, loadedIndexes, preloaded, total]);

  return { preloaded, markLoaded };
}

export default function HeroCarousel() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollFade, setScrollFade] = useState(0);
  const { heroSlides, loading } = useContent();
  const { t } = useLanguage();
  const activeIndex = heroSlides.length ? current % heroSlides.length : 0;
  const { preloaded, markLoaded } = useHeroSlidePreload(activeIndex, heroSlides.length);

  const next = useCallback(() => {
    setCurrent((value) => (heroSlides.length ? (value + 1) % heroSlides.length : 0));
  }, [heroSlides.length]);
  const prev = useCallback(() => {
    setCurrent((value) =>
      heroSlides.length ? (value - 1 + heroSlides.length) % heroSlides.length : 0,
    );
  }, [heroSlides.length]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    if (heroSlides.length <= 1 || paused || reducedMotion) return undefined;
    const timer = window.setTimeout(next, SLIDE_AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, heroSlides.length, next, paused, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return undefined;
    let frameId = 0;
    const updateFade = () => {
      frameId = 0;
      setScrollFade(Math.min(1, Math.max(0, window.scrollY / 480)));
    };
    const handleScroll = () => {
      if (!frameId) frameId = window.requestAnimationFrame(updateFade);
    };
    updateFade();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, [reducedMotion]);

  // Ver PERFORMANCE_GUIDE.md, regla 1.
  // El hero ocupa 100vh, pero las diapositivas llegan por RTDB después del
  // primer render. Devolver null mientras tanto dejaba «Qué hacer» pegado a la
  // cabecera y lo empujaba 823 px al llegar el contenido: ese único salto era
  // todo el CLS de la portada (1.0 en móvil, 0.70 en escritorio). El esqueleto
  // reserva exactamente el mismo alto, así que ya no hay desplazamiento.
  if (!heroSlides.length) {
    return loading ? <section className="hero hero-skeleton" aria-hidden="true" /> : null;
  }

  return (
    <section
      className="hero"
      aria-roledescription="carrusel"
      aria-label={t("hero.coverAria")}
      style={{
        "--hero-image-opacity": 1 - (reducedMotion ? 0 : scrollFade) * 0.9,
        "--hero-image-scale": 1 + (reducedMotion ? 0 : scrollFade) * 0.08,
      }}
    >
      {heroSlides.map((slide, index) => {
        const isActive = index === activeIndex;
        // La activa siempre se pinta; el resto, solo una vez precargadas.
        if (!isActive && !preloaded.has(index)) return null;
        return (
          <div
            key={slide.id || slide.bg}
            className={`hero-slide ${isActive ? "active" : ""}`}
            aria-hidden={!isActive}
          >
            <img
              src={slide.bg}
              srcSet={heroSrcSet(slide)}
              sizes={heroSrcSet(slide) ? HERO_SIZES : undefined}
              alt={slide.alt || ""}
              className="hero-slide-bg"
              loading="eager"
              decoding="async"
              fetchPriority={isActive ? "high" : "low"}
              onLoad={() => markLoaded(index)}
              onError={() => markLoaded(index)}
            />
          </div>
        );
      })}

      {heroSlides.length > 1 && (
        <>
          <button
            type="button"
            className="hero-arrow-btn hero-prev"
            onClick={prev}
            aria-label={t("hero.prevSlide")}
          >
            ‹
          </button>
          <button
            type="button"
            className="hero-arrow-btn hero-next"
            onClick={next}
            aria-label={t("hero.nextSlide")}
          >
            ›
          </button>
          <div className="hero-arrows">
            {heroSlides.map((slide, index) => (
              <button
                key={slide.id || index}
                type="button"
                className={`hero-dot ${index === activeIndex ? "active" : ""}`}
                onClick={() => setCurrent(index)}
                aria-label={`${t("hero.goToSlide")} ${index + 1}`}
                aria-current={index === activeIndex ? "true" : undefined}
              />
            ))}
          </div>
          <button
            type="button"
            className="hero-pause-btn"
            onClick={() => setPaused((value) => !value)}
            aria-label={paused ? t("hero.resume") : t("hero.pause")}
            aria-pressed={paused}
          >
            {paused ? <FaPlay aria-hidden="true" /> : <FaPause aria-hidden="true" />}
          </button>
        </>
      )}
    </section>
  );
}
