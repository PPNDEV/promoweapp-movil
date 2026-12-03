const failure = (message, code) => Object.assign(new Error(message), { code });
export async function browserPosition(browser = globalThis.navigator) {
  if (!browser?.geolocation) throw failure("Este navegador no dispone de geolocalización. Puedes explorar el mapa y buscar un lugar por su nombre.", "unsupported");
  let permission;
  try { permission = await browser.permissions?.query({ name: "geolocation" }); } catch { /* The Permissions API is optional. */ }
  if (permission?.state === "denied") throw failure("La ubicación está bloqueada. Activa el permiso de ubicación para este sitio en tu navegador y vuelve a intentarlo.", "denied");
  return new Promise((resolve, reject) => browser.geolocation.getCurrentPosition(position => {
    const { latitude, longitude, accuracy } = position.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) { reject(failure("El navegador devolvió una ubicación no válida. Vuelve a intentarlo.", "invalid")); return; }
    resolve({ lat: latitude, lng: longitude, accuracy: Number.isFinite(accuracy) ? accuracy : null });
  }, error => reject(failure({ 1: "No concediste el permiso de ubicación. Puedes activarlo desde la configuración del sitio y volver a intentar.", 2: "No se pudo determinar tu ubicación. Comprueba el GPS o la conexión y vuelve a intentar.", 3: "Se agotó el tiempo para obtener tu ubicación. Pulsa Mi ubicación para reintentar." }[error.code] || "No se pudo obtener la ubicación. Vuelve a intentarlo.", { 1: "denied", 2: "unavailable", 3: "timeout" }[error.code] || "unavailable")), { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }));
}
