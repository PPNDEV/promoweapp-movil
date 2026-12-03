import React, { type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppPalette } from '../theme';
import type { createManagementStyles } from './managementStyles';

type ManagementStyles = ReturnType<typeof createManagementStyles>;
type Icon = keyof typeof Ionicons.glyphMap;

export function ManagementPage({ styles, children }: PropsWithChildren<{ styles: ManagementStyles }>) {
  const { bottom } = useSafeAreaInsets();
  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: bottom + 32 }]}
      keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function ManagementButton({ styles, title, icon, variant = 'secondary', onPress, disabled, busy, style }: {
  styles: ManagementStyles; title: string; icon?: Icon; variant?: 'primary' | 'secondary' | 'danger';
  onPress: () => void; disabled?: boolean; busy?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const theme = useAppPalette();
  const color = variant === 'primary' ? '#ffffff' : theme.accent;
  const textStyle = variant === 'primary' ? styles.primaryText : variant === 'danger' ? styles.dangerText : null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress}
      style={({ pressed }) => [
        styles.button, variant === 'primary' ? styles.primary : styles.secondary,
        style, pressed && styles.pressed, (disabled || busy) && styles.disabled,
      ]}>
      {busy ? <ActivityIndicator color={color} /> : icon && <Ionicons name={icon} size={18} color={textStyle?.color || color} />}
      <Text style={[styles.buttonText, textStyle]}>{title}</Text>
    </Pressable>
  );
}

export function ManagementNotice({ styles, icon, text }: { styles: ManagementStyles; icon: Icon; text: string }) {
  const theme = useAppPalette();
  return (
    <View style={[styles.card, styles.center]}>
      <View style={styles.iconBox}><Ionicons name={icon} size={22} color={theme.accent} /></View>
      <Text accessibilityLiveRegion="polite" style={[styles.muted, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}
