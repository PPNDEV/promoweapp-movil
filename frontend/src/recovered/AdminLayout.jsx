// Recuperado de AdminLayout-BdRul6ts.js; ver RECOVERY.md.
import "../styles/admin.css";
import "../styles/admin-polish.css";
import "../styles/admin-tables.css";
import "../styles/admin-forms.css";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  c as Outlet,
  d as preloadModule,
  m as loadReact,
  s as Routes,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  $ as Icon_Dollar,
  M as Icon_M,
  N as Icon_N,
  O as Icon_O,
  R as Icon_R,
  V as Icon_V,
  W as Icon_W,
  a as Icon_a,
  at as Icon_at,
  b as Icon_b,
  c as Icon_c,
  ct as IconClose,
  dt as Icon_dt,
  g as Icon_g,
  h as Icon_h,
  k as Icon_k,
  l as Icon_l,
  n as Icon_n,
  nt as Icon_nt,
  o as Icon_o,
  p as Icon_p,
  pt as Icon_pt,
  s as Icon_s,
  u as Icon_u,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { callBackend, loadFirebaseAuth, useAuth } from "./App.jsx";
import EmailVerificationActions from "../components/EmailVerificationActions.jsx";
const ContentQualityPage = (0, e(loadReact(), 1).lazy)(() => import("./AdminContentQuality.jsx"));
const PublicationHistoryPage = (0, e(loadReact(), 1).lazy)(() => import("../components/PublicationHistory.jsx"));
const EditorPublicacionesPage = (0, e(loadReact(), 1).lazy)(() => import("./EditorPublicaciones.jsx"));
const AdminAvisosPage = (0, e(loadReact(), 1).lazy)(() => import("./AdminAvisos.jsx"));
var A = e(loadReact(), 1),
  j = loadJsxRuntime(),
  M = (0, A.lazy)(() => preloadModule(() => import("./AdminPortada.jsx"), [])),
  N = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminDashboard.jsx"), []),
  ),
  P = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminSectionEditor.jsx"), []),
  ),
  F = (0, A.lazy)(() => preloadModule(() => import("./AdminGaleria.jsx"), [])),
  I = (0, A.lazy)(() => preloadModule(() => import("./AdminUsuarios.jsx"), [])),
  L = (0, A.lazy)(() => preloadModule(() => import("./AdminMensajes.jsx"), [])),
  R = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminEncuestas.jsx"), []),
  ),
  Component_z = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminResenas.jsx"), []),
  ),
  B = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminSolicitudes.jsx"), []),
  ),
  V = (0, A.lazy)(() => preloadModule(() => import("./AdminEditores.jsx"), [])),
  H = (0, A.lazy)(() =>
    preloadModule(() => import("./AdminModeracion.jsx"), []),
  ),
  U = `adminRecentSidebarSections`,
  W = 5,
  G = `/escudo-santa-rosa.png`,
  K = [
    { key: `avisos`, icon: Icon_p, label: `Avisos`, title: `Avisos`, previewPath: `/avisos`, description: `Envía campañas a suscripciones con consentimiento.`, requiresAdmin: !0 },
    {
      key: `publicaciones`, icon: Icon_p, label: `Mis publicaciones`, title: `Mis publicaciones`,
      previewPath: `/explorar`, description: `Crea publicaciones, envíalas a revisión y consulta su estado.`, requiresEditor: !0,
    },
    {
      key: `dashboard`,
      icon: Icon_l,
      label: `Dashboard`,
      title: `Dashboard`,
      previewPath: `/`,
      description: `Resumen general del contenido y accesos rápidos.`,
    },
    {
      key: `portada`,
      icon: Icon_M,
      label: `Portada`,
      title: `Portada`,
      previewPath: `/`,
      description: `Edita hero slides, orden y llamados a la acción.`,
    },
    {
      key: `historial`,
      icon: Icon_W,
      label: `Historial`,
      title: `Historial de publicaciones`,
      previewPath: `/`,
      description: `Consulta los cambios y recupera versiones anteriores del contenido.`,
      requiresAdmin: !0,
    },
    {
      key: `calidad`,
      icon: Icon_h,
      label: `Contenido incompleto`,
      title: `Contenido incompleto`,
      previewPath: `/explorar`,
      description: `Encuentra publicaciones con fotografías, datos o traducciones pendientes.`,
      requiresAdmin: !0,
    },
    {
      key: `actividades`,
      icon: Icon_k,
      label: `Actividades`,
      title: `Actividades Turísticas`,
      previewPath: `/actividades`,
      description: `Edita la portada editorial y el listado de actividades turísticas.`,
    },
    {
      key: `eventos`,
      icon: Icon_s,
      label: `Eventos`,
      title: `Gestión de Eventos`,
      previewPath: `/eventos`,
      description: `Publica, oculta y actualiza eventos informativos.`,
    },
    {
      key: `gastronomia`,
      icon: Icon_pt,
      label: `Gastronomía`,
      title: `Restaurantes y Gastronomía`,
      previewPath: `/informacion#gastronomia`,
      description: `Registra platos típicos y restaurantes en las islas del archipiélago.`,
    },
    {
      key: `hospedajes`,
      icon: Icon_a,
      label: `Hospedajes`,
      title: `Hospedajes`,
      previewPath: `/informacion#hospedajes`,
      description: `Administra alojamientos con ubicación, servicios y contacto.`,
    },
    {
      key: `floraFauna`,
      icon: Icon_R,
      label: `Flora y Fauna`,
      title: `Flora y Fauna`,
      previewPath: `/informacion#flora-fauna`,
      description: `Publica especies, zonas de observación y estado de conservación.`,
    },
    {
      key: `transporte`,
      icon: Icon_nt,
      label: `Transporte`,
      title: `Transporte Fluvial`,
      previewPath: `/informacion#transporte`,
      description: `Administra rutas fluviales, frecuencias y muelles de salida/llegada.`,
    },
    {
      key: `destinos`,
      hidden: !0,
      icon: Icon_V,
      label: `Destinos`,
      title: `Destinos turísticos`,
      previewPath: `/explorar?tipo=destinos`,
      description: `Administra destinos, coordenadas, imágenes y traducciones.`,
    },
    {
      key: `comoLlegar`,
      icon: Icon_Dollar,
      label: `Cómo llegar`,
      title: `Rutas y consejos`,
      previewPath: `/informacion`,
      description: `Publica rutas oficiales y consejos de viaje.`,
    },
    {
      key: `paquetes`,
      icon: Icon_o,
      label: `Paquetes`,
      title: `Paquetes turísticos`,
      previewPath: `/explorar?tipo=paquetes`,
      description: `Gestiona recorridos, servicios, precios y operadoras.`,
    },
    {
      key: `blog`,
      hidden: !0,
      icon: Icon_W,
      label: `Blog`,
      title: `Blog y noticias`,
      previewPath: `/explorar?tipo=blog`,
      description: `Publica artículos con imagen, cuerpo y traducciones.`,
    },
    {
      key: `siteSettings`,
      icon: Icon_h,
      label: `Configuración`,
      title: `Configuración institucional`,
      previewPath: `/`,
      description: `Estadísticas, generalidades, contacto y redes sociales.`,
      requiresAdmin: !0,
    },
    {
      key: `galeria`,
      icon: Icon_c,
      label: `Galería`,
      title: `Galería`,
      previewPath: `/galeria`,
      description: `Carga imágenes y actualiza la galería visual pública.`,
    },
    {
      key: `mensajes`,
      icon: Icon_b,
      label: `Mensajes`,
      title: `Mensajes de Contacto`,
      previewPath: `/admin`,
      description: `Consulta mensajes enviados por los visitantes del sitio.`,
      requiresAdmin: !0,
    },
    {
      key: `encuestas`,
      icon: Icon_u,
      label: `Encuestas`,
      title: `Encuestas de Satisfacción`,
      previewPath: `/admin`,
      description: `Visualiza puntuaciones y comentarios de los visitantes.`,
      requiresAdmin: !0,
    },
    {
      key: `resenas`,
      icon: Icon_g,
      label: `Reseñas`,
      title: `Moderacion de Reseñas`,
      previewPath: `/resenas`,
      description: `Aprueba o rechaza opiniones publicas de islas, establecimientos y atractivos.`,
      requiresAdmin: !0,
    },
    {
      key: `moderacion`,
      icon: Icon_p,
      label: `Moderación`,
      title: `Moderación de Publicaciones`,
      previewPath: `/admin`,
      description: `Aprueba o rechaza las publicaciones enviadas por los editores.`,
      requiresAdmin: !0,
    },
    {
      key: `usuarios`,
      icon: Icon_dt,
      label: `Usuarios`,
      title: `Usuarios y Roles`,
      previewPath: `/admin`,
      description: `Crea usuarios y asigna permisos: administrador, editor y visualizador.`,
      requiresAdmin: !0,
    },
    {
      key: `solicitudes`,
      icon: Icon_N,
      label: `Solicitudes`,
      title: `Bandeja de Entrada`,
      previewPath: `/admin`,
      description: `Modera y aprueba las solicitudes de nuevos negocios turísticos.`,
      requiresAdmin: !0,
    },
    {
      key: `editores`,
      icon: Icon_at,
      label: `Editores`,
      title: `Solicitudes de Editor`,
      previewPath: `/admin`,
      description: `Valida el RUC de comerciantes y activa sus cuentas de editor.`,
      requiresAdmin: !0,
    },
  ];
const ADMIN_NAV_GROUPS = [
  { label: "Espacio de trabajo", keys: ["dashboard", "publicaciones", "calidad", "historial"] },
  { label: "Contenido del portal", keys: ["portada", "actividades", "eventos", "gastronomia", "hospedajes", "floraFauna", "transporte", "comoLlegar", "paquetes", "galeria"] },
  { label: "Comunidad", keys: ["mensajes", "resenas", "encuestas", "moderacion", "avisos", "solicitudes", "editores"] },
  { label: "Administración", keys: ["usuarios", "siteSettings"] },
];
function q() {
  if (typeof window > `u`) return [];
  try {
    let e = JSON.parse(window.localStorage.getItem(U) || `[]`);
    if (!Array.isArray(e)) return [];
    let t = new Set(K.filter((e) => !e.hidden).map((e) => e.key));
    return e.filter((e) => t.has(e) && e !== `dashboard`).slice(0, W);
  } catch {
    return [];
  }
}
function J(e) {
  if (!(typeof window > `u`))
    try {
      window.localStorage.setItem(U, JSON.stringify(e));
    } catch {}
}
function Y(e) {
  switch (e) {
    case `administrador`:
      return `Administrador`;
    case `editor`:
      return `Editor`;
    case `visualizador`:
      return `Visualizador`;
    default:
      return `Sin rol`;
  }
}
function AdminLayout() {
  let { user: d, logout: f, canEditContent: p, canManageUsers: m, refreshUsers } = useAuth(),
    e = Routes().pathname.split(`/`)[2] || (d?.role === `editor` ? `publicaciones` : `dashboard`),
    requestedSection = K.find((section) => section.key.toLowerCase() === e.toLowerCase()),
    n = requestedSection && !(requestedSection.requiresAdmin && !m)
      && !(requestedSection.requiresEditor && !p) ? requestedSection.key : `dashboard`,
    [, a] = (0, A.useState)(null),
    [o, s] = (0, A.useState)({}),
    [sessionError, setSessionError] = (0, A.useState)(``),
    [loggingOut, setLoggingOut] = (0, A.useState)(!1),
    [sideNavOpen, setSideNavOpen] = (0, A.useState)(!1),
    sidebarRef = (0, A.useRef)(null),
    menuButtonRef = (0, A.useRef)(null),
    [emailIsVerified, setEmailIsVerified] = (0, A.useState)(null),
    [verificationBusy, setVerificationBusy] = (0, A.useState)(!1),
    [verificationMessage, setVerificationMessage] = (0, A.useState)(``),
    [c, u] = (0, A.useState)(q),
    h = Outlet(),
    g = (0, A.useMemo)(() => K.find((e) => e.key === n) || K[0], [n]),
    _ = (e) => {
      e !== `dashboard` && !K.find(section => section.key === e)?.hidden &&
        u((t) => {
          let n = [e, ...t.filter((t) => t !== e)].slice(0, W);
          return (J(n), n);
        });
    },
    v = (e, t = {}) => {
      let i = K.find((t) => t.key === e);
      if (!(i?.requiresAdmin && !m) && !(i?.requiresEditor && !p)) {
        if (e === n) {
          setSideNavOpen(!1);
          t.trackRecent && _(e);
          return;
        }
        if (w) {
          let t = i?.label || e,
            n = C.map((e) => e.label).join(`, `);
          if (
            !confirm(
              `Tienes cambios sin guardar en: ${n}. ¿Deseas salir y abrir ${t}?`,
            )
          )
            return;
        }
        (setSideNavOpen(!1), h(e === `dashboard` ? `/admin` : `/admin/${e}`),
          t.trackRecent && _(e),
          a(null));
      }
    },
    y = (0, A.useCallback)((e) => {
      a(e);
    }, []),
    b = (0, A.useCallback)((e, t) => {
      s((n) =>
        n[e] === t
          ? n
          : {
              ...n,
              [e]: t,
            },
      );
    }, []),
    x = (0, A.useMemo)(
      () => Object.fromEntries(K.map(({ key }) => [key, (dirty) => b(key, dirty)])),
      [b],
    ),
    C = K.filter((e) => !!o[e.key]),
    w = C.length > 0,
    privilegedAccount = d?.role === `administrador`,
    verificationRequired = privilegedAccount && emailIsVerified === !1,
    verifyEmail = async (sendMessage) => {
      if (verificationBusy) return;
      setVerificationBusy(!0);
      setVerificationMessage(``);
      try {
        const authService = await loadFirebaseAuth();
        const account = authService.auth.currentUser;
        if (!account) throw Error(`Sesión no disponible`);
        if (sendMessage) {
          await authService.sendEmailVerification(account);
          setVerificationMessage(`Enviamos un enlace a tu correo. Ábrelo y luego pulsa “Ya verifiqué, comprobar”.`);
        } else {
          await account.reload();
          await account.getIdToken(!0);
          if (account.emailVerified) {
            await callBackend(`sincronizarMiRol`);
            await account.getIdToken(!0);
            await refreshUsers();
            window.location.reload();
          }
          setEmailIsVerified(account.emailVerified);
          setVerificationMessage(account.emailVerified ? `` : `El correo todavía no aparece verificado. Abre el enlace recibido y vuelve a comprobar.`);
        }
      } catch {
        setVerificationMessage(`No se pudo completar la solicitud. Intenta nuevamente en unos minutos.`);
      } finally {
        setVerificationBusy(!1);
      }
    },
    canLeave = () => !w || confirm(`Tienes cambios sin guardar en: ${C.map((section) => section.label).join(`, `)}. ¿Deseas salir sin guardarlos?`),
    viewSite = () => { if (canLeave()) h(`/`); },
    signOut = async () => {
      if (loggingOut || !canLeave()) return;
      setLoggingOut(!0);
      setSessionError(``);
      try {
        await f();
        h(`/`);
      } catch {
        setSessionError(`No se pudo cerrar la sesión. Intenta nuevamente.`);
      } finally {
        setLoggingOut(!1);
      }
    };
  return (
    (0, A.useEffect)(() => {
      const main = sidebarRef.current?.parentElement?.querySelector(".admin-main");
      if (main) { main.scrollTop = 0; main.scrollLeft = 0; }
    }, [n]),
    (0, A.useEffect)(() => {
      const previousOverflow = document.body.style.overflow;
      const previousHtmlOverflow = document.documentElement.style.overflow;
      document.body.style.overflow = "hidden";
      document.documentElement.style.overflow = "hidden";
      return () => { document.body.style.overflow = previousOverflow; document.documentElement.style.overflow = previousHtmlOverflow; };
    }, []),
    (0, A.useEffect)(() => {
      if (!sideNavOpen) return;
      const main = sidebarRef.current?.parentElement?.querySelector(".admin-main");
      const previousOverflow = main?.style.overflow;
      if (main) main.style.overflow = "hidden";
      sidebarRef.current?.querySelector(".admin-sidebar-close")?.focus();
      const close = () => setSideNavOpen(!1);
      const keyHandler = (event) => {
        if (event.key === "Escape") { event.preventDefault(); close(); }
        if (event.key !== "Tab") return;
        const controls = Array.from(sidebarRef.current?.querySelectorAll("button:not([disabled]), a[href]") || []).filter(element => element.getClientRects().length > 0);
        if (!controls.length) { event.preventDefault(); return; }
        if (event.shiftKey && document.activeElement === controls[0]) { event.preventDefault(); controls.at(-1).focus(); }
        else if (!event.shiftKey && document.activeElement === controls.at(-1)) { event.preventDefault(); controls[0].focus(); }
      };
      const resizeHandler = () => { if (window.innerWidth > 860) close(); };
      document.addEventListener("keydown", keyHandler);
      window.addEventListener("resize", resizeHandler);
      return () => {
        if (main) main.style.overflow = previousOverflow;
        document.removeEventListener("keydown", keyHandler);
        window.removeEventListener("resize", resizeHandler);
        if (window.innerWidth <= 860) menuButtonRef.current?.focus();
        else sidebarRef.current?.querySelector('[aria-current="page"]')?.focus();
      };
    }, [sideNavOpen]),
    (0, A.useEffect)(() => {
      let active = !0;
      setEmailIsVerified(null);
      loadFirebaseAuth().then(({ auth }) => {
        if (active) setEmailIsVerified(auth.currentUser?.emailVerified === !0);
      }).catch(() => {
        if (active) setEmailIsVerified(!1);
      });
      return () => { active = !1; };
    }, [d?.uid]),
    (0, A.useEffect)(() => {
      if (e !== n) h(n === `dashboard` ? `/admin` : `/admin/${n}`, { replace: !0 });
    }, [e, n, h]),
    (0, A.useEffect)(() => {
      if (!w) return;
      let e = (e) => {
        (e.preventDefault(), (e.returnValue = ``));
      };
      return (
        window.addEventListener(`beforeunload`, e),
        () => window.removeEventListener(`beforeunload`, e)
      );
    }, [w]),
    (
      <div className={`admin-layout ${sideNavOpen ? `admin-navigation-open` : ``}`}>
        {sideNavOpen && <button type="button" className="admin-nav-backdrop" aria-label="Cerrar navegación" tabIndex={-1} onClick={() => setSideNavOpen(!1)} />}
        <aside ref={sidebarRef} id="admin-navigation-sidebar" className={`admin-sidebar`} role={sideNavOpen ? "dialog" : undefined} aria-modal={sideNavOpen ? true : undefined} aria-label="Navegación administrativa">
          <div className={`sidebar-header`}>
            <div className={`sidebar-brand`}>
              <span className={`sidebar-crest`}>
                <img src={G} alt={`Escudo de Santa Rosa`} />
              </span>
              <div className={`sidebar-brand-text`}>
                <h2>{`Promowebapp`}</h2>
                <p>{`Gestión del portal`}</p>
              </div>
            </div>
            <button type="button" className="admin-sidebar-close" aria-label="Cerrar menú" onClick={() => setSideNavOpen(!1)}><IconClose aria-hidden="true" /></button>
          </div>
          <nav className={`sidebar-nav`} aria-label="Secciones del panel">
            {ADMIN_NAV_GROUPS.map(group => <div className="admin-nav-group" key={group.label}>
            <p className="admin-nav-group-label">{group.label}</p>
            {group.keys.map(key => K.find(section => section.key === key)).filter(Boolean).map((e) => {
              let t = (e.requiresAdmin && !m) || (e.requiresEditor && !p);
              return (
                <button
                  key={e.key}
                  type="button"
                  aria-current={n === e.key ? "page" : undefined}
                  className={`sidebar-nav-item ${n === e.key ? `active` : ``} ${t ? `is-disabled` : ``}`}
                  onClick={() =>
                    v(e.key, {
                      trackRecent: !0,
                    })
                  }
                  disabled={t}
                  title={t ? `Solo disponible para administradores` : void 0}
                >
                  <span>
                    <e.icon aria-hidden={`true`} />
                  </span>
                  <span className={`sidebar-nav-label`}>{e.label}</span>
                  {t && <span className={`admin-lock-label`}>{`Admin`}</span>}
                  {o[e.key] && (
                    <span
                      className={`admin-dirty-dot`}
                      title={`Cambios sin guardar`}
                      aria-label={`Cambios sin guardar`}
                    />
                  )}
                </button>
              );
            })}
            </div>)}
          </nav>
          <div className={`sidebar-footer`}>
            <div className={`admin-user-card`}>
              <span className={`admin-user-avatar`}>
                {(d?.displayName || d?.email || `?`).charAt(0).toUpperCase()}
              </span>
              <div className={`admin-user-card-info`}>
                <strong>{d?.displayName || d?.email}</strong>
                <span>{Y(d?.role)}</span>
              </div>
            </div>
            <button
              onClick={signOut}
              disabled={loggingOut}
              className={`btn btn-outline admin-sidebar-btn`}
            >{`Cerrar Sesión`}</button>
            <button
              onClick={viewSite}
              className={`btn admin-sidebar-btn admin-sidebar-secondary`}
            >
              <Icon_n className={`inline-icon`} aria-hidden={`true`} />
              {`Ver Sitio`}
            </button>
          </div>
        </aside>
        <div className={`admin-main`} inert={sideNavOpen ? true : undefined}>
          <div className={`admin-topbar`}>
            <div className={`admin-topbar-heading`}>
              <button ref={menuButtonRef} type="button" className="admin-menu-toggle" aria-label="Abrir menú de navegación" aria-expanded={sideNavOpen} aria-controls="admin-navigation-sidebar" onClick={() => setSideNavOpen(!0)}><span>Menú</span></button>
              <div className={`admin-topbar-heading-text`}>
                <div className="admin-breadcrumb"><span>Promowebapp</span><span aria-hidden="true">/</span><span>{ADMIN_NAV_GROUPS.find(group => group.keys.includes(n))?.label || "Panel"}</span></div>
                <h1>{g.title}</h1>
                {!p && (
                  <p
                    className={`admin-topbar-subtext`}
                  >{`Modo visualizador: puedes navegar el panel sin permisos de edición.`}</p>
                )}
                <p
                  className={`admin-unsaved-status ${w ? `is-dirty` : `is-clean`}`}
                >
                  {w
                    ? `Cambios sin guardar en: ${C.map((e) => e.label).join(`, `)}.`
                    : ``}
                </p>
              </div>
            </div>
            <div className={`admin-topbar-actions`}>
              <span className="admin-header-role">{Y(d?.role)}</span>
              <button
                className={`btn btn-primary admin-topbar-btn`}
                onClick={viewSite}
              >
                <Icon_O className={`inline-icon`} aria-hidden={`true`} />
                {`Ver web`}
              </button>
              <button className={`btn btn-outline admin-topbar-mobile-logout`} onClick={signOut} disabled={loggingOut}>{`Cerrar sesión`}</button>
            </div>
          </div>
          {!privilegedAccount && emailIsVerified === !1 && <div className={`admin-editor-verification`}>
            <EmailVerificationActions onVerified={() => setEmailIsVerified(!0)} />
          </div>}
          <div className={`admin-workspace`}>
            <div className={`admin-content`}>
              {sessionError && <div className={`admin-alert admin-alert-error`} role={`alert`}>{sessionError}</div>}
              {verificationRequired && <div className={`admin-table-card admin-verification-card`}>
                <h2>{`Verifica tu correo para administrar el sitio`}</h2>
                <p>{`La edición y las acciones administrativas requieren un correo verificado. Confirma el enlace recibido en tu propia cuenta para continuar.`}</p>
                <div className={`admin-verification-actions`}>
                  <button className={`btn btn-primary`} disabled={verificationBusy} onClick={() => verifyEmail(!0)}>{`Enviar verificación`}</button>
                  <button className={`btn btn-outline`} disabled={verificationBusy} onClick={() => verifyEmail(!1)}>{`Ya verifiqué, comprobar`}</button>
                </div>
                {verificationMessage && <p role={`status`}>{verificationMessage}</p>}
              </div>}
              {privilegedAccount && emailIsVerified === null && <div className={`admin-loading`} role={`status`}>{`Comprobando verificación del correo...`}</div>}
              {(!privilegedAccount || emailIsVerified === !0) &&
              <A.Suspense
                fallback={
                  <div className={`admin-loading`}>{`Cargando modulo...`}</div>
                }
              >
                {(() => {
                  switch (n) {
                    case `avisos`:
                      return <AdminAvisosPage currentUser={d} />;
                    case `publicaciones`:
                      return <EditorPublicacionesPage currentUser={d} onDirtyChange={x.publicaciones} />;
                    case `dashboard`:
                      return (
                        <N
                          onNavigateSection={v}
                          canEditContent={p}
                          canManageUsers={m}
                          recentSectionKeys={c}
                          currentUser={d}
                        />
                      );
                    case `portada`:
                      return (
                        <M
                          canEdit={p}
                          currentUser={d}
                          onLivePreviewChange={y}
                          onDirtyChange={x.portada}
                        />
                      );
                    case `actividades`:
                      return (
                        <P
                          key={`actividades`}
                          nodeKey={`actividades`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.actividades}
                        />
                      );
                    case `eventos`:
                      return (
                        <P
                          key={`eventos`}
                          nodeKey={`eventos`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.eventos}
                        />
                      );
                    case `gastronomia`:
                      return (
                        <P
                          key={`gastronomia`}
                          nodeKey={`gastronomia`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.gastronomia}
                        />
                      );
                    case `hospedajes`:
                      return (
                        <P
                          key={`hospedajes`}
                          nodeKey={`hospedajes`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.hospedajes}
                        />
                      );
                    case `floraFauna`:
                      return (
                        <P
                          key={`floraFauna`}
                          nodeKey={`floraFauna`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.floraFauna}
                        />
                      );
                    case `transporte`:
                      return (
                        <P
                          key={`cooperativas`}
                          nodeKey={`cooperativas`}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x.transporte}
                        />
                      );
                    case `destinos`:
                    case `comoLlegar`:
                    case `paquetes`:
                    case `blog`:
                    case `siteSettings`:
                      return (
                        <P
                          key={n}
                          nodeKey={n}
                          canEdit={p}
                          currentUser={d}
                          onDirtyChange={x[n]}
                        />
                      );
                    case `galeria`:
                      return (
                        <F
                          canEdit={p}
                          currentUser={d}
                          onLivePreviewChange={y}
                          onDirtyChange={x.galeria}
                        />
                      );
                    case `historial`:
                      return <PublicationHistoryPage />;
                    case `calidad`:
                      return <ContentQualityPage />;
                    case `mensajes`:
                      return (
                        <L onLivePreviewChange={y} onDirtyChange={x.mensajes} />
                      );
                    case `encuestas`:
                      return (
                        <R
                          onLivePreviewChange={y}
                          onDirtyChange={x.encuestas}
                        />
                      );
                    case `resenas`:
                      return (
                        <Component_z
                          canModerate={m}
                          onLivePreviewChange={y}
                          onDirtyChange={x.resenas}
                        />
                      );
                    case `usuarios`:
                      return (
                        <I onLivePreviewChange={y} onDirtyChange={x.usuarios} />
                      );
                    case `solicitudes`:
                      return <B onLivePreviewChange={y} />;
                    case `editores`:
                      return <V onLivePreviewChange={y} />;
                    case `moderacion`:
                      return <H currentUser={d} onLivePreviewChange={y} />;
                    default:
                      return (
                        <N
                          onNavigateSection={v}
                          canEditContent={p}
                          canManageUsers={m}
                          recentSectionKeys={c}
                          currentUser={d}
                        />
                      );
                  }
                })()}
              </A.Suspense>
              }
            </div>
          </div>
        </div>
      </div>
    )
  );
}
export { AdminLayout as default };
