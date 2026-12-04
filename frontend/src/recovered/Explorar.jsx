import PromoSelect from "../components/PromoSelect.jsx";
// Recuperado de Explorar-C4WqMwMV.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
  u as useNavigate,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  _ as Icon__,
  rt as Icon_rt,
  tt as Icon_tt,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  contentHref,
  useContent,
  useLanguage,
  Header,
  Footer,
} from "./App.jsx";
import { t as Component_p } from "./ContentImage.jsx";
var m = e(loadReact(), 1),
  h = loadJsxRuntime(),
  g = {
    hospedajes: `hospedaje`,
    floraFauna: `flora-fauna`,
    cooperativas: `transporte`,
  };
function _(e) {
  return String(e || ``)
    .normalize(`NFD`)
    .replace(/[\u0300-\u036f]/g, ``)
    .toLocaleLowerCase(`es`);
}
function Explorar() {
  let { locale: e, t } = useLanguage(),
    { allContent: r = [], loading: v } = useContent(),
    [y, b] = useNavigate(),
    x = y.get(`q`) || ``,
    S = y.get(`tipo`) || ``,
    C = y.get(`isla`) || ``,
    w = (0, m.useMemo)(
      () => [...new Set(r.map((e) => e.contentType))].filter(Boolean),
      [r],
    ),
    T = (0, m.useMemo)(
      () =>
        [...new Set(r.map((e) => e.island).filter(Boolean))].sort((t, n) =>
          t.localeCompare(n, e),
        ),
      [r, e],
    ),
    E = (0, m.useMemo)(() => {
      let e = _(x.trim());
      return r.filter((t) =>
        (S && t.contentType !== S) || (C && t.island !== C)
          ? !1
          : !e ||
            _(
              [t.title, t.description, t.category, t.island, t.location].join(
                ` `,
              ),
            ).includes(e),
      );
    }, [r, C, x, S]),
    D = (e, t) => {
      let n = new URLSearchParams(y);
      (t ? n.set(e, t) : n.delete(e),
        b(n, {
          replace: !0,
        }));
    };
  return (
    <h.Fragment>
      <Header />
      <main className={`explore-page page-shell`}>
        <section className={`explore-hero`}>
          <div className={`container`}>
            <span className={`activities-kicker`}>{t(`explore.kicker`)}</span>
            <h1>{t(`explore.title`)}</h1>
            <p>{t(`explore.subtitle`)}</p>
          </div>
        </section>
        <div className={`container explore-layout`}>
          <aside
            className={`explore-filters`}
            aria-label={t(`explore.filtersAria`)}
          >
            <h2>
              <Icon_rt aria-hidden={`true`} />
              {` `}
              {t(`common.filters`)}
            </h2>
            <label>
              <span>{t(`common.search`)}</span>
              <div className={`explore-search-input`}>
                <Icon_tt aria-hidden={`true`} />
                <input
                  type={`search`}
                  value={x}
                  onChange={(e) => D(`q`, e.target.value)}
                  placeholder={t(`explore.queryPlaceholder`)}
                />
              </div>
            </label>
            <label>
              <span>{t(`explore.type`)}</span>
              <PromoSelect aria-label={t(`explore.type`)} value={S} onChange={(e) => D(`tipo`, e.target.value)}>
                <option value={``}>{t(`common.all`)}</option>
                {w.map((e) => (
                  <option key={e} value={e}>
                    {t(`modules.${e}.label`)}
                  </option>
                ))}
              </PromoSelect>
            </label>
            <label>
              <span>{t(`explore.island`)}</span>
              <PromoSelect aria-label={t(`explore.island`)} value={C} onChange={(e) => D(`isla`, e.target.value)}>
                <option value={``}>{t(`common.allFemale`)}</option>
                {T.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </PromoSelect>
            </label>
            {(x || S || C) && (
              <button
                type={`button`}
                className={`btn btn-outline`}
                onClick={() => b({})}
              >
                {t(`common.clearFilters`)}
              </button>
            )}
          </aside>
          <section className={`explore-results`} aria-live={`polite`}>
            <div className={`explore-results-heading`}>
              <div>
                <span>
                  {v
                    ? t(`explore.loading`)
                    : t(`explore.results`, {
                        count: E.length,
                      })}
                </span>
                <h2>{t(`explore.published`)}</h2>
              </div>
              <Icon__ aria-hidden={`true`} />
            </div>
            {!v && E.length === 0 ? (
              <div className={`public-empty-state`}>
                <Component_p alt={t(`explore.emptyAlt`)} />
                <h3>{t(`explore.emptyTitle`)}</h3>
                <p>{t(`explore.emptyMessage`)}</p>
              </div>
            ) : (
              <div className={`explore-grid`}>
                {E.map((e) => (
                  <Link
                    key={`${e.contentType}-${e.origin}-${e.id}`}
                    className={`explore-card`}
                    to={contentHref(
                      g[e.contentType] || e.contentType,
                      e,
                      e.title,
                      `${e.contentType}-${e.origin}`,
                    )}
                  >
                    <Component_p
                      src={e.image || e.thumbnail}
                      card={e.card}
                      thumbnail={e.thumbnail}
                      small={e.small}
                      alt={e.title}
                    />
                    <div className={`explore-card-body`}>
                      <span>{t(`modules.${e.contentType}.label`)}</span>
                      <h3>{e.title}</h3>
                      {e.description && <p>{e.description}</p>}
                      {(e.island || e.location) && (
                        <small>{e.island || e.location}</small>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </h.Fragment>
  );
}
export { Explorar as default };
