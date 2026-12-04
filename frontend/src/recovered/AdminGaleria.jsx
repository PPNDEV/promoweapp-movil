import PromoSelect from "../components/PromoSelect.jsx";
// Recuperado de AdminGaleria-VrfpHsLU.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  c as Icon_c,
  ct as Icon_ct,
  et as Icon_et,
  mt as Icon_mt,
  y as Icon_y,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent } from "./App.jsx";
import PublicationHistory from "../components/PublicationHistory.jsx";
import PublicationConflict from "../components/PublicationConflict.jsx";
import { isPublicationConflict, publicationErrorMessage, publicationAssetKey, publicationInsertionBase } from "../lib/publicationState.js";
import { readPublicationDraft, writePublicationDraft } from "../lib/publicationApi.js";
import { t as Component_c } from "./AdminImageField.jsx";
import { t as Component_l } from "./ContentImage.jsx";
import { n as u, t as d } from "./uploadService.jsx";
import { n as f, r as p, t as m } from "./adminOwnership.jsx";
var h = e(loadReact(), 1),
  g = loadJsxRuntime();
function _(e, t) {
  return JSON.stringify(e) !== JSON.stringify(t);
}
function AdminGaleria({
  canEdit: e = !0,
  currentUser: t = null,
  onLivePreviewChange: n = () => {},
  onDirtyChange: v = () => {},
}) {
  let { galeria: y, upsertGaleria: b, deleteGaleria: x } = useContent(),
    [S, C] = (0, h.useState)({
      url: ``,
      titulo: ``,
      tipo: `foto`,
    }),
    [w, T] = (0, h.useState)({
      url: ``,
      titulo: ``,
      tipo: `foto`,
    }),
    [E, D] = (0, h.useState)(!1),
    [O, k] = (0, h.useState)(null),
    [A, j] = (0, h.useState)(null),
    [M, N] = (0, h.useState)(``),
    [P, F] = (0, h.useState)(!1),
    [I, L] = (0, h.useState)(null),
    [R, z] = (0, h.useState)(null),
    [B, V] = (0, h.useState)(``),
    [H, U] = (0, h.useState)(``),
    [successNotice, setSuccessNotice] = (0, h.useState)(``),
    [publicationBase, setPublicationBase] = (0, h.useState)(null),
    [hasConflict, setHasConflict] = (0, h.useState)(!1),
    W = (0, h.useMemo)(() => p(y, t, e), [y, t, e]),
    G = f(t, e),
    K = m(null, t, e),
    q = async () => {
      if (!K || P) return;
      F(!0); V(``); setSuccessNotice(``);
      try {
        const id = d(`galeria`, `nueva`), target = t?.role === `editor`
          ? { nodeKey: `galeria`, kind: `listing`, id }
          : { nodeKey: `galeria`, kind: `section` };
        const base = await readPublicationDraft(target);
        if (target.kind === `section`) Object.assign(base, publicationInsertionBase(base.data, id, {
          preferListado: !0,
          legacyId: W.find((image) => image.publicationTarget?.kind === `section` && image.publicationPath?.length === (base.data?.listado ? 1 : 0))?.id,
        }));
        setPublicationBase(base); setHasConflict(!1);
        const value = { url: ``, titulo: ``, tipo: `foto` };
        (C(value), T(value), k(null), j(null), N(``), D(!0));
      } catch (error) { V(publicationErrorMessage(error, `No se pudo abrir una imagen nueva.`)); }
      finally { F(!1); }
    },
    J = async (n) => {
      if (!m(n, t, e) || P) return;
      F(!0); V(``); setSuccessNotice(``);
      try {
        const base = await readPublicationDraft(n.publicationTarget || { nodeKey: `galeria`, kind: `collection`, id: n.id }, n.publicationPath || [], n.raw);
        if (!base.item) throw new Error(`Esta imagen ya no está publicada. Actualiza la lista.`);
        const value = { ...base.item, url: base.item.url || base.item.imagen || base.item.image || `` };
        setPublicationBase(base); setHasConflict(!1);
        (C(value), T(value), k(n.id), j(null), N(``), D(!0));
      } catch (error) { V(publicationErrorMessage(error, `No se pudo abrir esta imagen.`)); }
      finally { F(!1); }
    },
    Y = () => {
      P || (D(!1), j(null), N(``));
    },
    X = (e) => {
      (M && URL.revokeObjectURL(M), j(e), N(e ? URL.createObjectURL(e) : ``));
    },
    Z = async () => {
      if (!m(O ? w : null, t, e) || P || !publicationBase || hasConflict) return;
      setSuccessNotice(``);
      if (!S.url && !A) {
        V(`Selecciona una imagen o escribe una URL antes de guardar.`);
        return;
      }
      let n = O || publicationBase.target.id || publicationBase.newItemId;
      (F(!0), V(``));
      try {
        let e = A
          ? await u(A, `galeria`, publicationAssetKey(n))
          : {
              image: S.url,
              card: S.card || ``,
              small: S.small || ``,
              thumbnail: S.thumbnail || S.url,
            };
        const response = await writePublicationDraft(publicationBase, {
          ...S,
          url: e.image,
          imagen: e.image,
          card: e.card || ``,
          small: e.small || ``,
          thumbnail: e.thumbnail,
          active: S.active !== !1,
          id: n,
        });
        setSuccessNotice(response?.data?.pending === !0
          ? `Imagen enviada a revisión. El administrador debe aprobarla antes de que aparezca en el portal.`
          : `Imagen publicada correctamente.`);
        let t = {
          url: ``,
          titulo: ``,
          tipo: `foto`,
        };
        (C(t), T(t), k(null), j(null), N(``), D(!1));
      } catch (e) {
        setHasConflict(isPublicationConflict(e));
        V(publicationErrorMessage(e, `No se pudo guardar la imagen.`));
      } finally {
        F(!1);
      }
    },
    Q = async (n) => {
      if (!m(n, t, e) || P || R) return;
      z(n.id); U(``);
      try {
        const base = await readPublicationDraft(n.publicationTarget || { nodeKey: `galeria`, kind: `collection`, id: n.id }, n.publicationPath || [], n.raw);
        if (!base.item) throw new Error(`Esta imagen ya fue eliminada.`);
        L({ ...n, ...base.item, publicationBase: base });
      } catch (error) { U(publicationErrorMessage(error, `No se pudo abrir la confirmación.`)); }
      finally { z(null); }
    },
    te = async () => {
      if (!(!I || !m(I, t, e) || R)) {
        (U(``), z(I.id));
        try {
          (await writePublicationDraft(I.publicationBase, null, !0), L(null));
        } catch (e) {
          U(publicationErrorMessage(e, `No se pudo eliminar la imagen. Intenta nuevamente.`));
        } finally {
          z(null);
        }
      }
    },
    $ = {
      url: M || S.url || ``,
      titulo: S.titulo || `Titulo de la imagen`,
      tipo: S.tipo || `foto`,
    };
  const reloadPublication = async () => {
    if (!publicationBase) return;
    F(!0); V(``);
    try {
      const base = await readPublicationDraft(publicationBase.target, O ? publicationBase.path : [], O ? publicationBase.item : undefined);
      if (!O) {
        if (base.target.kind === `section`) Object.assign(base, publicationInsertionBase(base.data, publicationBase.newItemId, {
          preferListado: !0,
          legacyId: W.find((image) => image.publicationTarget?.kind === `section` && image.publicationPath?.length === (base.data?.listado ? 1 : 0))?.id,
        }));
        const empty = { url: ``, titulo: ``, tipo: `foto` };
        setPublicationBase(base); setHasConflict(!1); C(empty); T(empty); j(null); N(``); return;
      }
      if (!base.item) { D(!1); setPublicationBase(null); setHasConflict(!1); return; }
      const value = { ...base.item, url: base.item.url || base.item.imagen || base.item.image || `` };
      setPublicationBase(base); setHasConflict(!1); C(value); T(value); j(null); N(``);
    } catch (error) { V(publicationErrorMessage(error, `No se pudo cargar la imagen publicada.`)); }
    finally { F(!1); }
  };
  return (
    (0, h.useEffect)(() => {
      if (!E) {
        n(null);
        return;
      }
      n({
        section: `galeria`,
        path: `/galeria`,
        image: $.url,
        badge: $.tipo === `video` ? `Video` : `Foto`,
        title: $.titulo,
        subtitle: `Elemento de galeria`,
        body: `Vista previa de como aparecera en la galeria publica.`,
        status: `Edicion en curso`,
      });
    }, [E, $.url, $.titulo, $.tipo, n]),
    (0, h.useEffect)(() => {
      if (!E) {
        v(!1);
        return;
      }
      v(_(S, w) || !!A);
    }, [E, S, w, A, v]),
    (0, h.useEffect)(
      () => () => {
        (M && URL.revokeObjectURL(M), v(!1), n(null));
      },
      [M, v, n],
    ),
    (
      <div>
        <div className={`admin-table-card`}>
          <div className={`admin-table-header`}>
            <h2>
              <Icon_c className={`inline-icon`} aria-hidden={`true`} />
              {`Galería (`}
              {W.length}
              {`)`}
            </h2>
            <button
              className={`btn btn-primary`}
              onClick={q}
              disabled={!K || P}
            >{`Añadir imagen`}</button>
          </div>
          {!e && (
            <div
              className={`admin-readonly-note`}
            >{`Modo visualizador: el contenido de galeria es solo de lectura.`}</div>
          )}
          {G && <div className={`admin-readonly-note`}>{G}</div>}
          {successNotice && <div className="admin-alert admin-alert-success" role="status">{successNotice}</div>}
          {!E && B && <div className="admin-alert admin-alert-error" role="alert">{B}</div>}
          {!I && H && <div className="admin-alert admin-alert-error" role="alert">{H}</div>}
          {E && (
            <div className={`admin-inline-editor`}>
              <div className="admin-inline-editor-heading">
                <span className="admin-form-eyebrow">Galería del portal</span>
                <h3>{O ? "Editar imagen" : "Nueva imagen"}</h3>
                <p>Completa los datos y revisa la vista previa antes de guardar.</p>
              </div>
              <div className={`admin-inline-editor-fields`}>
                {B && !hasConflict && (
                  <div className={`admin-alert admin-alert-error`}>{B}</div>
                )}
                {hasConflict && <PublicationConflict onReload={reloadPublication} busy={P} />}
                <Component_c
                  label={`Imagen de galería`}
                  value={S.url}
                  selectedFile={A}
                  disabled={P}
                  showPreview={!1}
                  onFileChange={X}
                  onUrlChange={(e) =>
                    C({
                      ...S,
                      url: e,
                    })
                  }
                />
                <div className={`admin-inline-field`}>
                  <label htmlFor="publication-gallery-title">{`Título`}</label>
                  <input
                    id="publication-gallery-title"
                    disabled={P}
                    value={S.titulo}
                    onChange={(e) =>
                      C({
                        ...S,
                        titulo: e.target.value,
                      })
                    }
                    placeholder={`Un título que describa la imagen`}
                  />
                </div>
                <div className={`admin-inline-field`}>
                  <label htmlFor="publication-gallery-type">{`Tipo`}</label>
                  <PromoSelect
                    id="publication-gallery-type"
                    aria-label="Tipo"
                    disabled={P}
                    value={S.tipo}
                    onChange={(e) =>
                      C({
                        ...S,
                        tipo: e.target.value,
                      })
                    }
                  >
                    <option value={`foto`}>{`Foto`}</option>
                    <option value={`video`}>{`Video`}</option>
                  </PromoSelect>
                </div>
                <div className={`admin-inline-actions`}>
                  <button
                    className={`btn btn-primary`}
                    onClick={Z}
                    disabled={P || hasConflict || !publicationBase}
                  >
                    {P ? (
                      <span className={`btn-spinner`} aria-hidden={`true`} />
                    ) : (
                      <Icon_et className={`inline-icon`} aria-hidden={`true`} />
                    )}
                    {P ? `Optimizando y guardando...` : t?.role === `editor` ? `Enviar a revisión` : `Guardar`}
                  </button>
                  <button
                    className={`btn btn-outline`}
                    onClick={Y}
                    disabled={P}
                  >{`Cancelar`}</button>
                </div>
              </div>
              <div className={`admin-inline-preview`}>
                <h3
                  className={`admin-preview-title`}
                >{`Vista previa de galeria`}</h3>
                <article className={`admin-gallery-preview-card`}>
                  <Component_l src={$.url} alt={$.titulo} />
                  <div className={`admin-gallery-preview-body`}>
                    <span className={`badge badge-ocean`}>
                      {$.tipo === `video` ? (
                        <g.Fragment>
                          <Icon_mt
                            className={`inline-icon`}
                            aria-hidden={`true`}
                          />
                          {`Video`}
                        </g.Fragment>
                      ) : (
                        <g.Fragment>
                          <Icon_c
                            className={`inline-icon`}
                            aria-hidden={`true`}
                          />
                          {`Foto`}
                        </g.Fragment>
                      )}
                    </span>
                    <p>{$.titulo}</p>
                  </div>
                </article>
              </div>
            </div>
          )}
          <div className={`admin-gallery-grid`}>
            {W.map((n) => (
              <div key={n.id} className={`admin-gallery-item`}>
                <img
                  src={n.url}
                  alt={n.titulo}
                  className={`admin-gallery-image`}
                  loading={`lazy`}
                  decoding={`async`}
                />
                <div className={`admin-gallery-title`}>{n.titulo}</div>
                <div className={`admin-gallery-actions`}>
                  <button
                    className={`action-btn edit-btn`}
                    onClick={() => J(n)}
                    aria-label={`Editar imagen ${n.titulo || n.title || n.id}`}
                    disabled={!m(n, t, e) || P || !!R}
                  >
                    <Icon_y className={`inline-icon`} aria-hidden={`true`} />
                  </button>
                </div>
                {t?.role === `administrador` && <button
                  onClick={() => Q(n)}
                  disabled={!m(n, t, e) || P || !!R}
                  className={`admin-gallery-delete`}
                  title={`Eliminar imagen`}
                  aria-label={`Eliminar imagen ${n.titulo || n.title || n.id}`}
                >
                  <Icon_ct aria-hidden={`true`} />
                </button>}
              </div>
            ))}
          </div>
        </div>
        {t?.role === `administrador` && <PublicationHistory nodeKey="galeria" title="Historial de galería" hasUnsavedChanges={E && (_(S, w) || !!A)} onRestored={async () => { D(!1); j(null); N(``); setHasConflict(!1); }} />}
        {I && (
          <div
            className={`modal-overlay`}
            role={`dialog`}
            aria-modal={`true`}
            aria-labelledby={`gallery-delete-title`}
          >
            <div
              className={`modal-box admin-confirm-dialog`}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type={`button`}
                className={`modal-close-btn`}
                onClick={() => L(null)}
                disabled={!!R}
                aria-label={`Cerrar`}
              >{`x`}</button>
              <div className={`admin-confirm-icon`}>
                <Icon_ct aria-hidden={`true`} />
              </div>
              <h2
                id={`gallery-delete-title`}
              >{`Eliminar foto de la galeria`}</h2>
              <p>
                {`Se quitara "`}
                {I.titulo || `esta imagen`}
                {`" de la galería pública. La eliminación quedará registrada en el historial de publicaciones.`}
              </p>
              {H && <div className={`admin-alert admin-alert-error`}>{H}</div>}
              <div className={`modal-actions`}>
                <button
                  className={`btn btn-outline`}
                  onClick={() => L(null)}
                  disabled={!!R}
                >{`Cancelar`}</button>
                <button
                  className={`btn btn-danger`}
                  onClick={te}
                  disabled={!!R}
                >
                  {R ? `Eliminando...` : `Eliminar foto`}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    )
  );
}
export { AdminGaleria as default };
