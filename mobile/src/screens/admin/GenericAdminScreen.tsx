import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { ref, onValue } from 'firebase/database';
import { httpsCallable } from 'firebase/functions';
import { Ionicons } from '@expo/vector-icons';
import { rtdb, functions } from '../../services/firebase';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

export default function GenericAdminScreen({ route }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const { nodeKey, title, fields } = route.params;
  
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formPayload, setFormPayload] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const nodeRef = ref(rtdb, `content/listings/${nodeKey}`);
    const unsub = onValue(nodeRef, (snapshot) => {
      const val = snapshot.val();
      if (!val) {
        setItems([]);
      } else {
        const arr = Object.entries(val).map(([id, data]: any) => ({
          ...data,
          id,
        }));
        setItems(arr);
      }
      setLoading(false);
      setError('');
    }, (error) => {
      console.warn(`RTDB listener error for content/${nodeKey}:`, error);
      setError('No se pudo cargar el contenido.');
      setLoading(false);
    });

    return () => unsub();
  }, [nodeKey]);

  const openNew = () => {
    setEditingItem(null);
    setFormPayload({});
    setModalVisible(true);
  };

  const openEdit = (item: any) => {
    setEditingItem(item);
    setFormPayload({ ...item });
    setModalVisible(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert('Confirmar', '¿Eliminar este elemento permanentemente?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', style: 'destructive', onPress: async () => {
          try {
            const adminDeleteContent = httpsCallable(functions, 'adminDeleteContent');
            await adminDeleteContent({ nodeKey, id, kind: 'listing' });
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Error al eliminar');
          }
      }}
    ]);
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const id = editingItem?.id || `m_${Date.now()}`;
      const adminUpsertContent = httpsCallable(functions, 'adminUpsertContent');
      
      await adminUpsertContent({ 
        nodeKey, 
        kind: 'listing',
        itemData: { ...formPayload },
        id 
      });
      
      setModalVisible(false);
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Error al guardar');
    } finally {
      setIsSaving(false);
    }
  };

  const renderItem = ({ item }: { item: any }) => (
    <View style={[styles.card, styles.row]}>
      <View style={styles.grow}>
        <Text style={styles.label}>{item.nombre || item.cooperativa || item.titulo || 'Sin título'}</Text>
        {!!(item.isla || item.ruta || item.fecha) && <Text style={styles.muted}>{item.isla || item.ruta || item.fecha}</Text>}
      </View>
      <ManagementButton styles={styles} title="Editar" icon="create-outline" onPress={() => openEdit(item)} />
      <ManagementButton styles={styles} title="Eliminar" icon="trash-outline" variant="danger" onPress={() => handleDelete(item.id)} />
    </View>
  );

  return (
    <View style={styles.screen}>
      <FlatList data={items} keyExtractor={(item) => item.id} renderItem={renderItem}
        contentContainerStyle={[styles.content, { paddingBottom: 32 }]}
        ListHeaderComponent={
          <View style={[styles.card, styles.row]}>
            <Text style={[styles.muted, styles.grow]}>{items.length === 1 ? '1 registro' : `${items.length} registros`}</Text>
            <ManagementButton styles={styles} title="Agregar" icon="add-outline" variant="primary" onPress={openNew} />
          </View>
        }
        ListEmptyComponent={loading ? <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando contenido" />
          : <ManagementNotice styles={styles} icon="documents-outline" text={error || 'No hay elementos registrados.'} />}
      />
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setModalVisible(false)}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <ManagementPage styles={styles}>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text accessibilityRole="header" style={[styles.heading, styles.grow]}>{editingItem ? 'Editar' : 'Nuevo registro en'} {title}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Cerrar formulario" style={styles.iconBox} onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-outline" size={24} color={theme.accent} />
                </Pressable>
              </View>
              {(fields as string[]).map((field) => {
                const label = fieldLabels[field] ?? field;
                const multiline = field === 'descripcion' || field === 'servicios';
                return (
                  <View key={field} style={{ gap: 6 }}>
                    <Text style={styles.label}>{label}</Text>
                    <TextInput accessibilityLabel={label} style={[styles.input, multiline && styles.multiline]}
                      value={String(formPayload[field] ?? '')}
                      onChangeText={(value) => setFormPayload((previous) => ({ ...previous, [field]: value }))}
                      multiline={multiline} />
                  </View>
                );
              })}
            </View>
            <ManagementButton styles={styles} title={isSaving ? 'Guardando…' : 'Guardar'} icon="save-outline" variant="primary" busy={isSaving} onPress={handleSave} />
          </ManagementPage>
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const fieldLabels: Record<string, string> = {
  nombre: 'Nombre', isla: 'Isla', platoTipico: 'Plato típico', descripcion: 'Descripción',
  ubicacion: 'Ubicación', horario: 'Horario', contacto: 'Contacto', imagen: 'URL de la imagen',
  servicios: 'Servicios', cooperativa: 'Cooperativa', ruta: 'Ruta', frecuencia: 'Frecuencia',
  puntoSalida: 'Muelle de salida', puntoLlegada: 'Muelle de llegada', fecha: 'Fecha', hora: 'Hora',
  lugar: 'Lugar', tipo: 'Tipo', organizador: 'Organizador', nombreCientifico: 'Nombre científico',
  titulo: 'Título',
};

