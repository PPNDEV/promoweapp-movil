import { usePreferences } from './context/PreferencesContext';

export type AppPalette = {
  background: string;
  card: string;
  soft: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  accentSurface: string;
  primary: string;
  danger: string;
  footer: string;
};

const light: AppPalette = {
  background: '#f8fafc', card: '#ffffff', soft: '#f1f5f9',
  text: '#0f172a', muted: '#475569', border: '#cbd5e1',
  accent: '#0e6478', accentSurface: '#e0f2fe', primary: '#0e7490', danger: '#b91c1c', footer: '#0f2a44',
};

const dark: AppPalette = {
  background: '#020617', card: '#0f172a', soft: '#1e293b',
  text: '#f8fafc', muted: '#cbd5e1', border: '#334155',
  accent: '#7dd3fc', accentSurface: '#132d41', primary: '#0e7490', danger: '#fca5a5', footer: '#0b1f33',
};

export function useAppPalette() {
  const { darkMode } = usePreferences();
  return darkMode ? dark : light;
}
