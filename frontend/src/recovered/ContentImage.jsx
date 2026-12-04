// Recuperado de ContentImage-C9zpAAVG.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { M as Icon_M } from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useLanguage } from "./App.jsx";
var a = e(loadReact(), 1),
  o = loadJsxRuntime(),
  s = {
    small: 400,
    thumbnail: 640,
    card: 1024,
    detail: 1600,
  },
  c = `(max-width: 640px) 92vw, (max-width: 1100px) 46vw, 380px`,
  l = `(max-width: 640px) 92vw, (max-width: 900px) 94vw, (max-width: 1200px) 65vw, 780px`,
  u = `(max-width: 640px) 88vw, (max-width: 900px) 46vw, 380px`;
function d({ src: e, card: t, thumbnail: n, small: r }) {
  let i = new Map();
  if (
    (r && i.set(r, s.small),
    n && i.set(n, s.thumbnail),
    t && i.set(t, s.card),
    e && i.set(e, s.detail),
    !(i.size < 2))
  )
    return [...i].map(([e, t]) => `${e} ${t}w`).join(`, `);
}
function f({
  src: e,
  card: t = ``,
  thumbnail: n = ``,
  small: s = ``,
  alt: l = ``,
  className: u = ``,
  eager: f = !1,
  sizes: p = c,
}) {
  let { t: m } = useLanguage(),
    [h, g] = (0, a.useState)([]),
    candidates = [...new Set([e, t, n, s].filter(Boolean))],
    available = candidates.filter((url) => !h.includes(url)),
    source = available[0],
    hasPublishedImage = candidates.length > 0,
    placeholderLabel = m(hasPublishedImage ? `common.imageUnavailable` : `common.noImage`);
  if (!source)
    return (
      <div
        className={`content-image-placeholder ${u}`.trim()}
        role={`img`}
        aria-label={`${placeholderLabel}${l ? `: ${l}` : ``}`}
      >
        <Icon_M aria-hidden={`true`} />
        <span>{placeholderLabel}</span>
      </div>
    );
  let _ = d({
    src: h.includes(e) ? `` : e,
    card: h.includes(t) ? `` : t,
    thumbnail: h.includes(n) ? `` : n,
    small: h.includes(s) ? `` : s,
  });
  return (
    <img
      src={source}
      srcSet={_}
      sizes={_ ? p : void 0}
      alt={l}
      className={u}
      loading={f ? `eager` : `lazy`}
      decoding={`async`}
      fetchPriority={f ? `high` : `auto`}
      onError={(event) => {
        const failed = event.currentTarget.currentSrc || source;
        g((previous) => [...new Set([...previous, failed, ...(candidates.includes(failed) ? [] : [source])])]);
      }}
    />
  );
}
export { l as n, u as r, f as t };
