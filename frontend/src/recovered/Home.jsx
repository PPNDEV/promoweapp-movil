// Recuperado de Home-BG-FZQEo.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  d as preloadModule,
  m as loadReact,
  r as Link,
  s as useLocation,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  F as Icon_F,
  K as Icon_K,
  Y as Icon_Y,
  _ as Icon__,
  r as Icon_r,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  contentHref,
  useContent,
  useLanguage,
  Header,
  Footer,
} from "./App.jsx";
import { t as Component_h } from "./ContentImage.jsx";
import { translateEditorialTree } from "../locales/editorial-translations.js";
import { surveySectionId } from "../lib/visitorPreferences.js";

const androidDownload = {
  url: "https://firebasestorage.googleapis.com/v0/b/promoweapp.firebasestorage.app/o/descargas%2Fandroid%2F1.0.2-098cb71%2FPromoweapp.apk?alt=media&token=6c2a5a4a-e404-4b67-bf1e-646cc8b9480e",
  sizeMB: 65.8,
};

var React = e(loadReact(), 1),
  _ = `100vw`;
function heroSrcSet(e) {
  let t = new Map();
  if (
    (e.thumbnail && e.thumbnail !== e.bg && t.set(e.thumbnail, 640),
    e.card && t.set(e.card, 1024),
    e.wide && t.set(e.wide, 1152),
    e.bg && t.set(e.bg, 1920),
    !(t.size < 2))
  )
    return [...t].map(([e, t]) => `${e} ${t}w`).join(`, `);
}
var jsxRuntime = loadJsxRuntime(),
  b = 5e3;
function slowConnection() {
  let e = navigator.connection;
  return e ? !!e.saveData || /(^|-)2g$/.test(e.effectiveType || ``) : !1;
}
function useSlidePreload(e, t) {
  let [n, r] = (0, React.useState)(() => new Set()),
    [i, a] = (0, React.useState)(() => new Set()),
    o = (0, React.useCallback)((e) => {
      a((t) => {
        if (t.has(e)) return t;
        let n = new Set(t);
        return (n.add(e), n);
      });
    }, []);
  return (
    (0, React.useEffect)(() => {
      if (t <= 1 || !i.has(e) || slowConnection()) return;
      let a = (e + 1) % t;
      if (a === e || n.has(a)) return;
      let o = () => {
        r((e) => {
          if (e.has(a)) return e;
          let t = new Set(e);
          return (t.add(a), t);
        });
      };
      if (typeof window.requestIdleCallback == `function`) {
        let e = window.requestIdleCallback(o, {
          timeout: 1200,
        });
        return () => window.cancelIdleCallback(e);
      }
      let s = window.setTimeout(o, 600);
      return () => window.clearTimeout(s);
    }, [e, i, n, t]),
    {
      preloaded: n,
      markLoaded: o,
    }
  );
}
function HeroCarousel() {
  let [e, t] = (0, React.useState)(0),
    [n, r] = (0, React.useState)(!1),
    [i, a] = (0, React.useState)(!1),
    [c, l] = (0, React.useState)(0),
    { heroSlides: u, loading: p } = useContent(),
    { t: m } = useLanguage(),
    h = u.length ? e % u.length : 0,
    { preloaded: x, markLoaded: C } = useSlidePreload(h, u.length),
    w = (0, React.useCallback)(() => {
      t((e) => (u.length ? (e + 1) % u.length : 0));
    }, [u.length]),
    T = (0, React.useCallback)(() => {
      t((e) => (u.length ? (e - 1 + u.length) % u.length : 0));
    }, [u.length]);
  return (
    (0, React.useEffect)(() => {
      let e = window.matchMedia(`(prefers-reduced-motion: reduce)`),
        t = () => a(e.matches);
      return (
        t(),
        e.addEventListener?.(`change`, t),
        () => e.removeEventListener?.(`change`, t)
      );
    }, []),
    (0, React.useEffect)(() => {
      if (u.length <= 1 || n || i) return;
      let e = window.setTimeout(w, b);
      return () => window.clearTimeout(e);
    }, [h, u.length, w, n, i]),
    (0, React.useEffect)(() => {
      if (i) return;
      let e = 0,
        t = () => {
          ((e = 0), l(Math.min(1, Math.max(0, window.scrollY / 480))));
        },
        n = () => {
          e ||= window.requestAnimationFrame(t);
        };
      return (
        t(),
        window.addEventListener(`scroll`, n, {
          passive: !0,
        }),
        () => {
          (window.removeEventListener(`scroll`, n),
            e && window.cancelAnimationFrame(e));
        }
      );
    }, [i]),
    u.length ? (
      <section
        className={`hero`}
        aria-roledescription={`carrusel`}
        aria-label={m(`hero.coverAria`)}
        style={{
          "--hero-image-opacity": 1 - (i ? 0 : c) * 0.9,
          "--hero-image-scale": 1 + (i ? 0 : c) * 0.08,
        }}
      >
        {u.map((e, t) => {
          let n = t === h;
          return !n && !x.has(t) ? null : (
            <div
              key={e.id || e.bg}
              className={`hero-slide ${n ? `active` : ``}`}
              aria-hidden={!n}
            >
              <img
                src={e.bg}
                srcSet={heroSrcSet(e)}
                sizes={heroSrcSet(e) ? _ : void 0}
                alt={e.alt || ``}
                className={`hero-slide-bg`}
                loading={`eager`}
                decoding={`async`}
                fetchPriority={n ? `high` : `low`}
                onLoad={() => C(t)}
                onError={() => C(t)}
              />
            </div>
          );
        })}
        {u.length > 1 && (
          <jsxRuntime.Fragment>
            <button
              type={`button`}
              className={`hero-arrow-btn hero-prev`}
              onClick={T}
              aria-label={m(`hero.prevSlide`)}
            >{`‹`}</button>
            <button
              type={`button`}
              className={`hero-arrow-btn hero-next`}
              onClick={w}
              aria-label={m(`hero.nextSlide`)}
            >{`›`}</button>
            <div className={`hero-arrows`}>
              {u.map((e, n) => (
                <button
                  key={e.id || n}
                  type={`button`}
                  className={`hero-dot ${n === h ? `active` : ``}`}
                  onClick={() => t(n)}
                  aria-label={`${m(`hero.goToSlide`)} ${n + 1}`}
                  aria-current={n === h ? `true` : void 0}
                />
              ))}
            </div>
            <button
              type={`button`}
              className={`hero-pause-btn`}
              onClick={() => r((e) => !e)}
              aria-label={m(n ? `hero.resume` : `hero.pause`)}
              aria-pressed={n}
            >
              {n ? (
                <Icon_Y aria-hidden={`true`} />
              ) : (
                <Icon_K aria-hidden={`true`} />
              )}
            </button>
          </jsxRuntime.Fragment>
        )}
      </section>
    ) : p ? (
      <section className={`hero hero-skeleton`} aria-hidden={`true`} />
    ) : null
  );
}
function ActivitiesTeaser() {
  let { t: e, language } = useLanguage(),
    { actividades: t = [], sections: n, siteSettings: i } = useContent(),
    a = t.slice(0, 4),
    o = translateEditorialTree(n?.actividades || {}, language),
    s = i?.place || {};
  return a.length === 0 && !o.descripcion ? null : (
    <section
      id={`que-hacer`}
      className={`activities-section activities-teaser`}
    >
      <div className={`container`}>
        <div className={`activities-teaser-header reveal`}>
          <div>
            {s.eyebrow && (
              <span className={`activities-kicker`}>{s.eyebrow}</span>
            )}
            <h2 className={`section-title`}>
              {s.activitiesTitle || e(`home.activitiesTitle`)}
            </h2>
            {s.activitiesSubtitle && (
              <p className={`section-subtitle`}>{s.activitiesSubtitle}</p>
            )}
          </div>
          <Link className={`btn btn-outline`} to={`/actividades`}>
            {e(`home.exploreActivities`)}
            <Icon_r className={`inline-icon`} aria-hidden={`true`} />
          </Link>
        </div>
        {o.descripcion && (
          <p className={`activities-teaser-intro reveal`}>{o.descripcion}</p>
        )}
        {a.length > 0 && (
          <div className={`activities-grid activities-grid-teaser`}>
            {a.map((e, t) => (
              <Link
                key={`${e.origin}-${e.id}`}
                className={`content-card-link`}
                to={contentHref(
                  `actividades`,
                  e,
                  e.title,
                  `actividades-${e.origin}`,
                )}
              >
                <article className={`activity-card reveal`}>
                  <div className={`activity-card-media`}>
                    <Component_h
                      src={e.image || e.thumbnail}
                      card={e.card}
                      thumbnail={e.thumbnail}
                      small={e.small}
                      alt={e.title}
                    />
                  </div>
                  <div className={`activity-card-body`}>
                    <div className={`activity-card-meta`}>
                      {(e.island || e.category) && (
                        <span className={`badge badge-ocean`}>
                          {e.island || e.category}
                        </span>
                      )}
                      <span className={`activity-card-index`}>
                        {String(t + 1).padStart(2, `0`)}
                      </span>
                    </div>
                    <h3>
                      <Icon__ className={`inline-icon`} aria-hidden={`true`} />
                      {e.title}
                    </h3>
                    {e.description && <p>{e.description}</p>}
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
function EventsSection() {
  let { t: e, language } = useLanguage(),
    { eventos: t = [], sections: n } = useContent(),
    i = t.slice(0, 3),
    localizedEvents = translateEditorialTree(n?.eventos || {}, language);
  return i.length === 0 ? null : (
    <section className={`section-gray`}>
      <div className={`container`}>
        <div className={`section-header reveal`}>
          <h2 className={`section-title`}>{e(`home.eventsTitle`)}</h2>
          {localizedEvents.descripcionGeneral && (
            <p className={`section-subtitle`}>{localizedEvents.descripcionGeneral}</p>
          )}
        </div>
        <div className={`eventos-grid`}>
          {i.map((t) => (
            <Link
              key={`${t.origin}-${t.id}`}
              className={`evento-card reveal`}
              to={contentHref(`eventos`, t, t.title, `eventos-${t.origin}`)}
            >
              <Component_h
                src={t.image || t.thumbnail}
                card={t.card}
                thumbnail={t.thumbnail}
                small={t.small}
                alt={t.title}
              />
              <div className={`evento-body`}>
                {(t.category || t.island) && (
                  <div className={`evento-chip`}>{t.category || t.island}</div>
                )}
                <h3>{t.title}</h3>
                {t.description && <p>{t.description}</p>}
                <span className={`evento-card-cta`}>
                  {e(`home.eventInfo`)}
                  {` `}
                  <Icon_r aria-hidden={`true`} />
                </span>
              </div>
            </Link>
          ))}
        </div>
        <div className={`cta-center`}>
          <Link to={`/eventos`} className={`btn btn-primary`}>
            <Icon_F className={`inline-icon`} aria-hidden={`true`} />
            {e(`common.viewAll`)}
          </Link>
        </div>
      </div>
    </section>
  );
}
var E = (0, React.lazy)(() =>
    preloadModule(() => import("./MapaGeoreferencial.jsx"), []),
  ),
  D = (0, React.lazy)(() =>
    preloadModule(() => import("./Generalidades.jsx"), []),
  ),
  O = (0, React.lazy)(() =>
    preloadModule(() => import("./HomeGallery.jsx"), []),
  ),
  Component_k = (0, React.lazy)(() =>
    preloadModule(() => import("./SatisfactionSurvey.jsx"), []),
  );
function LazySection({
  children: e,
  minHeight: t = 320,
  rootMargin: n = `500px 0px`,
  ready: r = !0,
  eager = false,
}) {
  let [i, a] = (0, React.useState)(() => !window.IntersectionObserver),
    o = (0, React.useRef)(null);
  return (
    (0, React.useEffect)(() => {
      if (i) return;
      if (eager) { a(true); return; }
      if (!r || !window.IntersectionObserver) return;
      let e = new IntersectionObserver(
        ([t]) => {
          t.isIntersecting && (a(!0), e.disconnect());
        },
        {
          rootMargin: n,
        },
      );
      return (o.current && e.observe(o.current), () => e.disconnect());
    }, [r, n, i, eager]),
    (
      <div
        ref={o}
        style={{
          minHeight: i ? void 0 : t,
        }}
      >
        {i ? <React.Suspense fallback={null}>{e}</React.Suspense> : null}
      </div>
    )
  );
}
var j = `visit-santa-rosa-stats-height`;
function M() {
  return Math.round(window.innerWidth / 120);
}
function N() {
  try {
    let [e, t] = String(window.localStorage.getItem(j) || ``).split(`:`);
    if (Number(e) !== M()) return 0;
    let n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}
function P(e) {
  try {
    window.localStorage.setItem(j, `${M()}:${e}`);
  } catch {}
}
function F(e, t) {
  return new Intl.NumberFormat(t).format(Number(e || 0));
}
function AnimatedStat({ value: e, suffix: t = ``, locale: n }) {
  let r = Number(e || 0),
    i = window.matchMedia?.(`(prefers-reduced-motion: reduce)`).matches,
    [a, o] = (0, React.useState)(r),
    s = (0, React.useRef)(r);
  return (
    (0, React.useEffect)(() => {
      if (i) return;
      let e = s.current,
        t = r - e;
      if (t === 0) return;
      let n = performance.now(),
        a,
        c = (r) => {
          let i = Math.min((r - n) / 700, 1),
            l = e + t * (1 - (1 - i) ** 3);
          ((s.current = l), o(l), i < 1 && (a = requestAnimationFrame(c)));
        };
      return ((a = requestAnimationFrame(c)), () => cancelAnimationFrame(a));
    }, [r, i]),
    (
      <span className={`stat-number`}>
        {F(Math.round(i ? r : a), n)}
        {t}
      </span>
    )
  );
}
function StatItem({ statKey: e, value: t }) {
  let { locale: n, t: r } = useLanguage(),
    i = t && typeof t == `object` ? t : {},
    a = i.value ?? t;
  if (a == null || a === ``) return null;
  let o = Number(a),
    s = r(`home.stats.${e}`);
  return (
    <div className={`stat-item`}>
      {Number.isFinite(o) ? (
        <AnimatedStat value={o} suffix={i.suffix || ``} locale={n} />
      ) : (
        <span className={`stat-number`}>{String(a)}</span>
      )}
      <div className={`stat-label`}>
        {i.label || (s.startsWith(`home.stats.`) ? e : s)}
      </div>
    </div>
  );
}
function Home() {
  const { t: translate, locale } = useLanguage();
  const surveyRequested = useLocation().hash === `#${surveySectionId}`;
  let { siteSettings: e, loading: t } = useContent(),
    n = !t,
    r = Object.entries(e?.stats || {}).filter(([, e]) => {
      let t = e && typeof e == `object` ? e.value : e;
      return t != null && t !== ``;
    }),
    i = (0, React.useRef)(null),
    [a] = (0, React.useState)(N);
  return (
    (0, React.useEffect)(() => {
      t || P(Math.round(i.current?.getBoundingClientRect().height || 0));
    }, [t, r.length]),
    (
      <jsxRuntime.Fragment>
        <Header />
        <main>
          <div className="home-cover">
            <HeroCarousel />
            <div className="home-android-download">
              <a className="btn home-android-download-link" href={androidDownload.url}>
                <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
                </svg>
                <span>
                  {translate("home.downloadAndroid")}
                  <small>APK · {F(androidDownload.sizeMB, locale)} MB</small>
                </span>
              </a>
            </div>
          </div>
          {t
            ? a > 0 && (
                <div
                  className={`quick-stats quick-stats-reserve`}
                  style={{
                    height: a,
                  }}
                  aria-hidden={`true`}
                />
              )
            : r.length > 0 && (
                <div className={`quick-stats`} ref={i}>
                  <div className={`container`}>
                    <div className={`stats-grid`}>
                      {r.map(([e, t]) => (
                        <StatItem key={e} statKey={e} value={t} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
          <ActivitiesTeaser />
          <LazySection minHeight={560} rootMargin={`120px 0px`} ready={n}>
            <E />
          </LazySection>
          <EventsSection />
          <LazySection ready={n}>
            <D />
          </LazySection>
          <LazySection ready={n}>
            <O />
          </LazySection>
          <LazySection ready={n} eager={surveyRequested}>
            <Component_k requested={surveyRequested} />
          </LazySection>
        </main>
        <Footer />
      </jsxRuntime.Fragment>
    )
  );
}
export { Home as default };
