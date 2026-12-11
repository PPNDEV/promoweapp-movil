import PromoSelect from "../components/PromoSelect.jsx";
// Recuperado de Resenas-CmBqFQBZ.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  s as useLocation,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  H as Icon_H,
  f as Icon_f,
  g as Icon_g,
  it as Icon_it,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import {
  functionEndpoint,
  useContent,
  useLanguage,
  Header,
  Footer,
} from "./App.jsx";
import {
  Ht as f,
  L as p,
  et as m,
  ut as h,
} from "../vendor/firebase-firestore-OkXnRsx0.js";
import "../vendor/index.esm-CNPPGjUx.js";
import { db as g } from "./firestore.jsx";
import { buildReviewPayload } from "../lib/reviewContract.js";
import { reviewTargets, resolveReviewContext, reviewTargetKey } from "../lib/reviewContext.js";
var _ = e(loadReact(), 1),
  v = loadJsxRuntime(),
  y = [`isla`, `establecimiento`, `atractivo`];
function Component_b({ value: e, interactive: t = !1, onChange: n, disabled = !1 }) {
  let { t: r } = useLanguage();
  return (
    <span className={`review-stars ${t ? `is-interactive` : ``}`}>
      {[1, 2, 3, 4, 5].map((i) => {
        let a = i <= e;
        return t ? (
          <button
            key={i}
            type={`button`}
            disabled={disabled}
            className={a ? `is-active` : ``}
            onClick={() => n(i)}
            aria-label={r(`reviews.stars`, {
              count: i,
            })}
          >
            <Icon_it aria-hidden={`true`} />
          </button>
        ) : (
          <Icon_it
            key={i}
            className={a ? `is-active` : ``}
            aria-hidden={`true`}
          />
        );
      })}
    </span>
  );
}
function Resenas() {
  const location = useLocation(), content = useContent();
  const [contextDismissed, setContextDismissed] = _.useState(false);
  let { t: e, language } = useLanguage(),
    [C, w] = (0, _.useState)([]),
    [T, E] = (0, _.useState)(!0),
    [D, O] = (0, _.useState)(``),
    [k, A] = (0, _.useState)(!1),
    [j, M] = (0, _.useState)(`todos`),
    [N, P] = (0, _.useState)({
      nombre: ``,
      cedula: ``,
      tipoObjetivo: `isla`,
      objetivoId: ``,
      calificacion: 5,
      opinion: ``,
      isla: ``,
    }),
    F = (0, _.useMemo)(() => reviewTargets(content), [content]),
    context = (0, _.useMemo)(() => resolveReviewContext(location.search, content), [location.search, content]),
    contextActive = context.requested && !contextDismissed,
    contextBlocked = contextActive && (content.loading || !context.valid),
    I = F.filter((e) => e.tipoObjetivo === N.tipoObjetivo),
    L = contextActive ? (context.valid ? context.target : undefined) : I.find((entry) => entry.id === N.objetivoId && (!N.objetivoModule || entry.moduleKey === N.objetivoModule)) || I[0],
    islandOptions = F.filter((target) => target.tipoObjetivo === `isla`).map((target) => target.isla),
    R = j === `todos` ? C : C.filter((e) => e.tipoObjetivo === j),
    z = (e) => {
      setContextDismissed(true);
      let t = F.find((t) => t.tipoObjetivo === e);
      (O(``),
        P((n) => ({
          ...n,
          tipoObjetivo: e,
          objetivoId: t?.id || ``,
          objetivoModule: t?.moduleKey || ``,
          isla: ``,
        })));
    };
  _.useEffect(() => setContextDismissed(false), [location.search]);
  _.useEffect(() => {
    if (!contextActive || !context.valid || !context.target || content.loading) return;
    const target = context.target;
    P(previous => previous.tipoObjetivo === target.tipoObjetivo && previous.objetivoId === target.id && previous.objetivoModule === target.moduleKey && previous.isla === target.isla ? previous : { ...previous, tipoObjetivo: target.tipoObjetivo, objetivoId: target.id, objetivoModule: target.moduleKey, isla: target.isla });
  }, [contextActive, context.valid, context.target?.id, context.target?.moduleKey, context.target?.nombre, context.target?.isla, content.loading]);
  (0, _.useEffect)(() => {
    let e = !0;
    async function t() {
      let t = (
        await p(m(f(g, `resenas_turisticas`), h(`estado`, `==`, `aprobada`)))
      ).docs
        .map((e) => ({
          id: e.id,
          ...e.data(),
        }))
        .sort((e, t) => {
          let n = e.fecha?.toMillis?.() || 0;
          return (t.fecha?.toMillis?.() || 0) - n;
        });
      e && (w(t), E(!1));
    }
    return (
      t().catch(() => {
        e && (w([]), E(!1));
      }),
      () => {
        e = !1;
      }
    );
  }, []);
  let B = (e, t) => {
    (O(``),
      P((n) => ({
        ...n,
        [e]: t,
      })));
  };
  return (
    <v.Fragment>
      <Header />
      <div className={`page-shell`}>
        <div className={`page-banner`}>
          <h1 className={`page-banner-title`}>
            <Icon_g className={`inline-icon`} aria-hidden={`true`} />
            {e(`reviews.title`)}
          </h1>
        </div>
        <main className={`container reviews-page`}>
          <section className={`reviews-form-card`}>
            <div className={`reviews-form-copy`}>
              <span className={`badge badge-ocean`}>
                {e(`reviews.visitorOpinion`)}
              </span>
              <h2>{e(`reviews.share`)}</h2>
              <p>{e(`reviews.moderation`)}</p>
              {contextActive && <div className="reviews-form-status" role="status">
                <p>{content.loading ? ({ es: "Comprobando la publicación…", en: "Checking the publication…", pt: "Verificando a publicação…" })[language] : context.valid ? `${({ es: "Tu reseña será sobre", en: "Your review is about", pt: "Sua avaliação será sobre" })[language]}: ${context.target.nombre}${context.target.isla ? ` · ${context.target.isla}` : ""}.` : ({ es: "La publicación del enlace no está disponible. Elige el lugar manualmente antes de enviar una reseña.", en: "The linked publication is unavailable. Select a place manually before sending a review.", pt: "A publicação do link está indisponível. Selecione o lugar manualmente antes de enviar uma avaliação." })[language]}</p>
                <button type="button" className="btn btn-outline" disabled={k || content.loading} onClick={() => { setContextDismissed(true); P(previous => ({ ...previous, tipoObjetivo: "isla", objetivoId: "", objetivoModule: "", isla: "" })); }}>{({ es: "Elegir lugar manualmente", en: "Choose a place manually", pt: "Escolher o lugar manualmente" })[language]}</button>
              </div>}
            </div>
            <form
              className={`reviews-form`}
              onSubmit={async (t) => {
                t.preventDefault();
                if (k || contextBlocked) return;
                const { payload, error } = buildReviewPayload(N, L, islandOptions);
                if (error) {
                  O(e(error === `missing-island` ? `reviews.islandRequired` : `reviews.invalid`));
                  return;
                }
                A(!0);
                try {
                  const response = await fetch(
                        functionEndpoint(
                          `/api/reviews`,
                          `submitReview`,
                          void 0,
                        ),
                        {
                          method: `POST`,
                          headers: {
                            "Content-Type": `application/json`,
                          },
                          body: JSON.stringify(payload),
                        },
                      );
                  const result = await response.json().catch(() => ({}));
                  if (!response.ok) {
                    const failure = Error(`review-request-failed`);
                    failure.code = result.error;
                    throw failure;
                  }
                  (P((e) => ({
                    ...e,
                    nombre: ``,
                    cedula: ``,
                    calificacion: 5,
                    opinion: ``,
                  })),
                    O(e(`reviews.sent`)));
                } catch (error) {
                  const messages = { "invalid-payload": `invalid`, "duplicate-review": `duplicate`, "rate-limited": `rateLimited`, "reviews-not-configured": `unavailable` };
                  O(e(`reviews.${messages[error?.code] || `error`}`));
                } finally {
                  A(!1);
                }
              }}
            >
              <label>
                <span>{e(`reviews.name`)}</span>
                <input
                  value={N.nombre}
                  disabled={k}
                  onChange={(e) => B(`nombre`, e.target.value)}
                  placeholder={e(`reviews.namePlaceholder`)}
                  maxLength={80}
                />
              </label>
              <label>
                <span>{e(`reviews.id`)}</span>
                <input
                  value={N.cedula}
                  disabled={k}
                  onChange={(e) =>
                    B(`cedula`, e.target.value.replace(/\D/g, ``).slice(0, 10))
                  }
                  placeholder={e(`reviews.idPlaceholder`)}
                  inputMode={`numeric`}
                  maxLength={10}
                />
              </label>
              <div className={`reviews-type-field`}>
                <span>{e(`reviews.reviewBy`)}</span>
                <div className={`reviews-type-options`}>
                  {y.map((t) => (
                    <button
                      key={t}
                      type={`button`}
                      className={N.tipoObjetivo === t ? `active` : ``}
                      disabled={k}
                      onClick={() => z(t)}
                    >
                      {e(`reviews.types.${t}`)}
                    </button>
                  ))}
                </div>
              </div>
              <div className={`reviews-form-row`}>
                <label className={`reviews-target-field`}>
                  <span>{e(`reviews.types.${N.tipoObjetivo}`)}</span>
                  <PromoSelect
                    aria-label={e(`reviews.types.${N.tipoObjetivo}`)}
                    value={reviewTargetKey(L)}
                    onChange={(event) => {
                      setContextDismissed(true);
                      O(``);
                      const selected = I.find(target => reviewTargetKey(target) === event.target.value);
                      P((form) => ({ ...form, objetivoId: selected?.id || "", objetivoModule: selected?.moduleKey || "", isla: selected?.isla || "" }));
                    }}
                    disabled={k || contextBlocked}
                  >
                    {contextBlocked && <option value="">{({ es: "Selecciona un lugar válido", en: "Select a valid place", pt: "Selecione um lugar válido" })[language]}</option>}
                    {I.map((e) => (
                      <option key={reviewTargetKey(e)} value={reviewTargetKey(e)}>
                        {e.nombre}
                      </option>
                    ))}
                  </PromoSelect>
                </label>
              </div>
              {L && !L.isla && <label>
                <span>{e(`reviews.islandZone`)}</span>
                <PromoSelect aria-label={e(`reviews.islandZone`)} value={N.isla} required={!0} disabled={k} onChange={(event) => B(`isla`, event.target.value)}>
                  <option value={``}>{e(`reviews.chooseIsland`)}</option>
                  {islandOptions.map((island) => <option key={island} value={island}>{island}</option>)}
                </PromoSelect>
                {islandOptions.length === 0 && <span>{e(`reviews.noZones`)}</span>}
              </label>}
              <label>
                <span>{e(`reviews.rating`)}</span>
                <Component_b
                  value={N.calificacion}
                  interactive={!0}
                  disabled={k}
                  onChange={(e) => B(`calificacion`, e)}
                />
              </label>
              <label>
                <span>{e(`reviews.opinion`)}</span>
                <textarea
                  value={N.opinion}
                  disabled={k}
                  onChange={(e) => B(`opinion`, e.target.value)}
                  placeholder={e(`reviews.opinionPlaceholder`)}
                  maxLength={600}
                  rows={5}
                />
              </label>
              {D && (
                <p className={`reviews-form-status`} role={`status`}>
                  <Icon_f className={`inline-icon`} aria-hidden={`true`} />
                  {D}
                </p>
              )}
              <button
                type={`submit`}
                className={`btn btn-primary`}
                disabled={k || contextBlocked}
              >
                {e(k ? `reviews.sending` : `reviews.send`)}
              </button>
            </form>
          </section>
          <section className={`reviews-list-section`}>
            <div className={`reviews-list-header`}>
              <div>
                <h2>{e(`reviews.approved`)}</h2>
                <span>
                  {e(`reviews.published`, {
                    count: R.length,
                  })}
                </span>
              </div>
              <div
                className={`reviews-list-filters`}
                aria-label={e(`reviews.filtersAria`)}
              >
                <button
                  type={`button`}
                  className={j === `todos` ? `active` : ``}
                  onClick={() => M(`todos`)}
                >
                  {e(`common.allFemale`)}
                </button>
                {y.map((t) => (
                  <button
                    key={t}
                    type={`button`}
                    className={j === t ? `active` : ``}
                    onClick={() => M(t)}
                  >
                    {e(`reviews.types.${t}`)}
                  </button>
                ))}
              </div>
            </div>
            {T ? (
              <div className={`eventos-empty`}>{e(`reviews.loading`)}</div>
            ) : C.length === 0 ? (
              <div className={`eventos-empty`}>{e(`reviews.empty`)}</div>
            ) : R.length === 0 ? (
              <div className={`eventos-empty`}>{e(`reviews.emptyFilter`)}</div>
            ) : (
              <div className={`reviews-grid`}>
                {R.map((t) => (
                  <article key={t.id} className={`review-card`}>
                    <div className={`review-card-top`}>
                      <Component_b value={t.calificacion || 0} />
                      <span>
                        {y.includes(t.tipoObjetivo)
                          ? e(`reviews.types.${t.tipoObjetivo}`)
                          : e(`reviews.fallback`)}
                      </span>
                    </div>
                    <h3>{t.objetivoNombre}</h3>
                    <p>{t.opinion}</p>
                    <div className={`review-card-footer`}>
                      <strong>{t.nombre}</strong>
                      <span>
                        <Icon_H
                          className={`inline-icon`}
                          aria-hidden={`true`}
                        />
                        {t.isla || `Santa Rosa`}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </main>
      </div>
      <Footer />
    </v.Fragment>
  );
}
export { Resenas as default };
