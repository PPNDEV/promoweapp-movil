// Recuperado de ContentDetail-BeBIY4kd.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  l as useLocation,
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  H as Icon_H,
  P as Icon_P,
  c as Icon_c,
  n as Icon_n,
  r as Icon_r,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  findContentDetail,
  useContent,
  getModuleItems,
  useLanguage,
  Header,
  moduleBasePath,
  Footer,
} from "./App.jsx";
import { t as _ } from "./ContentImage.jsx";
import { t as Component_v } from "./GalleryLightbox.jsx";
import { googleMapsUrl, formatLodgingPrice } from "../lib/lodgingDetails.js";
import FavoriteButton from "../components/FavoriteButton.jsx";
import "../styles/public-utilities.css";
var y = e(loadReact(), 1),
  b = loadJsxRuntime();
function x(e) {
  return String(e || ``)
    .split(/\n+/)
    .map((e) => e.trim())
    .filter(Boolean);
}
function ContentDetail({ type: e }) {
  let { t: n, language } = useLanguage(),
    { slug: i, contentType: S } = useLocation(),
    C = e || S,
    w = useContent(),
    { loading: T } = w,
    [E, D] = (0, y.useState)(null),
    O = (0, y.useMemo)(() => findContentDetail(C, i, w, n), [C, i, w, n]),
    k = (0, y.useMemo)(() => x(O?.body), [O?.body]),
    A = (0, y.useMemo)(
      () =>
        getModuleItems(C, w, n)
          .filter((e) => e.slug !== i)
          .slice(0, 3),
      [C, i, w, n],
    ),
    j = moduleBasePath(C);
  return T ? (
    <b.Fragment>
      <Header />
      <main className={`content-detail-shell`}>
        <div className={`content-detail-loading`} role={`status`}>
          {n(`detail.loading`)}
        </div>
      </main>
      <Footer />
    </b.Fragment>
  ) : O ? (
    <b.Fragment>
      <Header />
      <main className={`content-detail-shell`}>
        <article className={`content-detail-article`}>
          <div className={`cd-hero${O.image ? `` : ` cd-hero-route`}`}>
            {O.image ? (
              <_
                className={`cd-hero-img`}
                src={O.image}
                card={O.card}
                thumbnail={O.thumbnail}
                small={O.small}
                sizes={`(max-width: 900px) 100vw, 900px`}
                alt={O.title}
                eager={!0}
              />
            ) : (
              <Icon_H className={`cd-hero-watermark`} aria-hidden={`true`} />
            )}
            <Link className={`cd-hero-back`} to={j}>
              <Icon_n aria-hidden={`true`} />
              {` `}
              {O.backLabel}
            </Link>
            <div className={`cd-hero-content`}>
              <span className={`cd-hero-kicker`}>{O.sectionLabel}</span>
              <span className={`badge badge-gold cd-hero-badge`}>
                {O.badge}
              </span>
              <h1>{O.title}</h1>
            </div>
          </div>
          <div className={`cd-body`}>
            <nav className="cd-visitor-actions" aria-label={{ es: "Acciones de la publicación", en: "Publication actions", pt: "Ações da publicação" }[language]}>
              <FavoriteButton moduleKey={O.moduleKey} item={O.item} />
              <Link className="btn btn-outline" to={`/resenas?contentId=${encodeURIComponent(O.item.id)}&contentType=${encodeURIComponent(O.moduleKey)}`}>{{ es: "Compartir una reseña", en: "Share a review", pt: "Compartilhar uma avaliação" }[language]}</Link>
              <Link className="btn btn-outline" to="/encuesta">{{ es: "Responder encuesta", en: "Answer survey", pt: "Responder pesquisa" }[language]}</Link>
            </nav>
            {O.description && <p className={`cd-lead`}>{O.description}</p>}
            {O.facts.length > 0 && (
              <section
                className={`cd-facts`}
                aria-label={n(`detail.informationAria`)}
              >
                {O.facts.map((e) => (
                  <div key={e.label} className={`cd-fact`}>
                    <span>{e.label}</span>
                    <strong>{O.moduleKey === `hospedajes` && e.label === n(`detail.facts.price`) ? formatLodgingPrice(O.item.precio, language) || e.value : e.value}</strong>
                  </div>
                ))}
              </section>
            )}
            {O.moduleKey === `hospedajes` && googleMapsUrl(O.item.mapsUrl || O.item.ubicacion) && (
              <p><a className={`btn btn-primary`} href={googleMapsUrl(O.item.mapsUrl || O.item.ubicacion)} target={`_blank`} rel={`noopener noreferrer`}>
                {{ es: `Ver en Google Maps`, en: `View on Google Maps`, pt: `Ver no Google Maps` }[language] || `Ver en Google Maps`}
              </a></p>
            )}
            {k.length > 0 && (
              <section
                className={`cd-article`}
                aria-label={n(`detail.detailedAria`)}
              >
                {k.map((e, t) => (
                  <p key={t}>{e}</p>
                ))}
              </section>
            )}
            {O.gallery.length > 0 && (
              <section
                className={`cd-gallery`}
                aria-label={n(`detail.galleryAria`)}
              >
                <div className={`cd-gallery-heading`}>
                  <Icon_c aria-hidden={`true`} />
                  <span>{n(`detail.gallery`)}</span>
                </div>
                <div className={`cd-gallery-grid`}>
                  {O.gallery.map((e, t) => (
                    <button
                      key={`${e}-${t}`}
                      type={`button`}
                      className={`cd-gallery-item`}
                      onClick={() =>
                        D({
                          url: e,
                        })
                      }
                      aria-label={n(`detail.viewPhoto`, {
                        number: t + 1,
                        title: O.title,
                      })}
                    >
                      <_ src={e} alt={``} />
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
        {A.length > 0 && (
          <section className={`content-detail-related`}>
            <div className={`content-detail-related-heading`}>
              <span>{n(`detail.continue`)}</span>
              <h2>{n(`detail.related`)}</h2>
            </div>
            <div className={`content-detail-related-grid`}>
              {A.map((e) => (
                <Link
                  key={e.slug}
                  className={`content-related-card`}
                  to={e.href}
                  aria-label={n(`detail.viewItem`, {
                    title: e.title,
                  })}
                >
                  <_
                    src={e.image || e.thumbnail}
                    card={e.card}
                    thumbnail={e.thumbnail}
                    small={e.small}
                    alt={``}
                  />
                  <div>
                    <span>{e.badge}</span>
                    <h3>{e.title}</h3>
                    <p>
                      {n(`detail.viewInformation`)}
                      {` `}
                      <Icon_r aria-hidden={`true`} />
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Component_v item={E} title={O?.title} onClose={() => D(null)} />
      <Footer />
    </b.Fragment>
  ) : (
    <b.Fragment>
      <Header />
      <main className={`content-detail-shell`}>
        <section className={`content-detail-not-found`}>
          <Icon_P aria-hidden={`true`} />
          <h1>{n(`detail.unavailable`)}</h1>
          <p>{n(`detail.unavailableMessage`)}</p>
          <Link className={`btn btn-primary`} to={j}>
            <Icon_n aria-hidden={`true`} />
            {` `}
            {n(`detail.backSection`)}
          </Link>
        </section>
      </main>
      <Footer />
    </b.Fragment>
  );
}
export { ContentDetail as default };
