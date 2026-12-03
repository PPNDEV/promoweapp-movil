const PROVIDERS = {
  turnstile: "https://challenges.cloudflare.com/turnstile/v0/siteverify",
  hcaptcha: "https://hcaptcha.com/siteverify",
  recaptchav3: "https://www.google.com/recaptcha/api/siteverify",
};

function normalizeProvider(rawProvider) {
  const provider = String(rawProvider || "").trim().toLowerCase();
  if (["turnstile", "hcaptcha", "recaptchav3", "emulator"].includes(provider)) return provider;
  return null;
}

async function verifyCaptcha({ token, secret, provider = "turnstile", remoteip, logger,
  expectedAction, allowedHostnames, minimumScore = 0.5, fetchFn = fetch }) {
  if (!secret) {
    return { ok: false, error: "missing-secret" };
  }

  const normalizedProvider = normalizeProvider(provider);
  if (normalizedProvider === "emulator") {
    const isDemo = process.env.FUNCTIONS_EMULATOR === "true"
      && (process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT) === "demo-promoweapp";
    return { ok: isDemo && token === "emulator-only-pass", error: "emulator-challenge-failed", provider: "emulator" };
  }
  const endpoint = PROVIDERS[normalizedProvider];
  if (!endpoint) {
    return { ok: false, error: "invalid-provider" };
  }

  const params = new URLSearchParams();
  params.set("secret", secret);
  params.set("response", token || "");
  if (remoteip) {
    params.set("remoteip", remoteip);
  }

  try {
    const response = await fetchFn(endpoint, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
      signal: AbortSignal.timeout(10000),
    });

    const data = await response.json();
    if (response.ok && data?.success === true) {
      if (normalizedProvider === "recaptchav3") {
        if (Array.isArray(data["error-codes"]) && data["error-codes"].length > 0) {
          return { ok: false, error: "verification-failed" };
        }
        const score = Number(data.score);
        if (!expectedAction || data.action !== expectedAction || !Number.isFinite(score)
          || score < Math.max(0.5, Number(minimumScore) || 0.5)
          || !Array.isArray(allowedHostnames) || !allowedHostnames.includes(data.hostname)) {
          return { ok: false, error: "score-action-or-hostname-mismatch" };
        }
      }
      return { ok: true, provider: normalizedProvider };
    }

    return { ok: false, error: "verification-failed" };
  } catch (error) {
    logger?.warn("captcha verification failed", { code: "captcha-provider-unavailable" });
    return { ok: false, error: "verification-error" };
  }
}

module.exports = {
  normalizeProvider,
  verifyCaptcha,
};
