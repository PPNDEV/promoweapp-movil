import test from 'node:test';
import assert from 'node:assert/strict';
import { deliverDraft, isDurableReceipt, pendingInOrder, recoverUploadedAttachment } from '../src/services/editorialQueue.ts';
import { maximumSessionAgeMs, profileRole, requiresAdminEmailVerification, sessionExpiresAt } from '../src/services/sessionPolicy.ts';
import { notificationDestination } from '../src/services/notificationDestination.ts';
import { surveyStatisticsCsv, surveyStatisticsRows } from '../src/services/surveyStatistics.ts';
import { retainFavorites, favoriteRetentionMs } from '../src/services/favoritesPolicy.ts';
import { clusterMapItems } from '../src/services/mapClusters.ts';

const uid = 'editor-ficticio-0001';
const draft = { id: 'mobile-submission-0001', category: 'Hospedaje', status: 'pending', createdAt: 100,
  imageUri: null, expectedRevision: null, payload: { nombre: 'Hospedaje ficticio' } };
const targetId = `${uid.slice(0, 12)}-${draft.id}`;
const receipt = { receiptVersion: 1, durable: true, pendingId: 'review-fixture-1', submissionId: draft.id, targetId, estado: 'pendiente' };

test('recupera adjunto existente sin sobrescribirlo después de perder checkpoint', async () => {
  let uploads = 0;
  const result = await recoverUploadedAttachment(async () => 'https://example.test/existing.jpg', async () => { uploads++; return 'new'; });
  assert.equal(result, 'https://example.test/existing.jpg');
  assert.equal(uploads, 0);
});

test('crea el adjunto solamente si Storage confirma object-not-found', async () => {
  let uploads = 0;
  await recoverUploadedAttachment(async () => { throw { code: 'storage/object-not-found' }; }, async () => { uploads++; return 'new'; });
  assert.equal(uploads, 1);
});

test('no intenta subir tras permisos denegados o error de red al comprobar adjunto', async () => {
  for (const code of ['storage/unauthorized', 'storage/retry-limit-exceeded']) {
    let uploads = 0;
    await assert.rejects(recoverUploadedAttachment(async () => { throw Object.assign(new Error('fallo'), { code }); }, async () => { uploads++; return 'new'; }));
    assert.equal(uploads, 0);
  }
});

function harness(overrides = {}) {
  const events = [];
  let payload;
  return { events, get payload() { return payload; }, dependencies: {
    assertSession() { events.push('session'); },
    async upload() { events.push('upload'); return 'https://example.test/image.jpg'; },
    async checkpointImage() { events.push('checkpoint'); },
    async invoke(value) { payload = value; events.push('invoke'); return receipt; },
    async confirm() { events.push('confirm'); return undefined; },
    async acknowledge() { events.push('acknowledge'); },
    ...overrides,
  } };
}

test('envío sin foto incluye revisión y solo retira borrador después del recibo', async () => {
  const state = harness();
  assert.deepEqual(await deliverDraft(draft, uid, 'hospedajes', state.dependencies), receipt);
  assert.equal(state.payload.expectedRevision, null);
  assert.equal(state.payload.submissionId, draft.id);
  assert.equal(state.payload.id, targetId);
  assert.equal(state.events.includes('upload'), false);
  assert.equal(state.events.at(-1), 'acknowledge');
});

test('imagen se guarda antes de invocar y se reutiliza tras respuesta perdida', async () => {
  let stored = { ...draft, imageUri: 'file:///fixture.jpg' };
  let uploads = 0;
  const state = harness({
    async upload() { uploads++; return 'https://example.test/image.jpg'; },
    async checkpointImage(url) { stored = { ...stored, uploadedImageUrl: url }; },
    async invoke() { throw Object.assign(new Error('timeout'), { code: 'deadline-exceeded' }); },
    async confirm() { throw new Error('sin red'); },
  });
  await assert.rejects(deliverDraft(stored, uid, 'hospedajes', state.dependencies), /timeout/);
  assert.equal(stored.uploadedImageUrl, 'https://example.test/image.jpg');
  assert.equal(state.events.includes('acknowledge'), false);
  state.dependencies.invoke = async () => receipt;
  await deliverDraft(stored, uid, 'hospedajes', state.dependencies);
  assert.equal(uploads, 1);
});

test('recupera respuesta perdida consultando el recibo durable', async () => {
  const state = harness({ async invoke() { throw Object.assign(new Error('respuesta perdida'), { code: 'functions/unavailable' }); }, async confirm() { return receipt; } });
  assert.deepEqual(await deliverDraft(draft, uid, 'hospedajes', state.dependencies), receipt);
  assert.equal(state.events.at(-1), 'acknowledge');
});

test('un error permanente de payload no acepta como éxito un recibo anterior', async () => {
  const state = harness({ async invoke() { throw Object.assign(new Error('payload diferente'), { code: 'functions/already-exists' }); }, async confirm() { return receipt; } });
  await assert.rejects(deliverDraft(draft, uid, 'hospedajes', state.dependencies), /payload diferente/);
  assert.equal(state.events.includes('acknowledge'), false);
});

test('respuesta legacy sin recibo conserva borrador cuando no se puede confirmar', async () => {
  const state = harness({ async invoke() { return { success: true }; } });
  await assert.rejects(deliverDraft(draft, uid, 'hospedajes', state.dependencies), { code: 'editorial/unconfirmed-receipt' });
  assert.equal(state.events.includes('acknowledge'), false);
});

test('no acepta recibos de otro envío o destino', async () => {
  for (const invalid of [{ ...receipt, submissionId: 'other' }, { ...receipt, targetId: 'other' }, { ...receipt, durable: false }, { ...receipt, pendingId: '' }]) {
    assert.equal(isDurableReceipt(invalid, draft.id, targetId), false);
    const state = harness({ async invoke() { return invalid; } });
    await assert.rejects(deliverDraft(draft, uid, 'hospedajes', state.dependencies));
    assert.equal(state.events.includes('acknowledge'), false);
  }
});

test('una sesión cambiada impide confirmar o borrar datos de otra cuenta', async () => {
  let changed = false;
  const state = harness({
    assertSession() { if (changed) throw new Error('cuenta cambiada'); },
    async invoke() { changed = true; return receipt; },
  });
  await assert.rejects(deliverDraft(draft, uid, 'hospedajes', state.dependencies), /cuenta cambiada/);
  assert.equal(state.events.includes('acknowledge'), false);
});

test('preserva orden de creación y excluye borradores no enviados', () => {
  const records = [{ ...draft, id: 'second', createdAt: 2 }, { ...draft, id: 'unsent', status: 'draft', createdAt: 0 }, { ...draft, id: 'first', createdAt: 1 }];
  assert.deepEqual(pendingInOrder(records).map(({ id }) => id), ['first', 'second']);
  assert.equal(records[0].id, 'second');
});

test('una edición conserva el ID público y la revisión contra sobrescrituras', async () => {
  const edited = { ...draft, targetId: 'public-id-stable', expectedRevision: 'revision-fixture' };
  let received;
  const state = harness({ async invoke(data) { received = data; return { ...receipt, targetId: edited.targetId, estado: 'aprobado' }; } });
  await deliverDraft(edited, uid, 'hospedajes', state.dependencies);
  assert.equal(received.id, edited.targetId);
  assert.equal(received.expectedRevision, edited.expectedRevision);
  // The successful historical receipt also acknowledges an idempotent retry.
  assert.equal(state.events.at(-1), 'acknowledge');
});

test('el destino de push se limita a rutas locales y rechaza escapes', () => {
  assert.equal(notificationDestination({ path: '/eventos/fiesta-local' }), '/eventos/fiesta-local');
  for (const value of ['https://example.test', '//example.test', '/%2fexample.test', '/\\example.test', '/%5cexample.test', '/%00evil', '/%invalid']) {
    assert.equal(notificationDestination({ path: value }), null);
  }
});

test('estadísticas y CSV usan totales completos por pregunta con denominador propio', () => {
  const stats = { surveyId: 'satisfaccion-v1', total: 4, questions: { usability: { '1': 1, '5': 3 }, foundInformation: { si: 2, no: 1 } } };
  const rows = surveyStatisticsRows(stats);
  assert.equal(rows.find(({ question, value }) => question === 'usability' && value === '5').percentage, 75);
  assert.equal(rows.find(({ question, value }) => question === 'foundInformation' && value === 'si').percentage, 200 / 3);
  assert.ok(rows.filter(({ question }) => question === 'design').every(({ percentage }) => percentage === 0));
  assert.equal(surveyStatisticsCsv(stats).split('\r\n')[0], 'surveyId,question,value,count,percentage');
  assert.ok(surveyStatisticsCsv(stats).includes('satisfaccion-v1,usability,5,3,75.00'));
});

test('la sesión expira 24 horas desde auth_time y no desde el refresh', () => {
  assert.equal(sessionExpiresAt(1000), 1000 * 1000 + maximumSessionAgeMs);
  assert.equal(sessionExpiresAt(undefined), 0);
  assert.equal(sessionExpiresAt('invalid'), 0);
  assert.equal(maximumSessionAgeMs, 86400000);
});

test('paridad de acceso: editor activo puede usar panel sin correo verificado; administrador no', () => {
  assert.equal(profileRole({ active: true, role: 'editor' }, false), 'editor');
  assert.equal(requiresAdminEmailVerification({ active: true, role: 'editor' }, false), false);
  assert.equal(profileRole({ active: true, role: 'administrador' }, false), 'visualizador');
  assert.equal(requiresAdminEmailVerification({ active: true, role: 'administrador' }, false), true);
  assert.equal(profileRole({ active: true, role: 'administrador' }, true), 'administrador');
  assert.equal(profileRole({ active: false, role: 'editor' }, false), 'visualizador');
});

test('favoritos conservan IDs, depuran 30 días y respetan límite por bytes UTF-8', () => {
  const now = favoriteRetentionMs + 1000;
  const data = [
    { id: 'old', type: 'hospedajes', savedAt: 999 },
    { id: 'stable', type: 'hospedajes', savedAt: now - 1, title: 'Isla 🐟' },
    { id: 'stable', type: 'hospedajes', savedAt: now - 3, title: 'Anterior' },
    { id: 'same-id', type: 'floraFauna', savedAt: now - 2 },
  ];
  const retained = retainFavorites(data, now);
  assert.deepEqual(retained.map(({ id }) => id), ['stable', 'same-id']);
  const byteSize = Buffer.byteLength(JSON.stringify(retained), 'utf8');
  assert.deepEqual(retainFavorites(data, now, byteSize), retained);
  assert.ok(Buffer.byteLength(JSON.stringify(retainFavorites(data, now, byteSize - 1)), 'utf8') <= byteSize - 1);
});

test('mapa agrupa más de 10 marcadores y conserva cada identidad al acercar', () => {
  const points = Array.from({ length: 12 }, (_, index) => ({ id: `point-${index}`, type: 'hospedajes', latitude: -3.2 + index * 0.00001, longitude: -80.1 + index * 0.00001 }));
  const wide = clusterMapItems(points, 0.3, 0.3);
  assert.ok(wide.some(({ items }) => items.length > 1));
  const zoom = clusterMapItems(points, 0.00001, 0.00001);
  assert.equal(zoom.length, 12);
  assert.equal(new Set(zoom.flatMap(({ items }) => items.map(({ id }) => id))).size, 12);
  assert.equal(clusterMapItems(points.slice(0, 10), 0.3, 0.3).length, 10);
});
