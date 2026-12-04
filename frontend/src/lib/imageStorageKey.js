function newAssetId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function hashKey(value) {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  return (hash >>> 0).toString(36);
}

// Use record identity instead of list position. Legacy entries without IDs get
// a new namespace per upload, preserving their published IDs and previous files.
export function imageStorageKey(draft, path, createAssetId = newAssetId) {
  const segments = [];
  let current = draft;
  for (const segment of path) {
    const child = current?.[segment];
    if (typeof segment === "number") {
      segments.push(child && typeof child === "object" && child.id
        ? `item-${child.id}` : `asset-${createAssetId()}`);
    } else {
      segments.push(String(segment));
    }
    current = child;
  }
  const identity = segments.join("-");
  const readable = identity.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 68);
  return `${readable || "image"}-${hashKey(identity)}`;
}
