// Recuperado de Generalidades-DkAzfO6w.js; ver RECOVERY.md.
import { r as e } from "../vendor/rolldown-runtime-QTnfLwEv.js";
import {
  m as loadReact,
  t as loadJsxRuntime,
} from "../vendor/react-vendor-Dn9scbJl.js";
import {
  B as Icon_B,
  D as Icon_D,
  I as Icon_I,
  U as Icon_U,
  ft as Icon_ft,
  m as Icon_m,
  st as Icon_st,
  v as Icon_v,
} from "../vendor/ui-vendor-C4Gx9-_f.js";
import { useContent, useLanguage } from "./App.jsx";
var p = e(loadReact(), 1),
  m = loadJsxRuntime(),
  h = {
    altitude: {
      icon: Icon_U,
    },
    population: {
      icon: Icon_ft,
    },
    province: {
      icon: Icon_B,
    },
    currency: {
      icon: Icon_v,
    },
    temperature: {
      icon: Icon_st,
    },
    timeZone: {
      icon: Icon_m,
    },
    language: {
      icon: Icon_I,
    },
    country: {
      icon: Icon_D,
    },
  };
function Generalidades() {
  let { t: e } = useLanguage(),
    { siteSettings: t } = useContent(),
    n = t?.place || {},
    r = Object.entries(h).flatMap(([t, r]) => {
      let i = n[t];
      if (i == null || i === ``) return [];
      let a = i && typeof i == `object` ? i : {},
        o = a.value ?? i;
      return o === ``
        ? []
        : [
            {
              ...r,
              label: a.label || e(`home.placeFields.${t}`),
              value: o,
            },
          ];
    });
  return r.length === 0 && !n.description ? null : (
    <section className={`generalidades-banner`}>
      <div className={`container`}>
        <div className={`section-header reveal`}>
          <h2 className={`section-title section-title-light`}>
            {e(`home.destinationInfoTitle`)}
          </h2>
          {n.description && (
            <p className={`section-subtitle section-subtitle-muted`}>
              {n.description}
            </p>
          )}
        </div>
        {r.length > 0 && (
          <div className={`generalidades-grid`}>
            {r.map((e) => (
              <div key={e.label} className={`general-card reveal`}>
                <div className={`general-icon`}>
                  {(0, p.createElement)(e.icon, {
                    "aria-hidden": !0,
                  })}
                </div>
                <div className={`general-value`}>{String(e.value)}</div>
                <div className={`general-label`}>{e.label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
export { Generalidades as default };
