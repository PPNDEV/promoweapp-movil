// Recuperado de TourismGridPage-DGq0lUgk.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { tt as Icon_tt } from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  contentHref,
  useContent,
  useLanguage,
  Header,
  Footer,
} from "./App.jsx";
import { t as Component_u } from "./ContentImage.jsx";
import { translateEditorialTree } from "../locales/editorial-translations.js";
import { formatLodgingPrice } from "../lib/lodgingDetails.js";
var d = e(loadReact(), 1),
  f = loadJsxRuntime();
function p(e) {
  return [e.title, e.description, e.category, e.island, e.location]
    .filter(Boolean)
    .join(` `)
    .toLocaleLowerCase(`es`);
}
function m({
  moduleKey: e,
  detailType: t,
  title: r,
  subtitle: m,
  icon: Component_h,
  showImages: g = !0,
}) {
  const [page, setPage] = d.useState(0);
  let { t: _, language } = useLanguage(),
    v = _(`modules.${e}.title`),
    y = _(`modules.${e}.subtitle`),
    b = v.startsWith(`modules.`) ? r : v,
    x = y.startsWith(`modules.`) ? m : y,
    S = useContent(),
    C = (0, d.useMemo)(() => (Array.isArray(S[e]) ? S[e] : []), [S, e]),
    w = translateEditorialTree(S.sections?.[e] || {}, language),
    [T, E] = (0, d.useState)(``),
    D = T.trim().toLocaleLowerCase(`es`),
    O = (0, d.useMemo)(
      () => (D ? C.filter((e) => p(e).includes(D)) : C),
      [C, D],
    ),
    k = w.descripcionGeneral || w.descripcion || w.introduccion || ``;
  d.useEffect(() => setPage(0), [D, e]);
  const currentItems = O.slice(page * 20, (page + 1) * 20);
  return (
    <f.Fragment>
      <Header />
      <div className={`page-shell`}>
        <div className={`page-banner`}>
          <h1 className={`page-banner-title`}>
            {Component_h && (
              <Component_h className={`inline-icon`} aria-hidden={`true`} />
            )}
            {b}
          </h1>
        </div>
        <main className={`container info-page-content`}>
          <section className={`info-section-card tourism-module-page`}>
            <header className={`info-section-header`}>
              <h2>{b}</h2>
              {x && <p>{x}</p>}
            </header>
            {k && <p className={`info-lead`}>{k}</p>}
            {C.length > 0 && (
              <label className={`module-search-field`}>
                <Icon_tt aria-hidden={`true`} />
                <input
                  type={`search`}
                  value={T}
                  onChange={(e) => E(e.target.value)}
                  placeholder={`${_(`common.search`)} · ${b}`}
                  aria-label={`${_(`common.search`)} · ${b}`}
                />
              </label>
            )}
            {O.length > 0 ? (
              <div
                className={`info-grid${g ? `` : ` tourism-grid--text-only`}`}
              >
                {currentItems.map((r) => (
                  <Link
                    key={`${r.origin}-${r.id}`}
                    className={`content-card-link`}
                    to={contentHref(t, r, r.title, `${e}-${r.origin}`)}
                    aria-label={_(`detail.viewItem`, {
                      title: r.title,
                    })}
                  >
                    <article className={`info-card unified-tourism-card`}>
                      {g && (
                        <Component_u
                          src={r.image || r.thumbnail}
                          card={r.card}
                          thumbnail={r.thumbnail}
                          small={r.small}
                          alt={r.title}
                        />
                      )}
                      <div className={`info-card-body`}>
                        {(r.category || r.island) && (
                          <span className={`badge badge-ocean`}>
                            {r.category || r.island}
                          </span>
                        )}
                        <h3>{r.title}</h3>
                        {e === `hospedajes` && formatLodgingPrice(r.precio, language) && <div className={`info-meta`}><strong>{formatLodgingPrice(r.precio, language)}</strong>{` / `}{{ es: `noche`, en: `night`, pt: `noite` }[language] || `noche`}</div>}
                        {r.description && <p>{r.description}</p>}
                        {(r.island || r.location) && (
                          <div className={`info-meta`}>
                            {r.island || r.location}
                          </div>
                        )}
                        {r.contactText && (
                          <div className={`info-meta`}>{r.contactText}</div>
                        )}
                      </div>
                    </article>
                  </Link>
                ))}
              </div>
            ) : (
              <div className={`public-empty-state`} role={`status`}>
                <Component_u alt={_(`common.noContent`)} />
                <h3>
                  {C.length === 0
                    ? _(`common.firebaseEmptyTitle`)
                    : _(`common.noSearchResults`)}
                </h3>
                <p>
                  {C.length === 0
                    ? _(`common.firebaseEmptyMessage`)
                    : _(`common.tryAnotherSearch`)}
                </p>
              </div>
            )}
            {O.length > 20 && <nav className="editor-pagination" aria-label="Páginas del catálogo"><button className="btn btn-outline" disabled={!page} onClick={() => setPage(value => value - 1)}>{({ es: "Anterior", en: "Previous", pt: "Anterior" })[language]}</button><span>{page + 1} / {Math.ceil(O.length / 20)}</span><button className="btn btn-outline" disabled={(page + 1) * 20 >= O.length} onClick={() => setPage(value => value + 1)}>{({ es: "Siguiente", en: "Next", pt: "Próxima" })[language]}</button></nav>}
          </section>
        </main>
      </div>
      <Footer />
    </f.Fragment>
  );
}
export { m as t };
