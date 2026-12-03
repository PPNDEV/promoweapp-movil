// RTDB can return keyed objects for collections, including empty legacy lists.
// Normalize only the local CMS draft so adding an item never spreads an object.
export function normalizeAdminDraft(value, fields = []) {
  const draft = value && typeof value === "object" && !Array.isArray(value)
    ? structuredClone(value) : {};
  for (const field of fields) {
    const current = draft[field.name];
    if (field.type === "list") {
      const itemFields = field.item || [];
      const isRecord = current && typeof current === "object"
        && itemFields.some((item) => Object.hasOwn(current, item.name));
      const entries = Array.isArray(current) ? current.map((item) => [null, item])
        : isRecord ? [[null, current]]
        : current && typeof current === "object" ? Object.entries(current) : [];
      draft[field.name] = entries.filter(([, item]) => item != null).map(([key, item]) => {
        const record = item && typeof item === "object" && !Array.isArray(item)
          ? item : { [itemFields.find((item) => item.name !== "id" && item.type === "text")?.name || "descripcion"]: String(item) };
        const normalized = normalizeAdminDraft(record, itemFields);
        if (key != null && !normalized.id) normalized.id = key;
        return normalized;
      });
    } else if (field.type === "object") {
      draft[field.name] = normalizeAdminDraft(current, field.fields);
    } else if (field.type === "gallery") {
      draft[field.name] = Array.isArray(current) ? current
        : current && typeof current === "object" ? Object.values(current) : [];
    }
  }
  return draft;
}
