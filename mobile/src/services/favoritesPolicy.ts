export const favoriteRetentionMs = 30 * 24 * 60 * 60 * 1000;
export const favoriteStorageLimit = 50 * 1024 * 1024;
type FavoriteIdentity = { id: string; type: string; savedAt: number };

function utf8Bytes(text: string) {
  let size = 0;
  for (const character of text) {
    const point = character.codePointAt(0)!;
    size += point < 0x80 ? 1 : point < 0x800 ? 2 : point < 0x10000 ? 3 : 4;
  }
  return size;
}
export function retainFavorites<T extends FavoriteIdentity>(items: T[], now = Date.now(), byteLimit = favoriteStorageLimit): T[] {
  const unique = new Map<string, T>();
  for (const item of items) {
    if (!item || typeof item.id !== 'string' || typeof item.type !== 'string' || !Number.isFinite(item.savedAt)
      || item.savedAt < now - favoriteRetentionMs || item.savedAt > now) continue;
    const key = `${item.type}:${item.id}`;
    if (!unique.has(key) || unique.get(key)!.savedAt < item.savedAt) unique.set(key, item);
  }
  const result: T[] = [];
  let bytes = 2;
  for (const item of [...unique.values()].sort((left, right) => right.savedAt - left.savedAt)) {
    const length = utf8Bytes(JSON.stringify(item)) + (result.length ? 1 : 0);
    if (bytes + length > byteLimit) continue;
    result.push(item); bytes += length;
  }
  return result;
}
