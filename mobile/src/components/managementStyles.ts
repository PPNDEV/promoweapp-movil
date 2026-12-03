import { StyleSheet } from 'react-native';
import type { AppPalette } from '../theme';

export function createManagementStyles(theme: AppPalette) {
  return StyleSheet.create({
    screen: { flex: 1, backgroundColor: theme.background },
    content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 18, gap: 16 },
    card: { backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, borderRadius: 18, padding: 16, gap: 14 },
    iconBox: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: theme.accentSurface },
    heading: { color: theme.text, fontSize: 20, lineHeight: 25, fontWeight: '900' },
    muted: { color: theme.muted, fontSize: 14, lineHeight: 20 },
    row: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 10 },
    grow: { flex: 1, minWidth: 0 },
    label: { color: theme.text, fontSize: 14, fontWeight: '800' },
    input: { minHeight: 48, color: theme.text, backgroundColor: theme.soft, borderColor: theme.border, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
    multiline: { minHeight: 96, textAlignVertical: 'top' },
    center: { alignItems: 'center', paddingVertical: 24 },
    primary: { backgroundColor: theme.primary, borderColor: theme.primary },
    secondary: { backgroundColor: theme.accentSurface, borderColor: theme.border },
    button: {
      minHeight: 48, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8,
      paddingHorizontal: 12, paddingVertical: 10, borderRadius: 14, borderWidth: 1,
    },
    buttonText: { color: theme.accent, fontSize: 14, fontWeight: '900', flexShrink: 1, textAlign: 'center' },
    primaryText: { color: '#ffffff' },
    dangerText: { color: theme.danger },
    pressed: { opacity: 0.78 },
    disabled: { opacity: 0.62 },
  });
}
