import React from 'react';
import { isRunningInExpoGo } from 'expo';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePreferences } from '../context/PreferencesContext';
import { callBackend } from './backend';

const savedTokenKey = '@promoweapp_expo_push_token';
const inExpoGo = isRunningInExpoGo();
const projectId = Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
export const pushConfigured = !inExpoGo && Boolean(projectId) && (Platform.OS === 'ios' ||
  (Platform.OS === 'android' && Constants.expoConfig?.extra?.androidPushConfigured));

if (pushConfigured) {
  void import('expo-notifications').then((notifications) => {
    notifications.setNotificationHandler({ handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }) });
  }).catch(() => undefined);
}

export async function subscribeToPush(locale: string) {
  if (inExpoGo) throw new Error('Las notificaciones remotas se prueban en una compilación de Promoweapp.');
  if (!pushConfigured) throw new Error('Este APK todavía no tiene configuración de notificaciones.');
  const Notifications = await import('expo-notifications');
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Alertas turísticas', importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  let permissions = await Notifications.getPermissionsAsync();
  if (!permissions.granted) permissions = await Notifications.requestPermissionsAsync();
  if (!permissions.granted) throw new Error('Activa el permiso de notificaciones en los ajustes del dispositivo.');
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await callBackend('registerPushToken', { token, platform: Platform.OS, locale });
  const oldToken = await AsyncStorage.getItem(savedTokenKey);
  await AsyncStorage.setItem(savedTokenKey, token);
  if (oldToken && oldToken !== token) await callBackend('unregisterPushToken', { token: oldToken }).catch(() => undefined);
}

export async function unsubscribeFromPush() {
  const token = await AsyncStorage.getItem(savedTokenKey);
  if (token) await callBackend('unregisterPushToken', { token });
  await AsyncStorage.removeItem(savedTokenKey);
}

export function PushSubscription() {
  const { notificationsEnabled, language } = usePreferences();
  React.useEffect(() => {
    if (!pushConfigured || !notificationsEnabled) return;
    const refresh = () => void import('expo-notifications')
      .then((notifications) => notifications.getPermissionsAsync())
      .then(({ granted }) => granted ? subscribeToPush(language) : unsubscribeFromPush())
      .catch(() => undefined);
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      refresh();
    });
    return () => subscription.remove();
  }, [language, notificationsEnabled]);
  return null;
}
