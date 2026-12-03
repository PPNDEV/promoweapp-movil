export const maximumSessionAgeMs = 24 * 60 * 60 * 1000;

export function sessionExpiresAt(authTime: unknown) {
  const seconds = Number(authTime);
  return Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 + maximumSessionAgeMs : 0;
}

export function profileRole(profile: { active?: boolean; role?: string } | undefined, emailVerified: boolean): 'administrador' | 'editor' | 'visualizador' {
  if (profile?.active !== true) return 'visualizador';
  if (profile.role === 'editor') return 'editor';
  if (profile.role === 'administrador' && emailVerified) return 'administrador';
  return 'visualizador';
}

export function requiresAdminEmailVerification(profile: { active?: boolean; role?: string } | undefined, emailVerified: boolean) {
  return profile?.active === true && profile.role === 'administrador' && !emailVerified;
}
