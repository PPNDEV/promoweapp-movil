import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from './firebase';
import { callBackend } from './backend';
import { deliverDraft, pendingInOrder, recoverUploadedAttachment, type QueueDraft } from './editorialQueue';

export const listingNodes: Record<string, string> = {
  'Gastronomía': 'gastronomia', Hospedaje: 'hospedajes', Actividades: 'actividades',
  Transporte: 'cooperativas', Eventos: 'eventos', 'Flora y fauna': 'floraFauna',
};
export type DraftPost = QueueDraft;
export interface Submission {
  id: string; pendingId: string; submissionId: string; nodeKey: string; targetId: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado'; data: Record<string, unknown>; reason: string;
  baseRevision?: string | null; createdAt?: number; reviewedAt?: number;
}
const key = (uid: string) => `@promoweapp_editor_drafts_v2:${uid}`;
let lastWrite: Promise<unknown> = Promise.resolve();
const activeSyncs = new Map<string, Promise<number>>();
const editorImageLimit = 500 * 1024;
const publicImageLimit = 150 * 1024;

export async function getLocalDrafts(uid: string): Promise<DraftPost[]> {
  const data = await AsyncStorage.getItem(key(uid));
  if (!data) return [];
  const drafts = JSON.parse(data);
  if (!Array.isArray(drafts)) throw new Error('No se pudo leer la cola guardada.');
  return drafts;
}
function changeDrafts(uid: string, update: (drafts: DraftPost[]) => DraftPost[]) {
  const write = lastWrite.catch(() => undefined).then(async () => {
    await AsyncStorage.setItem(key(uid), JSON.stringify(update(await getLocalDrafts(uid))));
  });
  lastWrite = write;
  return write;
}
async function persistImage(uri: string, draftId: string, uid: string) {
  let source = new File(uri);
  if (!source.exists) throw new Error('La fotografía ya no está disponible. Selecciónala nuevamente.');
  if (!['.jpg', '.jpeg', '.png', '.webp'].includes(source.extension.toLowerCase())) {
    throw new Error('Selecciona una imagen JPEG, PNG o WebP.');
  }
  let identity = 0;
  for (const character of uri) identity = ((identity << 5) - identity + character.charCodeAt(0)) | 0;
  const cachedName = `listing-${uid}-${draftId}-${Math.abs(identity)}`;
  for (const extension of ['.jpg', '.jpeg', '.png', '.webp']) {
    const cached = new File(Paths.document, cachedName + extension);
    if (cached.exists && cached.size > 0 && cached.size < publicImageLimit) return cached.uri;
  }
  if (source.size >= publicImageLimit) {
    for (const width of [1600, 1200, 900, 640]) {
      const context = ImageManipulator.manipulate(uri);
      context.resize({ width });
      const rendered = await context.renderAsync();
      const result = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: 0.65 });
      source = new File(result.uri);
      if (source.size > 0 && source.size < publicImageLimit) break;
    }
  }
  if (source.size <= 0 || source.size >= publicImageLimit) throw new Error('No pudimos optimizar la fotografía a menos de 150 KB para publicarla. Elige otra imagen.');
  if (source.uri.startsWith(Paths.document.uri) && source.uri.includes(`listing-${uid}-${draftId}-`)) return source.uri;
  const target = new File(Paths.document, cachedName + source.extension.toLowerCase());
  if (!target.exists) source.copy(target);
  return target.uri;
}
export async function saveDraftLocal(draft: DraftPost, uid: string) {
  requireEditorSession(uid);
  if (draft.imageUri) draft = { ...draft, imageUri: await persistImage(draft.imageUri, draft.id, uid) };
  await changeDrafts(uid, (drafts) => [...drafts.filter(({ id }) => id !== draft.id), draft]);
}
function requireEditorSession(uid: string) {
  if (auth.currentUser?.uid !== uid) throw new Error('La sesión de editor cambió.');
}
async function publishDraft(draft: DraftPost, uid: string) {
  const nodeKey = listingNodes[draft.category];
  if (!nodeKey) throw new Error('Módulo de publicación inválido.');
  return deliverDraft(draft, uid, nodeKey, {
    assertSession: () => requireEditorSession(uid),
    upload: async () => {
      const imageRef = ref(storage, `cms/${uid}/${nodeKey}/${draft.id}/detail`);
      // Storage is create-only for editors. Recover an upload whose response
      // was lost before writing its URL into the local checkpoint.
      return recoverUploadedAttachment(() => getDownloadURL(imageRef), async () => {
        const image = new File(await persistImage(draft.imageUri!, draft.id, uid));
        if (image.size <= 0 || image.size >= editorImageLimit) throw new Error('La imagen debe pesar menos de 500 KB.');
        const fileTypes: Record<string, string> = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
        await uploadBytes(imageRef, await image.bytes(), { contentType: fileTypes[image.extension.toLowerCase()] });
        return getDownloadURL(imageRef);
      });
    },
    checkpointImage: (url) => changeDrafts(uid, (items) => items.map((item) => item.id === draft.id ? { ...item, uploadedImageUrl: url } : item)),
    invoke: (data) => callBackend('adminUpsertContent', data),
    confirm: async () => (await callBackend<{ receipt?: unknown }>('editorGetSubmission', { submissionId: draft.id })).receipt,
    acknowledge: async () => {
      let removed = false;
      await changeDrafts(uid, (items) => items.filter((item) => {
        if (item.id !== draft.id || item.updatedAt !== draft.updatedAt) return true;
        removed = true;
        return false;
      }));
      if (removed && draft.imageUri) {
        const image = new File(draft.imageUri);
        if (image.exists) { try { image.delete(); } catch { /* Recibo ya confirmado. */ } }
      }
    },
  });
}
export function syncAllDrafts(uid: string) {
  const active = activeSyncs.get(uid);
  if (active) return active;
  const sync = (async () => {
    let count = 0;
    for (const draft of pendingInOrder(await getLocalDrafts(uid))) {
      requireEditorSession(uid);
      try { await publishDraft(draft, uid); }
      catch (error) {
        const code = String((error as { code?: string })?.code || '').replace('functions/', '');
        if (['invalid-argument', 'aborted'].includes(code)) {
          await changeDrafts(uid, (items) => items.map((item) => item.id === draft.id
            ? { ...item, status: 'draft', failureCode: code } : item));
        }
        throw error;
      }
      count += 1;
    }
    return count;
  })().finally(() => activeSyncs.delete(uid));
  activeSyncs.set(uid, sync);
  return sync;
}
