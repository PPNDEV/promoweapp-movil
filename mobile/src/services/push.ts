import React from 'react';
import { isRunningInExpoGo } from 'expo';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePreferences } from '../context/PreferencesContext';
import { callBackend } from './backend';
import { getInstallationId } from './installation';
import { securePersistence } from './securePersistence';
import { useAuth } from '../context/AuthContext';
import { notificationDestination } from './notificationDestination';

const savedTokenKey = '@promoweapp_expo_push_token';
const savedReceiptKey = 'promoweapp.push.management.v1';
const retiredReceiptsKey = 'promoweapp.push.retired.v1';
type PushReceipt = { subscriptionId: string; manageToken: string };
type UnsubscribeProof = PushReceipt | { token: string };
async function clearRetiredReceipts() {
  const stored = await securePersistence.getItem(retiredReceiptsKey);
  const receipts: UnsubscribeProof[] = stored ? JSON.parse(stored) : [];
  const failed: UnsubscribeProof[] = [];
  for (const proof of receipts) {
    try { await callBackend('unregisterPushToken', proof); } catch { failed.push(proof); }
  }
  await securePersistence.setItem(retiredReceiptsKey, JSON.stringify(failed));
  if (failed.length) throw new Error('No se completó la baja de todos los dispositivos. Vuelve a intentar.');
}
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
  const previousReceipt = await securePersistence.getItem(savedReceiptKey).then((value) => value ? JSON.parse(value) as PushReceipt : null);
  const receipt = await callBackend<PushReceipt>('registerPushToken', {
    provider: 'expo', token, platform: Platform.OS, locale, consent: true, installationId: await getInstallationId(),
  });
  const oldToken = await AsyncStorage.getItem(savedTokenKey);
  if (oldToken && oldToken !== token) {
    const retired: UnsubscribeProof[] = JSON.parse(await securePersistence.getItem(retiredReceiptsKey) || '[]');
    await securePersistence.setItem(retiredReceiptsKey, JSON.stringify([...retired, previousReceipt || { token: oldToken }]));
  }
  await AsyncStorage.setItem(savedTokenKey, token);
  await securePersistence.setItem(savedReceiptKey, JSON.stringify(receipt));
  await clearRetiredReceipts().catch(() => undefined);
}

export async function unsubscribeFromPush() {
  const token = await AsyncStorage.getItem(savedTokenKey);
  const receipt = await securePersistence.getItem(savedReceiptKey).then((value) => value ? JSON.parse(value) as PushReceipt : null);
  if (receipt || token) await callBackend('unregisterPushToken', receipt || { token });
  await clearRetiredReceipts();
  await AsyncStorage.removeItem(savedTokenKey);
  await securePersistence.removeItem(savedReceiptKey);
}

export function PushSubscription() {
  const { notificationsEnabled, language } = usePreferences();
  const { user } = useAuth();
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
  }, [language, notificationsEnabled, user?.uid, user?.role]);
  return null;
}

export function usePushDestinations(onPath: (path: string) => void) {
  React.useEffect(() => {
    if (!pushConfigured) return;
    let active = true;
    let remove = () => {};
    void import('expo-notifications').then((notifications) => {
      if (!active) return;
      const open = (response: ReturnType<typeof notifications.getLastNotificationResponse>) => {
        const path = notificationDestination(response?.notification.request.content.data);
        if (path) { onPath(path); notifications.clearLastNotificationResponse(); }
      };
      open(notifications.getLastNotificationResponse());
      const listener = notifications.addNotificationResponseReceivedListener(open);
      remove = () => listener.remove();
    });
    return () => { active = false; remove(); };
  }, [onPath]);
}
