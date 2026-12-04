export const MAX_SESSION_MS = 24 * 60 * 60 * 1000;
export function sessionRemainingMs(authTime, now = Date.now()) {
  const seconds = Number(authTime);
  if (!Number.isFinite(seconds) || seconds <= 0 || seconds * 1000 > now + 60000) return 0;
  return Math.max(0, Math.min(MAX_SESSION_MS, seconds * 1000 + MAX_SESSION_MS - now));
}
