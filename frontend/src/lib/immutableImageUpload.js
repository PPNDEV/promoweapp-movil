// A unique asset key represents one immutable upload intent. A lost response
// can be recovered by looking up that object; editors never overwrite it.
export async function immutableImageUpload(readUrl, upload) {
  try { return await readUrl(); }
  catch (error) { if (!["storage/object-not-found", "object-not-found"].includes(error?.code)) throw error; }
  await upload();
  return readUrl();
}
