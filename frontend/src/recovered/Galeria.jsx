// Recuperado de Galeria-07wJj2XT.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { c as Icon_c } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent, useLanguage, Header, Footer } from "./App.jsx";
import { r as c, t as Component_l } from "./ContentImage.jsx";
import { t as Component_u } from "./GalleryLightbox.jsx";
var d = e(loadReact(), 1),
  f = loadJsxRuntime();
function Galeria() {
  let [e, t] = (0, d.useState)(null),
    { galeria: n } = useContent(),
    { t: p } = useLanguage();
  return (
    <f.Fragment>
      <Header />
      <div className={`page-shell`}>
        <div className={`page-banner`}>
          <h1 className={`page-banner-title`}>
            <Icon_c className={`inline-icon`} aria-hidden={`true`} />
            {p(`pages.gallery`)}
          </h1>
        </div>
        <main className={`container page-container`}>
          {n.length === 0 ? (
            <div className={`public-empty-state`} role={`status`}>
              <Component_l alt={p(`gallery.empty`)} />
              <h2>{p(`gallery.empty`)}</h2>
            </div>
          ) : (
            <div className={`galeria-grid`}>
              {n.map((e) => {
                let n = e.title || e.titulo || p(`gallery.photo`);
                return (
                  <button
                    key={e.id}
                    type={`button`}
                    className={`galeria-item`}
                    onClick={() =>
                      t({
                        ...e,
                        url: e.image || e.url,
                        translatedTitle: n,
                      })
                    }
                  >
                    <Component_l
                      src={e.image || e.url}
                      card={e.card}
                      thumbnail={e.thumbnail}
                      small={e.small}
                      sizes={c}
                      alt={n}
                    />
                    <div className={`galeria-overlay`}>
                      <span>{n}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </main>
      </div>
      <Component_u
        item={e}
        title={e?.translatedTitle}
        onClose={() => t(null)}
      />
      <Footer />
    </f.Fragment>
  );
}
export { Galeria as default };
