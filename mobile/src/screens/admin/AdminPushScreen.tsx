import React, { useMemo, useState } from 'react';
import { View, Text, TextInput, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { callBackend } from '../../services/backend';
import { ManagementButton, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

export default function AdminPushScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const sendNotification = async () => {
    if (!title.trim() || !body.trim()) {
      Alert.alert('Error', 'Completa el título y el mensaje.');
      return;
    }
    setSending(true);
    try {
      const result = await callBackend<{ accepted: number; rejected: number; campaignId: string }>(
        'adminSendPushNotification', { title, body },
      );
      Alert.alert('Campaña registrada', `Proveedor: ${result.accepted} aceptadas y ${result.rejected} rechazadas.`);
      setTitle('');
      setBody('');
    } catch {
      Alert.alert('No se pudo enviar', 'Comprueba la conexión y el permiso de administrador.');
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
        <Text style={styles.label}>Título</Text>
        <TextInput accessibilityLabel="Título" style={styles.input} value={title} onChangeText={setTitle}
          placeholder="Ej. Alerta de aguaje" placeholderTextColor={theme.muted} />
        <Text style={styles.label}>Mensaje</Text>
        <TextInput accessibilityLabel="Mensaje" style={[styles.input, styles.multiline]} value={body} onChangeText={setBody}
          placeholder="Indica qué ocurrió y cuándo." placeholderTextColor={theme.muted} multiline />
      </View>
      <ManagementButton styles={styles} title={sending ? 'Enviando…' : 'Enviar notificación'} variant="primary" icon="send-outline" busy={sending} onPress={() => {
        Alert.alert('Enviar a suscriptores', 'Confirma el envío de esta alerta.', [
          { text: 'Cancelar', style: 'cancel' }, { text: 'Enviar', onPress: () => void sendNotification() },
        ]);
      }} />
    </ManagementPage>
  );
}

