import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import { signOut } from 'firebase/auth';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { auth, db } from '../../services/firebase';
import { useAuth } from '../../context/AuthContext';
import { callBackend } from '../../services/backend';
import { getLocalDrafts, syncAllDrafts, listingNodes, DraftPost, Submission } from '../../services/offlineSync';
import { useAppPalette } from '../../theme';
import { categories, categoryAppearance } from './editorCategories';
import { createManagementStyles } from '../../components/managementStyles';
import { editorialErrorMessage } from '../../services/editorialQueue';

const statusLabels: Record<Submission['estado'], string> = {
  pendiente: 'En revisión',
  aprobado: 'Aprobada',
  rechazado: 'Rechazada',
};

export default function DashboardEditor({ navigation }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const { bottom } = useSafeAreaInsets();
  const uid = useAuth().user?.uid;
  const [drafts, setDrafts] = useState<DraftPost[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [message, setMessage] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [status, setStatus] = useState('');
  const [cursor, setCursor] = useState<string | null>(null);

  const refresh = useCallback(async (sync = false) => {
    if (!uid) return;
    try {
      if (sync) {
        const count = await syncAllDrafts(uid);
        if (count) setMessage(count === 1 ? 'Se sincronizó 1 publicación.' : `Se sincronizaron ${count} publicaciones.`);
      }
      setDrafts(await getLocalDrafts(uid));
      const result = await callBackend<{ submissions: Submission[]; nextCursor?: string }>('editorListSubmissions', { ...(status ? { estado: status } : {}), limit: 20 });
      setSubmissions(result.submissions);
      setCursor(result.nextCursor || null);
    } catch (error) {
      setDrafts(await getLocalDrafts(uid).catch(() => []));
      setMessage(editorialErrorMessage(error));
    } finally {
      setLoaded(true);
    }
  }, [uid, status]);

  useFocusEffect(useCallback(() => {
    void refresh();
    if (!uid) return;
    // Server-owned projection wakes the same filtered callable query in real time.
    return onSnapshot(query(collection(db, 'editorSubmissions', uid, 'submissions'), orderBy('createdAt', 'desc'), limit(20)),
      () => void refresh(), () => setMessage('No se pudo actualizar el historial en tiempo real. Usa Sincronizar ahora para reintentar.'));
  }, [refresh]));

  useEffect(() => NetInfo.addEventListener((state) => {
    if (state.isConnected && state.isInternetReachable !== false) void refresh(true);
  }), [refresh]);

  const syncNow = async () => {
    setMessage('');
    setSyncing(true);
    try {
      await refresh(true);
    } finally {
      setSyncing(false);
    }
  };

  const loadMore = async () => {
    if (!cursor || syncing) return;
    setSyncing(true);
    try {
      const result = await callBackend<{ submissions: Submission[]; nextCursor?: string }>('editorListSubmissions', { ...(status ? { estado: status } : {}), limit: 20, cursor });
      setSubmissions((previous) => [...previous, ...result.submissions.filter((item) => !previous.some(({ id }) => id === item.id))]);
      setCursor(result.nextCursor || null);
    } catch (error) { setMessage(editorialErrorMessage(error)); }
    finally { setSyncing(false); }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: bottom + 32 }]}>
      <View style={styles.card}>
        <View style={layout.row}>
          <View style={styles.iconBox}><Ionicons name="storefront-outline" size={23} color={theme.accent} /></View>
          <View style={layout.grow}>
            <Text accessibilityRole="header" style={styles.heading}>Gestiona tu negocio</Text>
            <Text style={styles.muted}>Crea publicaciones y consulta su estado de revisión.</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Crear publicación"
          style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed]}
          onPress={() => navigation.navigate('CreateContentScreen')}>
          <Ionicons name="add-circle-outline" size={20} color="#ffffff" />
          <Text style={[styles.buttonText, styles.primaryText]}>Crear publicación</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={syncing ? 'Sincronizando…' : 'Sincronizar ahora'}
          accessibilityState={{ disabled: syncing, busy: syncing }} disabled={syncing}
          style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed, syncing && styles.disabled]} onPress={syncNow}>
          {syncing ? <ActivityIndicator color={theme.accent} /> : <Ionicons name="sync-outline" size={19} color={theme.accent} />}
          <Text style={styles.buttonText}>{syncing ? 'Sincronizando…' : 'Sincronizar ahora'}</Text>
        </Pressable>
        {!!message && <Text accessibilityLiveRegion="polite" style={styles.muted}>{message}</Text>}
        <Pressable accessibilityRole="button" style={[styles.button, styles.secondary]} onPress={() => navigation.navigate('PublicPortal')}>
          <Ionicons name="globe-outline" size={19} color={theme.accent} />
          <Text style={styles.buttonText}>Ver portal turístico</Text>
        </Pressable>
      </View>

      {drafts.length > 0 && (
        <View style={layout.section}>
          <Text accessibilityRole="header" style={styles.heading}>En este dispositivo</Text>
          {drafts.map((item) => (
            <View style={styles.card} key={item.id}>
              <View style={layout.row}>
                <View style={styles.iconBox}><Ionicons name="cloud-offline-outline" size={21} color={theme.accent} /></View>
                <View style={layout.grow}>
                  <Text style={[layout.itemTitle, { color: theme.text }]}>
                    {String(item.payload.nombre || item.payload.cooperativa || 'Borrador')}
                  </Text>
                  <Text style={styles.muted}>{item.category} · {item.status === 'pending' ? 'Pendiente de sincronización' : 'Borrador'}</Text>
                  {!!item.failureCode && <Text style={styles.muted}>Requiere corrección antes de enviar.</Text>}
                </View>
              </View>
              {item.status === 'draft' && <Pressable accessibilityRole="button" style={[styles.button, styles.secondary]}
                onPress={() => navigation.navigate('CreateContentScreen', { draft: item })}>
                <Text style={styles.buttonText}>Continuar borrador</Text>
              </Pressable>}
            </View>
          ))}
        </View>
      )}

      <View style={layout.options} accessibilityRole="radiogroup" accessibilityLabel="Filtrar historial por estado">
        {[['', 'Todas'], ['pendiente', 'En revisión'], ['aprobado', 'Aprobadas'], ['rechazado', 'Rechazadas']].map(([value, label]) => (
          <Pressable key={value} accessibilityRole="radio" aria-checked={status === value} onPress={() => setStatus(value)}
            style={[styles.button, status === value ? styles.primary : styles.secondary]}>
            <Text style={[styles.buttonText, status === value && styles.primaryText]}>{label}</Text>
          </Pressable>
        ))}
      </View>
      {submissions.length > 0 && (
        <View style={layout.section}>
          <Text accessibilityRole="header" style={styles.heading}>Historial de publicaciones</Text>
          {submissions.map((item) => {
            const category = categories.find((label) => listingNodes[label] === item.nodeKey);
            const appearance = category && categoryAppearance(category);
            const statusIcon = item.estado === 'aprobado' ? 'checkmark-circle-outline' :
              item.estado === 'rechazado' ? 'alert-circle-outline' : 'time-outline';
            return (
              <View style={styles.card} key={item.id}>
                <View style={layout.row}>
                  <View style={styles.iconBox}>
                    <Ionicons name={appearance ? appearance.icon as keyof typeof Ionicons.glyphMap : 'document-text-outline'} size={22} color={theme.accent} />
                  </View>
                  <View style={layout.grow}>
                    {!!category && <Text style={[layout.category, { color: theme.accent }]}>{category}</Text>}
                    <Text style={[layout.itemTitle, { color: theme.text }]}>
                      {String(item.data?.nombre || item.data?.titulo || item.data?.cooperativa || 'Publicación')}
                    </Text>
                  </View>
                </View>
                <View style={[layout.badge, { backgroundColor: theme.soft }]}>
                  <Ionicons name={statusIcon} size={16} color={theme.accent} />
                  <Text style={[layout.category, { color: theme.text }]}>{statusLabels[item.estado] ?? item.estado}</Text>
                </View>
                {!!item.reason && <Text style={styles.muted}>{item.reason}</Text>}
                <Text selectable style={styles.muted}>Revisión: {item.pendingId || item.id}</Text>
                {!!category && item.estado !== 'pendiente' && (
                  <Pressable accessibilityRole="button" accessibilityLabel="Editar publicación"
                    style={({ pressed }) => [styles.button, styles.secondary, pressed && styles.pressed]}
                    onPress={() => navigation.navigate('CreateContentScreen', { submission: { ...item, category } })}>
                    <Ionicons name="create-outline" size={18} color={theme.accent} />
                    <Text style={styles.buttonText}>Editar publicación</Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      )}
      {!!cursor && <Pressable accessibilityRole="button" disabled={syncing} style={[styles.button, styles.secondary]} onPress={() => void loadMore()}>
        <Text style={styles.buttonText}>{syncing ? 'Cargando…' : 'Cargar más publicaciones'}</Text>
      </Pressable>}
      {!loaded && <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando publicaciones" />}
      {loaded && !drafts.length && !submissions.length && (
        <View style={[styles.card, layout.empty]}>
          <View style={styles.iconBox}><Ionicons name="documents-outline" size={23} color={theme.accent} /></View>
          <Text style={[layout.itemTitle, { color: theme.text }]}>{message ? 'No hay publicaciones disponibles' : 'Aún no hay publicaciones'}</Text>
        </View>
      )}
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar sesión"
        style={({ pressed }) => [styles.button, { borderColor: theme.border }, pressed && styles.pressed]}
        onPress={() => void signOut(auth).catch(() => Alert.alert('Sesión', 'No se pudo cerrar la sesión.'))}>
        <Ionicons name="log-out-outline" size={19} color={theme.muted} />
        <Text style={[styles.buttonText, { color: theme.text }]}>Cerrar sesión</Text>
      </Pressable>
    </ScrollView>
  );
}

const layout = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grow: { flex: 1, gap: 4 },
  section: { gap: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  itemTitle: { fontSize: 17, fontWeight: '900' },
  category: { fontSize: 13, fontWeight: '800' },
  badge: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 6 },
  empty: { alignItems: 'center', paddingVertical: 24 },
});
