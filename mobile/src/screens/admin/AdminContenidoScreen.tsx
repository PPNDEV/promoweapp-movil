import React, { useMemo } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { useAppPalette } from '../../theme';

const MODULES = [
  { title: 'Gastronomía', nodeKey: 'gastronomia', desc: 'Restaurantes y huecas', icon: 'restaurant-outline', fields: ['nombre', 'isla', 'platoTipico', 'ingredientes', 'descripcion', 'ubicacion', 'horario', 'contacto', 'imagen'] },
  { title: 'Hospedajes', nodeKey: 'hospedajes', desc: 'Hoteles y hostales', icon: 'bed-outline', fields: ['nombre', 'isla', 'ubicacion', 'servicios', 'precio', 'mapsUrl', 'contacto', 'imagen'] },
  { title: 'Actividades', nodeKey: 'actividades', desc: 'Tours y senderos', icon: 'bicycle-outline', fields: ['nombre', 'descripcion', 'isla', 'imagen'] },
  { title: 'Transporte', nodeKey: 'cooperativas', desc: 'Rutas y frecuencias', icon: 'boat-outline', fields: ['cooperativa', 'ruta', 'frecuencia', 'contacto', 'puntoSalida', 'puntoLlegada'] },
  { title: 'Eventos', nodeKey: 'eventos', desc: 'Calendario festivo', icon: 'calendar-outline', fields: ['nombre', 'descripcion', 'fecha', 'hora', 'lugar', 'tipo', 'organizador', 'contacto', 'imagen'] },
  { title: 'Flora y Fauna', nodeKey: 'floraFauna', desc: 'Especies locales', icon: 'leaf-outline', fields: ['nombre', 'nombreCientifico', 'descripcion', 'isla', 'imagen'] },
  { title: 'Galería', nodeKey: 'galeria', desc: 'Fotos del sitio', icon: 'image-outline', fields: ['titulo', 'descripcion', 'url'] },
];

export default function AdminContenidoScreen({ navigation }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  return (
    <ManagementPage styles={styles}>
      <Text style={styles.muted}>Selecciona un módulo para editar el catálogo turístico.</Text>
      <View style={layout.grid}>
        {MODULES.map(mod => (
          <Pressable
            key={mod.nodeKey}
            accessibilityRole="button" accessibilityLabel={mod.title} accessibilityHint={mod.desc}
            style={({ pressed }) => [styles.card, layout.tile, pressed && styles.pressed]}
            onPress={() => navigation.navigate('GenericAdminScreen', mod)}
          >
            <View style={styles.iconBox}>
              <Ionicons name={mod.icon as keyof typeof Ionicons.glyphMap} size={24} color={theme.accent} />
            </View>
            <Text style={styles.label}>{mod.title}</Text>
            <Text style={styles.muted}>{mod.desc}</Text>
          </Pressable>
        ))}
      </View>
    </ManagementPage>
  );
}

const layout = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: { width: '48%', minHeight: 140, gap: 8 },
});
