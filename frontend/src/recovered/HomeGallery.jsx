// Recuperado de Galeria-Cl_BERV6.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  r as Link,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { c as Icon_c } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent, useLanguage } from "./App.jsx";
import { n as s, r as c, t as Component_l } from "./ContentImage.jsx";
import { t as Component_u } from "./GalleryLightbox.jsx";
var d = e(loadReact(), 1),
  f = loadJsxRuntime();
function HomeGallery() {
  let [e, t] = (0, d.useState)(null),
    { galeria: r } = useContent(),
    { t: p } = useLanguage(),
    m = r
      .map((e) => ({
        ...e,
        tipo: e.tipo || e.tipo_archivo || `foto`,
        url: e.image || e.url || e.url_archivo || e.imagen || ``,
        thumbnail: e.thumbnail || ``,
        card: e.card || ``,
      }))
      .filter((e) => e.url)
      .slice(0, 9);
  return m.length === 0 ? null : (
    <section className={`homepage-gallery-section`}>
      <div className={`container homepage-gallery-container`}>
        <div className={`section-header homepage-gallery-header reveal`}>
          <h2 className={`section-title`}>
            {p(`galeriaSection.titleStart`)}
            {` `}
            <span className={`accent`}>{p(`galeriaSection.titleAccent`)}</span>
          </h2>
          <p className={`section-subtitle`}>{p(`galeriaSection.subtitle`)}</p>
        </div>
        <div className={`homepage-gallery-action`}>
          <Link className={`homepage-gallery-link`} to={`/galeria`}>
            <Icon_c className={`inline-icon`} aria-hidden={`true`} />
            {p(`common.viewAll`)}
            {` · `}
            {p(`modules.galeria.label`)}
          </Link>
        </div>
        <div className={`galeria-grid homepage-gallery-grid`}>
          {m.map((e, n) =>
            (() => {
              let r = e.title || e.titulo || p(`gallery.photo`);
              return (
                <button
                  key={e.id}
                  type={`button`}
                  className={`galeria-item homepage-gallery-item reveal`}
                  onClick={() =>
                    t({
                      ...e,
                      translatedTitle: r,
                    })
                  }
                >
                  <Component_l
                    src={e.url}
                    card={e.card}
                    thumbnail={e.thumbnail}
                    small={e.small}
                    sizes={n === 0 ? s : c}
                    alt={r}
                  />
                  <div className={`galeria-overlay`}>
                    <span>{r}</span>
                  </div>
                </button>
              );
            })(),
          )}
        </div>
      </div>
      <Component_u
        item={e}
        title={e?.translatedTitle}
        onClose={() => t(null)}
      />
    </section>
  );
}
export { HomeGallery as default };
