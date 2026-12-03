import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Alert, ActivityIndicator } from 'react-native';
import { collection, query, orderBy, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { callBackend } from '../../services/backend';
import { db } from '../../services/firebase';
import { Ionicons } from '@expo/vector-icons';
import { ManagementButton, ManagementNotice } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

export default function AdminMensajesScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = query(collection(db, 'mensajes_contacto'), orderBy('fecha', 'desc'));
    const unsub = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        name: doc.data().nombre,
        email: doc.data().correo,
        message: doc.data().mensaje,
        createdAt: doc.data().fecha,
      }));
      setMessages(msgs);
      setError('');
      setLoading(false);
    }, (error) => {
      console.warn("Error fetching messages:", error);
      setError('No se pudieron cargar los mensajes.');
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const handleToggleRead = async (id: string, currentStatus: boolean) => {
    try {
      await updateDoc(doc(db, 'mensajes_contacto', id), { isRead: !currentStatus });
    } catch (e) {
      Alert.alert('Error', 'No se pudo actualizar el estado.');
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Eliminar mensaje', '¿Estás seguro?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
        try {
          await callBackend('adminDeleteContactMessage', { id });
        } catch (e) {
          Alert.alert('Error', 'No se pudo eliminar el mensaje.');
        }
      }}
    ]);
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, !item.isRead && { borderLeftWidth: 4, borderLeftColor: theme.accent }]}>
      <View style={styles.row}>
        <View style={styles.iconBox}><Ionicons name={item.isRead ? 'mail-open-outline' : 'mail-unread-outline'} size={22} color={theme.accent} /></View>
        <View style={styles.grow}>
          <Text style={styles.label}>{item.nombre || item.remitente || 'Anónimo'}</Text>
          {!!item.correo && <Text style={styles.muted}>{item.correo}</Text>}
        </View>
      </View>
      <Text style={styles.muted}>
        {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : 'Fecha desconocida'}
      </Text>
      <Text style={{ color: theme.text, lineHeight: 22 }}>{item.mensaje}</Text>
      <View style={styles.row}>
        <ManagementButton styles={styles} style={{ flexGrow: 1 }} icon="mail-open-outline"
          title={item.isRead ? 'Marcar no leído' : 'Marcar leído'} onPress={() => void handleToggleRead(item.id, item.isRead)} />
        <ManagementButton styles={styles} style={{ flexGrow: 1 }} icon="trash-outline" variant="danger"
          title="Eliminar" onPress={() => handleDelete(item.id)} />
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      {loading ? (
        <ActivityIndicator size="large" color={theme.accent} style={{ marginTop: 32 }} accessibilityLabel="Cargando mensajes" />
      ) : (
        <FlatList data={messages} keyExtractor={(item) => item.id} renderItem={renderItem}
          contentContainerStyle={[styles.content, { paddingBottom: 32 }]}
          ListEmptyComponent={<ManagementNotice styles={styles} icon="mail-outline" text={error || 'No hay mensajes de contacto.'} />}
        />
      )}
    </View>
  );
}

