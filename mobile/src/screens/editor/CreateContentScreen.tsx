import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import NetInfo from '@react-native-community/netinfo';
import { randomUUID } from 'expo-crypto';
import { saveDraftLocal, syncAllDrafts, type DraftPost } from '../../services/offlineSync';
import { useAuth } from '../../context/AuthContext';
import { useAppPalette } from '../../theme';
import { categories, categoryAppearance } from './editorCategories';
import { createManagementStyles } from '../../components/managementStyles';

type Field = { key: string; label: string; placeholder?: string; multiline?: boolean };
const island: Field = { key: 'isla', label: 'Isla' };
const location: Field = { key: 'ubicacion', label: 'Ubicación' };
const contact: Field = { key: 'contacto', label: 'Contacto' };
const description: Field = { key: 'descripcion', label: 'Descripción', multiline: true };
const islands = ['Jambelí', 'Costa Rica', 'San Gregorio'];

const fieldsByCategory: Record<string, Field[]> = {
  'Gastronomía': [
    { key: 'nombre', label: 'Nombre del restaurante' }, island,
    { key: 'platoTipico', label: 'Plato típico' }, description, location,
    { key: 'horario', label: 'Horario' }, contact,
  ],
  Hospedaje: [
    { key: 'nombre', label: 'Nombre del hospedaje' }, island, location,
    { key: 'servicios', label: 'Servicios (separados por coma)', placeholder: 'Ej. Wi-Fi, piscina, desayuno', multiline: true },
    contact,
  ],
  Actividades: [{ key: 'nombre', label: 'Nombre de la actividad' }, island, description],
  Transporte: [
    { key: 'cooperativa', label: 'Nombre de la cooperativa' },
    { key: 'ruta', label: 'Ruta fluvial', placeholder: 'Ej. Puerto Jelí – Jambelí' },
    { key: 'frecuencia', label: 'Frecuencia' },
    { key: 'puntoSalida', label: 'Muelle de salida' },
    { key: 'puntoLlegada', label: 'Muelle de llegada' },
    contact,
  ],
  Eventos: [
    { key: 'nombre', label: 'Nombre del evento' },
    { key: 'fecha', label: 'Fecha', placeholder: 'AAAA-MM-DD' },
    { key: 'hora', label: 'Hora', placeholder: 'Ej. 14:00' },
    { key: 'lugar', label: 'Lugar' },
    { key: 'tipo', label: 'Tipo de evento', placeholder: 'Ej. Cultural' },
    { key: 'organizador', label: 'Organizador' },
    contact, description,
  ],
};

export default function CreateContentScreen({ navigation, route }: any) {
  const existing = route.params?.submission;
  const { user } = useAuth();
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const { bottom } = useSafeAreaInsets();
  const [category, setCategory] = useState<string>(existing?.category || 'Gastronomía');
  const [formPayload, setFormPayload] = useState<Record<string, unknown>>({
    isla: 'Jambelí',
    ...existing?.data,
  });
  const [image, setImage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permiso denegado', 'Se requiere acceso a la galería para subir fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert('Permiso denegado', 'Se requiere acceso a la cámara para tomar fotos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const updatePayload = (key: string, value: string) => {
    setFormPayload(prev => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    // Validaciones básicas según categoría
    if (!formPayload.nombre && !formPayload.cooperativa) {
      Alert.alert('Error', 'El campo principal (Nombre o Cooperativa) es obligatorio.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user?.uid) throw new Error('Inicia sesión como editor.');
      const newDraft: DraftPost = {
        id: randomUUID(),
        targetId: existing?.targetId,
        category,
        imageUri: image,
        status: 'pending',
        createdAt: Date.now(),
        payload: { ...formPayload, nombre: formPayload.nombre || formPayload.cooperativa },
      };
      await saveDraftLocal(newDraft, user.uid);
      const network = await NetInfo.fetch();
      if (network.isConnected && network.isInternetReachable !== false) {
        try {
          await syncAllDrafts(user.uid);
          Alert.alert('Enviado', 'Tu publicación está en revisión.');
        } catch {
          Alert.alert('Guardado', 'El envío sigue en la cola. Puedes reintentar desde tu panel.');
        }
      } else {
        Alert.alert('Guardado sin conexión', 'Se enviará al recuperar internet.');
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'No pudimos guardar la publicación.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedCategory = categoryAppearance(category);
  const preview = image || (typeof formPayload.imagen === 'string' ? formPayload.imagen : '');
  const selectCategory = (next: string) => {
    if (next === category) return;
    setCategory(next);
    setFormPayload({ isla: 'Jambelí' });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: bottom + 32 }]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.heading}>Tipo de publicación</Text>
        <View style={layout.options} accessibilityRole="radiogroup" accessibilityLabel="Tipo de publicación">
          {categories.map((name) => {
            const selected = category === name;
            const appearance = categoryAppearance(name);
            return (
              <Pressable key={name} accessibilityRole="radio" accessibilityLabel={name} aria-checked={selected} onPress={() => selectCategory(name)}
                style={({ pressed }) => [layout.option, selected ? styles.primary : styles.secondary, pressed && styles.pressed]}>
                {appearance && <Ionicons name={appearance.icon as keyof typeof Ionicons.glyphMap} size={17}
                  color={selected ? '#ffffff' : theme.accent} />}
                <Text style={[styles.buttonText, selected && styles.primaryText]}>{name}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <View style={layout.row}>
          <View style={styles.iconBox}>
            <Ionicons name={(selectedCategory?.icon || 'document-text-outline') as keyof typeof Ionicons.glyphMap} size={22} color={theme.accent} />
          </View>
          <Text accessibilityRole="header" style={[styles.heading, layout.expand]}>Datos de la publicación</Text>
        </View>
        {fieldsByCategory[category]?.map((field) => (
          <View key={field.key} style={layout.field}>
            <Text style={[layout.label, { color: theme.text }]}>{field.label}</Text>
            {field.key === 'isla' ? (
              <View style={layout.options} accessibilityRole="radiogroup" accessibilityLabel={field.label}>
                {islands.map((name) => {
                  const selected = formPayload.isla === name;
                  return (
                    <Pressable key={name} accessibilityRole="radio" aria-checked={selected} onPress={() => updatePayload(field.key, name)}
                      style={({ pressed }) => [layout.option, selected ? styles.primary : styles.secondary, pressed && styles.pressed]}>
                      <Text style={[styles.buttonText, selected && styles.primaryText]}>{name}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <TextInput accessibilityLabel={field.label}
                style={[layout.input, { color: theme.text, backgroundColor: theme.soft, borderColor: theme.border }, field.multiline && layout.multiline]}
                value={String(formPayload[field.key] ?? '')} placeholder={field.placeholder} placeholderTextColor={theme.muted}
                multiline={field.multiline} onChangeText={(value) => updatePayload(field.key, value)} />
            )}
          </View>
        ))}
      </View>

      {category !== 'Transporte' && (
        <View style={styles.card}>
          <View style={layout.row}>
            <View style={styles.iconBox}><Ionicons name="image-outline" size={22} color={theme.accent} /></View>
            <View style={layout.expand}>
              <Text accessibilityRole="header" style={styles.heading}>Fotografía</Text>
              <Text style={styles.muted}>Opcional</Text>
            </View>
          </View>
          {!!preview && <Image accessibilityLabel="Vista previa de la fotografía" source={{ uri: preview }}
            style={[layout.preview, { backgroundColor: theme.soft }]} />}
          <View style={layout.photoActions}>
            <Pressable accessibilityRole="button" accessibilityLabel="Tomar foto"
              style={({ pressed }) => [styles.button, styles.secondary, layout.photoAction, pressed && styles.pressed]} onPress={takePhoto}>
              <Ionicons name="camera-outline" size={19} color={theme.accent} />
              <Text style={styles.buttonText}>Tomar foto</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Galería"
              style={({ pressed }) => [styles.button, styles.secondary, layout.photoAction, pressed && styles.pressed]} onPress={pickImage}>
              <Ionicons name="images-outline" size={19} color={theme.accent} />
              <Text style={styles.buttonText}>Galería</Text>
            </Pressable>
          </View>
        </View>
      )}

      <Pressable accessibilityRole="button" accessibilityLabel={isSubmitting ? 'Guardando…' : 'Guardar y enviar a revisión'}
        accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
        style={({ pressed }) => [styles.button, styles.primary, pressed && styles.pressed, isSubmitting && styles.disabled]}
        onPress={handleSave} disabled={isSubmitting}>
        {isSubmitting ? <ActivityIndicator color="#ffffff" /> : <Ionicons name="send-outline" size={19} color="#ffffff" />}
        <Text style={[styles.buttonText, styles.primaryText]}>{isSubmitting ? 'Guardando…' : 'Guardar y enviar a revisión'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const layout = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  expand: { flex: 1 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderWidth: 1,
  },
  field: { gap: 7 },
  label: { fontSize: 14, fontWeight: '800' },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  preview: { width: '100%', aspectRatio: 4 / 3, borderRadius: 14 },
  photoActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  photoAction: { flexGrow: 1, flexBasis: 115 },
});

