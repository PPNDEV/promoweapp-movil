import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, Text, TextInput, View } from 'react-native';
import { collection, limit, onSnapshot, orderBy, query, startAfter, where, type QueryDocumentSnapshot } from 'firebase/firestore';
import { endBefore, limitToLast, onValue, orderByChild, query as databaseQuery, ref } from 'firebase/database';
import { db, rtdb } from '../../services/firebase';
import { callBackend } from '../../services/backend';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

type Pending = { id: string; title: string; body: string; image?: string; estado: string; reason?: string; targetId?: string };
type QueueCursor = { createdAt: number | null; key: string };
function contentRow(id: string, item: Record<string, any>): Pending {
  return { id, title: String(item.data?.nombre || item.data?.titulo || item.nodeKey),
    body: String(item.data?.descripcion || item.data?.ruta || ''), image: item.data?.imagen || item.data?.url,
    estado: item.estado, reason: item.reason, targetId: item.targetId };
}

export default function AdminModerationScreen({ route }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const review = route.params?.kind === 'review';
  const [items, setItems] = useState<Pending[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('pendiente');
  const [historyCursor, setHistoryCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [historyNext, setHistoryNext] = useState<QueryDocumentSnapshot | null>(null);
  const [queueCursor, setQueueCursor] = useState<QueueCursor | null>(null);
  const [queueNext, setQueueNext] = useState<QueueCursor | null>(null);

  useEffect(() => {
    setLoading(true);
    const fail = () => {
      setError('No se pudieron cargar las publicaciones. Comprueba tu sesión.');
      setItems([]);
      setLoading(false);
    };
    if (review) {
      return onSnapshot(query(collection(db, 'resenas_turisticas'), where('estado', '==', 'pendiente'), ...(historyCursor ? [startAfter(historyCursor)] : []), limit(20)),
        (snapshot) => {
          setError('');
          setLoading(false);
          setHistoryNext(snapshot.size === 20 ? snapshot.docs.at(-1)! : null);
          setItems(snapshot.docs.map((entry) => ({
            id: entry.id, title: String(entry.data().objetivoNombre || 'Reseña'), body: String(entry.data().opinion || ''), estado: 'pendiente',
          })));
        }, fail);
    }
    if (status !== 'pendiente') {
      return onSnapshot(query(collection(db, 'adminSubmissionIndex'), ...(status ? [where('estado', '==', status)] : []), orderBy('createdAt', 'desc'), ...(historyCursor ? [startAfter(historyCursor)] : []), limit(20)), (snapshot) => {
        setItems(snapshot.docs.map((entry) => contentRow(entry.id, entry.data())));
        setHistoryNext(snapshot.size === 20 ? snapshot.docs.at(-1)! : null);
        setError(''); setLoading(false);
      }, fail);
    }
    return onValue(databaseQuery(ref(rtdb, 'contentPending'), orderByChild('createdAt'), ...(queueCursor ? [endBefore(queueCursor.createdAt, queueCursor.key)] : []), limitToLast(20)), (snapshot) => {
      const list: Pending[] = [];
      let first: QueueCursor | null = null;
      snapshot.forEach((child) => {
        const item = child.val();
        if (!first) first = { createdAt: typeof item.createdAt === 'number' ? item.createdAt : null, key: child.key || '' };
        if (item.estado === 'pendiente') list.push(contentRow(child.key || '', item));
      });
      setError('');
      setItems(list.reverse());
      setQueueNext(snapshot.size === 20 ? first : null);
      setLoading(false);
    }, fail);
  }, [review, status, historyCursor, queueCursor]);

  async function moderate(id: string, approve: boolean) {
    const reason = reasons[id]?.trim() || '';
    if (!approve && !reason) {
      setError('Indica el motivo de rechazo. El editor verá esta explicación.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (review) await callBackend('adminUpdateReviewStatus', { id, estado: approve ? 'aprobada' : 'rechazada', expectedEstado: 'pendiente', reason });
      else await callBackend(approve ? 'aprobarPublicacion' : 'rechazarPublicacion', { pendingId: id, reason });
    } catch {
      setError('No se pudo guardar la decisión. Comprueba tu sesión y vuelve a intentar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ManagementPage styles={styles}>
      {!review && <View style={[styles.row, { flexWrap: 'wrap' }]} accessibilityRole="radiogroup" accessibilityLabel="Estado de publicaciones">
        {[['pendiente', 'Pendientes'], ['aprobado', 'Aprobadas'], ['rechazado', 'Rechazadas'], ['', 'Todas']].map(([value, label]) => (
          <Pressable key={value} accessibilityRole="radio" aria-checked={status === value} onPress={() => { setStatus(value); setHistoryCursor(null); setQueueCursor(null); setItems([]); }}
            style={[styles.button, status === value ? styles.primary : styles.secondary]}>
            <Text style={[styles.buttonText, status === value && styles.primaryText]}>{label}</Text>
          </Pressable>
        ))}
      </View>}
      {!!error && <ManagementNotice styles={styles} icon="alert-circle-outline" text={error} />}
      {loading && <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando pendientes" />}
      {!loading && !error && items.length === 0 && <ManagementNotice styles={styles} icon="checkmark-circle-outline" text={review || status === 'pendiente' ? 'No hay registros pendientes.' : 'No hay publicaciones con este filtro.'} />}
      {items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.heading}>{item.title}</Text>
          <Text style={styles.muted}>{item.estado === 'aprobado' ? 'Aprobada' : item.estado === 'rechazado' ? 'Rechazada' : 'En revisión'}</Text>
          {!!item.body && <Text style={styles.muted}>{item.body}</Text>}
          {!!item.image && <Image source={{ uri: item.image }} accessibilityLabel="Fotografía enviada a revisión" style={{ width: '100%', aspectRatio: 4 / 3, borderRadius: 12 }} />}
          <Text selectable style={styles.muted}>Revisión: {item.id}{item.targetId ? ` · Publicación: ${item.targetId}` : ''}</Text>
          {!!item.reason && <Text style={styles.muted}>{item.reason}</Text>}
          {item.estado === 'pendiente' && (
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Motivo de rechazo</Text>
              <TextInput style={[styles.input, styles.multiline]} accessibilityLabel="Motivo de rechazo"
                placeholder="Explica qué necesita corregir el editor" placeholderTextColor={theme.muted}
                value={reasons[item.id] || ''} maxLength={500} multiline
                onChangeText={(value) => setReasons((previous) => ({ ...previous, [item.id]: value }))} />
            </View>
          )}
          {item.estado === 'pendiente' && <View style={styles.row}>
            <ManagementButton styles={styles} style={styles.grow} title="Aprobar" icon="checkmark-outline" variant="primary" disabled={busy} onPress={() => void moderate(item.id, true)} />
            <ManagementButton styles={styles} style={styles.grow} title="Rechazar" icon="close-outline" variant="danger" disabled={busy} onPress={() => void moderate(item.id, false)} />
          </View>}
        </View>
      ))}
      {(review || status !== 'pendiente' ? historyNext : queueNext) && <ManagementButton styles={styles} title="Ver publicaciones anteriores" icon="chevron-forward-outline" disabled={busy || loading} onPress={() => {
        if (review || status !== 'pendiente') setHistoryCursor(historyNext); else setQueueCursor(queueNext);
      }} />}
      {(historyCursor || queueCursor) && <ManagementButton styles={styles} title="Volver a las más recientes" icon="refresh-outline" disabled={busy || loading} onPress={() => { setHistoryCursor(null); setQueueCursor(null); }} />}
    </ManagementPage>
  );
}

