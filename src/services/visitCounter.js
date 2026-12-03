import { getApiUrl } from "./apiUrl";

const SESSION_ID_KEY = "visit-santa-rosa-session-id";
const SESSION_SEEN_KEY = "visit-santa-rosa-session-seen-routes";
const SESSION_COUNTED_KEY = "visit-santa-rosa-session-counted";
const SESSION_LAST_SENT_KEY = "visit-santa-rosa-session-last-sent";
const BOT_UA_PATTERN =
  /bot|crawler|spider|headless|preview|lighthouse|google-structured-data-testing-tool|bingpreview|facebookexternalhit|slurp|duckduckbot|yandex|baiduspider/i;
const MIN_SECONDS_BETWEEN_ROUTE_COUNTS = 4;
const ANALYTICS_CONSENT_KEY = "visit-santa-rosa-analytics-consent";

const VISITS_API_URL = getApiUrl(
  "/api/visits", "countVisit", import.meta.env.VITE_VISITS_API_URL,
);

function ensureLeadingSlash(pathname) {
  if (!pathname || pathname === "/") {
    return "/";
  }

  return pathname.startsWith("/") ? pathname : `/${pathname}`;
}

function normalizeRouteKey(pathname) {
  const normalizedPath =
    ensureLeadingSlash(pathname).toLowerCase().replace(/\/$/, "") || "/";

  if (normalizedPath === "/") {
    return "home";
  }

  return (
    normalizedPath
      .slice(1)
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "home"
  );
}

function readSeenRoutes() {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const rawValue = window.sessionStorage.getItem(SESSION_SEEN_KEY);
    if (!rawValue) {
      return {};
    }

    const parsedValue = JSON.parse(rawValue);
    return parsedValue && typeof parsedValue === "object" ? parsedValue : {};
  } catch {
    return {};
  }
}

function readLastSentRoutes() {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const rawValue = window.sessionStorage.getItem(SESSION_LAST_SENT_KEY);
    if (!rawValue) {
      return {};
    }

    const parsedValue = JSON.parse(rawValue);
    return parsedValue && typeof parsedValue === "object" ? parsedValue : {};
  } catch {
    return {};
  }
}

function writeLastSentRoutes(lastSentRoutes) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(
      SESSION_LAST_SENT_KEY,
      JSON.stringify(lastSentRoutes),
    );
  } catch {
    // Si falla sessionStorage, simplemente no persiste estado local.
  }
}

function writeSeenRoutes(seenRoutes) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.sessionStorage.setItem(SESSION_SEEN_KEY, JSON.stringify(seenRoutes));
  } catch {
    // Si falla sessionStorage, simplemente no persiste estado local.
  }
}

function getSessionId() {
  if (typeof window === "undefined") {
    return "server";
  }

  const existing = window.sessionStorage.getItem(SESSION_ID_KEY);
  if (existing) {
    return existing;
  }

  const nextSessionId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  window.sessionStorage.setItem(SESSION_ID_KEY, nextSessionId);
  return nextSessionId;
}

function hasCountedSession() {
  if (typeof window === "undefined") {
    return true;
  }

  return window.sessionStorage.getItem(SESSION_COUNTED_KEY) === "1";
}

function markSessionCounted() {
  if (typeof window === "undefined") {
    return;
  }

  window.sessionStorage.setItem(SESSION_COUNTED_KEY, "1");
}

function isLikelyBotUserAgent(userAgent = "") {
  return BOT_UA_PATTERN.test(userAgent);
}

function shouldSkipVisitTracking(pathname) {
  if (typeof window === "undefined") {
    return true;
  }

  if (!pathname || !pathname.startsWith("/")) {
    return true;
  }

  if (
    typeof document !== "undefined" &&
    document.visibilityState === "hidden"
  ) {
    return true;
  }

  if (typeof navigator !== "undefined") {
    if (navigator.webdriver) {
      return true;
    }

    if (isLikelyBotUserAgent(navigator.userAgent || "")) {
      return true;
    }
  }

  return false;
}

function markRouteSent(routeKey) {
  const lastSent = readLastSentRoutes();
  lastSent[routeKey] = Date.now();
  writeLastSentRoutes(lastSent);
}

function shouldThrottleRoute(routeKey) {
  const lastSent = readLastSentRoutes();
  const lastSentAt = Number(lastSent[routeKey] || 0);
  const elapsedMs = Date.now() - lastSentAt;

  return elapsedMs >= 0 && elapsedMs < MIN_SECONDS_BETWEEN_ROUTE_COUNTS * 1000;
}

async function sendVisitToBackend(pathname, routeKey) {
  const seenRoutes = readSeenRoutes();
  const isFirstRouteInSession = !seenRoutes[routeKey];
  const isFirstSessionVisit = !hasCountedSession();

  const response = await fetch(VISITS_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      path: pathname,
      sessionId: getSessionId(),
    }),
  });

  if (!response.ok) {
    throw new Error(`Visit endpoint failed: ${response.status}`);
  }

  if (isFirstSessionVisit) {
    markSessionCounted();
  }

  if (isFirstRouteInSession) {
    seenRoutes[routeKey] = true;
    writeSeenRoutes(seenRoutes);
  }
}

export async function recordVisit(pathname) {
  if (typeof window !== "undefined" && window.localStorage.getItem(ANALYTICS_CONSENT_KEY) !== "accepted") return;
  if (shouldSkipVisitTracking(pathname)) {
    return;
  }

  const normalizedPath = ensureLeadingSlash(pathname).replace(/\/$/, "") || "/";
  const routeKey = normalizeRouteKey(normalizedPath);
  if (shouldThrottleRoute(routeKey)) {
    return;
  }

  try {
    await sendVisitToBackend(normalizedPath, routeKey);
    markRouteSent(routeKey);
  } catch { /* La analítica nunca debe bloquear la navegación. */ }
}

function normalizeMetrics(rawData) {
  const routesMap =
    rawData?.routes && typeof rawData.routes === "object" ? rawData.routes : {};

  const routes = Object.entries(routesMap)
    .map(([key, value]) => ({
      key,
      path: value?.path || `/${key}`,
      views: Number(value?.views || 0),
      sessions: Number(value?.sessions || 0),
    }))
    .sort((a, b) => b.views - a.views);

  return {
    totalPageViews: Number(rawData?.totalPageViews || 0),
    totalSessions: Number(rawData?.totalSessions || 0),
    routes,
  };
}

export function subscribeVisitMetrics(onChange, onError) {
  let active = true;
  let intervalId;

  const loadMetrics = () => {
    void fetch(VISITS_API_URL, { headers: { Accept: "application/json" } })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Metrics endpoint failed: ${response.status}`);
        const data = await response.json();
        if (!active) {
          return;
        }
        onChange(normalizeMetrics(data));
      })
      .catch((error) => {
        if (!active) {
          return;
        }

        if (typeof onError === "function") {
          onError(error);
        }
      });
  };

  loadMetrics();

  if (typeof window !== "undefined") {
    intervalId = window.setInterval(loadMetrics, 30000);
  }

  return () => {
    active = false;
    if (intervalId) {
      window.clearInterval(intervalId);
    }
  };
}
