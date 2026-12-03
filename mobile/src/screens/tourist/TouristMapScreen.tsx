import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as Location from 'expo-location';
import { useIsFocused } from '@react-navigation/native';
import MapSurface from './MapSurface';
import type { MapRegion } from './MapSurface';
import { Ionicons } from '@expo/vector-icons';
import { useTourismContent } from '../../context/TourismContentContext';
import { useAppPalette } from '../../theme';
import { MAP_CENTER, moduleConfigs, moduleOrder, TourismItem, TourismModuleKey } from '../../services/tourismContent';

export default function TouristMapScreen({ navigation }: any) {
  const { items, loading } = useTourismContent();
  const theme = useAppPalette();
  const focused = useIsFocused();
  const [position, setPosition] = useState<{ latitude: number; longitude: number }>();
  const [region, setRegion] = useState<MapRegion>(MAP_CENTER);
  const [locationStatus, setLocationStatus] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading');
  const [activeTypes, setActiveTypes] = useState<TourismModuleKey[]>(moduleOrder);

  useEffect(() => {
    if (!focused) return;
    let mounted = true;
    let subscription: Location.LocationSubscription | undefined;
    void (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;
      if (status !== 'granted') {
        setLocationStatus('denied');
        return;
      }
      subscription = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, distanceInterval: 10 }, ({ coords }) => {
        if (!mounted) return;
        setPosition({ latitude: coords.latitude, longitude: coords.longitude });
        setLocationStatus('ready');
      });
      if (!mounted) subscription.remove();
      else setLocationStatus('ready');
    })().catch(() => { if (mounted) setLocationStatus('error'); });
    return () => { mounted = false; subscription?.remove(); };
  }, [focused]);

  const filteredItems = useMemo(() => items.filter(
    (item): item is TourismItem & { latitude: number; longitude: number } =>
      activeTypes.includes(item.type) && item.latitude !== null && item.longitude !== null,
  ), [activeTypes, items]);

  const toggleType = (type: TourismModuleKey) => {
    setActiveTypes((current) => {
      if (current.includes(type)) {
        return current.length === 1 ? current : current.filter((item) => item !== type);
      }

      return [...current, type];
    });
  };

  return (
    <View style={styles.screen}>
      <MapSurface
        region={region}
        position={position}
        items={filteredItems}
        onRegionChange={setRegion}
        showsUserLocation={locationStatus === 'ready'}
        onSelect={(item) => navigation.navigate('PlaceDetailsScreen', { type: item.type, id: item.id })}
      />

      <View style={[styles.topPanel, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View>
          <Text style={[styles.subtitle, { color: theme.text }]}>{filteredItems.length} marcadores visibles</Text>
          {position && <Text accessibilityRole="button" style={[styles.subtitle, { color: theme.accent }]}
            onPress={() => setRegion({ ...position, latitudeDelta: 0.08, longitudeDelta: 0.08 })}>Centrar en mi ubicación</Text>}
        </View>
        {(loading || locationStatus === 'loading') && <ActivityIndicator color="#0891b2" />}
      </View>

      {locationStatus === 'denied' || locationStatus === 'error' ? (
        <View style={styles.locationNotice}>
          <Ionicons name="navigate-outline" size={18} color="#92400e" />
          <Text style={styles.locationNoticeText}>
            {locationStatus === 'denied'
              ? 'Permiso GPS denegado. El mapa sigue disponible con marcadores turísticos.'
              : 'No se pudo obtener tu ubicación. Usamos el centro del archipiélago.'}
          </Text>
        </View>
      ) : null}

      <View style={styles.filters}>
        {moduleOrder.map((type) => {
          const config = moduleConfigs[type];
          const active = activeTypes.includes(type);

          return (
            <TouchableOpacity
              key={type}
              style={[styles.filterButton, active && { backgroundColor: config.color, borderColor: config.color }]}
              onPress={() => toggleType(type)}
            >
              <Ionicons name={config.icon as any} size={16} color={active ? '#ffffff' : config.color} />
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{config.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#e2e8f0' },
  topPanel: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    borderRadius: 18,
    padding: 14,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subtitle: { color: '#64748b', fontWeight: '700', marginTop: 2 },
  locationNotice: {
    position: 'absolute',
    top: 76,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    borderColor: '#fde68a',
    borderWidth: 1,
    padding: 11,
    borderRadius: 14,
  },
  locationNoticeText: { flex: 1, color: '#92400e', fontWeight: '700', fontSize: 12, lineHeight: 17 },
  filters: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ffffff',
    borderColor: '#e2e8f0',
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 18,
  },
  filterText: { color: '#334155', fontSize: 12, fontWeight: '900' },
  filterTextActive: { color: '#ffffff' },
});
