export function notificationDestination(data: unknown) {
  if (!data || typeof data !== 'object') return null;
  const value = (data as { path?: unknown; url?: unknown }).path || (data as { url?: unknown }).url;
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || value.length > 512 || /[\\\u0000-\u001f]/.test(value)) return null;
  try {
    const decoded = decodeURIComponent(value);
    if (decoded.startsWith('//') || /[\\\u0000-\u001f]/.test(decoded)) return null;
  } catch { return null; }
  return value;
}
