import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Text, View } from 'react-native';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../services/firebase';
import { callBackend } from '../../services/backend';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

type Request = { id: string; nombre?: string; ruc?: string; negocio?: string };

export default function ValidateAccountsScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => onSnapshot(query(collection(db, 'solicitudes_editores'), where('estado', '==', 'pendiente_ruc'), limit(100)),
    (snapshot) => {
      setRequests(snapshot.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
      setError('');
      setLoading(false);
    },
    () => {
      setError('No se pudieron cargar las solicitudes.');
      setLoading(false);
    }), []);

  async function decide(uid: string, approve: boolean) {
    setBusy(true);
    try {
      await callBackend(approve ? 'aprobarSolicitudEditor' : 'rechazarSolicitudEditor', { uid });
    } catch {
      Alert.alert('No se pudo actualizar', 'Revisa los permisos y la conexión.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ManagementPage styles={styles}>
      {!!error && <ManagementNotice styles={styles} icon="alert-circle-outline" text={error} />}
      {loading && <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando solicitudes" />}
      {!loading && !error && !requests.length && <ManagementNotice styles={styles} icon="checkmark-circle-outline" text="No hay solicitudes pendientes." />}
      {requests.map((item) => (
        <View key={item.id} style={styles.card}>
          <Text style={styles.heading}>{item.negocio || item.nombre || 'Negocio'}</Text>
          <Text style={styles.muted}>RUC: {item.ruc || 'Sin información'}</Text>
          <ManagementButton styles={styles} title="Confirmar RUC y activar" icon="person-add-outline" variant="primary" disabled={busy} onPress={() => {
            Alert.alert('Activar editor', 'Confirma que verificaste el RUC.', [
              { text: 'Cancelar', style: 'cancel' }, { text: 'Activar', onPress: () => void decide(item.id, true) },
            ]);
          }} />
          <ManagementButton styles={styles} title="Rechazar" disabled={busy} variant="danger" icon="close-outline" onPress={() => void decide(item.id, false)} />
        </View>
      ))}
    </ManagementPage>
  );
}

