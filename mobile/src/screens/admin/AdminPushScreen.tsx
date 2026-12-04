import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, Alert, Pressable } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import { callBackend } from '../../services/backend';
import { ManagementButton, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';
import { confirmAction } from '../../services/confirmAction';
import { db } from '../../services/firebase';

type Campaign = { id: string; title: string; segment: string; status: string; accepted: number; rejected: number; simulated: boolean; createdAt: string };

export default function AdminPushScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [segment, setSegment] = useState('todos');
  const [path, setPath] = useState('/');
  const campaignId = useRef(randomUUID());
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [historyError, setHistoryError] = useState('');
  const [message, setMessage] = useState('');
  useEffect(() => onSnapshot(query(collection(db, 'pushCampaigns'), orderBy('createdAt', 'desc'), limit(20)), (snapshot) => {
    setCampaigns(snapshot.docs.map((entry) => {
      const data = entry.data();
      return { id: entry.id, title: String(data.title || 'Alerta'), segment: String(data.segment || 'todos'),
        status: String(data.status || 'unknown'), accepted: Number(data.accepted) || 0, rejected: Number(data.rejected) || 0,
        simulated: data.simulated === true, createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toLocaleString() : 'Fecha no disponible' };
    }));
    setHistoryError('');
  }, () => setHistoryError('No se pudo actualizar el historial de campañas. Comprueba tu sesión.')), []);

  const sendNotification = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert('Error', 'Completa el título y el mensaje.');
      return;
    }
    setSending(true);
    setMessage('');
    try {
      const result = await callBackend<{ accepted: number; rejected: number; campaignId: string }>(
        'adminSendPushNotification', { title, body, segment, data: { path }, campaignId: campaignId.current },
      );
      Alert.alert('Campaña registrada', `Proveedor: ${result.accepted} aceptadas y ${result.rejected} rechazadas. La aceptación no confirma recepción en el dispositivo.`);
      setMessage(`Campaña registrada. Proveedor: ${result.accepted} aceptadas y ${result.rejected} rechazadas. Consulta su resultado en el historial; esto no confirma recepción en el dispositivo.`);
      campaignId.current = randomUUID();
      setTitle('');
      setBody('');
    } catch {
      setMessage('No se pudo confirmar el envío. Revisa el historial antes de repetir esta campaña. No se reenviará automáticamente.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ManagementPage styles={styles}>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={styles.iconBox}><Ionicons name="notifications-outline" size={22} color={theme.accent} /></View>
          <Text style={[styles.heading, styles.grow]}>Redacta una alerta</Text>
        </View>
        <Text style={styles.muted}>La recibirán quienes activaron las notificaciones.</Text>
        <View style={[styles.row, { flexWrap: 'wrap' }]} accessibilityRole="radiogroup" accessibilityLabel="Destinatarios">
          {[['todos', 'Todos'], ['turistas', 'Turistas'], ['editores', 'Editores']].map(([value, label]) => <Pressable key={value} accessibilityRole="radio" aria-checked={segment === value} disabled={sending}
            onPress={() => { setSegment(value); campaignId.current = randomUUID(); }} style={[styles.button, segment === value ? styles.primary : styles.secondary]}>
            <Text style={[styles.buttonText, segment === value && styles.primaryText]}>{label}</Text>
          </Pressable>)}
        </View>
        <Text style={styles.label}>Título</Text>
        <TextInput accessibilityLabel="Título" maxLength={100} editable={!sending} style={styles.input} value={title} onChangeText={(value) => { setTitle(value); campaignId.current = randomUUID(); }}
          placeholder="Ej. Alerta de aguaje" placeholderTextColor={theme.muted} />
        <Text style={styles.label}>Mensaje</Text>
        <TextInput accessibilityLabel="Mensaje" maxLength={500} editable={!sending} style={[styles.input, styles.multiline]} value={body} onChangeText={(value) => { setBody(value); campaignId.current = randomUUID(); }}
          placeholder="Indica qué ocurrió y cuándo." placeholderTextColor={theme.muted} multiline />
        <Text style={styles.label}>Destino al tocar la alerta</Text>
        <TextInput accessibilityLabel="Ruta de destino" editable={!sending} autoCapitalize="none" maxLength={512} style={styles.input} value={path}
          onChangeText={(value) => { setPath(value); campaignId.current = randomUUID(); }} placeholder="/eventos" placeholderTextColor={theme.muted} />
      </View>
      <ManagementButton styles={styles} title={sending ? 'Enviando…' : 'Enviar notificación'} variant="primary" icon="send-outline" busy={sending} onPress={() => {
        confirmAction('Enviar a suscriptores', 'Confirma el envío de esta alerta.', () => void sendNotification());
      }} />
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.muted}>{message}</Text>}
      <Text style={styles.heading}>Historial de campañas</Text>
      {!!historyError && <Text accessibilityRole="alert" style={styles.muted}>{historyError}</Text>}
      {!historyError && !campaigns.length && <Text style={styles.muted}>Aún no hay campañas registradas.</Text>}
      {campaigns.map((campaign) => <View key={campaign.id} style={styles.card}>
        <Text style={styles.label}>{campaign.title}</Text>
        <Text style={styles.muted}>{campaign.segment === 'editores' ? 'Editores' : campaign.segment === 'turistas' ? 'Turistas' : 'Todos'} · {campaign.createdAt}</Text>
        <Text style={styles.muted}>{campaign.status === 'completed' ? 'Procesada' : campaign.status === 'sending' ? 'En proceso' : campaign.status === 'failed' ? 'Fallida: requiere revisión' : campaign.status}</Text>
        <Text style={styles.muted}>Proveedor: {campaign.accepted} aceptadas · {campaign.rejected} rechazadas{campaign.simulated ? ' · Simulación de prueba' : ''}</Text>
        <Text selectable style={styles.muted}>Campaña: {campaign.id}</Text>
      </View>)}
    </ManagementPage>
  );
}

