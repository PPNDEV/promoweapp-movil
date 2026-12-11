import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from '../context/PreferencesContext';
import { headerTitle } from '../navigation/headerState';

type Props = {
  title: string;
  settingsActive: boolean;
  onSettings?: () => void;
  onBack?: () => void;
};

const crestLabel = {
  es: 'Escudo de Santa Rosa',
  en: 'Santa Rosa municipal crest',
  pt: 'Brasão municipal de Santa Rosa',
};

export default function AppHeader({ title, settingsActive, onSettings, onBack }: Props) {
  const { darkMode, language } = usePreferences();
  const background = darkMode ? '#0f172a' : '#ffffff';
  const border = darkMode ? '#27364d' : '#dce6ec';
  const text = darkMode ? '#f8fafc' : '#0f172a';
  const accent = darkMode ? '#7dd3fc' : '#0e647a';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={[styles.safeArea, { backgroundColor: background, borderColor: border }]}>
      <View style={styles.row}>
        {!!onBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={headerTitle('Back', language)}
            onPress={onBack}
            style={({ pressed }) => [styles.button, { borderColor: border, opacity: pressed ? 0.65 : 1 }]}
          >
            <Ionicons name="arrow-back" color={text} size={22} />
          </Pressable>
        )}
        <View style={styles.identity}>
          <Image
            source={require('../../assets/promoweapp-crest.png')}
            style={styles.crest}
            resizeMode="contain"
            accessible
            accessibilityRole="image"
            accessibilityLabel={crestLabel[language]}
          />
          <View style={styles.titles}>
            <Text numberOfLines={1} style={[styles.brand, { color: accent }]}>Promoweapp</Text>
            <Text accessibilityRole="header" numberOfLines={2} style={[styles.module, { color: text }]}>{title}</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={headerTitle('Ajustes', language)}
          accessibilityState={{ selected: settingsActive, disabled: !onSettings }}
          disabled={!onSettings}
          onPress={onSettings}
          style={({ pressed }) => [styles.button, {
            backgroundColor: darkMode ? '#17273b' : '#edf7fa',
            borderColor: settingsActive ? accent : border,
            opacity: pressed ? 0.65 : 1,
          }]}
        >
          <Ionicons name={settingsActive ? 'settings' : 'settings-outline'} color={accent} size={23} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { borderBottomWidth: StyleSheet.hairlineWidth },
  row: { minHeight: 64, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  identity: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  crest: { width: 32, height: 39, flexShrink: 0 },
  titles: { flex: 1, minWidth: 0, gap: 2 },
  brand: { fontSize: 12, fontWeight: '700' },
  module: { fontSize: 21, fontWeight: '800' },
  button: { width: 44, height: 44, borderWidth: StyleSheet.hairlineWidth, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
