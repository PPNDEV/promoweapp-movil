import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, FlatList, Pressable, Alert, Modal, TextInput, ActivityIndicator } from 'react-native';
import { ref, onValue } from 'firebase/database';
import { randomUUID } from 'expo-crypto';
import { Ionicons } from '@expo/vector-icons';
import { rtdb } from '../../services/firebase';
import { callBackend } from '../../services/backend';
import { confirmAction } from '../../services/confirmAction';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ManagementButton, ManagementNotice, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

export default function GenericAdminScreen({ route }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const { nodeKey, title, fields } = route.params;
  const kind = nodeKey === 'galeria' ? 'galeria' : 'listing';
  
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [formPayload, setFormPayload] = useState<Record<string, any>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [revision, setRevision] = useState<string | null>(null);

  useEffect(() => {
    const nodeRef = ref(rtdb, kind === 'listing' ? `content/listings/${nodeKey}` : `content/${nodeKey}`);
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
    }, () => {
      setError('No se pudo cargar el contenido.');
      setLoading(false);
    });

    return () => unsub();
  }, [nodeKey, kind]);

  const openNew = () => {
    setEditingItem(null);
    setFormPayload(kind === 'galeria' ? { tipo: 'imagen' } : {});
    setRevision(null);
    setModalVisible(true);
  };

  const openEdit = async (item: any) => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const state = await callBackend<{ data: Record<string, unknown>; revision: string | null }>('adminGetContentState', { nodeKey, id: item.id, kind });
      setEditingItem(item);
      setFormPayload(state.data || {});
      setRevision(state.revision);
      setModalVisible(true);
    } catch { Alert.alert('No se pudo abrir', 'Comprueba tu conexión y vuelve a intentar.'); }
    finally { setIsSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (isSaving) return;
    let state: { revision: string | null; data: Record<string, unknown> };
    try { state = await callBackend('adminGetContentState', { nodeKey, id, kind }); }
    catch { Alert.alert('No se pudo comprobar', 'Conecta a internet y vuelve a intentar.'); return; }
    confirmAction('Eliminar publicación', `Se retirará ${String(state.data?.nombre || state.data?.titulo || 'este registro')} del catálogo público.`, () => { void (async () => {
          try {
            setIsSaving(true);
            await callBackend('adminDeleteContent', { nodeKey, id, kind, expectedRevision: state.revision });
          } catch (error: any) {
            Alert.alert('Error', error.message || 'Error al eliminar');
          } finally { setIsSaving(false); }
      })(); }, true);
  };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const id = editingItem?.id || `m_${randomUUID()}`;
      
      await callBackend('adminUpsertContent', {
        nodeKey, 
        kind,
        itemData: { ...formPayload, ...(nodeKey === 'cooperativas' ? { nombre: formPayload.nombre || formPayload.cooperativa } : {}) },
        id, expectedRevision: revision,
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
      <ManagementButton styles={styles} title="Editar" disabled={isSaving} icon="create-outline" onPress={() => void openEdit(item)} />
      <ManagementButton styles={styles} title="Eliminar" disabled={isSaving} icon="trash-outline" variant="danger" onPress={() => void handleDelete(item.id)} />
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
      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => { if (!isSaving) setModalVisible(false); }}>
        <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
          <ManagementPage styles={styles}>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text accessibilityRole="header" style={[styles.heading, styles.grow]}>{editingItem ? 'Editar' : 'Nuevo registro en'} {title}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel="Cerrar formulario" style={styles.iconBox} onPress={() => setModalVisible(false)}>
                  <Ionicons name="close-outline" size={24} color={theme.accent} />
                </Pressable>
              </View>
              {(kind === 'listing' ? [...fields, 'lat', 'lng'] : fields as string[]).map((field: string) => {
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
  precio: 'Tarifa referencial (USD)', mapsUrl: 'Enlace de Google Maps', ingredientes: 'Ingredientes principales',
  lat: 'Latitud', lng: 'Longitud', url: 'URL de la imagen',
};

