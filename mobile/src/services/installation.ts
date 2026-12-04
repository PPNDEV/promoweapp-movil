import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';

const installationKey = '@promoweapp_installation_v1';
let pending: Promise<string> | undefined;

/** A random, installation-scoped pseudonym; never an identity or contact field. */
export function getInstallationId() {
  if (!pending) pending = (async () => {
    const current = await AsyncStorage.getItem(installationKey);
    if (current && /^[A-Za-z0-9_-]{16,128}$/.test(current)) return current;
    const id = randomUUID();
    await AsyncStorage.setItem(installationKey, id);
    return id;
  })().catch((error) => { pending = undefined; throw error; });
  return pending;
}
