// Recuperado de index-CT0jb0MI.js; ver RECOVERY.md.
import { firebaseConfig, isLocalPreview, configureAuthEmulator, configureDatabaseEmulator, rtdbRestUrl, emulatorFunctionUrl, captchaSiteKey, useFirebaseEmulators } from "../config/firebase.js";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import { AuthContext, ContentContext, LanguageContext } from "../config/contexts.js";
import EmailVerificationActions from "../components/EmailVerificationActions.jsx";
import MotionEffects from "../components/MotionEffects.jsx";
import SessionExpiryGuard from "../components/SessionExpiryGuard.jsx";
import SurveyInvitation from "../components/SurveyInvitation.jsx";
import "../styles/public-utilities.css";
import {
  a as Route,
  d as preloadModule,
  f as loadReactDOM,
  i as Navigate,
  m as loadReact,
  n as BrowserRouter,
  o as NavLink,
  r as Link,
  s as Routes,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import { c as d, s as f } from "../vendor/firebase-core-BoRsnJ_Y.js";
import {
  G as Icon_G,
  H as Icon_H,
  J as Icon_J,
  _t as Icon__t,
  b as Icon_b,
  f as Icon_f,
  gt as Icon_gt,
  h as Icon_h,
  ht as Icon_ht,
  m as Icon_m,
  vt as Icon_vt,
  yt as Icon_yt,
  z as Icon_z,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
(function () {
  let e = document.createElement(`link`).relList;
  if (e && e.supports && e.supports(`modulepreload`)) return;
  for (let e of document.querySelectorAll(`link[rel="modulepreload"]`)) n(e);
  new MutationObserver((e) => {
    for (let t of e)
      if (t.type === `childList`)
        for (let e of t.addedNodes)
          e.tagName === `LINK` && e.rel === `modulepreload` && n(e);
  }).observe(document, {
    childList: !0,
    subtree: !0,
  });
  function t(e) {
    let t = {};
    return (
      e.integrity && (t.integrity = e.integrity),
      e.referrerPolicy && (t.referrerPolicy = e.referrerPolicy),
      e.crossOrigin === `use-credentials`
        ? (t.credentials = `include`)
        : e.crossOrigin === `anonymous`
          ? (t.credentials = `omit`)
          : (t.credentials = `same-origin`),
      t
    );
  }
  function n(e) {
    if (e.ep) return;
    e.ep = !0;
    let n = t(e);
    fetch(e.href, n);
  }
})();
var React = e(loadReact(), 1);
d(`firebase`, `12.16.0`, `app`);
var firebaseApp = f(firebaseConfig),
  ee = null;
function loadFirebaseAuth() {
  return (
    ee ||
    ((ee = preloadModule(
      () =>
        import("../vendor/index.esm-C5T1HfQU.js").then((e) => {
          let t = e.initializeAuth(firebaseApp, {
            persistence: [
              e.indexedDBLocalPersistence,
              e.browserLocalPersistence,
            ],
          });
          configureAuthEmulator(e, t);
          return {
            ...e,
            auth: t,
          };
        }),
      [],
    )),
    ee)
  );
}
var te = `visit-santa-rosa-session-hint`;
function ne() {
  try {
    return window.localStorage.getItem(te) === `1`;
  } catch {
    return !1;
  }
}
function M(e) {
  try {
    e
      ? window.localStorage.setItem(te, `1`)
      : window.localStorage.removeItem(te);
  } catch {}
}
var re = null;
function loadFirestore() {
  return (
    (re ||= Promise.all([
      preloadModule(() => import("../vendor/index.esm-CNPPGjUx.js"), []),
      preloadModule(() => import("./firestore.jsx"), []),
    ]).then(([e, { db: t }]) => ({
      db: t,
      ...e,
    }))),
    re
  );
}
async function callBackend(e, t) {
  let [{ httpsCallable: r }, { functions: i }] = await Promise.all([
    preloadModule(
      () => import("../vendor/index.esm-CJC8GbWi.js").then((e) => e.t),
      [],
    ),
    preloadModule(() => import("./firebaseFunctions.jsx").then((e) => e.t), []),
  ]);
  return r(i, e)(t);
}
var jsxRuntime = loadJsxRuntime(),
  ae = [`/login`, `/admin`, `/registro-editor`];
function oe(e) {
  return ae.some((t) => e === t || e.startsWith(`${t}/`));
}
async function F() {
  let { auth: e, signOut: t } = await loadFirebaseAuth();
  await t(e);
}
var se = `usersPublic`,
  ce = `usersPrivate`,
  I = `administrador`,
  le = `editor`,
  ue = `visualizador`;
function L(e) {
  return e === I || e === le || e === ue ? e : ue;
}
function de(e) {
  return (
    {
      pending: `pending`,
      pendiente_ruc: `pending`,
      approved: `approved`,
      aprobada: `approved`,
      rejected: `rejected`,
      rechazada: `rejected`,
    }[e] || null
  );
}
function fe(e) {
  return {
    uid: String(e?.uid || `u-${Date.now()}`),
    email: String(e?.email || ``)
      .trim()
      .toLowerCase(),
    displayName: String(e?.displayName || `Usuario`).trim() || `Usuario`,
    role: L(e?.role),
    active: e?.active !== !1,
    disabled: e?.disabled === !0,
    emailVerified: typeof e?.emailVerified === "boolean" ? e.emailVerified : null,
    deletedAt: e?.deletedAt || null,
    requestStatus: de(e?.requestStatus),
  };
}
function pe(e) {
  return {
    uid: String(e?.uid || `u-${Date.now()}`),
    displayName: String(e?.displayName || `Usuario`).trim() || `Usuario`,
    role: L(e?.role),
    active: e?.active !== !1,
    requestStatus: de(e?.requestStatus),
  };
}
function me(e) {
  return {
    uid: String(e?.uid || `u-${Date.now()}`),
    email: String(e?.email || ``)
      .trim()
      .toLowerCase(),
    deletedAt: e?.deletedAt || null,
  };
}
function he(e, t = null, n = ``) {
  return fe({
    uid: e?.uid,
    displayName: e?.displayName,
    role: e?.role,
    active: e?.active,
    requestStatus: e?.requestStatus,
    email: t?.email || n,
    deletedAt: t?.deletedAt || null,
  });
}
function ge(e, t, n, r) {
  let i = new Map(t.map((e) => [e.uid, e])),
    a = new Map(e.map((e) => [e.uid, e])),
    o = new Set([...i.keys(), ...a.keys()]);
  return Array.from(o)
    .map((e) => {
      let t = a.get(e) || {},
        o = i.get(e) || {},
        s = n.get(e) || {},
        c = r?.uid === e ? r.email : ``;
      return fe({
        uid: e,
        email: t.email || s.email || c,
        displayName: o.displayName || t.displayName || t.email,
        role: o.role || t.role,
        active: typeof o.active == `boolean` ? o.active : t.active !== !1,
        disabled: t.disabled === !0,
        emailVerified: typeof t.emailVerified === "boolean" ? t.emailVerified : r?.uid === e && typeof r.emailVerified === "boolean" ? r.emailVerified : null,
        deletedAt: s.deletedAt || o.deletedAt || t.deletedAt || null,
      });
    })
    .sort((e, t) => {
      let n = e.email || e.displayName || ``,
        r = t.email || t.displayName || ``;
      return n.localeCompare(r);
    });
}
function _e(e) {
  return {
    uid: e.uid,
    email: String(e?.email || ``)
      .trim()
      .toLowerCase(),
    displayName: e.displayName,
    role: L(e.role),
    active: e.active !== !1,
    requestStatus: e.requestStatus || null,
    emailVerified: typeof e.emailVerified === "boolean" ? e.emailVerified : null,
  };
}
function ve(e) {
  return e?.role === I;
}
function ye(e) {
  return (
    e?.code === `permission-denied` ||
    e?.code === `firestore/permission-denied` ||
    String(e?.message || ``)
      .toLowerCase()
      .includes(`insufficient permissions`)
  );
}
function be() {
  return !!(firebaseConfig?.apiKey && firebaseConfig?.authDomain);
}
function xe(e) {
  let t = String(e?.code || ``),
    n = String(e?.message || ``);
  switch (t) {
    case `auth/invalid-credential`:
    case `auth/invalid-login-credentials`:
    case `auth/wrong-password`:
    case `auth/user-not-found`:
      return `Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.`;
    case `auth/invalid-email`:
      return `El correo electrónico no tiene un formato válido.`;
    case `auth/missing-password`:
      return `Ingresa tu contraseña para continuar.`;
    case `auth/user-disabled`:
      return `Tu cuenta aún no está activa o fue deshabilitada. Si solicitaste ser editor, espera la aprobación administrativa.`;
    case `auth/too-many-requests`:
      return `Demasiados intentos fallidos. Espera unos minutos e inténtalo de nuevo.`;
    case `auth/network-request-failed`:
      return `No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.`;
    default:
      break;
  }
  return n.includes(`Usuario inactivo`)
    ? `Tu cuenta está inactiva o pendiente de aprobación. Contacta al administrador.`
    : t.startsWith(`auth/`)
      ? `No se pudo iniciar sesión. Verifica tus credenciales e inténtalo de nuevo.`
      : n || `No se pudo iniciar sesión. Inténtalo de nuevo.`;
}
async function loadUserProfile(e) {
  let {
      db: t,
      doc: n,
      getDoc: r,
      setDoc: i,
      serverTimestamp: a,
    } = await loadFirestore(),
    o = n(t, se, e.uid),
    s = await r(o);
  if (s.exists())
    return he(
      pe({
        uid: s.id,
        ...s.data(),
      }),
      null,
      e.email || ``,
    );
  let c = pe({
      uid: e.uid,
      displayName: e.displayName || `Usuario`,
      role: ue,
      active: !0,
    }),
    { uid: l, ...u } = c;
  return (
    await i(
      o,
      {
        ...u,
        createdAt: a(),
        updatedAt: a(),
      },
      {
        merge: !0,
      },
    ),
    he(c, null, e.email || ``)
  );
}
async function synchronizeRoleClaim(e, t) {
  if (!(t !== I && t !== le))
    try {
      if ((await e.getIdTokenResult())?.claims?.role === t) return;
      (await callBackend(`sincronizarMiRol`), await e.getIdToken(!0));
    } catch (e) {
      console.warn(`No se pudo sincronizar el rol del token:`, e?.message || e);
    }
}
async function recordAdminProfile(e, t) {
  if (
    L(t) !== I ||
    (await e.getIdTokenResult().catch(() => null))?.claims?.role !== I
  )
    return;
  let n = String(e?.email || ``)
    .trim()
    .toLowerCase();
  if (n)
    try {
      let {
        db: t,
        doc: r,
        setDoc: i,
        serverTimestamp: a,
      } = await loadFirestore();
      await i(
        r(t, ce, e.uid),
        {
          email: n,
          createdAt: a(),
          updatedAt: a(),
        },
        {
          merge: !0,
        },
      );
    } catch (e) {
      if (ye(e)) return;
      console.warn(
        `No se pudo registrar el perfil privado del admin (no bloquea el login):`,
        e?.message || e,
      );
    }
}
function AuthProvider({ children: e }) {
  let [t, n] = (0, React.useState)([]),
    [r, i] = (0, React.useState)(null),
    [a] = (0, React.useState)(() => !ne() && !oe(window.location.pathname)),
    [o, s] = (0, React.useState)(a),
    [c, u] = (0, React.useState)(a),
    d = (0, React.useRef)(null),
    f = (0, React.useRef)([]),
    p = (0, React.useRef)([]),
    m = (0, React.useRef)(new Map());
  (0, React.useEffect)(() => {
    d.current = r;
  }, [r]);
  let h = (0, React.useCallback)((e) => {
      if (!e || e.role !== I) return;
      let t = ge(f.current, p.current, m.current, e);
      if (t.length === 0) {
        n([]);
        return;
      }
      n(t);
      let r = t.find((t) => t.uid === e.uid);
      r &&
        i((e) =>
          e && (e.displayName !== r.displayName || e.role !== r.role)
            ? {
                ...e,
                displayName: r.displayName,
                role: r.role,
              }
            : e,
        );
    }, []),
    g = (0, React.useCallback)(async () => {
      let e = d.current;
      if (e) {
        const { auth } = await loadFirebaseAuth();
        if (auth.currentUser?.uid === e.uid) {
          e = { ...e, emailVerified: auth.currentUser.emailVerified === true };
          d.current = e;
          i((current) => current?.uid === e.uid && current.emailVerified !== e.emailVerified ? { ...current, emailVerified: e.emailVerified } : current);
        }
      }
      if (!(!e || e.role !== I || e.emailVerified !== true))
        try {
          let t = await callBackend(`adminListUsers`);
          ((f.current = Array.isArray(t?.data?.users)
            ? t.data.users.map(fe)
            : []),
            h(e));
        } catch (e) {
          console.warn(`No se pudieron cargar usuarios de Firebase Auth:`, e);
        }
    }, [h]);
  (0, React.useEffect)(() => {
    if (!r) return;
    let e = !1,
      t = () => {},
      a = async () => {
        let {
          db: n,
          collection: i,
          doc: a,
          onSnapshot: c,
        } = await loadFirestore();
        if (!e) {
          if (r.role === I && r.emailVerified === true) {
            t = o({
              db: n,
              collection: i,
              onSnapshot: c,
            });
            return;
          }
          t = s({
            db: n,
            doc: a,
            onSnapshot: c,
          });
        }
      },
      o = ({ db: e, collection: t, onSnapshot: n }) => {
        let i = t(e, se),
          a = t(e, ce);
        g();
        let o = n(
            i,
            (e) => {
              ((p.current = e.docs.map((e) =>
                pe({
                  uid: e.id,
                  ...e.data(),
                }),
              )),
                h(r));
            },
            () => {
              ((p.current = []), h(r));
            },
          ),
          s = n(
            a,
            (e) => {
              ((m.current = new Map(
                e.docs.map((e) => {
                  let t = me({
                    uid: e.id,
                    ...e.data(),
                  });
                  return [t.uid, t];
                }),
              )),
                h(r));
            },
            () => {
              ((m.current = new Map()), h(r));
            },
          );
        return () => {
          (o(), s());
        };
      },
      s = ({ db: e, doc: t, onSnapshot: a }) =>
        a(
          t(e, se, r.uid),
          (e) => {
            if (!e.exists()) {
              n([]);
              return;
            }
            let t = he(
              pe({
                uid: e.id,
                ...e.data(),
              }),
              null,
              r.email,
            );
            if (t.active === !1 || t.deletedAt) {
              (n([]),
                i(
                  (e) =>
                    e && {
                      ...e,
                      active: !1,
                      requestStatus: t.requestStatus,
                    },
                ));
              return;
            }
            (n([t]),
              i((e) =>
                e &&
                (e.displayName !== t.displayName ||
                  e.role !== t.role ||
                  e.active !== t.active ||
                  e.requestStatus !== t.requestStatus)
                  ? {
                      ...e,
                      displayName: t.displayName,
                      role: t.role,
                      active: t.active,
                      requestStatus: t.requestStatus,
                    }
                  : e,
              ));
          },
          () => {
            n([]);
          },
        );
    return (
      a(),
      () => {
        ((e = !0), t());
      }
    );
  }, [r, g, h]);
  let _ = async (e) => {
      let t = await loadUserProfile(e);
      if (
        (await synchronizeRoleClaim(e, t.role),
        recordAdminProfile(e, t.role),
        t.active === !1 || t.deletedAt)
      )
        throw (await F(), Error(`Usuario inactivo en Firebase`));
      return _e({ ...t, emailVerified: e.emailVerified === true });
    },
    v = (e) =>
      _e({
        uid: e.uid,
        email: e.email,
        displayName: e.displayName || `Usuario`,
        role: ue,
        emailVerified: e.emailVerified === true,
      }),
    y = (0, React.useRef)(null);
  (0, React.useEffect)(() => {
    let e = !1,
      t = null,
      r = !1,
      o = async () => {
        if (e || t || r) return;
        r = !0;
        let { auth: a, onAuthStateChanged: o } = await loadFirebaseAuth();
        e ||
          (t = o(a, async (e) => {
            if (!e) {
              (M(!1), n([]), i(null), s(!0), u(!0));
              return;
            }
            (M(!0),
              i(v(e)),
              s(!0),
              u(!1),
              _(e)
                .then((e) => {
                  i(e);
                })
                .catch(async () => {
                  (await F(), i(null));
                })
                .finally(() => {
                  u(!0);
                }));
          }));
      };
    return (
      (y.current = () => void o()),
      a || o(),
      () => {
        ((e = !0), (y.current = null), t?.());
      }
    );
  }, [a]);
  let { pathname: b } = Routes();
  (0, React.useEffect)(() => {
    oe(b) && y.current?.();
  }, [b]);
  let x = async (e, t) => {
      let n = String(e || ``)
          .trim()
          .toLowerCase(),
        r = String(t || ``);
      if (!n || !r) throw Error(`Por favor completa todos los campos`);
      if (!be())
        throw Error(
          `Firebase Auth no está configurado. Revisa variables VITE_FIREBASE_* en tu .env.`,
        );
      let { auth: a, signInWithEmailAndPassword: o } = await loadFirebaseAuth();
      try {
        let e = await o(a, n, r),
          t = v(e.user);
        (M(!0), i(t), s(!0), u(!1));
        let c = await _(e.user);
        return (i(c), u(!0), c);
      } catch (e) {
        try {
          await F();
        } catch {}
        throw (M(!1), i(null), u(!0), Error(xe(e)));
      }
    },
    S = async () => {
      (M(!1),
        n([]),
        i(null),
        (f.current = []),
        (p.current = []),
        (m.current = new Map()));
      try {
        await F();
      } catch {}
    },
    C = async (e) => {
      let t = String(e || ``)
        .trim()
        .toLowerCase();
      if (!t) throw Error(`Ingresa tu correo electrónico.`);
      let { auth: n, sendPasswordResetEmail: r } = await loadFirebaseAuth();
      await r(n, t);
    },
    w = async ({ email: e, password: i, displayName: a, role: o }) => {
      if (!ve(r)) throw Error(`No tienes permisos para crear usuarios.`);
      let s = String(e || ``)
          .trim()
          .toLowerCase(),
        c = String(a || ``).trim(),
        l = L(o);
      if (t.some((e) => e.email && e.email.toLowerCase() === s))
        throw Error(`Ya existe un usuario con ese correo.`);
      try {
        let e = await callBackend(`adminCreateUser`, {
            email: s,
            password: i,
            displayName: c,
            role: l,
          }),
          t =
            e?.data?.user ||
            (e?.data?.uid
              ? {
                  uid: e.data.uid,
                  email: s,
                  displayName: c,
                  role: l,
                  active: !0,
                }
              : null);
        if (t) {
          let e = fe(t);
          n((t) => (t.some((t) => t.uid === e.uid) ? t : [...t, e]));
        }
      } catch (e) {
        throw Error(e?.message || `Error al crear el usuario en el backend.`);
      }
    },
    T = async (e, t) => {
      if (!ve(r)) throw Error(`No tienes permisos para actualizar roles.`);
      try {
        await callBackend(`asignarRol`, {
          targetUid: e,
          newRole: t,
        });
        let { auth: n } = await loadFirebaseAuth();
        n.currentUser && (await n.currentUser.getIdToken(!0));
      } catch (e) {
        throw Error(e?.message || `Error al actualizar el rol.`);
      }
    },
    D = async (e) => {
      if (!ve(r)) throw Error(`No tienes permisos para eliminar usuarios.`);
      if (e === r?.uid)
        throw Error(`No puedes eliminar tu propio usuario activo.`);
      let n = t.find((t) => t.uid === e),
        i = t.filter((e) => e.role === I && e.active !== !1);
      if (n?.role === I && i.length <= 1)
        throw Error(`Debe existir al menos un usuario administrador.`);
      try {
        await callBackend(`adminDeleteUser`, {
          uid: e,
        });
      } catch (e) {
        throw Error(e?.message || `Error al eliminar el usuario.`);
      }
    },
    k = r?.active !== !1 && (r?.role === I || r?.role === le),
    A = r?.active !== !1 && r?.role === I && r?.emailVerified === true;
  return (
    <AuthContext.Provider
      value={{
        user: r,
        users: t,
        login: x,
        logout: S,
        resetPassword: C,
        createUser: w,
        updateUserRole: T,
        deleteUser: D,
        refreshUsers: g,
        canEditContent: k,
        canManageUsers: A,
        authReady: o,
        profileReady: c,
      }}
    >
      {e}
    </AuthContext.Provider>
  );
}
function useLanguage() {
  return (0, React.useContext)(LanguageContext);
}
var Oe = firebaseConfig.databaseURL.replace(/\/$/, ""),
  ke = !!Oe && !0;
async function Ae(e, t) {
  let n = await fetch(rtdbRestUrl(e), {
    signal: t,
  });
  if (!n.ok) throw Error(`RTDB REST ${n.status}`);
  return n.json();
}
var je = null;
function loadRealtimeDatabase() {
  return (
    je ||
    ((je = preloadModule(
      () =>
        import("../vendor/index.esm-C3z7L79Q.js").then((e) => {
          let t = e.getDatabase(firebaseApp);
          configureDatabaseEmulator(e, t);
          return {
            ...e,
            rtdb: t,
          };
        }),
      [],
    )),
    je)
  );
}
var Ne = firebaseConfig.projectId;
function functionEndpoint(e, t, n = ``) {
  return emulatorFunctionUrl(t) || n || `https://us-central1-${Ne}.cloudfunctions.net/${t}`;
}
var Pe = {
    jambeli: `Jambelí`,
    costaRica: `Costa Rica`,
    costarica: `Costa Rica`,
    sanGregorio: `San Gregorio`,
    sangregorio: `San Gregorio`,
    santaClara: `Santa Clara`,
  },
  B = [
    `destinos`,
    `actividades`,
    `gastronomia`,
    `hospedajes`,
    `eventos`,
    `blog`,
    `floraFauna`,
    `cooperativas`,
    `comoLlegar`,
    `paquetes`,
    `galeria`,
  ];
function V(e) {
  return !!e && typeof e == `object` && !Array.isArray(e);
}
function H(e) {
  return typeof e == `string` || typeof e == `number`
    ? String(e).trim()
    : Array.isArray(e)
      ? e.map(H).filter(Boolean).join(`, `)
      : V(e)
        ? [`telefono`, `whatsapp`, `email`, `correo`, `direccion`]
            .map((t) => H(e[t]))
            .filter(Boolean)
            .join(` · `)
        : ``;
}
function U(e, t, n = ``) {
  for (let n of t) {
    let t = H(e?.[n]);
    if (t) return t;
  }
  return n;
}
function W(e) {
  return V(e)
    ? [
        `id`,
        `nombre`,
        `titulo`,
        `title`,
        `name`,
        `cooperativa`,
        `subtipo`,
        `imagen`,
        `image`,
        `url`,
        `bg`,
        `lat`,
        `lng`,
      ].some((t) => e[t] !== void 0)
    : !1;
}
function G(e, t, n, rawPath = []) {
  return Array.isArray(e)
    ? e.flatMap((e, r) =>
        W(e)
          ? [
              {
                key: `${t}-${r}`,
                rawPath: [...rawPath, String(r)],
                item: e,
                origin: n,
              },
            ]
          : [],
      )
    : V(e)
      ? W(e)
        ? [
            {
              key: t,
              rawPath,
              item: e,
              origin: n,
            },
          ]
        : Object.entries(e).flatMap(([e, t]) =>
            W(t)
              ? [
                  {
                    key: e,
                    rawPath: [...rawPath, e],
                    item: t,
                    origin: n,
                  },
                ]
              : [],
          )
      : [];
}
function K(e, t, n, r = {}, rawPath = []) {
  return G(e, t, n, rawPath).map((e) => ({
    ...e,
    item: {
      ...e.item,
      ...r,
    },
  }));
}
function Fe(e, t, n, rawPath = []) {
  return V(e)
    ? Object.entries(e).flatMap(([e, r]) =>
        W(r)
          ? [
              {
                key: `${t}-${e}`,
                rawPath: [...rawPath, e],
                item: r,
                origin: n,
              },
            ]
          : K(r, `${t}-${e}`, n, {
              categoria: e,
            }, [...rawPath, e]),
      )
    : G(e, t, n, rawPath);
}
function Ie(e, t, n) {
  return V(e)
    ? Object.entries(Pe).flatMap(([r, i]) =>
        K(e[r], `${t}-${r}`, n, {
          isla: i,
        }, [r]),
      )
    : G(e, t, n);
}
function Le(e, t) {
  let n = V(t) ? t : {};
  switch (e) {
    case `actividades`:
      return K(n.listado, `actividades-listado`, `editorial`, {}, [`listado`]);
    case `gastronomia`:
    case `hospedajes`:
    case `cooperativas`:
      return Ie(n, e, `editorial`);
    case `eventos`:
      return [
        ...K(
          n.manifestaciones || n.listado,
          `eventos-manifestaciones`,
          `editorial`,
          {},
          [n.manifestaciones ? `manifestaciones` : `listado`],
        ),
        ...Fe(n.patrimonio, `eventos-patrimonio`, `editorial`, [`patrimonio`]),
      ];
    case `floraFauna`:
      return [
        ...K(n.flora?.especies, `flora`, `editorial`, {
          tipo: `Flora`,
        }, [`flora`, `especies`]),
        ...K(n.fauna?.especies, `fauna`, `editorial`, {
          tipo: `Fauna`,
        }, [`fauna`, `especies`]),
      ];
    case `comoLlegar`:
      return [
        ...Ie(n, e, `editorial`),
        ...K(n.rutas || n.listado, `como-llegar-rutas`, `editorial`, {}, [n.rutas ? `rutas` : `listado`]),
        ...K(n.consejos, `como-llegar-consejos`, `editorial`, {
          categoria: `Consejo`,
        }, [`consejos`]),
      ];
    case `paquetes`:
      return K(
        n.operadoras || n.paquetes || n.listado,
        `paquetes`,
        `editorial`,
        {},
        [n.operadoras ? `operadoras` : n.paquetes ? `paquetes` : `listado`],
      );
    case `destinos`:
    case `blog`:
    case `galeria`:
      return G(n.listado || t, e, `editorial`, n.listado ? [`listado`] : []);
    default:
      return [];
  }
}
function Re(e) {
  let t = H(e?.estado ?? e?.status).toLowerCase();
  return (
    e?.active !== !1 && e?.activo !== !1 && t !== `inactivo` && t !== `inactive`
  );
}
import { translateEditorialTree } from "../locales/editorial-translations.js";
function ze(e, t = `es`) {
  return translateEditorialTree(e || {}, t);
}
function Be(e, t, n) {
  let r = Number(e);
  return Number.isFinite(r) && r >= t && r <= n ? r : null;
}
function Ve(e, t, n, r) {
  let i = ze(t.item, r),
    a = U(t.item, [`id`, `uid`, `slug`], `${e}-${t.key || n}`),
    o = U(
      i,
      e === `eventos`
        ? [`nombre`, `titulo`, `title`, `name`, `subtipo`, `tipo`]
        : [`nombre`, `titulo`, `title`, `name`, `cooperativa`, `nombreComun`],
    ),
    s = U(i, [
      `descripcion`,
      `description`,
      `resumen`,
      `summary`,
      `contenido`,
      `detalle`,
    ]),
    c = U(t.item, [
      `imagen`,
      `image`,
      `imageUrl`,
      `heroImage`,
      `foto`,
      `photo`,
      `cover`,
      `bg`,
      `url`,
      `url_archivo`,
    ]),
    l = U(t.item, [`thumbnail`, `miniatura`]) || c,
    u = U(t.item, [`card`]) || ``,
    d = U(t.item, [`small`]) || ``,
    f = U(i, [`isla`, `sector`, `comunidad`]),
    p = U(i, [
      `ubicacion`,
      `location`,
      `direccion`,
      `lugar`,
      `zona`,
      `puntoSalida`,
      `procedencia`,
    ]),
    m = U(i, [`contacto`, `telefono`, `celular`, `phone`, `email`, `correo`]),
    h = U(i, [`categoria`, `category`, `tipo`, `subtipo`, `actividad`]);
  return {
    ...i,
    id: a,
    contentType: e,
    title: o,
    description: s,
    image: c,
    thumbnail: l,
    card: u,
    small: d,
    island: f,
    location: p,
    contactText: m,
    category: h,
    latitude: Be(t.item.lat ?? t.item.latitude ?? t.item.latitud, -90, 90),
    longitude: Be(t.item.lng ?? t.item.longitude ?? t.item.longitud, -180, 180),
    origin: t.origin,
    publicationTarget: t.origin === `listing`
      ? { nodeKey: e, kind: `listing`, id: String(t.rawPath?.[0] ?? t.key) }
      : { nodeKey: e, kind: `section` },
    publicationPath: t.origin === `listing` ? [] : (t.rawPath || []),
    raw: t.item,
  };
}
function He(e, t, n = null, r = `es`) {
  let i = [...Le(t, e), ...G(n, `listing-${t}`, `listing`)],
    a = new Set();
  return i
    .filter(({ item: e }) => Re(e))
    .map((e, n) => Ve(t, e, n, r))
    .filter((e) => {
      if (!e.title && !(t === `galeria` && e.image)) return !1;
      let n = `${e.origin}:${e.id}`;
      return a.has(n) ? !1 : (a.add(n), !0);
    });
}
function Ue(e, t = `es`, nodeKey = `heroSlides`, kind = `section`) {
  return G(e, `hero`, `editorial`)
    .filter(({ item: e }) => Re(e))
    .map((e, n) => {
      let r = ze(e.item, t),
        i = U(e.item, [`bg`, `imagen`, `image`, `url`]);
      return {
        ...r,
        raw: e.item,
        publicationTarget: kind === `listing`
          ? { nodeKey, kind, id: String(e.rawPath?.[0] ?? e.key) }
          : { nodeKey, kind: `section` },
        publicationPath: kind === `listing` ? [] : (e.rawPath || []),
        id: U(e.item, [`id`, `uid`, `slug`], e.key),
        bg: i,
        thumbnail: U(e.item, [`thumbnail`, `miniatura`]) || i,
        card: U(e.item, [`card`]) || ``,
        wide: U(e.item, [`wide`]) || ``,
        order: Number(e.item.order ?? n),
      };
    })
    .filter((e) => e.bg)
    .sort((e, t) => e.order - t.order);
}
function We(e, t = `es`) {
  if (!V(e)) return {};
  let n = ze(e, t);
  return [`stats`, `place`, `contact`, `social`].reduce(
    (e, r) => (V(n[r]) && (e[r] = ze(n[r], t)), e),
    {},
  );
}
var Ge = functionEndpoint(`/api/contact`, `submitContactMessage`, void 0),
  Ke = functionEndpoint(`/api/survey`, `submitSurvey`, void 0),
  q = [...B, `actividadesEditorial`, `heroSlides`, `portada`, `siteSettings`],
  qe = new Set(q),
  Je = new Set([...B, `heroSlides`]),
  Ye = {
    "/": q,
    "/explorar": q,
    "/actividades": [`actividades`, `actividadesEditorial`],
    "/eventos": [`eventos`],
    "/hospedaje": [`hospedajes`],
    "/gastronomia": [`gastronomia`],
    "/transporte": [`cooperativas`],
    "/flora-fauna": [`floraFauna`],
    "/informacion": [
      `destinos`,
      `comoLlegar`,
      `paquetes`,
      `gastronomia`,
      `hospedajes`,
      `floraFauna`,
      `cooperativas`,
    ],
    "/galeria": [`galeria`],
    "/resenas": [`actividades`, `gastronomia`, `hospedajes`, `eventos`, `cooperativas`, `floraFauna`],
    "/login": [],
    "/registro-editor": [],
  };
function Xe(e) {
  if (e.startsWith(`/admin`)) return q;
  if (Ye[e]) return Ye[e];
  let t = Object.keys(Ye).find((t) => t !== `/` && e.startsWith(`${t}/`));
  return t ? Ye[t] : q;
}
async function Ze(e, t) {
  let n = await fetch(e, {
    method: `POST`,
    headers: {
      "Content-Type": `application/json`,
    },
    body: JSON.stringify(t),
  });
  if (n.ok) return;
  let r = `request-failed`;
  try {
    r = (await n.json())?.error || r;
  } catch {}
  throw Error(r);
}
function Qe(e) {
  let t = new Set();
  return e.filter((e) => {
    let n = String(e.id || e.bg);
    return t.has(n) ? !1 : (t.add(n), !0);
  });
}
function ContentProvider({ children: e }) {
  let t = Routes(),
    { language: n } = useLanguage(),
    [r, i] = (0, React.useState)({}),
    [a, o] = (0, React.useState)({}),
    [s, c] = (0, React.useState)({}),
    [u, d] = (0, React.useState)(() => new Set()),
    f = (0, React.useMemo)(
      () => [...new Set([...Xe(t.pathname), `siteSettings`])],
      [t.pathname],
    ),
    p = t.pathname.startsWith(`/admin`) || !ke;
  (0, React.useEffect)(() => {
    let e = new AbortController(),
      t = !1,
      n = [],
      r = f.flatMap((e) => [
        {
          path: `content/${e}`,
          stateKey: e,
          kind: `raw`,
        },
        ...(Je.has(e)
          ? [
              {
                path: `content/listings/${e}`,
                stateKey: e,
                kind: `listings`,
              },
            ]
          : []),
      ]),
      a = (e, t) => {
        let n = (t) =>
            Object.fromEntries(
              e.filter((e) => e.kind === t).map((e) => [e.stateKey, e.value]),
            ),
          r = n(`raw`),
          a = n(`listings`);
        (Object.keys(r).length &&
          i((e) => ({
            ...e,
            ...r,
          })),
          Object.keys(a).length &&
            o((e) => ({
              ...e,
              ...a,
            })));
        let s = [...e, ...t].map((e) => e.path);
        (d((e) => {
          let t = s.filter((t) => !e.has(t));
          if (!t.length) return e;
          let n = new Set(e);
          return (t.forEach((e) => n.add(e)), n);
        }),
          c((n) => {
            let r = !1,
              i = {
                ...n,
              };
            return (
              e.forEach(({ path: e }) => {
                i[e] && (delete i[e], (r = !0));
              }),
              t.forEach(({ path: e, message: t }) => {
                i[e] !== t && ((i[e] = t), (r = !0));
              }),
              r ? i : n
            );
          }));
      },
      s = async () => {
        let { rtdb: e, onValue: i, ref: o } = await loadRealtimeDatabase();
        t ||
          (n = r.map((t) =>
            i(
              o(e, t.path),
              (e) =>
                a(
                  [
                    {
                      ...t,
                      value: e.val(),
                    },
                  ],
                  [],
                ),
              (e) => {
                (console.warn(`RTDB listener error for ${t.path}:`, e),
                  a(
                    [],
                    [
                      {
                        path: t.path,
                        message:
                          e?.message || `No se pudo cargar el contenido.`,
                      },
                    ],
                  ));
              },
            ),
          ));
      },
      l = (e, t) =>
        t.kind === `listings`
          ? (e?.listings?.[t.stateKey] ?? null)
          : (e?.[t.stateKey] ?? null),
      u = async () => {
        let n = await Ae(`content`, e.signal);
        t ||
          a(
            r.map((e) => ({
              ...e,
              value: l(n, e),
            })),
            [],
          );
      },
      m = async () => {
        let n = await Promise.allSettled(r.map((t) => Ae(t.path, e.signal)));
        if (t) return;
        let i = [],
          o = [];
        (n.forEach((e, t) => {
          let n = r[t];
          if (e.status === `fulfilled`) {
            i.push({
              ...n,
              value: e.value,
            });
            return;
          }
          e.reason?.name !== `AbortError` &&
            (console.warn(`RTDB REST error for ${n.path}:`, e.reason),
            o.push({
              path: n.path,
              message: e.reason?.message || `No se pudo cargar el contenido.`,
            }));
        }),
          (i.length || o.length) && a(i, o));
      };
    return (
      p
        ? s()
        : (async () => {
            if (r.length < 8) return m();
            try {
              return await u();
            } catch (e) {
              return t || e?.name === `AbortError`
                ? void 0
                : (console.warn(
                    `RTDB REST bulk error, reintentando por nodo:`,
                    e,
                  ),
                  m());
            }
          })(),
      () => {
        ((t = !0), e.abort(), n.forEach((e) => e()));
      }
    );
  }, [p, f]);
  let m = (0, React.useMemo)(
      () =>
        f.some(
          (e) =>
            !u.has(`content/${e}`) ||
            (Je.has(e) && !u.has(`content/listings/${e}`)),
        ),
      [u, f],
    ),
    h = (0, React.useMemo)(
      () => Object.fromEntries(B.map((e) => [e, He(r[e], e, a[e], n)])),
      [n, a, r],
    ),
    g = (0, React.useMemo)(
      () =>
        Qe([...Ue(r.heroSlides, n, `heroSlides`), ...Ue(r.portada, n, `portada`), ...Ue(a.heroSlides, n, `heroSlides`, `listing`)]).sort(
          (e, t) => Number(e.order) - Number(t.order),
        ),
      [n, r.heroSlides, r.portada, a.heroSlides],
    ),
    _ = (0, React.useMemo)(() => We(r.siteSettings, n), [n, r.siteSettings]),
    v = (0, React.useMemo)(() => B.flatMap((e) => h[e] || []), [h]),
    y = (0, React.useCallback)(async (e, t, n = `collection`, options = {}) => {
      if (!qe.has(e) || e === `siteSettings`)
        throw Error(`Nodo de contenido no permitido.`);
      let r = {
          ...t,
        },
        i = r.id;
      delete r.id;
      return await callBackend(`adminUpsertContent`, {
          kind: n,
          nodeKey: e,
          id: i,
          itemData: r,
          expectedRevision: options.expectedRevision,
        });
    }, []),
    b = (0, React.useCallback)(async (e, t, n = `collection`, options = {}) => {
      !t ||
        !qe.has(e) ||
        (await callBackend(`adminDeleteContent`, {
          kind: n,
          nodeKey: e,
          id: t,
          expectedRevision: options.expectedRevision,
        }));
    }, []),
    x = (0, React.useCallback)(async (e, t, options = {}) => {
      return await callBackend(`adminUpsertSection`, {
        nodeKey: e,
        data: t,
        expectedRevision: options.expectedRevision,
      });
    }, []),
    S = (0, React.useCallback)((e) => (t, options) => y(e, t, `collection`, options), [y]),
    C = (0, React.useCallback)((e) => (t, options) => b(e, t, `collection`, options), [b]),
    w = (0, React.useMemo)(() => S(`heroSlides`), [S]),
    T = (0, React.useMemo)(() => C(`heroSlides`), [C]),
    D = (0, React.useCallback)(
      async (e, t) => {
        let n = g.findIndex((t) => t.id === e),
          r = n + t;
        if (n < 0 || r < 0 || r >= g.length) return;
        let i = [...g];
        (([i[n], i[r]] = [i[r], i[n]]),
          await Promise.all(
            i.map((e, t) =>
              w({
                ...e,
                order: t,
              }),
            ),
          ));
      },
      [g, w],
    ),
    O = (0, React.useCallback)(
      (e) =>
        Ze(Ge, {
          nombre: e.remitente || ``,
          correo: e.correo || ``,
          mensaje: e.consulta_sugerencia || ``,
          captchaToken: e.captchaToken || ``,
        }),
      [],
    ),
    k = (0, React.useCallback)(
      (e) =>
        Ze(Ke, {
          puntuacion: Number(e.puntuacion) || 0,
          comentarios: e.comentarios || ``,
        }),
      [],
    ),
    A = (0, React.useMemo)(
      () => ({
        ...h,
        heroSlides: g,
        siteSettings: _,
        allContent: v,
        sections: r,
        listings: a,
        contentErrors: s,
        loading: m,
        upsertSection: x,
        upsertActividad: S(`actividades`),
        deleteActividad: C(`actividades`),
        upsertActividadesEditorial: S(`actividadesEditorial`),
        upsertGastronomia: S(`gastronomia`),
        deleteGastronomia: C(`gastronomia`),
        upsertHospedaje: S(`hospedajes`),
        deleteHospedaje: C(`hospedajes`),
        upsertEvento: S(`eventos`),
        deleteEvento: C(`eventos`),
        upsertFloraFauna: S(`floraFauna`),
        deleteFloraFauna: C(`floraFauna`),
        upsertGaleria: S(`galeria`),
        deleteGaleria: C(`galeria`),
        upsertHeroSlide: w,
        deleteHeroSlide: T,
        moveHeroSlide: D,
        upsertCooperativa: S(`cooperativas`),
        deleteCooperativa: C(`cooperativas`),
        enviarMensajeContacto: O,
        enviarEncuesta: k,
      }),
      [v, s, C, T, k, O, g, a, m, D, h, r, _, S, w, x],
    );
  return <ContentContext.Provider value={A}>{e}</ContentContext.Provider>;
}
var et = `visit-santa-rosa-language`,
  tt = `/`,
  nt = [
    {
      code: `es`,
      label: `Español`,
      flagIcon: `${tt}flags/es.svg`,
      locale: `es-EC`,
    },
    {
      code: `en`,
      label: `English`,
      flagIcon: `${tt}flags/us.svg`,
      locale: `en-US`,
    },
    {
      code: `pt`,
      label: `Português`,
      flagIcon: `${tt}flags/br.svg`,
      locale: `pt-BR`,
    },
  ],
  rt = {
    es: {
      meta: {
        browserTitle: `Promoweapp`,
      },
      common: {
        loading: `Cargando...`,
        sending: `Enviando...`,
        all: `Todos`,
        allFemale: `Todas`,
        search: `Buscar`,
        filters: `Filtros`,
        clearFilters: `Limpiar filtros`,
        viewInformation: `Ver información`,
        viewAll: `Ver todos`,
        noImage: `Imagen no publicada`,
        imageUnavailable: `Imagen no disponible`,
        noContent: `Sin contenido publicado`,
        firebaseEmptyTitle: `Aún no hay contenido publicado`,
        firebaseEmptyMessage: `Esta sección aparecerá cuando Firebase tenga publicaciones activas.`,
        noSearchResults: `No hay resultados para esta búsqueda`,
        tryAnotherSearch: `Prueba con otro nombre, categoría o ubicación.`,
      },
      header: {
        nav: {
          home: `Inicio`,
          destinations: `Explorar`,
          gastronomy: `Gastronomía`,
          lodging: `Hospedaje`,
          transport: `Transporte`,
          floraFauna: `Flora y fauna`,
          activities: `Actividades`,
          events: `Eventos`,
          gallery: `Galería`,
          reviews: `Reseñas`,
        },
        logoAlt: `Escudo del GAD Municipal de Santa Rosa`,
        logoTitle: `Promoweapp`,
        logoSubtitle: `El Oro · Ecuador`,
        admin: `Administrador`,
        logout: `Salir`,
        menu: `Menú`,
        languageSwitcherAria: `Cambiar idioma`,
      },
      hero: {
        prevSlide: `Foto anterior`,
        nextSlide: `Siguiente foto`,
        goToSlide: `Ir a la foto`,
        pause: `Pausar carrusel`,
        resume: `Reanudar carrusel`,
        empty: `No hay fotos de portada publicadas.`,
        coverAria: `Portada fotográfica`,
      },
      modules: {
        destinos: {
          label: `Destinos`,
          singular: `Destino`,
          title: `Destinos`,
          subtitle: `Lugares activos publicados para explorar Santa Rosa.`,
        },
        actividades: {
          label: `Actividades`,
          singular: `Actividad`,
          title: `Actividades turísticas`,
          subtitle: `Experiencias activas publicadas para disfrutar Santa Rosa.`,
        },
        gastronomia: {
          label: `Gastronomía`,
          singular: `Restaurante`,
          title: `Gastronomía`,
          subtitle: `Establecimientos y propuestas gastronómicas publicados en Firebase.`,
        },
        hospedajes: {
          label: `Hospedaje`,
          singular: `Hospedaje`,
          title: `Hospedaje`,
          subtitle: `Alojamientos activos con ubicación, servicios y contacto publicados.`,
        },
        eventos: {
          label: `Eventos`,
          singular: `Evento`,
          title: `Cultura y eventos`,
          subtitle: `Agenda, manifestaciones culturales y patrimonio publicados.`,
        },
        blog: {
          label: `Blog`,
          singular: `Artículo`,
          title: `Blog`,
          subtitle: `Artículos y noticias publicados.`,
        },
        floraFauna: {
          label: `Flora y fauna`,
          singular: `Registro natural`,
          title: `Flora y fauna`,
          subtitle: `Especies y biodiversidad registradas en el contenido oficial.`,
        },
        cooperativas: {
          label: `Transporte`,
          singular: `Cooperativa`,
          title: `Transporte`,
          subtitle: `Operadoras y rutas de transporte publicadas para visitantes.`,
        },
        comoLlegar: {
          label: `Cómo llegar`,
          singular: `Ruta`,
          title: `Cómo llegar`,
          subtitle: `Rutas y consejos oficiales publicados.`,
        },
        paquetes: {
          label: `Paquetes`,
          singular: `Paquete`,
          title: `Paquetes turísticos`,
          subtitle: `Recorridos y servicios publicados.`,
        },
        galeria: {
          label: `Galería`,
          singular: `Fotografía`,
          title: `Galería`,
          subtitle: `Fotografías publicadas en el catálogo oficial.`,
        },
      },
      home: {
        downloadAndroid: `Descargar para Android`,
        activitiesTitle: `Qué hacer`,
        exploreActivities: `Explorar actividades`,
        eventsTitle: `Cultura y eventos`,
        eventInfo: `Ver información`,
        destinationInfoTitle: `Información del destino`,
        stats: {
          published: `Publicados`,
          modules: `Módulos activos`,
          mapped: `En el mapa`,
          events: `Eventos`,
          islands: `Islas`,
          population: `Habitantes`,
          temperature: `Temperatura`,
          foundation: `Fundación`,
        },
        placeFields: {
          altitude: `Altitud`,
          population: `Población`,
          province: `Provincia`,
          currency: `Moneda`,
          temperature: `Temperatura`,
          timeZone: `Zona horaria`,
          language: `Idioma`,
          country: `País`,
        },
      },
      map: {
        titleStart: `Mapa`,
        titleAccent: `georreferenciado`,
        subtitle: `Puntos con coordenadas publicados en Firebase.`,
        filtersAria: `Filtros del mapa`,
        searchPlaceholder: `Buscar por nombre, categoría o ubicación`,
        searchAria: `Buscar en el mapa`,
        categoriesAria: `Categorías`,
        islandsAria: `Islas del archipiélago`,
        exploreIsland: `Explora por isla`,
        allArchipelago: `Todo el archipiélago`,
        empty: `Aún no hay lugares georreferenciados publicados en Firebase.`,
        viewModule: `Ver módulo`,
      },
      explore: {
        kicker: `Catálogo oficial`,
        title: `Explora Santa Rosa`,
        subtitle: `Busca publicaciones activas de Firebase por nombre, tipo o isla. Los filtros quedan guardados en el enlace.`,
        filtersAria: `Filtros de contenido`,
        queryPlaceholder: `Nombre, categoría o ubicación`,
        type: `Tipo`,
        island: `Isla o zona`,
        loading: `Cargando`,
        results: `{{count}} resultados`,
        published: `Contenido publicado`,
        emptyAlt: `Sin resultados publicados`,
        emptyTitle: `No hay publicaciones para estos filtros`,
        emptyMessage: `Firebase no devolvió registros activos que coincidan.`,
      },
      detail: {
        loading: `Preparando el contenido...`,
        unavailable: `Contenido no disponible`,
        unavailableMessage: `Este contenido pudo cambiar o ya no está publicado.`,
        backSection: `Volver a la sección`,
        backTo: `Volver a {{section}}`,
        informationAria: `Información`,
        detailedAria: `Contenido detallado`,
        galleryAria: `Galería de fotos`,
        gallery: `Galería de fotos`,
        viewPhoto: `Ver foto {{number}} de {{title}}`,
        continue: `Seguir explorando`,
        related: `También puede interesarte`,
        viewItem: `Ver información de {{title}}`,
        viewInformation: `Ver información`,
        touristContent: `Contenido turístico`,
        facts: {
          category: `Categoría`,
          island: `Isla o zona`,
          location: `Ubicación`,
          contact: `Contacto`,
          schedule: `Horario`,
          price: `Tarifa`,
        scientificName: `Nombre científico`,
        ingredients: `Ingredientes`,
        },
      },
      information: {
        title: `Información turística`,
        emptyTitle: `Aún no hay información publicada`,
        emptyMessage: `Las rutas, destinos y paquetes aparecerán al publicarse en Firebase.`,
        contact: `Contacto institucional`,
      },
      galeriaSection: {
        titleStart: `Galería`,
        titleAccent: `visual`,
        subtitle: `Fotografías publicadas en el catálogo oficial.`,
      },
      gallery: {
        photo: `Fotografía`,
        empty: `No hay fotografías publicadas.`,
        dialog: `Imagen de galería`,
        close: `Cerrar imagen`,
      },
      errors: {
        screenTitle: `No pudimos mostrar esta pantalla.`,
        screenMessage: `Recarga la página para intentarlo nuevamente.`,
        reload: `Recargar`,
      },
      privacy: {
        eyebrow: `Privacidad`,
        title: `¿Nos permites mejorar tu visita?`,
        description: `Usamos métricas anónimas para conocer qué páginas se visitan y mejorar la guía turística. No usamos publicidad personalizada.`,
        accept: `Aceptar métricas`,
        necessary: `Solo necesarias`,
      },
      footer: {
        discoverTitle: `Descubre`,
        contactTitle: `Contacto`,
        writeUsTitle: `Escríbenos`,
        messageSent: `Mensaje enviado. Te responderemos pronto.`,
        sendMessage: `Enviar mensaje`,
        sending: `Enviando...`,
        developmentCredit: `Plataforma turística Promoweapp`,
        bottomCopyright: `Promoweapp`,
        links: {
          events: `Eventos`,
          touristInfo: `Información turística`,
          activities: `Actividades`,
          gallery: `Galería`,
        },
        form: {
          namePlaceholder: `Tu nombre`,
          emailPlaceholder: `Tu correo electrónico`,
          messagePlaceholder: `Tu mensaje`,
          required: `Completa todos los campos.`,
          invalidEmail: `Correo inválido.`,
          error: `No se pudo enviar el mensaje. Intenta más tarde.`,
        },
      },
      login: {
        eyebrow: `Acceso administrativo`,
        title: `Panel de administración`,
        brandTagline: `Gestiona el contenido turístico publicado.`,
        emailLabel: `Correo electrónico`,
        passwordLabel: `Contraseña`,
        loading: `Ingresando...`,
        enterButton: `Ingresar al panel`,
        invalidCredentials: `Credenciales incorrectas`,
        backAria: `Regresar a la página principal`,
        crestAlt: `Escudo de Santa Rosa`,
        showPassword: `Mostrar contraseña`,
        hidePassword: `Ocultar contraseña`,
        forgot: `¿Olvidaste tu contraseña?`,
        resetSent: `Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.`,
        resetPending: `Solicitando enlace...`,
        resetError: `No se pudo solicitar el cambio de contraseña.`,
        merchant: `¿Eres un comerciante local?`,
        requestEditor: `Solicita una cuenta de editor`,
      },
      account: {
        checking: `Verificando acceso al panel...`,
        blockedTitle: `Cuenta bloqueada`,
        blockedMessage: `Tu acceso fue desactivado. Contacta al administrador.`,
        rejectedTitle: `Solicitud rechazada`,
        rejectedMessage: `La solicitud de negocio no fue aprobada. Contacta al administrador si necesitas una revisión.`,
        pendingTitle: `Cuenta en revisión`,
        pendingMessage: `Tu solicitud está pendiente. El estado se actualizará cuando el administrador la revise.`,
        viewerTitle: `Sin permisos de edición`,
        viewerMessage: `Tu cuenta puede consultar su estado, pero todavía no tiene un rol aprobado para editar contenido.`,
      },
      register: {
        title: `Registro de editores`,
        badge: `Comerciantes locales`,
        heading: `Solicita tu acceso de editor`,
        intro: `Registra tu negocio. La cuenta queda en revisión y podrá publicar cuando el administrador valide el RUC.`,
        done: `Solicitud enviada. El GAD Municipal validará tu RUC; el estado se actualizará en tu cuenta.`,
        doneBefore: `Ya puedes`,
        doneLink: `iniciar sesión`,
        doneAfter: `con tu correo y consultar el estado de la solicitud.`,
        name: `Nombre y apellido`,
        namePlaceholder: `Tu nombre completo`,
        business: `Nombre del negocio`,
        businessPlaceholder: `Nombre comercial`,
        ruc: `RUC (13 dígitos)`,
        island: `Isla`,
        category: `Categoría`,
        phone: `Teléfono / contacto (opcional)`,
        email: `Correo electrónico`,
        password: `Contraseña`,
        passwordPlaceholder: `Mínimo 12 caracteres`,
        send: `Enviar solicitud`,
        sending: `Enviando...`,
        haveAccount: `¿Ya tienes cuenta?`,
        signIn: `Inicia sesión`,
        nameError: `Ingresa tu nombre y el nombre de tu negocio.`,
        rucError: `El RUC debe tener 13 dígitos.`,
        passwordError: `La contraseña debe tener al menos 12 caracteres.`,
        existing: `Ya existe una cuenta con ese correo electrónico.`,
        genericError: `No se pudo enviar la solicitud. Verifica tus datos e inténtalo de nuevo.`,
        categories: {
          gastronomia: `Gastronomía / Restaurante`,
          hospedajes: `Hospedaje`,
          actividades: `Actividades turísticas`,
          eventos: `Eventos`,
          transporte: `Transporte fluvial`,
          floraFauna: `Naturaleza / Flora y fauna`,
          otro: `Otro`,
        },
      },
      reviews: {
        title: `Reseñas turísticas`,
        visitorOpinion: `Opinión visitante`,
        share: `Comparte tu experiencia`,
        moderation: `Tu comentario se publica cuando el administrador lo aprueba.`,
        name: `Nombre`,
        namePlaceholder: `Nombre y apellido`,
        id: `Cédula`,
        idPlaceholder: `10 dígitos`,
        reviewBy: `Reseña por`,
        rating: `Calificación`,
        opinion: `Opinión`,
        opinionPlaceholder: `Cuenta qué te gustó, qué recomiendas o cómo fue tu visita.`,
        send: `Enviar reseña`,
        sending: `Enviando...`,
        invalid: `Completa tu nombre real, cédula válida y una opinión más detallada.`,
        islandZone: `Isla o zona de la visita`,
        chooseIsland: `Selecciona la isla o zona`,
        islandRequired: `Selecciona la isla o zona donde realizaste esta visita.`,
        noZones: `No hay zonas publicadas disponibles para este atractivo.`,
        duplicate: `Ya enviaste una reseña para este lugar con esta cédula.`,
        rateLimited: `Recibimos demasiados intentos. Espera unos minutos y vuelve a intentar.`,
        unavailable: `El servicio de reseñas no está disponible por el momento.`,
        sent: `Gracias. Tu reseña quedó pendiente de aprobación.`,
        error: `No se pudo enviar la reseña. Inténtalo nuevamente.`,
        approved: `Reseñas aprobadas`,
        published: `{{count}} publicadas`,
        filtersAria: `Filtrar reseñas`,
        loading: `Cargando reseñas...`,
        empty: `Aún no hay reseñas aprobadas para mostrar.`,
        emptyFilter: `No hay reseñas aprobadas en esta categoría.`,
        stars: `{{count}} estrellas`,
        fallback: `Reseña`,
        types: {
          isla: `Isla`,
          establecimiento: `Establecimiento`,
          atractivo: `Atractivo turístico`,
        },
      },
      survey: {
        titleStart: `Cuéntanos cómo fue`,
        titleAccent: `tu experiencia`,
        subtitle: `Tu opinión nos ayuda a mejorar la página turística. La encuesta es breve y no requiere iniciar sesión.`,
        privacy: `Solo pedimos el documento para evitar respuestas duplicadas. El celular y correo son opcionales y no se comparten.`,
        fullName: `Nombre completo`,
        namePlaceholder: `Ej. María Pérez`,
        id: `Cédula`,
        passport: `Cédula o pasaporte`,
        documentPlaceholder: `Documento de identidad`,
        visitorType: `Tipo de visitante`,
        national: `Nacional`,
        foreign: `Extranjero`,
        country: `País de residencia`,
        countryPlaceholder: `Ej. Ecuador`,
        province: `Estado o provincia`,
        provincePlaceholder: `Ej. El Oro`,
        usability: `Facilidad de uso`,
        design: `Diseño visual`,
        information: `Información turística`,
        found: `¿Encontraste la información que buscabas?`,
        yes: `Sí`,
        partially: `Parcialmente`,
        no: `No`,
        comment: `Comentario opcional`,
        commentPlaceholder: `Cuéntanos qué podríamos mejorar`,
        phone: `Celular (opcional)`,
        email: `Correo electrónico (opcional)`,
        submit: `Enviar respuesta`,
        sending: `Enviando...`,
        newSurvey: `Nueva encuesta`,
        ratingAria: `{{count}} de 5`,
        success: `Gracias. Tu respuesta fue registrada correctamente.`,
        genericError: `Ocurrió un error. Intenta nuevamente.`,
        validationRequired: `Completa todos los campos obligatorios y las calificaciones.`,
        invalidId: `El número de cédula o documento no parece válido.`,
        invalidPhone: `El celular no parece válido. Es opcional y puedes dejarlo vacío.`,
        invalidEmail: `El correo no parece válido. Es opcional y puedes dejarlo vacío.`,
        duplicate: `Ya recibimos una encuesta con este documento. Gracias por participar.`,
        captchaRequired: `Confirma el captcha antes de enviar.`,
        captchaFailed: `No pudimos validar el captcha. Intenta nuevamente.`,
        rateLimited: `Hemos recibido muchos intentos. Espera unos minutos.`,
      },
      pages: {
        gallery: `Galería visual`,
        notFound: `Página no encontrada`,
        notFoundMessage: `La dirección solicitada no existe.`,
        backHome: `Volver al inicio`,
      },
    },
    en: {
      meta: {
        browserTitle: `Promoweapp`,
      },
      common: {
        loading: `Loading...`,
        sending: `Sending...`,
        all: `All`,
        allFemale: `All`,
        search: `Search`,
        filters: `Filters`,
        clearFilters: `Clear filters`,
        viewInformation: `View information`,
        viewAll: `View all`,
        noImage: `No image published`,
        imageUnavailable: `Image unavailable`,
        noContent: `No published content`,
        firebaseEmptyTitle: `No content has been published yet`,
        firebaseEmptyMessage: `This section will appear when Firebase has active publications.`,
        noSearchResults: `No results for this search`,
        tryAnotherSearch: `Try another name, category, or location.`,
      },
      header: {
        nav: {
          home: `Home`,
          destinations: `Explore`,
          gastronomy: `Gastronomy`,
          lodging: `Lodging`,
          transport: `Transport`,
          floraFauna: `Flora & fauna`,
          activities: `Activities`,
          events: `Events`,
          gallery: `Gallery`,
          reviews: `Reviews`,
        },
        logoAlt: `Santa Rosa municipal crest`,
        logoTitle: `Promoweapp`,
        logoSubtitle: `El Oro · Ecuador`,
        admin: `Admin`,
        logout: `Log out`,
        menu: `Menu`,
        languageSwitcherAria: `Change language`,
      },
      hero: {
        prevSlide: `Previous photo`,
        nextSlide: `Next photo`,
        goToSlide: `Go to photo`,
        pause: `Pause carousel`,
        resume: `Resume carousel`,
        empty: `No cover photos have been published.`,
        coverAria: `Photo cover`,
      },
      modules: {
        destinos: {
          label: `Destinations`,
          singular: `Destination`,
          title: `Destinations`,
          subtitle: `Active places published for exploring Santa Rosa.`,
        },
        actividades: {
          label: `Activities`,
          singular: `Activity`,
          title: `Tourism activities`,
          subtitle: `Active experiences published for enjoying Santa Rosa.`,
        },
        gastronomia: {
          label: `Gastronomy`,
          singular: `Restaurant`,
          title: `Gastronomy`,
          subtitle: `Food businesses and experiences published in Firebase.`,
        },
        hospedajes: {
          label: `Lodging`,
          singular: `Lodging`,
          title: `Lodging`,
          subtitle: `Active lodging with published location, services, and contact.`,
        },
        eventos: {
          label: `Events`,
          singular: `Event`,
          title: `Culture and events`,
          subtitle: `Published calendar, cultural events, and heritage.`,
        },
        blog: {
          label: `Blog`,
          singular: `Article`,
          title: `Blog`,
          subtitle: `Published articles and news.`,
        },
        floraFauna: {
          label: `Flora & fauna`,
          singular: `Nature record`,
          title: `Flora & fauna`,
          subtitle: `Species and biodiversity in the official content.`,
        },
        cooperativas: {
          label: `Transport`,
          singular: `Operator`,
          title: `Transport`,
          subtitle: `Published transport operators and routes for visitors.`,
        },
        comoLlegar: {
          label: `How to get there`,
          singular: `Route`,
          title: `How to get there`,
          subtitle: `Published official routes and advice.`,
        },
        paquetes: {
          label: `Packages`,
          singular: `Package`,
          title: `Tour packages`,
          subtitle: `Published tours and services.`,
        },
        galeria: {
          label: `Gallery`,
          singular: `Photo`,
          title: `Gallery`,
          subtitle: `Photos published in the official catalog.`,
        },
      },
      home: {
        downloadAndroid: `Download for Android`,
        activitiesTitle: `What to do`,
        exploreActivities: `Explore activities`,
        eventsTitle: `Culture and events`,
        eventInfo: `View information`,
        destinationInfoTitle: `Destination information`,
        stats: {
          published: `Published`,
          modules: `Active modules`,
          mapped: `On the map`,
          events: `Events`,
          islands: `Islands`,
          population: `Population`,
          temperature: `Temperature`,
          foundation: `Founded`,
        },
        placeFields: {
          altitude: `Altitude`,
          population: `Population`,
          province: `Province`,
          currency: `Currency`,
          temperature: `Temperature`,
          timeZone: `Time zone`,
          language: `Language`,
          country: `Country`,
        },
      },
      map: {
        titleStart: `Georeferenced`,
        titleAccent: `map`,
        subtitle: `Points with coordinates published in Firebase.`,
        filtersAria: `Map filters`,
        searchPlaceholder: `Search by name, category, or location`,
        searchAria: `Search the map`,
        categoriesAria: `Categories`,
        islandsAria: `Archipelago islands`,
        exploreIsland: `Explore by island`,
        allArchipelago: `Entire archipelago`,
        empty: `No georeferenced places have been published in Firebase yet.`,
        viewModule: `View module`,
      },
      explore: {
        kicker: `Official catalog`,
        title: `Explore Santa Rosa`,
        subtitle: `Search active Firebase publications by name, type, or island. Filters are saved in the link.`,
        filtersAria: `Content filters`,
        queryPlaceholder: `Name, category, or location`,
        type: `Type`,
        island: `Island or area`,
        loading: `Loading`,
        results: `{{count}} results`,
        published: `Published content`,
        emptyAlt: `No published results`,
        emptyTitle: `No publications match these filters`,
        emptyMessage: `Firebase returned no matching active records.`,
      },
      detail: {
        loading: `Preparing content...`,
        unavailable: `Content unavailable`,
        unavailableMessage: `This content may have changed or is no longer published.`,
        backSection: `Back to section`,
        backTo: `Back to {{section}}`,
        informationAria: `Information`,
        detailedAria: `Detailed content`,
        galleryAria: `Photo gallery`,
        gallery: `Photo gallery`,
        viewPhoto: `View photo {{number}} of {{title}}`,
        continue: `Keep exploring`,
        related: `You may also like`,
        viewItem: `View information about {{title}}`,
        viewInformation: `View information`,
        touristContent: `Tourism content`,
        facts: {
          category: `Category`,
          island: `Island or area`,
          location: `Location`,
          contact: `Contact`,
          schedule: `Hours`,
          price: `Price`,
        scientificName: `Scientific name`,
        ingredients: `Ingredients`,
        },
      },
      information: {
        title: `Tourist information`,
        emptyTitle: `No information has been published yet`,
        emptyMessage: `Routes, destinations, and packages will appear when they are published in Firebase.`,
        contact: `Institutional contact`,
      },
      galeriaSection: {
        titleStart: `Visual`,
        titleAccent: `gallery`,
        subtitle: `Photos published in the official catalog.`,
      },
      gallery: {
        photo: `Photo`,
        empty: `No photos have been published.`,
        dialog: `Gallery image`,
        close: `Close image`,
      },
      errors: {
        screenTitle: `This screen could not be displayed.`,
        screenMessage: `Reload the page to try again.`,
        reload: `Reload`,
      },
      privacy: {
        eyebrow: `Privacy`,
        title: `May we improve your visit?`,
        description: `We use anonymous metrics to understand which pages are visited and improve the tourism guide. We do not use personalized advertising.`,
        accept: `Accept metrics`,
        necessary: `Necessary only`,
      },
      footer: {
        discoverTitle: `Discover`,
        contactTitle: `Contact`,
        writeUsTitle: `Write to us`,
        messageSent: `Message sent. We will reply soon.`,
        sendMessage: `Send message`,
        sending: `Sending...`,
        developmentCredit: `Promoweapp tourism platform`,
        bottomCopyright: `Promoweapp`,
        links: {
          events: `Events`,
          touristInfo: `Tourist information`,
          activities: `Activities`,
          gallery: `Gallery`,
        },
        form: {
          namePlaceholder: `Your name`,
          emailPlaceholder: `Your email`,
          messagePlaceholder: `Your message`,
          required: `Complete all fields.`,
          invalidEmail: `Invalid email.`,
          error: `The message could not be sent. Try again later.`,
        },
      },
      login: {
        eyebrow: `Administrative access`,
        title: `Administration panel`,
        brandTagline: `Manage published tourism content.`,
        emailLabel: `Email`,
        passwordLabel: `Password`,
        loading: `Signing in...`,
        enterButton: `Open panel`,
        invalidCredentials: `Invalid credentials`,
        backAria: `Return to the home page`,
        crestAlt: `Santa Rosa crest`,
        showPassword: `Show password`,
        hidePassword: `Hide password`,
        forgot: `Forgot your password?`,
        resetSent: `If the email is registered, you will receive a password reset link.`,
        resetPending: `Requesting a link...`,
        resetError: `The password reset request could not be sent.`,
        merchant: `Are you a local merchant?`,
        requestEditor: `Request an editor account`,
      },
      account: {
        checking: `Checking panel access...`,
        blockedTitle: `Account blocked`,
        blockedMessage: `Your access was disabled. Contact the administrator.`,
        rejectedTitle: `Request rejected`,
        rejectedMessage: `The business request was not approved. Contact the administrator if you need a review.`,
        pendingTitle: `Account under review`,
        pendingMessage: `Your request is pending. Its status will update when an administrator reviews it.`,
        viewerTitle: `No editing permissions`,
        viewerMessage: `Your account can check its status but does not yet have an approved editing role.`,
      },
      register: {
        title: `Editor registration`,
        badge: `Local merchants`,
        heading: `Request editor access`,
        intro: `Register your business. The account remains under review and can publish after the administrator validates the tax ID.`,
        done: `Request submitted. The municipality will validate your tax ID; the status will update in your account.`,
        doneBefore: `You can now`,
        doneLink: `sign in`,
        doneAfter: `with your email and check the request status.`,
        name: `First and last name`,
        namePlaceholder: `Your full name`,
        business: `Business name`,
        businessPlaceholder: `Business name`,
        ruc: `Tax ID (13 digits)`,
        island: `Island`,
        category: `Category`,
        phone: `Phone / contact (optional)`,
        email: `Email`,
        password: `Password`,
        passwordPlaceholder: `At least 12 characters`,
        send: `Send request`,
        sending: `Sending...`,
        haveAccount: `Already have an account?`,
        signIn: `Sign in`,
        nameError: `Enter your name and business name.`,
        rucError: `The tax ID must have 13 digits.`,
        passwordError: `The password must contain at least 12 characters.`,
        existing: `An account already exists with this email.`,
        genericError: `The request could not be sent. Check your details and try again.`,
        categories: {
          gastronomia: `Gastronomy / Restaurant`,
          hospedajes: `Lodging`,
          actividades: `Tourism activities`,
          eventos: `Events`,
          transporte: `Water transport`,
          floraFauna: `Nature / Flora & fauna`,
          otro: `Other`,
        },
      },
      reviews: {
        title: `Tourism reviews`,
        visitorOpinion: `Visitor opinion`,
        share: `Share your experience`,
        moderation: `Your comment is published after administrator approval.`,
        name: `Name`,
        namePlaceholder: `First and last name`,
        id: `ID`,
        idPlaceholder: `10 digits`,
        reviewBy: `Review`,
        rating: `Rating`,
        opinion: `Opinion`,
        opinionPlaceholder: `Tell us what you liked, recommend, or experienced.`,
        send: `Send review`,
        sending: `Sending...`,
        invalid: `Enter your real name, a valid ID, and a more detailed opinion.`,
        islandZone: `Island or area you visited`,
        chooseIsland: `Select the island or area`,
        islandRequired: `Select the island or area where this visit took place.`,
        noZones: `No published areas are available for this attraction.`,
        duplicate: `You have already reviewed this place using this ID.`,
        rateLimited: `Too many attempts. Wait a few minutes and try again.`,
        unavailable: `The review service is currently unavailable.`,
        sent: `Thank you. Your review is awaiting approval.`,
        error: `The review could not be sent. Try again.`,
        approved: `Approved reviews`,
        published: `{{count}} published`,
        filtersAria: `Filter reviews`,
        loading: `Loading reviews...`,
        empty: `There are no approved reviews yet.`,
        emptyFilter: `There are no approved reviews in this category.`,
        stars: `{{count}} stars`,
        fallback: `Review`,
        types: {
          isla: `Island`,
          establecimiento: `Business`,
          atractivo: `Tourist attraction`,
        },
      },
      survey: {
        titleStart: `Tell us about`,
        titleAccent: `your experience`,
        subtitle: `Your opinion helps us improve the tourism website. The survey is short and requires no sign-in.`,
        privacy: `We only request an ID to prevent duplicate responses. Phone and email are optional and are not shared.`,
        fullName: `Full name`,
        namePlaceholder: `E.g. Maria Perez`,
        id: `ID`,
        passport: `ID or passport`,
        documentPlaceholder: `Identity document`,
        visitorType: `Visitor type`,
        national: `National`,
        foreign: `International`,
        country: `Country of residence`,
        countryPlaceholder: `E.g. Ecuador`,
        province: `State or province`,
        provincePlaceholder: `E.g. El Oro`,
        usability: `Ease of use`,
        design: `Visual design`,
        information: `Tourism information`,
        found: `Did you find the information you needed?`,
        yes: `Yes`,
        partially: `Partially`,
        no: `No`,
        comment: `Optional comment`,
        commentPlaceholder: `Tell us what we could improve`,
        phone: `Phone (optional)`,
        email: `Email (optional)`,
        submit: `Send response`,
        sending: `Sending...`,
        newSurvey: `New survey`,
        ratingAria: `{{count}} out of 5`,
        success: `Thank you. Your response was recorded.`,
        genericError: `An error occurred. Try again.`,
        validationRequired: `Complete all required fields and ratings.`,
        invalidId: `The ID or document number does not appear valid.`,
        invalidPhone: `The phone number does not appear valid. It is optional and can be left blank.`,
        invalidEmail: `The email does not appear valid. It is optional and can be left blank.`,
        duplicate: `We already received a survey with this document. Thank you for participating.`,
        captchaRequired: `Confirm the captcha before sending.`,
        captchaFailed: `The captcha could not be validated. Try again.`,
        rateLimited: `Too many attempts were received. Wait a few minutes.`,
      },
      pages: {
        gallery: `Visual gallery`,
        notFound: `Page not found`,
        notFoundMessage: `The requested address does not exist.`,
        backHome: `Back to home`,
      },
    },
    pt: {
      meta: {
        browserTitle: `Promoweapp`,
      },
      common: {
        loading: `Carregando...`,
        sending: `Enviando...`,
        all: `Todos`,
        allFemale: `Todas`,
        search: `Buscar`,
        filters: `Filtros`,
        clearFilters: `Limpar filtros`,
        viewInformation: `Ver informação`,
        viewAll: `Ver todos`,
        noImage: `Imagem não publicada`,
        imageUnavailable: `Imagem indisponível`,
        noContent: `Sem conteúdo publicado`,
        firebaseEmptyTitle: `Ainda não há conteúdo publicado`,
        firebaseEmptyMessage: `Esta seção aparecerá quando o Firebase tiver publicações ativas.`,
        noSearchResults: `Nenhum resultado para esta busca`,
        tryAnotherSearch: `Tente outro nome, categoria ou localização.`,
      },
      header: {
        nav: {
          home: `Início`,
          destinations: `Explorar`,
          gastronomy: `Gastronomia`,
          lodging: `Hospedagem`,
          transport: `Transporte`,
          floraFauna: `Flora e fauna`,
          activities: `Atividades`,
          events: `Eventos`,
          gallery: `Galeria`,
          reviews: `Avaliações`,
        },
        logoAlt: `Brasão municipal de Santa Rosa`,
        logoTitle: `Promoweapp`,
        logoSubtitle: `El Oro · Equador`,
        admin: `Administrador`,
        logout: `Sair`,
        menu: `Menu`,
        languageSwitcherAria: `Mudar idioma`,
      },
      hero: {
        prevSlide: `Foto anterior`,
        nextSlide: `Próxima foto`,
        goToSlide: `Ir para a foto`,
        pause: `Pausar carrossel`,
        resume: `Retomar carrossel`,
        empty: `Nenhuma foto de capa foi publicada.`,
        coverAria: `Capa fotográfica`,
      },
      modules: {
        destinos: {
          label: `Destinos`,
          singular: `Destino`,
          title: `Destinos`,
          subtitle: `Locais ativos publicados para explorar Santa Rosa.`,
        },
        actividades: {
          label: `Atividades`,
          singular: `Atividade`,
          title: `Atividades turísticas`,
          subtitle: `Experiências ativas publicadas para aproveitar Santa Rosa.`,
        },
        gastronomia: {
          label: `Gastronomia`,
          singular: `Restaurante`,
          title: `Gastronomia`,
          subtitle: `Empresas e propostas gastronômicas publicadas no Firebase.`,
        },
        hospedajes: {
          label: `Hospedagem`,
          singular: `Hospedagem`,
          title: `Hospedagem`,
          subtitle: `Hospedagens ativas com localização, serviços e contato publicados.`,
        },
        eventos: {
          label: `Eventos`,
          singular: `Evento`,
          title: `Cultura e eventos`,
          subtitle: `Agenda, manifestações culturais e patrimônio publicados.`,
        },
        blog: {
          label: `Blog`,
          singular: `Artigo`,
          title: `Blog`,
          subtitle: `Artigos e notícias publicados.`,
        },
        floraFauna: {
          label: `Flora e fauna`,
          singular: `Registro natural`,
          title: `Flora e fauna`,
          subtitle: `Espécies e biodiversidade no conteúdo oficial.`,
        },
        cooperativas: {
          label: `Transporte`,
          singular: `Operadora`,
          title: `Transporte`,
          subtitle: `Operadoras e rotas de transporte publicadas para visitantes.`,
        },
        comoLlegar: {
          label: `Como chegar`,
          singular: `Rota`,
          title: `Como chegar`,
          subtitle: `Rotas e conselhos oficiais publicados.`,
        },
        paquetes: {
          label: `Pacotes`,
          singular: `Pacote`,
          title: `Pacotes turísticos`,
          subtitle: `Passeios e serviços publicados.`,
        },
        galeria: {
          label: `Galeria`,
          singular: `Fotografia`,
          title: `Galeria`,
          subtitle: `Fotos publicadas no catálogo oficial.`,
        },
      },
      home: {
        downloadAndroid: `Baixar para Android`,
        activitiesTitle: `O que fazer`,
        exploreActivities: `Explorar atividades`,
        eventsTitle: `Cultura e eventos`,
        eventInfo: `Ver informação`,
        destinationInfoTitle: `Informação do destino`,
        stats: {
          published: `Publicados`,
          modules: `Módulos ativos`,
          mapped: `No mapa`,
          events: `Eventos`,
          islands: `Ilhas`,
          population: `Habitantes`,
          temperature: `Temperatura`,
          foundation: `Fundação`,
        },
        placeFields: {
          altitude: `Altitude`,
          population: `População`,
          province: `Província`,
          currency: `Moeda`,
          temperature: `Temperatura`,
          timeZone: `Fuso horário`,
          language: `Idioma`,
          country: `País`,
        },
      },
      map: {
        titleStart: `Mapa`,
        titleAccent: `georreferenciado`,
        subtitle: `Pontos com coordenadas publicados no Firebase.`,
        filtersAria: `Filtros do mapa`,
        searchPlaceholder: `Buscar por nome, categoria ou localização`,
        searchAria: `Buscar no mapa`,
        categoriesAria: `Categorias`,
        islandsAria: `Ilhas do arquipélago`,
        exploreIsland: `Explore por ilha`,
        allArchipelago: `Todo o arquipélago`,
        empty: `Ainda não há locais georreferenciados publicados no Firebase.`,
        viewModule: `Ver módulo`,
      },
      explore: {
        kicker: `Catálogo oficial`,
        title: `Explore Santa Rosa`,
        subtitle: `Busque publicações ativas do Firebase por nome, tipo ou ilha. Os filtros ficam salvos no link.`,
        filtersAria: `Filtros de conteúdo`,
        queryPlaceholder: `Nome, categoria ou localização`,
        type: `Tipo`,
        island: `Ilha ou área`,
        loading: `Carregando`,
        results: `{{count}} resultados`,
        published: `Conteúdo publicado`,
        emptyAlt: `Sem resultados publicados`,
        emptyTitle: `Nenhuma publicação corresponde aos filtros`,
        emptyMessage: `O Firebase não retornou registros ativos correspondentes.`,
      },
      detail: {
        loading: `Preparando o conteúdo...`,
        unavailable: `Conteúdo indisponível`,
        unavailableMessage: `Este conteúdo pode ter mudado ou não está mais publicado.`,
        backSection: `Voltar à seção`,
        backTo: `Voltar para {{section}}`,
        informationAria: `Informação`,
        detailedAria: `Conteúdo detalhado`,
        galleryAria: `Galeria de fotos`,
        gallery: `Galeria de fotos`,
        viewPhoto: `Ver foto {{number}} de {{title}}`,
        continue: `Continue explorando`,
        related: `Você também pode gostar`,
        viewItem: `Ver informação de {{title}}`,
        viewInformation: `Ver informação`,
        touristContent: `Conteúdo turístico`,
        facts: {
          category: `Categoria`,
          island: `Ilha ou área`,
          location: `Localização`,
          contact: `Contato`,
          schedule: `Horário`,
          price: `Tarifa`,
        scientificName: `Nome científico`,
        ingredients: `Ingredientes`,
        },
      },
      information: {
        title: `Informação turística`,
        emptyTitle: `Ainda não há informação publicada`,
        emptyMessage: `Rotas, destinos e pacotes aparecerão quando forem publicados no Firebase.`,
        contact: `Contato institucional`,
      },
      galeriaSection: {
        titleStart: `Galeria`,
        titleAccent: `visual`,
        subtitle: `Fotos publicadas no catálogo oficial.`,
      },
      gallery: {
        photo: `Fotografia`,
        empty: `Nenhuma foto foi publicada.`,
        dialog: `Imagem da galeria`,
        close: `Fechar imagem`,
      },
      errors: {
        screenTitle: `Não foi possível exibir esta tela.`,
        screenMessage: `Recarregue a página para tentar novamente.`,
        reload: `Recarregar`,
      },
      privacy: {
        eyebrow: `Privacidade`,
        title: `Podemos melhorar sua visita?`,
        description: `Usamos métricas anônimas para entender quais páginas são visitadas e melhorar o guia turístico. Não usamos publicidade personalizada.`,
        accept: `Aceitar métricas`,
        necessary: `Somente necessárias`,
      },
      footer: {
        discoverTitle: `Descubra`,
        contactTitle: `Contato`,
        writeUsTitle: `Fale conosco`,
        messageSent: `Mensagem enviada. Responderemos em breve.`,
        sendMessage: `Enviar mensagem`,
        sending: `Enviando...`,
        developmentCredit: `Plataforma turística Promoweapp`,
        bottomCopyright: `Promoweapp`,
        links: {
          events: `Eventos`,
          touristInfo: `Informação turística`,
          activities: `Atividades`,
          gallery: `Galeria`,
        },
        form: {
          namePlaceholder: `Seu nome`,
          emailPlaceholder: `Seu e-mail`,
          messagePlaceholder: `Sua mensagem`,
          required: `Preencha todos os campos.`,
          invalidEmail: `E-mail inválido.`,
          error: `Não foi possível enviar a mensagem. Tente mais tarde.`,
        },
      },
      login: {
        eyebrow: `Acesso administrativo`,
        title: `Painel de administração`,
        brandTagline: `Gerencie o conteúdo turístico publicado.`,
        emailLabel: `E-mail`,
        passwordLabel: `Senha`,
        loading: `Entrando...`,
        enterButton: `Entrar no painel`,
        invalidCredentials: `Credenciais inválidas`,
        backAria: `Voltar para a página inicial`,
        crestAlt: `Brasão de Santa Rosa`,
        showPassword: `Mostrar senha`,
        hidePassword: `Ocultar senha`,
        forgot: `Esqueceu sua senha?`,
        resetSent: `Se o e-mail estiver registrado, você receberá um link para redefinir a senha.`,
        resetPending: `Solicitando link...`,
        resetError: `Não foi possível solicitar a redefinição de senha.`,
        merchant: `Você é comerciante local?`,
        requestEditor: `Solicite uma conta de editor`,
      },
      account: {
        checking: `Verificando acesso ao painel...`,
        blockedTitle: `Conta bloqueada`,
        blockedMessage: `Seu acesso foi desativado. Entre em contato com o administrador.`,
        rejectedTitle: `Solicitação rejeitada`,
        rejectedMessage: `A solicitação da empresa não foi aprovada. Entre em contato com o administrador se precisar de revisão.`,
        pendingTitle: `Conta em análise`,
        pendingMessage: `Sua solicitação está pendente. O status será atualizado quando o administrador analisá-la.`,
        viewerTitle: `Sem permissões de edição`,
        viewerMessage: `Sua conta pode consultar o status, mas ainda não possui uma função de edição aprovada.`,
      },
      register: {
        title: `Cadastro de editores`,
        badge: `Comerciantes locais`,
        heading: `Solicite acesso de editor`,
        intro: `Cadastre sua empresa. A conta fica em análise e poderá publicar após a validação do documento fiscal.`,
        done: `Solicitação enviada. O município validará o documento fiscal; o status será atualizado em sua conta.`,
        doneBefore: `Agora você pode`,
        doneLink: `entrar`,
        doneAfter: `com seu e-mail e consultar o status da solicitação.`,
        name: `Nome e sobrenome`,
        namePlaceholder: `Seu nome completo`,
        business: `Nome da empresa`,
        businessPlaceholder: `Nome comercial`,
        ruc: `Documento fiscal (13 dígitos)`,
        island: `Ilha`,
        category: `Categoria`,
        phone: `Telefone / contato (opcional)`,
        email: `E-mail`,
        password: `Senha`,
        passwordPlaceholder: `Mínimo de 12 caracteres`,
        send: `Enviar solicitação`,
        sending: `Enviando...`,
        haveAccount: `Já tem uma conta?`,
        signIn: `Entrar`,
        nameError: `Informe seu nome e o nome da empresa.`,
        rucError: `O documento fiscal deve ter 13 dígitos.`,
        passwordError: `A senha deve ter pelo menos 12 caracteres.`,
        existing: `Já existe uma conta com este e-mail.`,
        genericError: `Não foi possível enviar a solicitação. Verifique os dados e tente novamente.`,
        categories: {
          gastronomia: `Gastronomia / Restaurante`,
          hospedajes: `Hospedagem`,
          actividades: `Atividades turísticas`,
          eventos: `Eventos`,
          transporte: `Transporte aquático`,
          floraFauna: `Natureza / Flora e fauna`,
          outro: `Outro`,
        },
      },
      reviews: {
        title: `Avaliações turísticas`,
        visitorOpinion: `Opinião do visitante`,
        share: `Compartilhe sua experiência`,
        moderation: `Seu comentário é publicado após aprovação do administrador.`,
        name: `Nome`,
        namePlaceholder: `Nome e sobrenome`,
        id: `Documento`,
        idPlaceholder: `10 dígitos`,
        reviewBy: `Avaliar`,
        rating: `Nota`,
        opinion: `Opinião`,
        opinionPlaceholder: `Conte o que gostou, recomenda ou como foi sua visita.`,
        send: `Enviar avaliação`,
        sending: `Enviando...`,
        invalid: `Informe seu nome real, documento válido e uma opinião mais detalhada.`,
        islandZone: `Ilha ou região visitada`,
        chooseIsland: `Selecione a ilha ou região`,
        islandRequired: `Selecione a ilha ou região onde realizou esta visita.`,
        noZones: `Não há regiões publicadas disponíveis para esta atração.`,
        duplicate: `Você já avaliou este local usando este documento.`,
        rateLimited: `Muitas tentativas. Aguarde alguns minutos e tente novamente.`,
        unavailable: `O serviço de avaliações está indisponível no momento.`,
        sent: `Obrigado. Sua avaliação aguarda aprovação.`,
        error: `Não foi possível enviar a avaliação. Tente novamente.`,
        approved: `Avaliações aprovadas`,
        published: `{{count}} publicadas`,
        filtersAria: `Filtrar avaliações`,
        loading: `Carregando avaliações...`,
        empty: `Ainda não há avaliações aprovadas.`,
        emptyFilter: `Não há avaliações aprovadas nesta categoria.`,
        stars: `{{count}} estrelas`,
        fallback: `Avaliação`,
        types: {
          isla: `Ilha`,
          establecimiento: `Empresa`,
          atractivo: `Atração turística`,
        },
      },
      survey: {
        titleStart: `Conte-nos como foi`,
        titleAccent: `sua experiência`,
        subtitle: `Sua opinião nos ajuda a melhorar o site turístico. A pesquisa é breve e não exige login.`,
        privacy: `Pedimos o documento apenas para evitar respostas duplicadas. Telefone e e-mail são opcionais e não são compartilhados.`,
        fullName: `Nome completo`,
        namePlaceholder: `Ex. Maria Perez`,
        id: `Documento`,
        passport: `Documento ou passaporte`,
        documentPlaceholder: `Documento de identidade`,
        visitorType: `Tipo de visitante`,
        national: `Nacional`,
        foreign: `Estrangeiro`,
        country: `País de residência`,
        countryPlaceholder: `Ex. Equador`,
        province: `Estado ou província`,
        provincePlaceholder: `Ex. El Oro`,
        usability: `Facilidade de uso`,
        design: `Design visual`,
        information: `Informação turística`,
        found: `Encontrou a informação que buscava?`,
        yes: `Sim`,
        partially: `Parcialmente`,
        no: `Não`,
        comment: `Comentário opcional`,
        commentPlaceholder: `Conte-nos o que poderíamos melhorar`,
        phone: `Celular (opcional)`,
        email: `E-mail (opcional)`,
        submit: `Enviar resposta`,
        sending: `Enviando...`,
        newSurvey: `Nova pesquisa`,
        ratingAria: `{{count}} de 5`,
        success: `Obrigado. Sua resposta foi registrada.`,
        genericError: `Ocorreu um erro. Tente novamente.`,
        validationRequired: `Preencha todos os campos obrigatórios e as avaliações.`,
        invalidId: `O documento informado não parece válido.`,
        invalidPhone: `O celular não parece válido. Ele é opcional e pode ficar vazio.`,
        invalidEmail: `O e-mail não parece válido. Ele é opcional e pode ficar vazio.`,
        duplicate: `Já recebemos uma pesquisa com este documento. Obrigado por participar.`,
        captchaRequired: `Confirme o captcha antes de enviar.`,
        captchaFailed: `Não foi possível validar o captcha. Tente novamente.`,
        rateLimited: `Recebemos muitas tentativas. Aguarde alguns minutos.`,
      },
      pages: {
        gallery: `Galeria visual`,
        notFound: `Página não encontrada`,
        notFoundMessage: `O endereço solicitado não existe.`,
        backHome: `Voltar ao início`,
      },
    },
  };
function it(e) {
  return nt.find((t) => t.code === e);
}
function at() {
  if (typeof window > `u`) return `es`;
  let e = window.localStorage.getItem(et);
  return it(e) ? e : `es`;
}
function ot(e, t, n = {}) {
  let r = t.split(`.`),
    i = t;
  for (let t of [rt[e], rt.es]) {
    let e = r.reduce((e, t) => e?.[t], t);
    if (typeof e == `string`) {
      i = e;
      break;
    }
  }
  return Object.entries(n).reduce(
    (e, [t, n]) => e.replaceAll(`{{${t}}}`, String(n)),
    i,
  );
}
function LanguageProvider({ children: e }) {
  let [t, n] = (0, React.useState)(at),
    r = it(t) || nt[0];
  (0, React.useEffect)(() => {
    (window.localStorage.setItem(et, t),
      (document.documentElement.lang = t),
      (document.title = ot(t, `meta.browserTitle`)));
  }, [t]);
  let i = (0, React.useMemo)(
    () => ({
      language: t,
      locale: r.locale,
      availableLanguages: nt,
      setLanguage: n,
      t: (e, n) => ot(t, e, n),
    }),
    [r.locale, t],
  );
  return <LanguageContext.Provider value={i}>{e}</LanguageContext.Provider>;
}
function useAuth() {
  return (0, React.useContext)(AuthContext);
}
function useContent() {
  return (0, React.useContext)(ContentContext);
}
var lt = `visit-santa-rosa-session-id`,
  ut = `visit-santa-rosa-session-seen-routes`,
  dt = `visit-santa-rosa-session-counted`,
  ft = `visit-santa-rosa-session-last-sent`,
  pt =
    /bot|crawler|spider|headless|preview|lighthouse|google-structured-data-testing-tool|bingpreview|facebookexternalhit|slurp|duckduckbot|yandex|baiduspider/i,
  mt = 4,
  ht = `visit-santa-rosa-analytics-consent`,
  gt = functionEndpoint(
    `/api/visits`,
    `countVisit`,
    `https://us-central1-promoweapp.cloudfunctions.net/countVisit`,
  );
function _t(e) {
  return !e || e === `/` ? `/` : e.startsWith(`/`) ? e : `/${e}`;
}
function vt(e) {
  let t = _t(e).toLowerCase().replace(/\/$/, ``) || `/`;
  return t === `/`
    ? `home`
    : t
        .slice(1)
        .replace(/[^a-z0-9]+/g, `_`)
        .replace(/^_+|_+$/g, ``) || `home`;
}
function yt() {
  if (typeof window > `u`) return {};
  try {
    let e = window.sessionStorage.getItem(ut);
    if (!e) return {};
    let t = JSON.parse(e);
    return t && typeof t == `object` ? t : {};
  } catch {
    return {};
  }
}
function bt() {
  if (typeof window > `u`) return {};
  try {
    let e = window.sessionStorage.getItem(ft);
    if (!e) return {};
    let t = JSON.parse(e);
    return t && typeof t == `object` ? t : {};
  } catch {
    return {};
  }
}
function xt(e) {
  if (!(typeof window > `u`))
    try {
      window.sessionStorage.setItem(ft, JSON.stringify(e));
    } catch {}
}
function St(e) {
  if (!(typeof window > `u`))
    try {
      window.sessionStorage.setItem(ut, JSON.stringify(e));
    } catch {}
}
function Ct() {
  if (typeof window > `u`) return `server`;
  let e = window.sessionStorage.getItem(lt);
  if (e) return e;
  let t =
    typeof crypto < `u` && typeof crypto.randomUUID == `function`
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return (window.sessionStorage.setItem(lt, t), t);
}
function wt() {
  return typeof window > `u` || window.sessionStorage.getItem(dt) === `1`;
}
function Tt() {
  typeof window > `u` || window.sessionStorage.setItem(dt, `1`);
}
function Et(e = ``) {
  return pt.test(e);
}
function Dt(e) {
  return !!(
    typeof window > `u` ||
    !e ||
    !e.startsWith(`/`) ||
    (typeof document < `u` && document.visibilityState === `hidden`) ||
    (typeof navigator < `u` &&
      (navigator.webdriver || Et(navigator.userAgent || ``)))
  );
}
function Ot(e) {
  let t = bt();
  ((t[e] = Date.now()), xt(t));
}
function kt(e) {
  let t = bt(),
    n = Number(t[e] || 0),
    r = Date.now() - n;
  return r >= 0 && r < mt * 1e3;
}
async function At(e, t) {
  let n = yt(),
    r = !n[t],
    i = !wt(),
    a = await fetch(gt, {
      method: `POST`,
      headers: {
        "Content-Type": `application/json`,
      },
      body: JSON.stringify({
        path: e,
        sessionId: Ct(),
      }),
    });
  if (!a.ok) throw Error(`Visit endpoint failed: ${a.status}`);
  (i && Tt(), r && ((n[t] = !0), St(n)));
}
async function countRouteVisit(e) {
  if (isLocalPreview()) return;
  if (
    (typeof window < `u` && window.localStorage.getItem(ht) !== `accepted`) ||
    Dt(e)
  )
    return;
  let t = _t(e).replace(/\/$/, ``) || `/`,
    n = vt(t);
  if (!kt(n))
    try {
      (await At(t, n), Ot(n));
    } catch {}
}
function normalizeVisitMetrics(e) {
  let t = e?.routes && typeof e.routes == `object` ? e.routes : {},
    n = Object.entries(t)
      .map(([e, t]) => ({
        key: e,
        path: t?.path || `/${e}`,
        views: Number(t?.views || 0),
        sessions: Number(t?.sessions || 0),
      }))
      .sort((e, t) => t.views - e.views);
  return {
    totalPageViews: Number(e?.totalPageViews || 0),
    totalSessions: Number(e?.totalSessions || 0),
    routes: n,
  };
}
function subscribeVisitMetrics(e, t) {
  let n = !0,
    r,
    i = () => {
      fetch(gt, {
        headers: {
          Accept: `application/json`,
        },
      })
        .then(async (t) => {
          if (!t.ok) throw Error(`Metrics endpoint failed: ${t.status}`);
          let r = await t.json();
          n && e(normalizeVisitMetrics(r));
        })
        .catch((e) => {
          n && typeof t == `function` && t(e);
        });
    };
  return (
    i(),
    typeof window < `u` && (r = window.setInterval(i, 3e4)),
    () => {
      ((n = !1), r && window.clearInterval(r));
    }
  );
}
var Y = {
  actividades: {
    moduleKey: `actividades`,
    basePath: `/actividades`,
    sectionKey: `actividades`,
  },
  eventos: {
    moduleKey: `eventos`,
    basePath: `/eventos`,
    sectionKey: `eventos`,
  },
  gastronomia: {
    moduleKey: `gastronomia`,
    basePath: `/gastronomia`,
    sectionKey: `gastronomia`,
  },
  hospedaje: {
    moduleKey: `hospedajes`,
    basePath: `/hospedaje`,
    sectionKey: `hospedajes`,
  },
  hospedajes: {
    moduleKey: `hospedajes`,
    basePath: `/hospedaje`,
    sectionKey: `hospedajes`,
  },
  transporte: {
    moduleKey: `cooperativas`,
    basePath: `/transporte`,
    sectionKey: `cooperativas`,
  },
  cooperativas: {
    moduleKey: `cooperativas`,
    basePath: `/transporte`,
    sectionKey: `cooperativas`,
  },
  "flora-fauna": {
    moduleKey: `floraFauna`,
    basePath: `/flora-fauna`,
    sectionKey: `floraFauna`,
  },
  floraFauna: {
    moduleKey: `floraFauna`,
    basePath: `/flora-fauna`,
    sectionKey: `floraFauna`,
  },
  destinos: {
    moduleKey: `destinos`,
    basePath: `/explorar/destinos`,
    sectionKey: `destinos`,
  },
  blog: {
    moduleKey: `blog`,
    basePath: `/explorar/blog`,
    sectionKey: `blog`,
  },
  comoLlegar: {
    moduleKey: `comoLlegar`,
    basePath: `/explorar/comoLlegar`,
    sectionKey: `comoLlegar`,
  },
  paquetes: {
    moduleKey: `paquetes`,
    basePath: `/explorar/paquetes`,
    sectionKey: `paquetes`,
  },
};
function Pt(e) {
  return String(e || `contenido`)
    .normalize(`NFD`)
    .replace(/[\u0300-\u036f]/g, ``)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, `-`)
    .replace(/^-+|-+$/g, ``)
    .slice(0, 56);
}
function Ft(e) {
  let t = 5381;
  for (let n = 0; n < e.length; n += 1) t = (t * 33) ^ e.charCodeAt(n);
  return (t >>> 0).toString(36).slice(0, 7);
}
function It(e, t, n = ``) {
  let r = `${n}|${e?.origin || `editorial`}|${e?.id || t}`,
    original = { ...e?.raw, ...e?.raw?.translations?.es },
    stableTitle = U(original, [`nombre`, `titulo`, `title`, `name`, `cooperativa`, `nombreComun`, `subtipo`, `tipo`]) || t;
  return `${Pt(stableTitle)}-${Ft(r)}`;
}
function contentHref(e, t, n, r = ``) {
  return `${
    (
      Y[e] || {
        basePath: `/explorar/${e}`,
      }
    ).basePath
  }/${It(t, n, r || e)}`;
}
function X(e, t) {
  return t !== null && t !== undefined && t !== ``
    ? {
        label: e,
        value: String(t),
      }
    : null;
}
function Rt(e) {
  return (Array.isArray(e?.galeria) ? e.galeria : [])
    .map((e) =>
      typeof e == `string` ? e : e?.url || e?.imagen || e?.image || ``,
    )
    .filter(Boolean);
}
function Z(e, t, n, r) {
  if (typeof e != `function`) return n;
  let i = e(t, r);
  return i === t ? n : i;
}
function zt(e, t, n) {
  let r = Y[e] ||
      Y[t?.contentType] || {
        moduleKey: t?.contentType,
        basePath: `/explorar/${t?.contentType || e}`,
        sectionKey: t?.contentType,
      },
    i = Z(
      n,
      `modules.${r.sectionKey}.title`,
      t?.contentType || `Contenido turístico`,
    ),
    a = t?.title || t?.nombre || t?.titulo || ``,
    o = It(t, a, `${r.moduleKey}-${t?.origin || `editorial`}`);
  return {
    type: e,
    moduleKey: r.moduleKey,
    sectionLabel: i,
    backLabel: Z(n, `detail.backTo`, `Volver a ${i}`, {
      section: i,
    }),
    title: a,
    badge: t?.category || t?.island || i,
    description: t?.description || t?.descripcion || ``,
    image: t?.image || t?.imagen || ``,
    thumbnail: t?.thumbnail || t?.image || ``,
    card: t?.card || ``,
    facts: [
      X(Z(n, `detail.facts.category`, `Categoría`), t?.category),
      X(Z(n, `detail.facts.island`, `Isla o zona`), t?.island),
      X(Z(n, `detail.facts.location`, `Ubicación`), t?.location),
      X(Z(n, `detail.facts.contact`, `Contacto`), t?.contactText),
      X(
        Z(n, `detail.facts.schedule`, `Horario`),
        t?.horario || t?.fecha || t?.frecuencia,
      ),
      X(
        Z(n, `detail.facts.price`, `Tarifa`),
        t?.tarifa || (t?.precio ?? t?.costo),
      ),
      X(
        Z(n, `detail.facts.scientificName`, `Nombre científico`),
        t?.nombreCientifico,
      ),
      X(Z(n, `detail.facts.ingredients`, `Ingredientes`), t?.ingredientes),
    ].filter(Boolean),
    body: String(t?.contenido || ``).trim(),
    gallery: Rt(t),
    latitude: t?.latitude ?? null,
    longitude: t?.longitude ?? null,
    item: t,
    slug: o,
    href: `${r.basePath}/${o}`,
  };
}
function getModuleItems(e, t, n) {
  let r = Y[e] || {
    moduleKey: e,
  };
  return (Array.isArray(t?.[r.moduleKey]) ? t[r.moduleKey] : []).map((t) =>
    zt(e, t, n),
  );
}
function findContentDetail(e, t, n, r) {
  return getModuleItems(e, n, r).find((e) => e.slug === t);
}
function moduleBasePath(e) {
  const basePath = Y[e]?.basePath || `/explorar`;
  return basePath.startsWith(`/explorar/`) ? `/explorar?tipo=${encodeURIComponent(e)}` : basePath;
}
var ErrorBoundary = class extends React.Component {
    constructor(e) {
      (super(e),
        (this.state = {
          hasError: !1,
        }));
    }
    static getDerivedStateFromError() {
      return {
        hasError: !0,
      };
    }
    componentDidCatch(e, t) {}
    render() {
      return this.state.hasError ? (
        <LanguageContext.Consumer>
          {({ t: e }) => (
            <main className={`app-loading-screen`} role={`alert`}>
              <div className={`app-loading-card`}>
                <div className={`app-loading-copy`}>
                  <strong>{e(`errors.screenTitle`)}</strong>
                  <span>{e(`errors.screenMessage`)}</span>
                </div>
                <button
                  className={`btn btn-primary`}
                  type={`button`}
                  onClick={() => window.location.reload()}
                >
                  {e(`errors.reload`)}
                </button>
              </div>
            </main>
          )}
        </LanguageContext.Consumer>
      ) : (
        this.props.children
      );
    }
  },
  Wt = `visit-santa-rosa-analytics-consent`,
  Gt = null;
function Kt() {
  try {
    return localStorage.getItem(Wt) === `accepted`;
  } catch {
    return !1;
  }
}
function qt() {
  return (
    Gt ||
    ((Gt = preloadModule(async () => {
      let { getAnalytics: e, isSupported: t } =
        await import("../vendor/index.esm-dz3RZNiy.js");
      return {
        getAnalytics: e,
        isSupported: t,
      };
    }, [])
      .then(async ({ getAnalytics: e, isSupported: t }) =>
        (await t()) ? e(firebaseApp) : null,
      )
      .catch(() => null)),
    Gt)
  );
}
function Jt() {
  typeof window > `u` ||
    !Kt() ||
    (typeof window.requestIdleCallback == `function`
      ? window.requestIdleCallback(() => qt(), {
          timeout: 5e3,
        })
      : window.setTimeout(() => qt(), 3e3));
}
function Yt() {
  let { t: e, language } = useLanguage(),
    t = Routes(),
    [n, r] = (0, React.useState)(() => localStorage.getItem(Wt));
  if (
    ((0, React.useEffect)(() => {
      Jt();
    }, []),
    (0, React.useEffect)(() => {
      if (n) return;
      let e = document.body.style.overflow;
      return (
        (document.body.style.overflow = `hidden`),
        () => {
          document.body.style.overflow = e;
        }
      );
    }, [n]),
    n)
  )
    return t.pathname === "/" && !t.hash ? <SurveyInvitation language={language} /> : null;
  let i = (e) => {
    (localStorage.setItem(Wt, e),
      r(e),
      e === `accepted` && (qt(), countRouteVisit(t.pathname)));
  };
  return (
    <div className={`privacy-consent-backdrop`}>
      <section
        className={`privacy-consent`}
        role={`dialog`}
        aria-modal={`true`}
        aria-labelledby={`privacy-consent-title`}
      >
        <span className={`privacy-consent-eyebrow`}>
          {e(`privacy.eyebrow`)}
        </span>
        <h2 id={`privacy-consent-title`}>{e(`privacy.title`)}</h2>
        <p>{e(`privacy.description`)}</p>
        <div className={`privacy-consent-actions`}>
          <button
            className={`btn btn-primary`}
            type={`button`}
            onClick={() => i(`accepted`)}
          >
            {e(`privacy.accept`)}
          </button>
          <button
            className={`btn btn-outline`}
            type={`button`}
            onClick={() => i(`declined`)}
          >
            {e(`privacy.necessary`)}
          </button>
        </div>
      </section>
    </div>
  );
}
var Xt = `/`,
  Zt = `${Xt}escudo-128.webp 128w, ${Xt}escudo-vector-02-247x300.webp 176w`,
  Qt = `(max-width: 900px) 46px, 78px`,
  $t = `${Xt}escudo-vector-02-247x300.png`;
function CrestImage({
  alt: e,
  className: t = `logo-image`,
  eager: n = !1,
  width: r,
  height: i,
}) {
  return (
    <img
      src={$t}
      srcSet={Zt}
      sizes={Qt}
      alt={e}
      className={t}
      width={r}
      height={i}
      loading={n ? `eager` : `lazy`}
      decoding={`async`}
      fetchPriority={n ? `high` : `auto`}
    />
  );
}
var tn = [
  {
    key: `home`,
    to: `/`,
  },
  {
    key: `destinations`,
    to: `/explorar`,
  },
  {
    key: `gastronomy`,
    to: `/gastronomia`,
  },
  {
    key: `lodging`,
    to: `/hospedaje`,
  },
  {
    key: `transport`,
    to: `/transporte`,
  },
  {
    key: `events`,
    to: `/eventos`,
  },
  {
    key: `floraFauna`,
    to: `/flora-fauna`,
  },
  {
    key: `activities`,
    to: `/actividades`,
  },
  {
    key: `gallery`,
    to: `/galeria`,
  },
  {
    key: `reviews`,
    to: `/resenas`,
  },
];
function Header() {
  let [e, t] = (0, React.useState)(!1),
    [n, r] = (0, React.useState)(!1),
    [i, a] = (0, React.useState)(!1),
    [isSigningOut, setIsSigningOut] = (0, React.useState)(!1),
    { user: o, logout: s } = useAuth(),
    {
      availableLanguages: u,
      language: d,
      setLanguage: f,
      t: p,
    } = useLanguage(),
    m = Routes(),
    h = (0, React.useRef)(null),
    headerRoot = (0, React.useRef)(null),
    navigationTrigger = (0, React.useRef)(null),
    languageTrigger = (0, React.useRef)(null),
    g = m.pathname === `/`,
    _ = `${m.pathname}${m.hash}`,
    v = (0, React.useMemo)(() => u.find((e) => e.code === d) || u[0], [u, d]),
    logoutLabel = isSigningOut ? ({ es: `Cerrando sesión...`, en: `Logging out...`, pt: `Encerrando sessão...` }[d] || `Cerrando sesión...`) : p(`header.logout`),
    signOut = async () => {
      if (isSigningOut) return;
      setIsSigningOut(!0);
      try {
        await s();
        t(!1);
        r(!1);
      } finally {
        setIsSigningOut(!1);
      }
    };
  return (
    (0, React.useEffect)(() => {
      let handleOutside = (event) => {
          h.current && !h.current.contains(event.target) && r(!1);
          headerRoot.current && !headerRoot.current.contains(event.target) && t(!1);
        },
        handleKey = (event) => {
          if (event.key !== `Escape`) return;
          if (n) { r(!1); languageTrigger.current?.focus(); }
          else if (e) { t(!1); navigationTrigger.current?.focus(); }
        };
      return (
        window.addEventListener(`pointerdown`, handleOutside),
        window.addEventListener(`keydown`, handleKey),
        () => {
          (window.removeEventListener(`pointerdown`, handleOutside),
            window.removeEventListener(`keydown`, handleKey));
        }
      );
    }, [e, n]),
    (0, React.useEffect)(() => {
      let t = window.scrollY,
        r = () => {
          let r = window.scrollY,
            i = r - t;
          (r <= 72 || e || n ? a(!1) : i > 8 ? a(!0) : i < -8 && a(!1),
            (t = r));
        };
      return (
        window.addEventListener(`scroll`, r, {
          passive: !0,
        }),
        () => window.removeEventListener(`scroll`, r)
      );
    }, [n, e]),
    (
      <jsxRuntime.Fragment>
        <header
          ref={headerRoot}
          className={`header ${g ? `header-home` : `header-page`} ${i ? `header-scroll-hidden` : ``}`}
        >
          <div className={`header-inner`}>
            <Link to={`/`} className={`logo`}>
              <div className={`logo-icon`}>
                <CrestImage alt={p(`header.logoAlt`)} eager={!0} />
              </div>
              <div className={`logo-text`}>
                <div className={`logo-title`}>{p(`header.logoTitle`)}</div>
                <div className={`logo-subtitle`}>
                  {p(`header.logoSubtitle`)}
                </div>
              </div>
            </Link>
            <nav id={`primary-navigation`} aria-label={p(`header.menu`)} className={`nav ${e ? `open` : ``}`}>
              {(o || isSigningOut) && <button
                type={`button`}
                className={`nav-link header-menu-logout`}
                onClick={signOut}
                disabled={isSigningOut}
                aria-busy={isSigningOut}
              >
                <span aria-live={`polite`}>{logoutLabel}</span>
              </button>}
              {tn.map((e) => (
                <Link
                  key={e.to}
                  to={e.to}
                  className={`nav-link ${e.to === `/` ? (m.pathname === `/` && !m.hash ? `active` : ``) : _ === e.to ? `active` : ``}`}
                  aria-current={(e.to === `/` ? m.pathname === `/` && !m.hash : _ === e.to) ? `page` : undefined}
                  onClick={() => t(!1)}
                >
                  {p(`header.nav.${e.key}`)}
                </Link>
              ))}
            </nav>
            <div className={`header-actions`}>
              <div className={`language-picker`} ref={h}>
                <button
                  ref={languageTrigger}
                  type={`button`}
                  className={`language-picker-trigger`}
                  aria-label={`${p(`header.languageSwitcherAria`)} (${v?.code?.toUpperCase() || ``})`}
                  aria-expanded={n}
                  aria-haspopup={`menu`}
                  onClick={() => { t(!1); r((e) => !e); }}
                >
                  <span className={`language-picker-value`}>
                    <img
                      src={v?.flagIcon}
                      alt={``}
                      aria-hidden={`true`}
                      className={`language-picker-flag`}
                      decoding={`async`}
                    />
                    <span>{v?.code?.toUpperCase()}</span>
                  </span>
                  <Icon_ht
                    className={`language-picker-chevron`}
                    aria-hidden={`true`}
                  />
                </button>
                {n && (
                  <div
                    className={`language-picker-menu ${n ? `open` : ``}`}
                    role={`menu`}
                    aria-label={p(`header.languageSwitcherAria`)}
                  >
                    {u.map((e) => (
                      <button
                        key={e.code}
                        type={`button`}
                        className={`language-picker-item ${d === e.code ? `active` : ``}`}
                        onClick={() => {
                          (f(e.code), r(!1));
                        }}
                        role={`menuitemradio`}
                        aria-checked={d === e.code}
                      >
                        <img
                          src={e.flagIcon}
                          alt={``}
                          aria-hidden={`true`}
                          className={`language-picker-item-flag`}
                          decoding={`async`}
                        />
                        <span>{e.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {o || isSigningOut ? (
                <jsxRuntime.Fragment>
                  {o &&
                  <Link to={`/admin`} className={`nav-link admin-link`}>
                    <Icon_h className={`inline-icon`} aria-hidden={`true`} />
                    {p(`header.admin`)}
                  </Link>
                  }
                  <button
                    type={`button`}
                    onClick={signOut}
                    disabled={isSigningOut}
                    aria-busy={isSigningOut}
                    className={`btn btn-outline btn-outline-light header-inline-logout`}
                  >
                    <span aria-live={`polite`}>{logoutLabel}</span>
                  </button>
                </jsxRuntime.Fragment>
              ) : (
                <Link to={`/login`} className={`nav-link nav-link-muted`}>
                  <Icon_z className={`inline-icon`} aria-hidden={`true`} />
                  {p(`header.admin`)}
                </Link>
              )}
              <button
                ref={navigationTrigger}
                type={`button`}
                className={`hamburger`}
                onClick={() => { r(!1); t(!e); }}
                aria-label={p(`header.menu`)}
                aria-expanded={e}
                aria-controls={`primary-navigation`}
              >
                <span />
                <span />
                <span />
              </button>
            </div>
          </div>
        </header>
      </jsxRuntime.Fragment>
    )
  );
}
var rn = captchaSiteKey(`0x4AAAAAADi1jmHXvsIF0hih`),
  an = `https://challenges.cloudflare.com/turnstile/v0/api.js`;
function on() {
  return typeof window > `u`
    ? !1
    : ![`localhost`, `127.0.0.1`, `::1`].includes(window.location.hostname);
}
function TurnstileChallenge({ onToken: e, active: t = !0 }) {
  let n = (0, React.useRef)(null),
    r = (0, React.useRef)(null),
    i = !!rn && (useFirebaseEmulators || on());
  return (
    (0, React.useEffect)(() => {
      if (!i || !t) return;
      let a = !1,
        o = () => {
          a ||
            r.current !== null ||
            !window.turnstile ||
            !n.current ||
            (r.current = window.turnstile.render(n.current, {
              sitekey: rn,
              callback: e,
              "expired-callback": () => e(``),
              "error-callback": () => e(``),
            }));
        },
        s = document.querySelector(`script[src="${an}"]`);
      return (
        s ||
          ((s = document.createElement(`script`)),
          (s.src = an),
          (s.async = !0),
          (s.defer = !0),
          document.head.appendChild(s)),
        s.addEventListener(`load`, o),
        o(),
        () => {
          ((a = !0),
            s?.removeEventListener(`load`, o),
            r.current !== null &&
              window.turnstile &&
              window.turnstile.remove(r.current),
            (r.current = null),
            e(``));
        }
      );
    }, [t, i, e]),
    i ? <div ref={n} className={`survey-captcha`} /> : null
  );
}
var cn = {
  facebook: {
    label: `Facebook`,
    icon: Icon_gt,
    className: `social-facebook`,
  },
  youtube: {
    label: `YouTube`,
    icon: Icon_yt,
    className: `social-youtube`,
  },
  x: {
    label: `X`,
    icon: Icon_vt,
    className: `social-x`,
  },
  twitter: {
    label: `X`,
    icon: Icon_vt,
    className: `social-x`,
  },
  instagram: {
    label: `Instagram`,
    icon: Icon__t,
    className: `social-instagram`,
  },
};
function Footer() {
  let [e, t] = (0, React.useState)({
      nombre: ``,
      email: ``,
      mensaje: ``,
    }),
    [n, r] = (0, React.useState)(!1),
    [i, a] = (0, React.useState)(``),
    [o, s] = (0, React.useState)(!1),
    [l, u] = (0, React.useState)(``),
    [d, f] = (0, React.useState)(!1),
    { t: g, language: footerLanguage } = useLanguage(),
    { enviarMensajeContacto: y, siteSettings: b } = useContent(),
    x = new Date().getFullYear(),
    C = b?.place || {},
    w = b?.contact || {},
    T = Object.entries(b?.social || {}).flatMap(([e, t]) => {
      let n = cn[e];
      return n && typeof t == `string` && t.trim()
        ? [
            {
              ...n,
              href: t.trim(),
            },
          ]
        : [];
    }),
    D = (e) =>
      String(e || ``)
        .replace(/\s+/g, ` `)
        .trim(),
    O = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
  React.useEffect(() => {
    if (window.location.hash === "#contacto") {
      document.getElementById("contacto")?.scrollIntoView();
    }
  }, []);
  return (
    <footer className={`footer`}>
      <div className={`container`}>
        <nav className="footer-utility-links" aria-label={{ es: "Tu visita", en: "Your visit", pt: "Sua visita" }[footerLanguage]}>
          <Link to="/favoritos">{{ es: "Mis favoritos", en: "My favorites", pt: "Meus favoritos" }[footerLanguage]}</Link>
          <Link to="/encuesta">{{ es: "Encuesta anónima", en: "Anonymous survey", pt: "Pesquisa anônima" }[footerLanguage]}</Link>
          <Link to="/avisos">{{ es: "Avisos", en: "Notifications", pt: "Avisos" }[footerLanguage]}</Link>
          {!isLocalPreview() && <a href="/app/">{{ es: "App en el navegador", en: "App in your browser", pt: "Aplicativo no navegador" }[footerLanguage]}</a>}
        </nav>
        <div className={`footer-grid`}>
          <div className={`footer-brand`}>
            <div className={`logo footer-logo`}>
              <div className={`logo-icon`}>
                <CrestImage alt={g(`header.logoAlt`)} />
              </div>
              <div className={`logo-text`}>
                <div className={`logo-title`}>{g(`header.logoTitle`)}</div>
                <div className={`logo-subtitle`}>
                  {g(`header.logoSubtitle`)}
                </div>
              </div>
            </div>
            {C.description && <p>{C.description}</p>}
            {T.length > 0 && (
              <div className={`footer-social`}>
                {T.map(({ label: e, href: t, icon: n, className: r }) => (
                  <a
                    key={e}
                    href={t}
                    className={`social-btn ${r}`}
                    title={e}
                    aria-label={e}
                    target={`_blank`}
                    rel={`noreferrer`}
                  >
                    {(0, React.createElement)(n)}
                  </a>
                ))}
              </div>
            )}
          </div>
          <div>
            <h4>{g(`footer.discoverTitle`)}</h4>
            <ul className={`footer-links`}>
              <li>
                <Link to={`/eventos`}>
                  {g(`footer.links.events`)
                    .replace(/\b\d{4}\b/, ``)
                    .trim()}
                </Link>
              </li>
              <li>
                <Link to={`/informacion`}>{g(`footer.links.touristInfo`)}</Link>
              </li>
              <li>
                <Link to={`/galeria`}>{g(`footer.links.gallery`)}</Link>
              </li>
              <li>
                <Link to={`/actividades`}>{g(`footer.links.activities`)}</Link>
              </li>
            </ul>
          </div>
          {Object.values(w).some(Boolean) && (
            <div>
              <h4>{g(`footer.contactTitle`)}</h4>
              {w.address && (
                <div className={`footer-contact-item`}>
                  <Icon_H className={`inline-icon`} aria-hidden={`true`} />
                  {w.address}
                </div>
              )}
              {w.phone && (
                <div className={`footer-contact-item`}>
                  <Icon_J className={`inline-icon`} aria-hidden={`true`} />
                  {w.phone}
                </div>
              )}
              {w.email && (
                <div className={`footer-contact-item`}>
                  <Icon_b className={`inline-icon`} aria-hidden={`true`} />
                  {w.email}
                </div>
              )}
              {w.schedule && (
                <div className={`footer-contact-item`}>
                  <Icon_m className={`inline-icon`} aria-hidden={`true`} />
                  {w.schedule}
                </div>
              )}
            </div>
          )}
          <div id="contacto">
            <h4>{g(`footer.writeUsTitle`)}</h4>
            {n ? (
              <div className={`footer-success`}>
                <Icon_f className={`inline-icon`} aria-hidden={`true`} />
                {g(`footer.messageSent`)}
              </div>
            ) : (
              <form
                className={`contact-form`}
                onSubmit={async (n) => {
                  if ((n.preventDefault(), a(``), o)) return;
                  let i = D(e.nombre).slice(0, 80),
                    c = D(e.email).slice(0, 120),
                    u = D(e.mensaje).slice(0, 1e3);
                  if (!i || !c || !u) {
                    a(g(`footer.form.required`));
                    return;
                  }
                  if (!O(c)) {
                    a(g(`footer.form.invalidEmail`));
                    return;
                  }
                  s(!0);
                  try {
                    (await y({
                      remitente: i,
                      correo: c,
                      consulta_sugerencia: u,
                      captchaToken: l,
                    }),
                      r(!0),
                      t({
                        nombre: ``,
                        email: ``,
                        mensaje: ``,
                      }),
                      setTimeout(() => r(!1), 4e3));
                  } catch {
                    a(g(`footer.form.error`));
                  } finally {
                    s(!1);
                  }
                }}
                onFocusCapture={() => f(!0)}
                onPointerDownCapture={() => f(!0)}
              >
                {i && (
                  <div
                    className={`login-error form-error`}
                    role={`alert`}
                    aria-live={`polite`}
                  >
                    {i}
                  </div>
                )}
                <input
                  type={`text`}
                  placeholder={g(`footer.form.namePlaceholder`)}
                  value={e.nombre}
                  onChange={(n) =>
                    t({
                      ...e,
                      nombre: n.target.value,
                    })
                  }
                  required={!0}
                  maxLength={80}
                  disabled={o}
                />
                <input
                  type={`email`}
                  placeholder={g(`footer.form.emailPlaceholder`)}
                  value={e.email}
                  onChange={(n) =>
                    t({
                      ...e,
                      email: n.target.value,
                    })
                  }
                  required={!0}
                  maxLength={120}
                  disabled={o}
                />
                <textarea
                  placeholder={g(`footer.form.messagePlaceholder`)}
                  value={e.mensaje}
                  onChange={(n) =>
                    t({
                      ...e,
                      mensaje: n.target.value,
                    })
                  }
                  required={!0}
                  maxLength={1e3}
                  disabled={o}
                />
                <TurnstileChallenge onToken={u} active={d} />
                <button
                  type={`submit`}
                  className={`btn btn-gold btn-full`}
                  disabled={o}
                >
                  <Icon_G className={`inline-icon`} aria-hidden={`true`} />
                  {g(o ? `footer.sending` : `footer.sendMessage`)}
                </button>
              </form>
            )}
          </div>
        </div>
        <hr className={`footer-divider`} />
        <div className={`footer-bottom`}>
          <span>
            {`© `}
            {x}
            {` `}
            {`Promoweapp`}
          </span>
          <span>{g(`footer.developmentCredit`)}</span>
        </div>
      </div>
    </footer>
  );
}
var Component_un = (0, React.lazy)(() =>
    preloadModule(() => import("./Home.jsx"), []),
  ),
  Component_dn = (0, React.lazy)(() =>
    preloadModule(() => import("./Explorar.jsx"), []),
  ),
  Component_fn = (0, React.lazy)(() =>
    preloadModule(() => import("./Login.jsx"), []),
  ),
  Component_pn = (0, React.lazy)(() =>
    preloadModule(() => import("./RegistroEditor.jsx"), []),
  ),
  Component_mn = (0, React.lazy)(() =>
    preloadModule(() => import("./InformacionTuristica.jsx"), []),
  ),
  Component_hn = (0, React.lazy)(() =>
    preloadModule(() => import("./Actividades.jsx"), []),
  ),
  Component_gn = (0, React.lazy)(() =>
    preloadModule(() => import("./Gastronomia.jsx"), []),
  ),
  _n = (0, React.lazy)(() =>
    preloadModule(() => import("./Hospedaje.jsx"), []),
  ),
  Component_vn = (0, React.lazy)(() =>
    preloadModule(() => import("./Transporte.jsx"), []),
  ),
  Component_yn = (0, React.lazy)(() =>
    preloadModule(() => import("./FloraFauna.jsx"), []),
  ),
  Component_bn = (0, React.lazy)(() =>
    preloadModule(() => import("./Eventos.jsx"), []),
  ),
  Q = (0, React.lazy)(() =>
    preloadModule(() => import("./ContentDetail.jsx"), []),
  ),
  Component_xn = (0, React.lazy)(() =>
    preloadModule(() => import("./Galeria.jsx"), []),
  ),
  Sn = (0, React.lazy)(() => preloadModule(() => import("./Resenas.jsx"), [])),
  Cn = (0, React.lazy)(() =>
    preloadModule(() => import("./AdminLayout.jsx"), []),
  );
const FavoritesPage = React.lazy(() => import("./PublicUtilities.jsx").then(module => ({ default: module.FavoritesPage })));
const SurveyPage = React.lazy(() => import("./PublicUtilities.jsx").then(module => ({ default: module.SurveyPage })));
const NotificationsPage = React.lazy(() => import("./PublicUtilities.jsx").then(module => ({ default: module.NotificationsPage })));
function LoadingScreen({ label: e }) {
  let { t } = useLanguage();
  return (
    <div className={`app-loading-screen`} role={`status`} aria-live={`polite`}>
      <div className={`app-loading-card`}>
        <div className={`app-loading-logo`}>
          <CrestImage
            alt={`Escudo de Santa Rosa`}
            className={``}
            eager={!0}
            width={`72`}
            height={`88`}
          />
        </div>
        <div className={`app-loading-copy`}>
          <span>{`Promoweapp`}</span>
          <strong>{e || t(`common.loading`)}</strong>
        </div>
        <div className={`app-loading-bar`} aria-hidden={`true`}>
          <span />
        </div>
      </div>
    </div>
  );
}
function PageShell({ title: e, children: t }) {
  return (
    <jsxRuntime.Fragment>
      <Header />
      <div className={`page-shell`}>
        <div className={`page-banner`}>
          <h1 className={`page-banner-title`}>{e}</h1>
        </div>
        <div className={`container page-container`}>{t}</div>
      </div>
      <Footer />
    </jsxRuntime.Fragment>
  );
}
function AccountStatus() {
  let { user: e, logout: t } = useAuth(),
    { t: n } = useLanguage(),
    r = e?.active === !1 ? `blocked` : e?.requestStatus,
    i = {
      blocked: [n(`account.blockedTitle`), n(`account.blockedMessage`)],
      rejected: [n(`account.rejectedTitle`), n(`account.rejectedMessage`)],
      pending: [n(`account.pendingTitle`), n(`account.pendingMessage`)],
    }[r] || [n(`account.viewerTitle`), n(`account.viewerMessage`)];
  return (
    <div className={`app-loading-screen`} role={`status`} aria-live={`polite`}>
      <div className={`app-loading-card account-status-card`}>
        <div className={`app-loading-logo`}>
          <CrestImage
            alt={`Escudo de Santa Rosa`}
            className={``}
            eager={!0}
            width={`72`}
            height={`88`}
          />
        </div>
        <div className={`app-loading-copy`}>
          <span>{`Promoweapp`}</span>
          <strong>{i[0]}</strong>
        </div>
        <p>{i[1]}</p>
        {e?.active !== false && <EmailVerificationActions />}
        <div className={`account-status-actions`}>
          <Link to={`/`} className={`btn btn-outline`}>
            {n(`pages.backHome`)}
          </Link>
          <button type={`button`} className={`btn btn-primary`} onClick={t}>
            {n(`header.logout`)}
          </button>
        </div>
      </div>
    </div>
  );
}
function RequireEditor({ children: e }) {
  let { user: t, authReady: n, profileReady: r, canEditContent: a } = useAuth(),
    { t: o } = useLanguage();
  return !n || (t && !r) ? (
    <LoadingScreen label={o(`account.checking`)} />
  ) : t ? (
    a ? (
      e
    ) : (
      <AccountStatus />
    )
  ) : (
    <Navigate to={`/login`} replace={!0} />
  );
}
function RouteVisitTracker() {
  let { pathname: e } = Routes();
  return (
    (0, React.useEffect)(() => {
      e.startsWith(`/admin`) || countRouteVisit(e).catch(() => {});
    }, [e]),
    null
  );
}
function ScrollToTop() {
  let { pathname: e } = Routes();
  return (
    (0, React.useEffect)(() => {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: `auto`,
      });
    }, [e]),
    null
  );
}
function $(e, t, n) {
  let r = document.head.querySelector(`meta[${e}="${t}"]`);
  if (!n) {
    r?.remove();
    return;
  }
  (r ||
    ((r = document.createElement(`meta`)),
    r.setAttribute(e, t),
    document.head.appendChild(r)),
    r.setAttribute(`content`, n));
}
var An = [
  `actividades`,
  `eventos`,
  `gastronomia`,
  `hospedaje`,
  `transporte`,
  `flora-fauna`,
  `destinos`,
  `blog`,
  `comoLlegar`,
  `paquetes`,
];
function RouteMetadata() {
  let { pathname: e } = Routes(),
    t = useContent(),
    { t: n } = useLanguage();
  return (
    (0, React.useEffect)(() => {
      let r = {
          "/": [`Promoweapp`, n(`explore.subtitle`)],
          "/explorar": [
            `${n(`explore.title`)} | Promoweapp`,
            n(`explore.subtitle`),
          ],
          "/gastronomia": [
            `${n(`modules.gastronomia.title`)} | Promoweapp`,
            n(`modules.gastronomia.subtitle`),
          ],
          "/hospedaje": [
            `${n(`modules.hospedajes.title`)} | Promoweapp`,
            n(`modules.hospedajes.subtitle`),
          ],
          "/eventos": [
            `${n(`modules.eventos.title`)} | Promoweapp`,
            n(`modules.eventos.subtitle`),
          ],
          "/resenas": [
            `${n(`reviews.title`)} | Promoweapp`,
            n(`reviews.moderation`),
          ],
          "/actividades": [
            `${n(`modules.actividades.title`)} | Promoweapp`,
            n(`modules.actividades.subtitle`),
          ],
          "/transporte": [
            `${n(`modules.cooperativas.title`)} | Promoweapp`,
            n(`modules.cooperativas.subtitle`),
          ],
          "/flora-fauna": [
            `${n(`modules.floraFauna.title`)} | Promoweapp`,
            n(`modules.floraFauna.subtitle`),
          ],
          "/galeria": [
            `${n(`pages.gallery`)} | Promoweapp`,
            n(`modules.galeria.subtitle`),
          ],
          "/informacion": [
            `${n(`information.title`)} | Promoweapp`,
            n(`information.emptyMessage`),
          ],
        },
        i = An.flatMap((e) => getModuleItems(e, t, n)).find(
          (t) => t.href === e,
        ),
        a = `Promoweapp`,
        [o, s] = r[e] || [a, n(`explore.subtitle`)],
        c = i ? `${i.title} | ${a}` : o,
        l = i?.description || s,
        u = `${window.location.origin}${e}`;
      ((document.title = c),
        $(`name`, `description`, l),
        $(`property`, `og:title`, c),
        $(`property`, `og:description`, l),
        $(`property`, `og:url`, u),
        $(`property`, `og:image`, i?.image || ``));
      let d = document.querySelector(`link[rel="canonical"]`);
      (d ||
        ((d = document.createElement(`link`)),
        (d.rel = `canonical`),
        document.head.appendChild(d)),
        (d.href = u));
      let f = document.getElementById(`route-structured-data`);
      f ||
        ((f = document.createElement(`script`)),
        (f.id = `route-structured-data`),
        (f.type = `application/ld+json`),
        document.head.appendChild(f));
      let p = {
        "@context": `https://schema.org`,
        "@type": i
          ? i.moduleKey === `eventos`
            ? `Event`
            : `TouristAttraction`
          : e === `/`
            ? `TouristDestination`
            : `CollectionPage`,
        name: i?.title || (e === `/` ? t.siteSettings?.place?.name || `Santa Rosa` : a),
        description: l,
        url: u,
        ...(i?.image
          ? {
              image: i.image,
            }
          : {}),
        ...(i && i.latitude !== null && i.longitude !== null
          ? {
              geo: {
                "@type": `GeoCoordinates`,
                latitude: i.latitude,
                longitude: i.longitude,
              },
            }
          : {}),
      };
      f.textContent = JSON.stringify(p).replace(/</g, `\\u003c`);
    }, [t, e, n]),
    null
  );
}
function NotFoundPage() {
  let { t: e } = useLanguage();
  return (
    <PageShell title={e(`pages.notFound`)}>
      <p>{e(`pages.notFoundMessage`)}</p>
      <Link className={`btn btn-primary`} to={`/`}>
        {e(`pages.backHome`)}
      </Link>
    </PageShell>
  );
}
function AppRoutes() {
  return (
    <React.Suspense fallback={<LoadingScreen />}>
      <ScrollToTop />
      <RouteVisitTracker />
      <RouteMetadata />
      <MotionEffects />
      <SessionExpiryGuard />
      <Yt />
      <NavLink>
        <Route path={`/`} element={<Component_un />} />
        <Route path={`/explorar`} element={<Component_dn />} />
        <Route path={`/explorar/:contentType/:slug`} element={<Q />} />
        <Route path={`/gastronomia`} element={<Component_gn />} />
        <Route
          path={`/gastronomia/:slug`}
          element={<Q type={`gastronomia`} />}
        />
        <Route path={`/hospedaje`} element={<_n />} />
        <Route path={`/hospedaje/:slug`} element={<Q type={`hospedaje`} />} />
        <Route path={`/transporte`} element={<Component_vn />} />
        <Route path={`/transporte/:slug`} element={<Q type={`transporte`} />} />
        <Route path={`/flora-fauna`} element={<Component_yn />} />
        <Route
          path={`/flora-fauna/:slug`}
          element={<Q type={`flora-fauna`} />}
        />
        <Route path={`/actividades`} element={<Component_hn />} />
        <Route
          path={`/actividades/:slug`}
          element={<Q type={`actividades`} />}
        />
        <Route path={`/eventos`} element={<Component_bn />} />
        <Route path={`/eventos/:slug`} element={<Q type={`eventos`} />} />
        <Route path={`/informacion`} element={<Component_mn />} />
        <Route path={`/galeria`} element={<Component_xn />} />
        <Route path={`/resenas`} element={<Sn />} />
        <Route path={`/favoritos`} element={<FavoritesPage />} />
        <Route path={`/encuesta`} element={<SurveyPage />} />
        <Route path={`/avisos`} element={<NotificationsPage />} />
        <Route path={`/login`} element={<Component_fn />} />
        <Route path={`/registro-editor`} element={<Component_pn />} />
        <Route
          path={`/admin/*`}
          element={
            <RequireEditor>
              <Cn />
            </RequireEditor>
          }
        />
        <Route path={`*`} element={<NotFoundPage />} />
      </NavLink>
    </React.Suspense>
  );
}
function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <ErrorBoundary>
          <ContentProvider>
            <AuthProvider>
              <AppRoutes />
            </AuthProvider>
          </ContentProvider>
        </ErrorBoundary>
      </LanguageProvider>
    </BrowserRouter>
  );
}
export {
  App,
  callBackend,
  findContentDetail,
  subscribeVisitMetrics,
  functionEndpoint,
  loadRealtimeDatabase,
  firebaseApp,
  contentHref,
  useContent,
  loadFirebaseAuth,
  TurnstileChallenge,
  getModuleItems,
  useLanguage,
  Header,
  moduleBasePath,
  Footer,
  useAuth,
};
