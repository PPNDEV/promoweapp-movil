type Point = { id: string; type?: string; latitude: number; longitude: number };
export function clusterMapItems<T extends Point>(items: T[], latitudeDelta: number, longitudeDelta: number) {
  const buckets = new Map<string, T[]>();
  const latitudeStep = Math.max(Math.abs(latitudeDelta) / 6, 0.000001);
  const longitudeStep = Math.max(Math.abs(longitudeDelta) / 6, 0.000001);
  for (const item of items) {
    const key = items.length > 10
      ? `${Math.floor(item.latitude / latitudeStep)}:${Math.floor(item.longitude / longitudeStep)}`
      : `${item.type || ''}:${item.id}`;
    const group = buckets.get(key) || [];
    group.push(item); buckets.set(key, group);
  }
  return [...buckets.entries()].map(([id, entries]) => ({ id, items: entries,
    latitude: entries.reduce((sum, item) => sum + item.latitude, 0) / entries.length,
    longitude: entries.reduce((sum, item) => sum + item.longitude, 0) / entries.length }));
}
