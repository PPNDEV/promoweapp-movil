// Clave pública de la encuesta publicada. El servidor conserva su secreto por separado.
export const surveySiteKey = "6LduVz4uAAAAAKR6Etw-Utm1M78G6OCl1pcju73l";

let captchaReady;

function loadRecaptcha(siteKey) {
  if (!captchaReady) {
    captchaReady = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      const fail = () => {
        clearTimeout(timeout);
        script.remove();
        reject(new Error("captcha-failed"));
      };
      const timeout = setTimeout(fail, 15_000);
      script.async = true;
      script.src = "https://www.google.com/recaptcha/api.js?render=" + encodeURIComponent(siteKey);
      script.onerror = fail;
      script.onload = () => {
        if (!window.grecaptcha?.execute) {
          fail();
          return;
        }
        window.grecaptcha.ready(() => {
          clearTimeout(timeout);
          resolve(window.grecaptcha);
        });
      };
      document.head.append(script);
    }).catch((error) => {
      captchaReady = undefined;
      throw error;
    });
  }
  return captchaReady;
}

export async function getSurveyCaptchaToken(siteKey = surveySiteKey) {
  const captcha = await loadRecaptcha(siteKey);
  let timeout;
  try {
    return await Promise.race([
      captcha.execute(siteKey, { action: "survey_submit" }),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("captcha-failed")), 15_000);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
