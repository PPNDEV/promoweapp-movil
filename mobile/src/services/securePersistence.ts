import * as SecureStore from 'expo-secure-store';

const chunkSize = 1500;

export const securePersistence = {
  async getItem(key: string) {
    const base = key.replace(/[^a-zA-Z0-9._-]/g, '_');
    const metadata = await SecureStore.getItemAsync(base);
    if (!metadata) return null;
    const [version, count] = metadata.split(':');
    const parts = await Promise.all(
      Array.from({ length: Number(count) }, (_, index) =>
        SecureStore.getItemAsync(`${base}.${version}.${index}`)),
    );
    return parts.includes(null) ? null : parts.join('');
  },
  async setItem(key: string, value: string) {
    const base = key.replace(/[^a-zA-Z0-9._-]/g, '_');
    const previous = await SecureStore.getItemAsync(base);
    const version = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const count = Math.ceil(value.length / chunkSize);
    await Promise.all(Array.from({ length: count }, (_, index) =>
      SecureStore.setItemAsync(`${base}.${version}.${index}`,
        value.slice(index * chunkSize, (index + 1) * chunkSize))));
    await SecureStore.setItemAsync(base, `${version}:${count}`);
    await clearChunks(base, previous);
  },
  async removeItem(key: string) {
    const base = key.replace(/[^a-zA-Z0-9._-]/g, '_');
    const previous = await SecureStore.getItemAsync(base);
    await SecureStore.deleteItemAsync(base);
    await clearChunks(base, previous);
  },
};

async function clearChunks(base: string, metadata: string | null) {
  if (!metadata) return;
  const [version, count] = metadata.split(':');
  await Promise.allSettled(Array.from({ length: Number(count) }, (_, index) =>
    SecureStore.deleteItemAsync(`${base}.${version}.${index}`)));
}
