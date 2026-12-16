// Recuperado de AdminEncuestas-Dx8eTUPP.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import AdminAnonymousStats from "../components/AdminAnonymousStats.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  d as preloadModule,
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  E as Icon_E,
  it as Icon_it,
  lt as Icon_lt,
  ot as Icon_ot,
  u as Icon_u,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  Ht as l,
  L as u,
  V as d,
  X as f,
  et as p,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { i as m } from "../vendor/firebase-functions-CkBZpTK1.js";
import "../vendor/index.esm-CJC8GbWi.js";
import { db as h } from "./firestore.jsx";
import { n as g } from "./firebaseFunctions.jsx";
var _ = e(loadReact(), 1),
  v = [10, 126, 164],
  y = [8, 95, 122],
  b = [6, 74, 95],
  x = [232, 167, 51],
  S = [196, 138, 32],
  C = [15, 33, 55],
  w = [71, 85, 105],
  T = [244, 247, 250],
  E = [228, 235, 241],
  D = [214, 224, 233],
  O = [255, 255, 255],
  k = {
    W: 210,
    H: 297,
    margin: 16,
  },
  A = {
    local: `Local`,
    nacional: `Nacional`,
    extranjero: `Extranjero`,
  },
  j;
async function M() {
  if (j !== void 0) return j;
  try {
    let e = await fetch(`/escudo-vector-02-247x300.png`);
    if (!e.ok) throw Error(`crest-unavailable`);
    let t = await e.blob();
    j = await new Promise((e, n) => {
      let r = new FileReader();
      ((r.onload = () => e(r.result)), (r.onerror = n), r.readAsDataURL(t));
    });
  } catch {
    j = null;
  }
  return j;
}
var N = (e, t) => e.setFillColor(t[0], t[1], t[2]),
  P = (e, t) => e.setTextColor(t[0], t[1], t[2]),
  F = (e, t) => e.setDrawColor(t[0], t[1], t[2]);
function I(e) {
  return e
    ? e.toLocaleDateString(`es-EC`, {
        day: `2-digit`,
        month: `short`,
        year: `numeric`,
      })
    : `—`;
}
function L(e) {
  let t = Number(e) || 0;
  return t ? Math.round(t * 10) / 10 : 0;
}
function R(e, t, n) {
  let r = String(t ?? ``).trim();
  if (!r) return `—`;
  if (e.getTextWidth(r) <= n) return r;
  let i = r;
  for (; i.length > 1 && e.getTextWidth(`${i}…`) > n;) i = i.slice(0, -1);
  return `${i}…`;
}
function z(e, t, n, r, i) {
  let a = [];
  for (let e = 0; e < 10; e += 1) {
    let i = e % 2 == 0 ? r : r * 0.44,
      o = (Math.PI / 5) * e - Math.PI / 2;
    a.push([t + i * Math.cos(o), n + i * Math.sin(o)]);
  }
  let o = [];
  for (let e = 1; e < a.length; e += 1)
    o.push([a[e][0] - a[e - 1][0], a[e][1] - a[e - 1][1]]);
  (N(e, i), e.lines(o, a[0][0], a[0][1], [1, 1], `F`, !0));
}
async function B(e, t, n) {
  let { W: r, margin: i } = k,
    a = await M();
  (N(e, b),
    e.rect(0, 0, r, 32, `F`),
    N(e, v),
    e.rect(0, 0, r, 25, `F`),
    N(e, x),
    e.rect(0, 32, r, 1.8, `F`));
  let o = i;
  if (a) {
    let t = 14.8;
    (N(e, O),
      e.roundedRect(i - 1.6, 6, 18, 20, 2, 2, `F`),
      e.addImage(a, `PNG`, i, 7, t, 18),
      (o = i + t + 6));
  }
  return (
    P(e, O),
    e.setFont(`helvetica`, `bold`),
    e.setFontSize(15),
    e.text(t, o, 14.5),
    e.setFont(`helvetica`, `normal`),
    e.setFontSize(9.5),
    P(e, [214, 238, 248]),
    e.text(n, o, 21),
    e.setFontSize(7.5),
    P(e, [176, 210, 227]),
    e.text(`Promoweapp · Santa Rosa, El Oro, Ecuador`, o, 26.5),
    P(e, O),
    e.setFontSize(7.5),
    e.text(`Generado: ${new Date().toLocaleString(`es-EC`)}`, r - i, 11, {
      align: `right`,
    }),
    44
  );
}
function V(e, t) {
  let { W: n, H: r, margin: i } = k;
  (F(e, D),
    e.setLineWidth(0.3),
    e.line(i, r - 15, n - i, r - 15),
    e.setFont(`helvetica`, `normal`),
    e.setFontSize(7.5),
    P(e, w),
    e.text(
      `Generado por Promoweapp · Santa Rosa, El Oro, Ecuador`,
      i,
      r - 10,
    ),
    t &&
      e.text(String(t), n - i, r - 10, {
        align: `right`,
      }));
}
function H(e, t, n, r, i) {
  (N(e, v),
    e.rect(n, r - 3.6, 3, 5, `F`),
    e.setFont(`helvetica`, `bold`),
    e.setFontSize(11),
    P(e, y),
    e.text(t, n + 5, r));
  let a = e.getTextWidth(t);
  return (
    F(e, D),
    e.setLineWidth(0.3),
    e.line(n + 5 + a + 4, r - 1.1, n + i, r - 1.1),
    r + 7
  );
}
function U(e, t, n, r, i, a) {
  (e.setFont(`helvetica`, `normal`),
    e.setFontSize(9.5),
    P(e, C),
    e.text(t, r, i));
  let o = r + 58,
    s = a - 58 - 13,
    c = 4.6,
    l = i - 3.4;
  (N(e, E), e.roundedRect(o, l, s, c, 2.3, 2.3, `F`));
  let u = Math.max(0, Math.min(1, (Number(n) || 0) / 5));
  return (
    u > 0 &&
      (N(e, x), e.roundedRect(o, l, Math.max(s * u, c), c, 2.3, 2.3, `F`)),
    e.setFont(`helvetica`, `bold`),
    e.setFontSize(9.5),
    P(e, S),
    e.text(n ? `${n}/5` : `—`, r + a, i, {
      align: `right`,
    }),
    i + 8
  );
}
function W(e, t, n, r, i) {
  let a = (i - 6 * (t.length - 1)) / t.length;
  return (
    t.forEach((t, i) => {
      let o = n + i * (a + 6);
      (N(e, T),
        F(e, D),
        e.setLineWidth(0.3),
        e.roundedRect(o, r, a, 24, 3, 3, `FD`),
        N(e, t.accent || v),
        e.roundedRect(o, r, a, 2.6, 3, 3, `F`),
        e.rect(o, r + 1.3, a, 1.3, `F`),
        e.setFont(`helvetica`, `bold`),
        e.setFontSize(18),
        P(e, y),
        e.text(String(t.value), o + a / 2, r + 13.5, {
          align: `center`,
        }),
        e.setFont(`helvetica`, `normal`),
        e.setFontSize(7.5),
        P(e, w),
        e.text(String(t.label), o + a / 2, r + 19.5, {
          align: `center`,
        }));
    }),
    r + 24 + 8
  );
}
function G(e, t, n, r, i, a, o) {
  (e.setFont(`helvetica`, `bold`),
    e.setFontSize(9),
    P(e, C),
    e.text(String(t), i, a),
    z(e, i + 5.4, a - 1.4, 1.8, x));
  let s = i + 12,
    c = o - 12 - 14,
    l = a - 3.7;
  (N(e, E), e.roundedRect(s, l, c, 5, 2.5, 2.5, `F`));
  let u = r ? n / r : 0;
  return (
    u > 0 &&
      (N(e, v), e.roundedRect(s, l, Math.max(c * u, 5), 5, 2.5, 2.5, `F`)),
    e.setFont(`helvetica`, `bold`),
    e.setFontSize(9),
    P(e, w),
    e.text(String(n), i + o, a, {
      align: `right`,
    }),
    a + 8
  );
}
function K(e, t, n, r, i) {
  let a = [
      {
        label: `Visitante`,
        width: 58,
      },
      {
        label: `Origen`,
        width: 50,
      },
      {
        label: `Puntuación`,
        width: 32,
        align: `center`,
      },
      {
        label: `Fecha`,
        width: i - 58 - 50 - 32,
      },
    ],
    o = r,
    s = () => {
      (N(e, v),
        e.rect(n, o, i, 8, `F`),
        e.setFont(`helvetica`, `bold`),
        e.setFontSize(8.5),
        P(e, O));
      let t = n + 3;
      (a.forEach((n) => {
        (n.align === `center`
          ? e.text(n.label, t + n.width / 2 - 3, o + 5.4, {
              align: `center`,
            })
          : e.text(n.label, t, o + 5.4),
          (t += n.width));
      }),
        (o += 8));
    };
  return (
    s(),
    t.forEach((t, r) => {
      (o + 8 > k.H - 20 && (e.addPage(), (o = 20), s()),
        r % 2 == 0 && (N(e, [248, 250, 252]), e.rect(n, o, i, 8, `F`)),
        F(e, D),
        e.setLineWidth(0.2),
        e.line(n, o + 8, n + i, o + 8),
        e.setFont(`helvetica`, `normal`),
        e.setFontSize(8.5),
        P(e, C));
      let c =
          [A[t.visitorType] || t.visitorType, t.country]
            .filter(Boolean)
            .join(` · `) || `—`,
        l = [
          R(e, t.nombre || `Sin nombre`, a[0].width - 5),
          R(e, c, a[1].width - 5),
          t.puntuacion ? `${t.puntuacion}/5` : `—`,
          I(t.fecha),
        ],
        u = n + 3;
      (a.forEach((t, n) => {
        (t.align === `center`
          ? e.text(String(l[n]), u + t.width / 2 - 3, o + 5.4, {
              align: `center`,
            })
          : e.text(String(l[n]), u, o + 5.4),
          (u += t.width));
      }),
        (o += 8));
    }),
    o
  );
}
async function q(e, n = {}) {
  let { jsPDF: r } = await preloadModule(async () => {
      let { jsPDF: e } = await import("../vendor/jspdf.es.min-DGe3XeOn.js");
      return {
        jsPDF: e,
      };
    }, []),
    i = new r({
      unit: `mm`,
      format: `a4`,
    }),
    { W: a, margin: o } = k,
    s = a - o * 2,
    c = Array.isArray(e) ? e : [],
    l = n.total ?? c.length,
    u =
      n.avg ??
      (l
        ? (c.reduce((e, t) => e + (Number(t.puntuacion) || 0), 0) / l).toFixed(
            1,
          )
        : `0.0`),
    d =
      n.distribution ??
      [5, 4, 3, 2, 1].map((e) => ({
        star: e,
        count: c.filter((t) => t.puntuacion === e).length,
      })),
    f = (e) => {
      let t = c.map((t) => Number(t[e]) || 0).filter((e) => e > 0);
      return t.length ? t.reduce((e, t) => e + t, 0) / t.length : 0;
    },
    p = c.filter((e) => e.foundInformation === `si`).length,
    m = l ? Math.round((p / l) * 100) : 0,
    h = await B(i, `Reporte de Encuestas`, `Resumen general de satisfacción`);
  ((h = W(
    i,
    [
      {
        value: l,
        label: `Respuestas totales`,
        accent: v,
      },
      {
        value: `${u}/5`,
        label: `Promedio general`,
        accent: x,
      },
      {
        value: `${m}%`,
        label: `Encontró la información`,
        accent: v,
      },
    ],
    o,
    h,
    s,
  )),
    (h = H(i, `Promedio por dimensión`, o, h, s)),
    (h = U(i, `Facilidad de uso`, L(f(`usabilityRating`)), o, h, s)),
    (h = U(i, `Diseño visual`, L(f(`designRating`)), o, h, s)),
    (h = U(i, `Información turística`, L(f(`informationRating`)), o, h, s)),
    (h += 5),
    (h = H(i, `Distribución de puntuaciones`, o, h, s)),
    d.forEach((e) => {
      h = G(i, e.star, e.count, l, o, h, s);
    }),
    (h += 5),
    (h = H(i, `Últimas respuestas (${c.length})`, o, h, s)),
    K(i, c, o, h, s));
  let g = i.getNumberOfPages();
  for (let e = 1; e <= g; e += 1) (i.setPage(e), V(i, `Página ${e} de ${g}`));
  let _ = new Date().toISOString().slice(0, 10);
  i.save(`reporte-encuestas-${_}.pdf`);
}
var J = loadJsxRuntime(),
  Y = 50,
  X = {
    local: `Local`,
    nacional: `Nacional`,
    extranjero: `Extranjero`,
  },
  ee = {
    si: `Si`,
    parcialmente: `Parcialmente`,
    no: `No`,
  };
function Z({ value: e }) {
  return (
    <span className={`star-rating`}>
      {[1, 2, 3, 4, 5].map((t) => (
        <Icon_it
          key={t}
          className={`star-rating-icon ${t <= e ? `is-active` : ``}`}
          aria-hidden={`true`}
        />
      ))}
    </span>
  );
}
function Q(e) {
  return e
    ? e.toLocaleDateString(`es-EC`, {
        day: `numeric`,
        month: `short`,
        year: `numeric`,
        hour: `2-digit`,
        minute: `2-digit`,
      })
    : `-`;
}
var $ = {
  navy: [13, 33, 55],
  ocean: [10, 126, 164],
  oceanDark: [8, 95, 122],
  gold: [232, 167, 51],
  goldDark: [196, 138, 32],
  gray100: [241, 245, 249],
  gray200: [226, 232, 240],
  gray500: [100, 116, 139],
  gray700: [51, 65, 85],
  white: [255, 255, 255],
  green: [34, 150, 100],
  red: [200, 70, 60],
};
function te(e) {
  return new Promise((t) => {
    let n = new Image();
    ((n.crossOrigin = `anonymous`),
      (n.onload = () => t(n)),
      (n.onerror = () => t(null)),
      (n.src = e));
  });
}
function ne(e) {
  return e === `si` ? $.green : e === `no` ? $.red : $.gold;
}
async function re(e) {
  let { jsPDF: n } = await preloadModule(async () => {
      let { jsPDF: e } = await import("../vendor/jspdf.es.min-DGe3XeOn.js");
      return {
        jsPDF: e,
      };
    }, []),
    r = new n({
      unit: `mm`,
      format: `a4`,
    }),
    i = r.internal.pageSize.getWidth(),
    a = r.internal.pageSize.getHeight(),
    o = i - 32,
    s = $,
    c = (e) => r.setFillColor(e[0], e[1], e[2]),
    l = (e) => r.setDrawColor(e[0], e[1], e[2]),
    u = (e) => r.setTextColor(e[0], e[1], e[2]),
    d = await te(`/escudo-vector-02-247x300.png`);
  (c(s.navy), r.rect(0, 0, i, 40, `F`), c(s.gold), r.rect(0, 40, i, 2.2, `F`));
  let f = 16;
  if (d) {
    let e = 25 * (d.naturalWidth / d.naturalHeight || 0.82);
    (c(s.white),
      r.roundedRect(14.5, 6.5, e + 3, 28, 2.4, 2.4, `F`),
      r.addImage(d, `PNG`, 16, 8, e, 25),
      (f = 16 + e + 8));
  }
  (u(s.gold),
    r.setFont(`helvetica`, `bold`),
    r.setFontSize(17),
    r.text(`Promoweapp`, f, 17),
    u(s.white),
    r.setFontSize(11.5),
    r.text(`Encuesta de satisfacción turística`, f, 24.5),
    r.setFont(`helvetica`, `normal`),
    r.setFontSize(8.5),
    r.setTextColor(210, 222, 232),
    r.text(`Archipiélago de Jambelí · El Oro, Ecuador`, f, 30.5),
    r.setFont(`helvetica`, `bold`),
    r.setFontSize(7.5),
    u(s.gold),
    r.text(`REPORTE GENERADO`, i - 16, 13, {
      align: `right`,
    }),
    r.setFont(`helvetica`, `normal`),
    r.setFontSize(9),
    r.setTextColor(230, 236, 242),
    r.text(new Date().toLocaleString(`es-EC`), i - 16, 18.5, {
      align: `right`,
    }),
    r.setFontSize(7.5),
    r.setTextColor(180, 196, 210),
    r.text(`ID: ${e.id}`, i - 16, 24, {
      align: `right`,
    }));
  let p = 54,
    m = (e) => {
      (c(s.gold),
        r.roundedRect(16, p - 3.6, 3.2, 3.2, 0.8, 0.8, `F`),
        r.setFont(`helvetica`, `bold`),
        r.setFontSize(10.5),
        u(s.navy),
        r.text(e.toUpperCase(), 22, p),
        (p += 7));
    },
    h = (e, t, n) => {
      let i = r.splitTextToSize(String(e || `-`), t);
      if (i.length <= n) return i;
      let a = i.slice(0, n);
      return ((a[n - 1] = `${a[n - 1].replace(/\s+\S*$/, ``)}…`), a);
    },
    g = (e) => {
      let t = (o - 8) / 2,
        n = 12.4,
        i = 4 + Math.ceil(e.length / 2) * n + 3;
      (c(s.gray100),
        l(s.gray200),
        r.roundedRect(16, p, o, i, 3, 3, `FD`),
        e.forEach(([e, i], a) => {
          let o = a % 2,
            c = Math.floor(a / 2),
            l = 21 + o * (t + 8),
            d = p + 4 + c * n + 4;
          (r.setFont(`helvetica`, `bold`),
            r.setFontSize(7),
            u(s.gray500),
            r.text(e.toUpperCase(), l, d),
            r.setFont(`helvetica`, `normal`),
            r.setFontSize(10),
            u(s.navy));
          let f = h(i, t - 4, 2);
          r.text(f, l, d + 5);
        }),
        (p += i + 9));
    },
    _ = (e, t, n = !1) => {
      let i = Number(t) || 0,
        a = n ? o - 24 : 96,
        l = n ? 5.4 : 3.6,
        d = a / 5,
        f = 16 + (n ? 0 : 60),
        m = p + (n ? 3 : -3);
      (r.setFont(`helvetica`, n ? `bold` : `normal`),
        r.setFontSize(n ? 10.5 : 9),
        u(s.navy),
        r.text(e, 16, p));
      for (let e = 0; e < 5; e += 1)
        (c(e < i ? s.gold : s.gray200),
          r.roundedRect(f + e * d, m, d - 1.4, l, 1, 1, `F`));
      (r.setFont(`helvetica`, `bold`),
        r.setFontSize(n ? 12 : 9.5),
        u(s.goldDark),
        r.text(`${i || `-`}/5`, f + a + 5, p + (n ? l + 3.5 : 0)),
        (p += n ? 14 : 8));
    };
  (m(`Datos del visitante`),
    g([
      [`Nombre`, e.nombre],
      [`Cédula / documento`, e.cedula],
      [`Tipo de visitante`, X[e.visitorType] || e.visitorType],
      [`País de residencia`, e.country],
      [`Estado / provincia`, e.province],
      [`Celular`, e.phone],
      [`Correo electrónico`, e.email],
      [`Fecha de registro`, Q(e.fecha)],
    ]),
    m(`Evaluación de la experiencia`),
    _(`Facilidad de uso`, e.usabilityRating),
    _(`Diseño visual`, e.designRating),
    _(`Información turística`, e.informationRating),
    (p += 3),
    _(`Calificación general`, e.puntuacion, !0));
  let v = ee[e.foundInformation] || e.foundInformation || `Sin respuesta`,
    y = ne(e.foundInformation);
  (r.setFont(`helvetica`, `bold`),
    r.setFontSize(9),
    u(s.navy),
    r.text(`¿Encontró la información que buscaba?`, 16, p + 2),
    r.setFontSize(9));
  let b = r.getTextWidth(v) + 10;
  (c(y),
    r.roundedRect(i - 16 - b, p - 3.2, b, 6.4, 3.2, 3.2, `F`),
    u(s.white),
    r.text(v, i - 16 - b / 2, p + 1, {
      align: `center`,
    }),
    (p += 12));
  let x = e.comentarios || `Sin comentarios registrados.`;
  (r.setFont(`helvetica`, e.comentarios ? `normal` : `italic`),
    r.setFontSize(10));
  let S = r.splitTextToSize(x, o - 14),
    C = S.length * 5.2 + 9;
  (p + 7 + C > a - 24 && (r.addPage(), (p = 20)),
    m(`Comentario del visitante`),
    r.setFont(`helvetica`, e.comentarios ? `normal` : `italic`),
    r.setFontSize(10),
    c(s.white),
    l(s.gray200),
    r.roundedRect(16, p, o, C, 3, 3, `FD`),
    c(s.gold),
    r.rect(16, p, 1.6, C, `F`),
    u(s.gray700),
    r.text(S, 24, p + 7));
  let w = r.internal.getNumberOfPages();
  for (let e = 1; e <= w; e += 1)
    (r.setPage(e),
      l(s.gray200),
      r.line(16, a - 16, i - 16, a - 16),
      r.setFont(`helvetica`, `normal`),
      r.setFontSize(8),
      u(s.gray500),
      r.text(
        `Promoweapp · Reporte generado automáticamente`,
        16,
        a - 10,
      ),
      r.text(`Página ${e} de ${w}`, i - 16, a - 10, {
        align: `right`,
      }));
  r.save(`encuesta-${e.id}.pdf`);
}
function AdminEncuestas({
  onLivePreviewChange: e = () => {},
  onDirtyChange: t = () => {},
}) {
  let [n, r] = (0, _.useState)([]),
    [a, v] = (0, _.useState)(!0),
    [loadError, setLoadError] = (0, _.useState)(``),
    [pageSize, setPageSize] = (0, _.useState)(Y),
    [hasMore, setHasMore] = (0, _.useState)(false);
  const y = (0, _.useCallback)(async () => {
    const snapshot = await u(
      p(l(h, "encuestas_satisfaccion"), f("fecha", "desc"), d(pageSize + 1)),
    );
    return {
      hasMore: snapshot.size > pageSize,
      rows: snapshot.docs.slice(0, pageSize).map((e) => {
        let t = e.data();
        return {
          id: e.id,
          nombre: t.schemaVersion === 2 ? "Respuesta anónima" : t.nombre || ``,
          cedula: t.cedula || ``,
          visitorType: t.visitor_type || ``,
          country: t.country || ``,
          province: t.province || t.city || ``,
          phone: t.phone || ``,
          email: t.email || ``,
          usabilityRating: t.usability_rating || 0,
          designRating: t.design_rating || 0,
          informationRating: t.information_rating || 0,
          foundInformation: t.found_information || ``,
          puntuacion: t.puntuacion || 0,
          comentarios: t.comentarios || t.comment || ``,
          fecha: t.fecha?.toDate?.() || null,
        };
      }),
    };
  }, [pageSize]);
  (0, _.useEffect)(() => {
    let e = !0;
    return (
      y()
        .then(({ rows, hasMore }) => {
          if (e) {
            r(rows);
            setHasMore(hasMore);
          }
        })
        .catch(() => {
          e && setLoadError(`No se pudieron cargar las encuestas. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
        })
        .finally(() => {
          e && v(!1);
        }),
      () => {
        e = !1;
      }
    );
  }, [y]);
  let b = (0, _.useCallback)(async () => {
    v(!0);
    setLoadError(``);
    try {
      const { rows, hasMore } = await y();
      r(rows);
      setHasMore(hasMore);
    } catch {
      setLoadError(`No se pudieron cargar las encuestas. Verifica tus permisos y pulsa Actualizar para volver a intentar.`);
    } finally {
      v(!1);
    }
  }, [y]);
  (0, _.useEffect)(
    () => () => {
      (t(!1), e(null));
    },
    [t, e],
  );
  let x = async (e) => {
      if (confirm(`Eliminar esta encuesta?`))
        try {
          (await m(
            g,
            `adminDeleteSurvey`,
          )({
            id: e,
          }),
            r((t) => t.filter((t) => t.id !== e)));
        } catch (e) {
          (console.error(`No se pudo eliminar la encuesta:`, e),
            alert(
              e?.message ||
                `No se pudo eliminar la encuesta. Verifica tus permisos.`,
            ));
        }
    },
    S = n.length,
    C =
      S > 0 ? (n.reduce((e, t) => e + t.puntuacion, 0) / S).toFixed(1) : `0.0`,
    w = [5, 4, 3, 2, 1].map((e) => ({
      star: e,
      count: n.filter((t) => t.puntuacion === e).length,
    }));
  return (
    <div>
      <AdminAnonymousStats />
      <div className={`admin-table-card`}>
        <div className={`admin-table-header`}>
          <h2>
            <Icon_u className={`inline-icon`} aria-hidden={`true`} />
            {`Encuestas de satisfacción (`}
            {S}
            {`)`}
          </h2>
          <div
            style={{
              display: `flex`,
              gap: `0.6rem`,
              flexWrap: `wrap`,
            }}
          >
            <button
              type={`button`}
              className={`btn btn-outline`}
              onClick={b}
              disabled={a}
            >
              <Icon_ot className={`inline-icon`} aria-hidden={`true`} />
              {`Actualizar`}
            </button>
            <button
              type={`button`}
              className={`btn btn-primary`}
              onClick={async () => {
                if (n.length)
                  try {
                    await q(n, {
                      total: S,
                      avg: C,
                      distribution: w,
                    });
                  } catch (e) {
                    (console.error(`No se pudo generar el reporte:`, e),
                      alert(`No se pudo generar el reporte PDF.`));
                  }
              }}
              disabled={a || S === 0}
              title={`Descargar reporte general en PDF`}
            >
              <Icon_E className={`inline-icon`} aria-hidden={`true`} />
              {`Reporte PDF`}
            </button>
          </div>
        </div>
        {loadError && <div className={`admin-alert admin-alert-error`} role={`alert`}>{loadError}</div>}
        <div className={`admin-survey-summary`}>
          <div className={`admin-survey-metric`}>
            <div className={`admin-survey-value admin-survey-value-ocean`}>
              {C}
            </div>
            <div className={`admin-survey-label`}>{`Promedio`}</div>
            <Z value={Math.round(Number(C))} />
          </div>
          <div className={`admin-survey-metric`}>
            <div className={`admin-survey-value admin-survey-value-gold`}>
              {S}
            </div>
            <div className={`admin-survey-label`}>{`Respuestas cargadas`}</div>
          </div>
          <div className={`admin-survey-distribution`}>
            {w.map((e) => (
              <div key={e.star} className={`admin-survey-dist-row`}>
                <span className={`admin-survey-dist-star`}>
                  {e.star}
                  {`*`}
                </span>
                <progress
                  className={`admin-survey-progress`}
                  value={e.count}
                  max={S || 1}
                />
                <span className={`admin-survey-dist-count`}>{e.count}</span>
              </div>
            ))}
          </div>
        </div>
        {!a && hasMore && (
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => {
              setLoadError("");
              v(true);
              setPageSize(size => size + Y);
            }}
          >
            Cargar más encuestas
          </button>
        )}
        {a ? (
          <div className={`admin-loading-state`}>{`Cargando encuestas...`}</div>
        ) : loadError && n.length === 0 ? null : n.length === 0 ? (
          <div
            className={`admin-loading-state`}
          >{`No hay encuestas de satisfaccion registradas.`}</div>
        ) : (
          <AdminTable label="Encuestas de satisfacción" labels={["Visitante", "Origen", "Puntuación", "Comentarios", "Fecha", "Acciones"]}>
            <thead>
              <tr>
                <th>{`Visitante`}</th>
                <th>{`Origen`}</th>
                <th>{`Puntuacion`}</th>
                <th>{`Comentarios`}</th>
                <th>{`Fecha`}</th>
                <th>{`Acciones`}</th>
              </tr>
            </thead>
            <tbody>
              {n.map((e) => (
                <tr key={e.id}>
                  <td>
                    <div>{e.nombre || <em>{`Sin nombre`}</em>}</div>
                    {e.cedula && <small>{e.cedula}</small>}
                  </td>
                  <td>
                    <div>{X[e.visitorType] || e.visitorType || `-`}</div>
                    <small>
                      {[e.country, e.province].filter(Boolean).join(`, `) ||
                        `-`}
                    </small>
                  </td>
                  <td>
                    <Z value={e.puntuacion} />
                  </td>
                  <td className={`admin-comment-cell`}>
                    {e.comentarios || (
                      <em
                        className={`admin-comment-empty`}
                      >{`Sin comentarios`}</em>
                    )}
                  </td>
                  <td>{Q(e.fecha)}</td>
                  <td>
                    <button
                      className={`action-btn`}
                      title={`Exportar PDF`}
                      onClick={() => re(e)}
                    >
                      <Icon_E className={`inline-icon`} aria-hidden={`true`} />
                    </button>
                    <button
                      className={`action-btn del-btn`}
                      title={`Eliminar`}
                      onClick={() => x(e.id)}
                    >
                      <Icon_lt className={`inline-icon`} aria-hidden={`true`} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        )}
      </div>
    </div>
  );
}
export { AdminEncuestas as default };
