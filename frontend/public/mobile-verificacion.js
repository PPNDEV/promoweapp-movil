(() => {
  const params = new URLSearchParams(location.search);
  const sitekey = params.get('sitekey') || '';
  const provider = params.get('provider') || 'turnstile';
  const status = document.getElementById('status');
  const retry = document.getElementById('retry');
  let scriptPromise;
  function message(type, value) {
    if (window.ReactNativeWebView?.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type, ...(type === 'success' ? { token: value } : { error: value }) }));
    }
  }
  function failed() {
    status.textContent = 'No se pudo completar la comprobación. Revisa tu conexión y vuelve a intentar.';
    retry.hidden = false;
    retry.disabled = false;
    message('error', 'captcha-unavailable');
  }
  function passed(token) {
    if (typeof token !== 'string' || !token) return failed();
    status.textContent = 'Comprobación completada. Volviendo a la aplicación…';
    retry.hidden = true;
    message('success', token);
  }
  function loadProvider() {
    if (scriptPromise) return scriptPromise;
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = provider === 'recaptcha'
        ? `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(sitekey)}`
        : 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => { scriptPromise = null; script.remove(); reject(new Error('provider-unavailable')); };
      document.head.append(script);
    });
    return scriptPromise;
  }
  async function verify() {
    retry.hidden = true;
    status.textContent = 'Comprobando la seguridad de la solicitud…';
    if (!/^[A-Za-z0-9_-]{20,200}$/.test(sitekey) || !['recaptcha', 'turnstile'].includes(provider)
      || (provider === 'recaptcha' && params.get('action') !== 'survey_submit')) {
      status.textContent = 'La comprobación no está configurada. Vuelve a la aplicación y contacta con la administración.';
      return message('error', 'captcha-not-configured');
    }
    try {
      await loadProvider();
      if (provider === 'recaptcha') {
        await new Promise(resolve => window.grecaptcha.ready(resolve));
        passed(await window.grecaptcha.execute(sitekey, { action: 'survey_submit' }));
      } else {
        document.getElementById('captcha').replaceChildren();
        window.turnstile.render('#captcha', { sitekey, callback: passed, 'error-callback': failed, 'expired-callback': failed });
      }
    } catch { failed(); }
  }
  retry.addEventListener('click', verify);
  void verify();
})();
