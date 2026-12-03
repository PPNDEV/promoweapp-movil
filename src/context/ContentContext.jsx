import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { ContentContext } from "./content-context";
import { useLanguage } from "./useLanguage";
import {
  canReadOverRest,
  loadLiveDatabase,
  readNodeOverRest,
} from "../services/contentSource";
import { getApiUrl } from "../services/apiUrl";
import { callFirebaseFunction } from "../services/callable";
import {
  CONTENT_MODULE_KEYS,
  dedupeHeroSlides,
  normalizeContentNode,
  normalizeHeroSlides,
  normalizeSiteSettings,
} from "../utils/contentNormalizer";

const CONTACT_API_URL = getApiUrl(
  "/api/contact",
  "submitContactMessage",
  import.meta.env.VITE_CONTACT_API_URL,
);
const SURVEY_API_URL = getApiUrl(
  "/api/survey",
  "submitSurvey",
  import.meta.env.VITE_SURVEY_API_URL,
);

const EDITORIAL_NODES = [
  ...CONTENT_MODULE_KEYS,
  "actividadesEditorial",
  "heroSlides",
  "portada",
  "siteSettings",
];
const EDITORIAL_NODE_SET = new Set(EDITORIAL_NODES);
const MODULE_NODE_SET = new Set(CONTENT_MODULE_KEYS);

const ROUTE_NODES = {
  "/": EDITORIAL_NODES,
  "/explorar": EDITORIAL_NODES,
  "/actividades": ["actividades", "actividadesEditorial"],
  "/eventos": ["eventos"],
  "/hospedaje": ["hospedajes"],
  "/gastronomia": ["gastronomia"],
  "/transporte": ["cooperativas"],
  "/flora-fauna": ["floraFauna"],
  "/informacion": [
    "destinos",
    "comoLlegar",
    "paquetes",
    "gastronomia",
    "hospedajes",
    "floraFauna",
    "cooperativas",
  ],
  "/galeria": ["galeria"],
  "/resenas": ["actividades", "gastronomia", "hospedajes"],
  "/login": [],
  "/registro-editor": [],
};

function requiredNodesForPath(pathname) {
  if (pathname.startsWith("/admin")) return EDITORIAL_NODES;
  if (ROUTE_NODES[pathname]) return ROUTE_NODES[pathname];
  const parent = Object.keys(ROUTE_NODES).find(
    (route) => route !== "/" && pathname.startsWith(`${route}/`),
  );
  return parent ? ROUTE_NODES[parent] : EDITORIAL_NODES;
}

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (response.ok) return;
  let message = "request-failed";
  try {
    const data = await response.json();
    message = data?.error || message;
  } catch {
    // La respuesta puede no ser JSON; se conserva el mensaje genérico.
  }
  throw new Error(message);
}

export function ContentProvider({ children }) {
  const location = useLocation();
  const { language } = useLanguage();
  const [rawNodes, setRawNodes] = useState({});
  const [listingNodes, setListingNodes] = useState({});
  const [contentErrors, setContentErrors] = useState({});
  const [loadedKeys, setLoadedKeys] = useState(() => new Set());

  const requiredNodes = useMemo(
    () => [...new Set([...requiredNodesForPath(location.pathname), "siteSettings"])],
    [location.pathname],
  );
  // El panel necesita ver sus propios cambios al instante; el sitio público, no.
  // Ver services/contentSource.js.
  const needsLiveUpdates =
    location.pathname.startsWith("/admin") || !canReadOverRest;

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    let unsubscribes = [];

    const paths = requiredNodes.flatMap((nodeKey) => [
      { path: `content/${nodeKey}`, stateKey: nodeKey, kind: "raw" },
      ...(MODULE_NODE_SET.has(nodeKey)
        ? [{ path: `content/listings/${nodeKey}`, stateKey: nodeKey, kind: "listings" }]
        : []),
    ]);

    /**
     * Aplica varios nodos en un solo render. Hacerlo de uno en uno costaba un
     * render completo por nodo, y cada render renormaliza los once módulos: las
     * 26 lecturas de la portada sumaban cientos de ms de bloqueo.
     */
    const applyBatch = (updates, failures) => {
      const patchFor = (kind) =>
        Object.fromEntries(
          updates
            .filter((entry) => entry.kind === kind)
            .map((entry) => [entry.stateKey, entry.value]),
        );
      const rawPatch = patchFor("raw");
      const listingsPatch = patchFor("listings");

      if (Object.keys(rawPatch).length) {
        setRawNodes((previous) => ({ ...previous, ...rawPatch }));
      }
      if (Object.keys(listingsPatch).length) {
        setListingNodes((previous) => ({ ...previous, ...listingsPatch }));
      }

      // Marcar como resueltas también las fallidas evita que `loading` se
      // quede colgado esperando un nodo que nunca va a llegar.
      const resolved = [...updates, ...failures].map((entry) => entry.path);
      setLoadedKeys((previous) => {
        const missing = resolved.filter((path) => !previous.has(path));
        if (!missing.length) return previous;
        const next = new Set(previous);
        missing.forEach((path) => next.add(path));
        return next;
      });

      setContentErrors((previous) => {
        let changed = false;
        const next = { ...previous };
        updates.forEach(({ path }) => {
          if (next[path]) {
            delete next[path];
            changed = true;
          }
        });
        failures.forEach(({ path, message }) => {
          if (next[path] !== message) {
            next[path] = message;
            changed = true;
          }
        });
        return changed ? next : previous;
      });
    };

    const subscribeLive = async () => {
      const { rtdb, onValue, ref } = await loadLiveDatabase();
      if (cancelled) return;
      unsubscribes = paths.map((entry) =>
        onValue(
          ref(rtdb, entry.path),
          (snapshot) => applyBatch([{ ...entry, value: snapshot.val() }], []),
          (error) => {
            console.warn(`RTDB listener error for ${entry.path}:`, error);
            applyBatch([], [
              {
                path: entry.path,
                message: error?.message || "No se pudo cargar el contenido.",
              },
            ]);
          },
        ),
      );
    };

    /**
     * A partir de este umbral compensa traerse el árbol entero de una vez.
     * El REST de Realtime Database habla **HTTP/1.1**, así que las 26 rutas de
     * la portada se repartían en 5 conexiones y cada una pagaba su TCP+TLS
     * (~400 ms cada una, medido con CDP). Los bytes son los mismos —`content`
     * completo pesa lo que la suma de sus nodos—, pero en una sola conexión y
     * sin las tandas de 6 que impone HTTP/1.1.
     */
    const BULK_THRESHOLD = 8;

    const valueFromBulk = (content, entry) =>
      entry.kind === "listings"
        ? (content?.listings?.[entry.stateKey] ?? null)
        : (content?.[entry.stateKey] ?? null);

    const hydrateInBulk = async () => {
      const content = await readNodeOverRest("content", controller.signal);
      if (cancelled) return;
      applyBatch(
        paths.map((entry) => ({ ...entry, value: valueFromBulk(content, entry) })),
        [],
      );
    };

    const hydrateByNode = async () => {
      const results = await Promise.allSettled(
        paths.map((entry) => readNodeOverRest(entry.path, controller.signal)),
      );
      if (cancelled) return;

      const updates = [];
      const failures = [];
      results.forEach((result, index) => {
        const entry = paths[index];
        if (result.status === "fulfilled") {
          updates.push({ ...entry, value: result.value });
          return;
        }
        if (result.reason?.name === "AbortError") return;
        console.warn(`RTDB REST error for ${entry.path}:`, result.reason);
        failures.push({
          path: entry.path,
          message: result.reason?.message || "No se pudo cargar el contenido.",
        });
      });

      if (updates.length || failures.length) applyBatch(updates, failures);
    };

    const hydrateOverRest = async () => {
      if (paths.length < BULK_THRESHOLD) return hydrateByNode();
      try {
        return await hydrateInBulk();
      } catch (error) {
        if (cancelled || error?.name === "AbortError") return undefined;
        // Si la lectura completa falla, se reintenta nodo a nodo antes de
        // dar la página por vacía.
        console.warn("RTDB REST bulk error, reintentando por nodo:", error);
        return hydrateByNode();
      }
    };

    if (needsLiveUpdates) void subscribeLive();
    else void hydrateOverRest();

    return () => {
      cancelled = true;
      controller.abort();
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [needsLiveUpdates, requiredNodes]);

  const loading = useMemo(
    () =>
      requiredNodes.some((nodeKey) => {
        if (!loadedKeys.has(`content/${nodeKey}`)) return true;
        return (
          MODULE_NODE_SET.has(nodeKey) &&
          !loadedKeys.has(`content/listings/${nodeKey}`)
        );
      }),
    [loadedKeys, requiredNodes],
  );

  const normalizedModules = useMemo(
    () =>
      Object.fromEntries(
        CONTENT_MODULE_KEYS.map((nodeKey) => [
          nodeKey,
          normalizeContentNode(
            rawNodes[nodeKey],
            nodeKey,
            listingNodes[nodeKey],
            language,
          ),
        ]),
      ),
    [language, listingNodes, rawNodes],
  );

  const heroSlides = useMemo(
    () =>
      dedupeHeroSlides([
        ...normalizeHeroSlides(rawNodes.heroSlides, language),
        ...normalizeHeroSlides(rawNodes.portada, language),
      ]).sort((left, right) => Number(left.order) - Number(right.order)),
    [language, rawNodes.heroSlides, rawNodes.portada],
  );
  const siteSettings = useMemo(
    () => normalizeSiteSettings(rawNodes.siteSettings, language),
    [language, rawNodes.siteSettings],
  );
  const allContent = useMemo(
    () => CONTENT_MODULE_KEYS.flatMap((key) => normalizedModules[key] || []),
    [normalizedModules],
  );

  const upsertToRTDB = useCallback(async (nodeKey, item, kind = "collection") => {
    if (!EDITORIAL_NODE_SET.has(nodeKey) || nodeKey === "siteSettings") {
      throw new Error("Nodo de contenido no permitido.");
    }
    const itemData = { ...item };
    const id = itemData.id;
    delete itemData.id;
    await callFirebaseFunction("adminUpsertContent", {
      kind,
      nodeKey,
      id,
      itemData,
    });
  }, []);

  const deleteFromRTDB = useCallback(async (nodeKey, id, kind = "collection") => {
    if (!id || !EDITORIAL_NODE_SET.has(nodeKey)) return;
    await callFirebaseFunction("adminDeleteContent", { kind, nodeKey, id });
  }, []);

  const upsertSection = useCallback(async (nodeKey, data) => {
    await callFirebaseFunction("adminUpsertSection", { nodeKey, data });
  }, []);

  const upsertFor = useCallback(
    (nodeKey) => (item) => upsertToRTDB(nodeKey, item, "collection"),
    [upsertToRTDB],
  );
  const deleteFor = useCallback(
    (nodeKey) => (id) => deleteFromRTDB(nodeKey, id, "collection"),
    [deleteFromRTDB],
  );

  const upsertHeroSlide = useMemo(() => upsertFor("heroSlides"), [upsertFor]);
  const deleteHeroSlide = useMemo(() => deleteFor("heroSlides"), [deleteFor]);
  const moveHeroSlide = useCallback(
    async (id, direction) => {
      const currentIndex = heroSlides.findIndex((slide) => slide.id === id);
      const targetIndex = currentIndex + direction;
      if (currentIndex < 0 || targetIndex < 0 || targetIndex >= heroSlides.length) {
        return;
      }
      const reordered = [...heroSlides];
      [reordered[currentIndex], reordered[targetIndex]] = [
        reordered[targetIndex],
        reordered[currentIndex],
      ];
      await Promise.all(
        reordered.map((slide, order) => upsertHeroSlide({ ...slide, order })),
      );
    },
    [heroSlides, upsertHeroSlide],
  );

  const enviarMensajeContacto = useCallback(
    (mensaje) =>
      postJson(CONTACT_API_URL, {
        nombre: mensaje.remitente || "",
        correo: mensaje.correo || "",
        mensaje: mensaje.consulta_sugerencia || "",
        captchaToken: mensaje.captchaToken || "",
      }),
    [],
  );
  const enviarEncuesta = useCallback(
    (encuesta) =>
      postJson(SURVEY_API_URL, {
        puntuacion: Number(encuesta.puntuacion) || 0,
        comentarios: encuesta.comentarios || "",
      }),
    [],
  );

  const value = useMemo(
    () => ({
      ...normalizedModules,
      heroSlides,
      siteSettings,
      allContent,
      sections: rawNodes,
      listings: listingNodes,
      contentErrors,
      loading,
      upsertSection,
      upsertActividad: upsertFor("actividades"),
      deleteActividad: deleteFor("actividades"),
      upsertActividadesEditorial: upsertFor("actividadesEditorial"),
      upsertGastronomia: upsertFor("gastronomia"),
      deleteGastronomia: deleteFor("gastronomia"),
      upsertHospedaje: upsertFor("hospedajes"),
      deleteHospedaje: deleteFor("hospedajes"),
      upsertEvento: upsertFor("eventos"),
      deleteEvento: deleteFor("eventos"),
      upsertFloraFauna: upsertFor("floraFauna"),
      deleteFloraFauna: deleteFor("floraFauna"),
      upsertGaleria: upsertFor("galeria"),
      deleteGaleria: deleteFor("galeria"),
      upsertHeroSlide,
      deleteHeroSlide,
      moveHeroSlide,
      upsertCooperativa: upsertFor("cooperativas"),
      deleteCooperativa: deleteFor("cooperativas"),
      enviarMensajeContacto,
      enviarEncuesta,
    }),
    [
      allContent,
      contentErrors,
      deleteFor,
      deleteHeroSlide,
      enviarEncuesta,
      enviarMensajeContacto,
      heroSlides,
      listingNodes,
      loading,
      moveHeroSlide,
      normalizedModules,
      rawNodes,
      siteSettings,
      upsertFor,
      upsertHeroSlide,
      upsertSection,
    ],
  );

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}
