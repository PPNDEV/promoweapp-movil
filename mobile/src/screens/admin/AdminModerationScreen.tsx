import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Text, TextInput, View } from 'react-native';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { onValue, ref } from 'firebase/database';
import { db, rtdb } from '../../services/firebase';
import { callBackend } from '../../services/backend';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

type Pending = { id: string; title: string; body: string };

export default function AdminModerationScreen({ route }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const review = route.params?.kind === 'review';
  const [items, setItems] = useState<Pending[]>([]);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fail = () => {
      setError('No se pudieron leer los pendientes. Comprueba tu sesión.');
      setLoading(false);
    };
    if (review) {
      return onSnapshot(query(collection(db, 'resenas_turisticas'), where('estado', '==', 'pendiente'), limit(100)),
        (snapshot) => {
          setError('');
          setLoading(false);
          setItems(snapshot.docs.map((entry) => ({
            id: entry.id, title: String(entry.data().objetivoNombre || 'Reseña'), body: String(entry.data().opinion || ''),
          })));
        }, fail);
    }
    return onValue(ref(rtdb, 'contentPending'), (snapshot) => {
      const list: Pending[] = [];
      snapshot.forEach((child) => {
        const item = child.val();
        if (item.estado === 'pendiente') list.push({
          id: child.key || '', title: String(item.data?.nombre || item.data?.titulo || item.nodeKey),
          body: String(item.data?.descripcion || item.data?.ruta || ''),
        });
      });
      setError('');
      setItems(list);
      setLoading(false);
    }, fail);
  }, [review]);

  async function moderate(id: string, approve: boolean) {
    const reason = reasons[id]?.trim() || '';
    if (!review && !approve && !reason) {
      Alert.alert('Indica el motivo', 'El editor verá la explicación del rechazo.');
      return;
    }
    setBusy(true);
    try {
      if (review) await callBackend('adminUpdateReviewStatus', { id, estado: approve ? 'aprobada' : 'rechazada' });
      else await callBackend(approve ? 'aprobarPublicacion' : 'rechazarPublicacion', { pendingId: id, reason });
    } catch {
      Alert.alert('No se pudo guardar', 'Comprueba tu sesión y vuelve a intentarlo.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ManagementPage styles={styles}>
      {!!error && <ManagementNotice styles={styles} icon="alert-circle-outline" text={error} />}
      {loading && <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando pendientes" />}
      {!loading && !error && items.length === 0 && <ManagementNotice styles={styles} icon="checkmark-circle-outline" text="No hay registros pendientes." />}
      {items.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.heading}>{item.title}</Text>
          {!!item.body && <Text style={styles.muted}>{item.body}</Text>}
          {!review && (
            <View style={{ gap: 6 }}>
              <Text style={styles.label}>Motivo de rechazo</Text>
              <TextInput style={[styles.input, styles.multiline]} accessibilityLabel="Motivo de rechazo"
                placeholder="Explica qué necesita corregir el editor" placeholderTextColor={theme.muted}
                value={reasons[item.id] || ''} maxLength={500} multiline
                onChangeText={(value) => setReasons((previous) => ({ ...previous, [item.id]: value }))} />
            </View>
          )}
          <View style={styles.row}>
            <ManagementButton styles={styles} style={styles.grow} title="Aprobar" icon="checkmark-outline" variant="primary" disabled={busy} onPress={() => void moderate(item.id, true)} />
            <ManagementButton styles={styles} style={styles.grow} title="Rechazar" icon="close-outline" variant="danger" disabled={busy} onPress={() => void moderate(item.id, false)} />
          </View>
        </View>
      ))}
    </ManagementPage>
  );
}

