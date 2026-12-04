/** Queue protocol, independent of device storage so retries can be tested. */
export type DurableReceipt = { receiptVersion: number; durable: boolean; pendingId: string; submissionId: string; targetId: string; estado: 'pendiente' | 'aprobado' | 'rechazado' };
export type QueueDraft = {
  id: string; targetId?: string; category: string; status: 'draft' | 'pending'; createdAt: number;
  updatedAt?: number; imageUri: string | null; uploadedImageUrl?: string;
  expectedRevision?: string | null; payload: Record<string, unknown>;
  failureCode?: string;
};

export function isDurableReceipt(value: unknown, submissionId: string, targetId: string): value is DurableReceipt {
  if (!value || typeof value !== 'object') return false;
  const receipt = value as Record<string, unknown>;
  return receipt.durable === true && receipt.receiptVersion === 1 &&
    typeof receipt.pendingId === 'string' && receipt.pendingId.length > 0 &&
    receipt.submissionId === submissionId && receipt.targetId === targetId &&
    ['pendiente', 'aprobado', 'rechazado'].includes(String(receipt.estado));
}

export async function recoverUploadedAttachment(lookup: () => Promise<string>, upload: () => Promise<string>) {
  try { return await lookup(); }
  catch (error) { if ((error as { code?: string })?.code !== 'storage/object-not-found') throw error; }
  return upload();
}

export async function deliverDraft(draft: QueueDraft, uid: string, nodeKey: string, dependencies: {
  assertSession: () => void; upload: () => Promise<string>; checkpointImage: (url: string) => Promise<void>;
  invoke: (data: Record<string, unknown>) => Promise<unknown>; confirm: () => Promise<unknown>;
  acknowledge: (receipt: DurableReceipt) => Promise<void>;
}) {
  dependencies.assertSession();
  const targetId = draft.targetId || `${uid.slice(0, 12)}-${draft.id}`;
  let imageUrl = draft.uploadedImageUrl;
  if (draft.imageUri && !imageUrl) {
    imageUrl = await dependencies.upload();
    dependencies.assertSession();
    // Checkpoint before invoking: losing the function response must not reupload.
    await dependencies.checkpointImage(imageUrl);
  }
  dependencies.assertSession();
  const payload = { nodeKey, kind: 'listing', id: targetId, submissionId: draft.id,
    expectedRevision: draft.expectedRevision ?? null,
    itemData: { ...draft.payload, ...(imageUrl ? { imagen: imageUrl } : {}) } };
  let receipt: unknown;
  try {
    const response = await dependencies.invoke(payload);
    receipt = isDurableReceipt(response, draft.id, targetId) ? response : await dependencies.confirm();
  } catch (error) {
    const code = String((error as { code?: string })?.code || '').replace('functions/', '');
    if (!['unavailable', 'deadline-exceeded', 'internal', 'unknown'].includes(code) && !(error instanceof TypeError)) throw error;
    // A read can recover a commit whose response was lost. Otherwise keep draft.
    try { receipt = await dependencies.confirm(); } catch { throw error; }
    if (!isDurableReceipt(receipt, draft.id, targetId)) throw error;
  }
  if (!isDurableReceipt(receipt, draft.id, targetId)) {
    throw Object.assign(new Error('Falta confirmar el recibo durable. El borrador sigue guardado.'), { code: 'editorial/unconfirmed-receipt' });
  }
  dependencies.assertSession();
  await dependencies.acknowledge(receipt);
  return receipt;
}

export function pendingInOrder(drafts: QueueDraft[]) {
  return drafts.filter(({ status }) => status === 'pending')
    .sort((left, right) => left.createdAt - right.createdAt || left.id.localeCompare(right.id));
}

export function editorialErrorMessage(error: unknown) {
  const code = String((error as { code?: string })?.code || '').replace('functions/', '');
  const messages: Record<string, string> = {
    unauthenticated: 'Tu sesión venció. Inicia sesión para continuar; el borrador sigue guardado.',
    'permission-denied': 'Tu cuenta no tiene permiso para enviar. El borrador sigue guardado.',
    'invalid-argument': 'Revisa los campos de la publicación. El borrador sigue guardado.',
    aborted: 'La publicación cambió en otro panel. Revisa su versión antes de reenviar.',
    'failed-precondition': 'La publicación cambió o la cuenta requiere revisión. Conservamos el borrador.',
    unavailable: 'No hay conexión con el servidor. Reintentaremos al reconectar.',
    'deadline-exceeded': 'No se confirmó el envío a tiempo. Conservamos el borrador para reintentar.',
    'resource-exhausted': 'Espera un momento antes de reintentar el envío.',
    'editorial/unconfirmed-receipt': 'Falta confirmar el recibo del servidor. Conservamos el borrador.',
  };
  return messages[code] || 'No se pudo completar el envío. Tus borradores siguen guardados.';
}
