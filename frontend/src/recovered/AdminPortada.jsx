// Recuperado de AdminPortada-CRVGqgiE.js; ver RECOVERY.md.
import AdminTable from "../components/AdminTable.jsx";
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  M as Icon_M,
  et as Icon_et,
  i as Icon_i,
  lt as Icon_lt,
  t as Icon_t,
  y as Icon_y,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent } from "./App.jsx";
import PublicationHistory from "../components/PublicationHistory.jsx";
import PublicationConflict from "../components/PublicationConflict.jsx";
import { isPublicationConflict, publicationErrorMessage, publicationAssetKey, publicationValueAt, publicationValueWith, publicationItemPath, publicationInsertionBase } from "../lib/publicationState.js";
import { readPublicationDraft, writePublicationDraft } from "../lib/publicationApi.js";
import { callBackend } from "./App.jsx";
import { n as u } from "./uploadService.jsx";
import { i as d, n as f, r as p, t as m } from "./adminOwnership.jsx";
var h = e(loadReact(), 1),
  g = loadJsxRuntime(),
  _ = `Ver información`,
  v = `/informacion`,
  y = {
    bg: ``,
    tag: ``,
    title: ``,
    sub: ``,
  };
function b(e, t) {
  return JSON.stringify(e) !== JSON.stringify(t);
}
function x(e) {
  return String(e || `slide`)
    .normalize(`NFD`)
    .replace(/[\u0300-\u036f]/g, ``)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, `-`)
    .replace(/^-+|-+$/g, ``)
    .slice(0, 36);
}
function S(e) {
  let t =
    typeof crypto < `u` && typeof crypto.randomUUID == `function`
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `hero-${x(e)}-${t}`;
}
function C({ slide: e }) {
  let [t, n] = (0, h.useState)(!1);
  return !e.bg || t ? (
    <span className={`admin-slide-thumb admin-slide-thumb-empty`}>
      <Icon_M aria-hidden={`true`} />
    </span>
  ) : (
    <img
      src={e.bg}
      alt={`Imagen de ${e.title || `slide`}`}
      className={`admin-slide-thumb`}
      loading={`lazy`}
      decoding={`async`}
      onError={() => n(!0)}
    />
  );
}
function AdminPortada({
  canEdit: e = !0,
  currentUser: t = null,
  onLivePreviewChange: n = () => {},
  onDirtyChange: x = () => {},
}) {
  let {
      heroSlides: w,
      upsertHeroSlide: T,
      deleteHeroSlide: ee,
      moveHeroSlide: E,
    } = useContent(),
    [D, O] = (0, h.useState)(!1),
    [k, A] = (0, h.useState)(null),
    [j, M] = (0, h.useState)(y),
    [N, P] = (0, h.useState)(y),
    [F, I] = (0, h.useState)(null),
    [L, R] = (0, h.useState)(``),
    [z, B] = (0, h.useState)(!1),
    [V, H] = (0, h.useState)(!1),
    [U, W] = (0, h.useState)(``),
    [pendingAction, setPendingAction] = (0, h.useState)(null),
    [publicationBase, setPublicationBase] = (0, h.useState)(null),
    [hasConflict, setHasConflict] = (0, h.useState)(!1),
    G = (0, h.useMemo)(() => p(w, t, e), [w, t, e]),
    K = f(t, e),
    q = m(null, t, e),
    J = e && d(t),
    Y = {
      bg: L || j.bg || ``,
      tag: j.tag || ``,
      title: j.title || ``,
      sub: j.sub || ``,
      cta: _,
      ctaTo: v,
    },
    X = !!Y.title.trim(),
    Z = async () => {
      if (!q || pendingAction) return;
      setPendingAction(`new`); W(``);
      try {
        const id = S(`portada`), target = t?.role === `editor`
          ? { nodeKey: `heroSlides`, kind: `listing`, id }
          : { nodeKey: `heroSlides`, kind: `section` };
        const base = await readPublicationDraft(target);
        if (target.kind === `section`) Object.assign(base, publicationInsertionBase(base.data, id, {
          legacyId: G.find((slide) => slide.publicationTarget?.kind === `section` && slide.publicationTarget.nodeKey === target.nodeKey && slide.publicationPath?.length === 0)?.id,
        }));
        setPublicationBase(base); setHasConflict(!1);
        const value = { ...y };
        (M(value), P(value), I(null), R(``), B(!1), A(null), O(!0));
      } catch (error) { W(publicationErrorMessage(error, `No se pudo abrir una portada nueva.`)); }
      finally { setPendingAction(null); }
    },
    Q = async (n) => {
      if (!m(n, t, e) || pendingAction) return;
      setPendingAction(n.id); W(``);
      try {
        const base = await readPublicationDraft(n.publicationTarget || { nodeKey: `heroSlides`, kind: `collection`, id: n.id }, n.publicationPath || [], n.raw);
        if (!base.item) throw new Error(`Esta portada ya no está publicada. Actualiza la lista.`);
        const value = { ...y, ...base.item };
        setPublicationBase(base); setHasConflict(!1);
        (M(value), P(value), I(null), R(``), B(!1), A(n.id), O(!0));
      } catch (error) { W(publicationErrorMessage(error, `No se pudo abrir esta portada.`)); }
      finally { setPendingAction(null); }
    },
    $ = () => {
      V || (O(!1), I(null), R(``));
    },
    te = (e) => {
      e &&
        (L && URL.revokeObjectURL(L), I(e), R(URL.createObjectURL(e)), B(!1));
    },
    ne = async () => {
      if (!m(k ? N : null, t, e) || V || !publicationBase || hasConflict) return;
      if (!j.bg && !F) {
        W(`Selecciona una imagen de fondo para la portada.`);
        return;
      }
      let n = k || publicationBase.target.id || publicationBase.newItemId;
      (H(!0), W(``));
      try {
        let e = F
          ? await u(F, publicationBase.target.nodeKey, publicationAssetKey(n))
          : {
              image: j.bg,
              card: j.card || ``,
              wide: j.wide || ``,
              thumbnail: j.thumbnail || j.bg,
            };
        (await writePublicationDraft(publicationBase, {
          ...j,
          bg: e.image,
          card: e.card || ``,
          wide: e.wide || ``,
          thumbnail: e.thumbnail,
          active: j.active !== !1,
          cta: _,
          ctaTo: v,
          id: n,
        }),
          M(y),
          P(y),
          O(!1),
          I(null),
          R(``));
      } catch (e) {
        setHasConflict(isPublicationConflict(e));
        W(publicationErrorMessage(e, `No se pudo guardar. Verifica la conexión con Cloud Functions.`));
      } finally {
        H(!1);
      }
    },
    re = async (n) => {
      if (!m(n, t, e) || pendingAction) return;
      setPendingAction(n.id);
      W(``);
      try {
        const base = await readPublicationDraft(n.publicationTarget || { nodeKey: `heroSlides`, kind: `collection`, id: n.id }, n.publicationPath || [], n.raw);
        if (!base.item) throw new Error(`Esta portada ya fue eliminada.`);
        if (!confirm(`¿Eliminar la portada “${base.item.title || base.item.tag || n.id}”? La eliminación quedará registrada en el historial.`)) return;
        await writePublicationDraft(base, null, !0);
      } catch (error) {
        W(publicationErrorMessage(error, `No se pudo eliminar la portada. Intenta nuevamente.`));
      } finally {
        setPendingAction(null);
      }
    },
    moveSlide = async (id, direction) => {
      if (!J || pendingAction) return;
      setPendingAction(id);
      W(``);
      try {
        const index = G.findIndex((slide) => slide.id === id), neighbor = G[index + direction], slide = G[index];
        if (!neighbor || !slide) return;
        const target = slide.publicationTarget;
        if (!target || target.kind !== `section` || neighbor.publicationTarget?.nodeKey !== target.nodeKey) {
          throw new Error(`Estas portadas pertenecen a secciones de origen distintas. El orden solo puede intercambiarse dentro del mismo origen.`);
        }
        const base = await readPublicationDraft(target);
        const firstPath = publicationItemPath(base.data, slide.publicationPath, slide.raw), secondPath = publicationItemPath(base.data, neighbor.publicationPath, neighbor.raw);
        if (!firstPath || !secondPath) throw new Error(`La portada cambió. Actualiza la lista antes de reordenar.`);
        const first = publicationValueAt(base.data, firstPath), second = publicationValueAt(base.data, secondPath);
        if (!first || !second) throw new Error(`La portada cambió. Actualiza la lista antes de reordenar.`);
        if (JSON.stringify(first) !== JSON.stringify(slide.raw) || JSON.stringify(second) !== JSON.stringify(neighbor.raw)) throw new Error(`La portada cambió. Revisa el orden actual antes de volver a moverla.`);
        let next = publicationValueWith(base.data, firstPath, { ...first, order: Number(second.order ?? index + direction) });
        next = publicationValueWith(next, secondPath, { ...second, order: Number(first.order ?? index) });
        await callBackend(`adminUpsertSection`, { ...target, data: next, expectedRevision: base.revision });
      } catch (error) {
        W(publicationErrorMessage(error, `No se pudo cambiar el orden de la portada.`));
      } finally {
        setPendingAction(null);
      }
    };
  const reloadPublication = async () => {
    if (!publicationBase) return;
    H(!0); W(``);
    try {
      const base = await readPublicationDraft(publicationBase.target, k ? publicationBase.path : [], k ? publicationBase.item : undefined);
      if (!k) {
        if (base.target.kind === `section`) Object.assign(base, publicationInsertionBase(base.data, publicationBase.newItemId, {
          legacyId: G.find((slide) => slide.publicationTarget?.kind === `section` && slide.publicationTarget.nodeKey === base.target.nodeKey && slide.publicationPath?.length === 0)?.id,
        }));
        setPublicationBase(base); setHasConflict(!1); M({ ...y }); P({ ...y }); I(null); R(``); B(!1); return;
      }
      if (!base.item) { O(!1); setPublicationBase(null); setHasConflict(!1); return; }
      const value = { ...y, ...base.item };
      setPublicationBase(base); setHasConflict(!1); M(value); P(value); I(null); R(``); B(!1);
    } catch (error) { W(publicationErrorMessage(error, `No se pudo cargar la portada publicada.`)); }
    finally { H(!1); }
  };
  return (
    (0, h.useEffect)(() => {
      if (!D) {
        n(null);
        return;
      }
      n({
        section: `portada`,
        path: `/`,
        image: Y.bg,
        badge: Y.tag,
        title: Y.title,
        subtitle: Y.sub,
        body: `Boton principal: ${Y.cta}`,
        status: Y.ctaTo,
      });
    }, [D, Y.bg, Y.tag, Y.title, Y.sub, Y.cta, Y.ctaTo, n]),
    (0, h.useEffect)(() => {
      if (!D) {
        x(!1);
        return;
      }
      x(b(j, N) || !!F);
    }, [D, j, N, F, x]),
    (0, h.useEffect)(
      () => () => {
        (L && URL.revokeObjectURL(L), x(!1), n(null));
      },
      [L, x, n],
    ),
    (
      <div>
        <div className={`admin-table-card`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_M className={`inline-icon`} aria-hidden={`true`} />
              {`Portada (`}
              {G.length}
              {`)`}
            </h2>
            <button
              className={`btn btn-primary`}
              onClick={Z}
              disabled={!q || !!pendingAction}
            >{`Añadir`}</button>
          </div>
          {!e && (
            <div
              className={`admin-readonly-note`}
            >{`Modo visualizador: solo puedes revisar la portada publicada.`}</div>
          )}
          {K && <div className={`admin-readonly-note`}>{K}</div>}
          {!D && U && <div className={`admin-alert admin-alert-error`} role={`alert`}>{U}</div>}
          <AdminTable label="Portadas publicadas" labels={["Orden", "Imagen", "Referencia", "Título", "Acciones"]}>
            <thead>
              <tr>
                <th>{`Orden`}</th>
                <th>{`Imagen`}</th>
                <th>{`Referencia`}</th>
                <th>{`Título`}</th>
                <th>{`Acciones`}</th>
              </tr>
            </thead>
            <tbody>
              {G.map((n, r) => (
                <tr key={n.id}>
                  <td>{r + 1}</td>
                  <td>
                    <C slide={n} />
                  </td>
                  <td className="admin-data-cell-reference">
                    <details className="admin-table-reference"><summary>Referencia</summary><code className={`admin-id-code`}>{n.id}</code></details>
                  </td>
                  <td>
                    <strong>
                      {n.title || (
                        <em
                          className={`admin-comment-empty`}
                        >{`Sin título`}</em>
                      )}
                    </strong>
                    <div className={`admin-slide-tag-muted`}>{n.tag}</div>
                  </td>
                  <td>
                    <button
                      className={`action-btn move-btn icon-btn icon-btn-spaced`}
                      onClick={() => moveSlide(n.id, -1)}
                      disabled={!J || r === 0 || !!pendingAction}
                      title={`Subir portada`}
                      aria-label={`Subir portada ${n.title || n.id}`}
                    >
                      <Icon_i aria-hidden={`true`} />
                    </button>
                    <button
                      className={`action-btn move-btn icon-btn icon-btn-spaced`}
                      onClick={() => moveSlide(n.id, 1)}
                      disabled={!J || r === G.length - 1 || !!pendingAction}
                      title={`Bajar portada`}
                      aria-label={`Bajar portada ${n.title || n.id}`}
                    >
                      <Icon_t aria-hidden={`true`} />
                    </button>
                    <button
                      className={`action-btn edit-btn icon-btn`}
                      onClick={() => Q(n)}
                      disabled={!m(n, t, e) || !!pendingAction}
                      title={`Editar`}
                      aria-label={`Editar portada ${n.title || n.id}`}
                    >
                      <Icon_y className={`inline-icon`} aria-hidden={`true`} />
                    </button>
                    <button
                      className={`action-btn del-btn icon-btn`}
                      onClick={() => re(n)}
                      aria-label={`Eliminar portada ${n.title || n.id}`}
                      disabled={!m(n, t, e) || !!pendingAction}
                    >
                      <Icon_lt className={`inline-icon`} aria-hidden={`true`} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </div>
        {t?.role === `administrador` && <PublicationHistory nodeKey="heroSlides" title="Historial de portada" hasUnsavedChanges={D && (b(j, N) || !!F)} onRestored={async () => { O(!1); I(null); R(``); setHasConflict(!1); }} />}
        {t?.role === `administrador` && <PublicationHistory nodeKey="portada" title="Historial de portada editorial" hasUnsavedChanges={D && (b(j, N) || !!F)} onRestored={async () => { O(!1); I(null); R(``); setHasConflict(!1); }} />}
        {D && (
          <div className={`modal-overlay`}>
            <div
              className={`modal-box modal-box-preview`}
              role="dialog"
              aria-modal="true"
              aria-labelledby="publication-slide-dialog-title"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type={`button`}
                className={`modal-close-btn`}
                onClick={$}
                disabled={V}
                aria-label={`Cerrar`}
              >{`x`}</button>
              <h2 id="publication-slide-dialog-title">{k ? `Editar Portada` : `Nueva Portada`}</h2>
              <div className={`admin-form-preview-grid`}>
                <div className={`admin-form-column`}>
                  <div className={`modal-field`}>
                    <label htmlFor="publication-slide-image">{`Imagen de fondo`}</label>
                    <div className={`admin-upload-row`}>
                      <input
                        id="publication-slide-image"
                        type={`file`}
                        disabled={V}
                        accept={`image/jpeg,image/png,image/webp,image/*`}
                        onChange={(e) => te(e.target.files?.[0])}
                      />
                      <span>
                        <Icon_M
                          className={`inline-icon`}
                          aria-hidden={`true`}
                        />
                        {F
                          ? F.name
                          : j.bg
                            ? `Imagen publicada`
                            : `Selecciona una imagen`}
                      </span>
                    </div>
                  </div>
                  <div className={`modal-field`}>
                    <label htmlFor="publication-slide-tag">{`Etiqueta`}</label>
                    <input
                      id="publication-slide-tag"
                      type={`text`}
                      disabled={V}
                      value={j.tag || ``}
                      onChange={(e) =>
                        M({
                          ...j,
                          tag: e.target.value,
                        })
                      }
                      placeholder={`Ej: Archipielago de Jambeli`}
                    />
                  </div>
                  <div className={`modal-field`}>
                    <label htmlFor="publication-slide-title">{`Título (opcional)`}</label>
                    <input
                      id="publication-slide-title"
                      type={`text`}
                      disabled={V}
                      value={j.title || ``}
                      onChange={(e) =>
                        M({
                          ...j,
                          title: e.target.value,
                        })
                      }
                      placeholder={`Titulo principal (opcional)`}
                    />
                  </div>
                  <div className={`modal-field`}>
                    <label htmlFor="publication-slide-subtitle">{`Subtítulo (opcional)`}</label>
                    <input
                      id="publication-slide-subtitle"
                      type={`text`}
                      disabled={V}
                      value={j.sub || ``}
                      onChange={(e) =>
                        M({
                          ...j,
                          sub: e.target.value,
                        })
                      }
                      placeholder={`Texto breve para invitar a explorar (opcional)`}
                    />
                  </div>
                  <div
                    className={`admin-readonly-note`}
                  >{`Todas las portadas muestran un único botón “Ver información”. Si no escribes un título, la imagen se mostrará con un sombreado.`}</div>
                  <div className={`admin-generated-id`}>
                    {`Codigo unico:`}
                    {` `}
                    <strong>{k || `se genera al guardar`}</strong>
                  </div>
                  {U && !hasConflict && (
                    <div className={`admin-alert admin-alert-error`}>{U}</div>
                  )}
                  {hasConflict && <PublicationConflict onReload={reloadPublication} busy={V} />}
                </div>
                <div className={`admin-preview-column`}>
                  <h3
                    className={`admin-preview-title`}
                  >{`Vista previa de la portada`}</h3>
                  <article className={`admin-slide-preview`}>
                    {Y.bg && !z ? (
                      <g.Fragment>
                        <img
                          key={Y.bg}
                          src={Y.bg}
                          alt={`Vista previa de la imagen de portada`}
                          className={`admin-slide-preview-bg`}
                          decoding={`async`}
                          onError={() => B(!0)}
                        />
                        <div
                          className={`admin-slide-overlay ${X ? `admin-slide-overlay-titled` : `admin-slide-overlay-plain`}`}
                        >
                          {Y.tag && (
                            <span className={`admin-slide-tag`}>{Y.tag}</span>
                          )}
                          {Y.title && (
                            <h3 className={`admin-slide-title`}>{Y.title}</h3>
                          )}
                          {Y.sub && (
                            <p className={`admin-slide-sub`}>{Y.sub}</p>
                          )}
                          <span className={`btn btn-gold admin-slide-cta`}>
                            {Y.cta}
                          </span>
                        </div>
                      </g.Fragment>
                    ) : (
                      <div className={`admin-slide-preview-empty`}>
                        <Icon_M aria-hidden={`true`} />
                        <span>
                          {z
                            ? `No se pudo mostrar la imagen. Usa un archivo JPG, PNG o WebP.`
                            : `Selecciona una imagen para ver la portada.`}
                        </span>
                      </div>
                    )}
                  </article>
                  <div className={`admin-preview-path`}>
                    {`Enlace del boton: `}
                    <strong>{Y.ctaTo}</strong>
                  </div>
                </div>
              </div>
              <div className={`modal-actions`}>
                <button
                  className={`btn btn-outline`}
                  onClick={$}
                  disabled={V}
                >{`Cancelar`}</button>
                <button
                  className={`btn btn-primary`}
                  onClick={ne}
                  disabled={V || hasConflict || !publicationBase}
                >
                  {V ? (
                    <span className={`btn-spinner`} aria-hidden={`true`} />
                  ) : (
                    <Icon_et className={`inline-icon`} aria-hidden={`true`} />
                  )}
                  {V ? `Guardando...` : `Guardar`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  );
}
export { AdminPortada as default };
