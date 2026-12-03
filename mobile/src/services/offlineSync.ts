import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from './firebase';
import { callBackend } from './backend';

export const listingNodes: Record<string, string> = {
  'Gastronomía': 'gastronomia', Hospedaje: 'hospedajes', Actividades: 'actividades',
  Transporte: 'cooperativas', Eventos: 'eventos',
};

export interface DraftPost {
  id: string;
  targetId?: string;
  category: string;
  imageUri: string | null;
  status: 'draft' | 'pending';
  createdAt: number;
  payload: Record<string, unknown>;
}

export interface Submission {
  id: string;
  nodeKey: string;
  targetId: string;
  estado: 'pendiente' | 'aprobado' | 'rechazado';
  data: Record<string, unknown>;
  reason: string;
}

const key = (uid: string) => `@promoweapp_editor_drafts_v2:${uid}`;
let lastWrite: Promise<unknown> = Promise.resolve();
const activeSyncs = new Map<string, Promise<number>>();

export async function getLocalDrafts(uid: string): Promise<DraftPost[]> {
  const data = await AsyncStorage.getItem(key(uid));
  return data ? JSON.parse(data) : [];
}

function changeDrafts(uid: string, update: (drafts: DraftPost[]) => DraftPost[]) {
  const write = lastWrite.catch(() => undefined).then(async () => {
    await AsyncStorage.setItem(key(uid), JSON.stringify(update(await getLocalDrafts(uid))));
  });
  lastWrite = write;
  return write;
}

export async function saveDraftLocal(draft: DraftPost, uid: string) {
  if (draft.imageUri) {
    const source = new File(draft.imageUri);
    const extension = source.extension.toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extension)) {
      throw new Error('Selecciona una imagen JPEG, PNG o WebP.');
    }
    if (source.size >= 8 * 1024 * 1024) throw new Error('La imagen debe pesar menos de 8 MB.');
    const target = new File(Paths.document, `listing-${draft.id}${extension}`);
    if (source.uri !== target.uri && !target.exists) source.copy(target);
    draft = { ...draft, imageUri: target.uri };
  }
  await changeDrafts(uid, (drafts) => [...drafts.filter(({ id }) => id !== draft.id), draft]);
}

function requireEditorSession(uid: string) {
  if (auth.currentUser?.uid !== uid) throw new Error('La sesión de editor cambió.');
}

async function publishDraft(draft: DraftPost, uid: string) {
  requireEditorSession(uid);
  const nodeKey = listingNodes[draft.category];
  if (!nodeKey) throw new Error('Módulo de publicación inválido.');
  const id = draft.targetId || `${uid.slice(0, 12)}-${draft.id}`;
  const itemData = { ...draft.payload };
  if (draft.imageUri) {
    const image = new File(draft.imageUri);
    const fileType = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
    const contentType = fileType[image.extension.toLowerCase() as keyof typeof fileType];
    const imageId = `${id}-${draft.id}`;
    const imageRef = ref(storage, `cms/${uid}/${nodeKey}/${imageId}/detail`);
    await uploadBytes(imageRef, await image.bytes(), { contentType });
    itemData.imagen = await getDownloadURL(imageRef);
  }
  requireEditorSession(uid);
  await callBackend('adminUpsertContent', { nodeKey, kind: 'listing', id, itemData, submissionId: draft.id });
  await changeDrafts(uid, (items) => items.filter((item) => item.id !== draft.id));
  if (draft.imageUri) {
    const image = new File(draft.imageUri);
    if (image.exists) {
      try { image.delete(); } catch { /* La publicación ya fue recibida. */ }
    }
  }
}

export function syncAllDrafts(uid: string) {
  const active = activeSyncs.get(uid);
  if (active) return active;
  const sync = (async () => {
    let count = 0;
    for (const draft of await getLocalDrafts(uid)) {
      if (draft.status !== 'pending' || auth.currentUser?.uid !== uid) continue;
      await publishDraft(draft, uid);
      count += 1;
    }
    return count;
  })().finally(() => activeSyncs.delete(uid));
  activeSyncs.set(uid, sync);
  return sync;
}
