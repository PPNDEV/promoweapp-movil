// Recuperado de InformacionTuristica-CUDxaYdw.js; ver RECOVERY.md.
import {
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  $ as Icon_Dollar,
  P as Icon_P,
  V as Icon_V,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  contentHref,
  useContent,
  useLanguage,
  Header,
  Footer,
} from "./App.jsx";
import { t as Component_u } from "./ContentImage.jsx";
import { translateEditorialTree } from "../locales/editorial-translations.js";
var d = loadJsxRuntime(),
  f = [
    {
      key: `comoLlegar`,
      detailType: `comoLlegar`,
    },
    {
      key: `destinos`,
      detailType: `destinos`,
    },
    {
      key: `paquetes`,
      detailType: `paquetes`,
    },
  ];
function InformacionTuristica() {
  let { t, language } = useLanguage(),
    p = useContent(),
    m = p.siteSettings?.contact || {},
    h = f.some(({ key: e }) => p[e]?.length > 0);
  return (
    <d.Fragment>
      <Header />
      <div className={`page-shell`}>
        <div className={`page-banner`}>
          <h1 className={`page-banner-title`}>
            <Icon_P className={`inline-icon`} aria-hidden={`true`} />
            {t(`information.title`)}
          </h1>
        </div>
        <main className={`container info-page-content`}>
          {!h && (
            <section
              className={`info-section-card public-empty-state`}
              role={`status`}
            >
              <Icon_V aria-hidden={`true`} />
              <h2>{t(`information.emptyTitle`)}</h2>
              <p>{t(`information.emptyMessage`)}</p>
            </section>
          )}
          {f.map(({ key: r, detailType: i }) => {
            let o = Array.isArray(p[r]) ? p[r] : [];
            if (o.length === 0) return null;
            let s = translateEditorialTree(p.sections?.[r] || {}, language);
            return (
              <section key={r} className={`info-section-card`}>
                <header className={`info-section-header`}>
                  <h2>
                    <Icon_Dollar
                      className={`inline-icon`}
                      aria-hidden={`true`}
                    />
                    {t(`modules.${r}.title`)}
                  </h2>
                  {(s.descripcion || s.descripcionGeneral) && (
                    <p>{s.descripcion || s.descripcionGeneral}</p>
                  )}
                </header>
                <div className={`info-grid`}>
                  {o.map((t) => (
                    <Link
                      key={`${t.origin}-${t.id}`}
                      className={`content-card-link`}
                      to={contentHref(i, t, t.title, `${r}-${t.origin}`)}
                    >
                      <article className={`info-card unified-tourism-card`}>
                        <Component_u
                          src={t.thumbnail || t.image}
                          alt={t.title}
                        />
                        <div className={`info-card-body`}>
                          {(t.category || t.island) && (
                            <span className={`badge badge-ocean`}>
                              {t.category || t.island}
                            </span>
                          )}
                          <h3>{t.title}</h3>
                          {t.description && <p>{t.description}</p>}
                          {(t.location || t.island) && (
                            <div className={`info-meta`}>
                              {t.location || t.island}
                            </div>
                          )}
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              </section>
            );
          })}
          {Object.values(m).some(Boolean) && (
            <section className={`info-section-card contact-summary-card`}>
              <header className={`info-section-header`}>
                <h2>{t(`information.contact`)}</h2>
              </header>
              {m.address && <p>{m.address}</p>}
              {m.phone && <p>{m.phone}</p>}
              {m.email && <p>{m.email}</p>}
              {m.schedule && <p>{m.schedule}</p>}
            </section>
          )}
        </main>
      </div>
      <Footer />
    </d.Fragment>
  );
}
export { InformacionTuristica as default };
