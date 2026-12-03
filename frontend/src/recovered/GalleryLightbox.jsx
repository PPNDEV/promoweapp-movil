// Recuperado de GalleryLightbox-BLcG6PQz.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { ct as Icon_ct } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useLanguage } from "./App.jsx";
var a = e(loadReact(), 1),
  o = loadJsxRuntime();
function s({ item: e, title: t, onClose: n }) {
  let { t: s } = useLanguage();
  return (
    (0, a.useEffect)(() => {
      if (!e) return;
      let t = (e) => {
        e.key === `Escape` && n();
      };
      return (
        window.addEventListener(`keydown`, t),
        () => window.removeEventListener(`keydown`, t)
      );
    }, [e, n]),
    e ? (
      <div
        className={`gallery-lightbox`}
        role={`dialog`}
        aria-modal={`true`}
        aria-label={t || s(`gallery.dialog`)}
        onClick={n}
      >
        <button
          type={`button`}
          className={`gallery-lightbox-close`}
          onClick={n}
          aria-label={s(`gallery.close`)}
        >
          <Icon_ct aria-hidden={`true`} />
        </button>
        <figure
          className={`gallery-lightbox-frame`}
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src={e.url}
            alt={t || e.titulo || s(`modules.galeria.label`)}
            loading={`eager`}
            decoding={`async`}
          />
          {(t || e.titulo) && <figcaption>{t || e.titulo}</figcaption>}
        </figure>
      </div>
    ) : null
  );
}
export { s as t };
