import React, { useMemo } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { MAP_CENTER, moduleConfigs } from '../../services/tourismContent';
import type { MapSurfaceProps } from './MapSurface';
import TileMap from './TileMap';
import { usePreferences } from '../../context/PreferencesContext';
import { clusterMapItems } from '../../services/mapClusters';

const mapPadding = { top: 0, right: 0, bottom: 96, left: 0 };

export default function MapSurface({ region, position, items, showsUserLocation, onRegionChange, onSelect }: MapSurfaceProps) {
  const { darkMode } = usePreferences();
  const groups = useMemo(() => clusterMapItems(items, region.latitudeDelta, region.longitudeDelta), [items, region.latitudeDelta, region.longitudeDelta]);
  const useNativeMap = Platform.OS === 'ios' || isRunningInExpoGo() || Constants.expoConfig?.extra?.androidMapsConfigured === true;
  if (!useNativeMap) {
    return <TileMap center={region} position={position} items={items} onSelect={onSelect} />;
  }

  // The tile provider does not need any of the native map components.
  const { default: MapView, Callout, Marker, PROVIDER_DEFAULT } = require('react-native-maps') as typeof import('react-native-maps');
  return (
    <MapView
      provider={PROVIDER_DEFAULT}
      style={StyleSheet.absoluteFill}
      initialRegion={MAP_CENTER}
      region={region}
      onRegionChangeComplete={onRegionChange}
      showsUserLocation={showsUserLocation}
      showsMyLocationButton
      mapPadding={mapPadding}
      userInterfaceStyle={darkMode ? 'dark' : 'light'}
    >
      {groups.map((group) => {
        if (group.items.length > 1) return <Marker key={`cluster:${group.id}`} coordinate={{ latitude: group.latitude, longitude: group.longitude }}
          accessibilityLabel={`${group.items.length} lugares agrupados. Toca para acercar.`}
          onPress={() => onRegionChange({ latitude: group.latitude, longitude: group.longitude,
            latitudeDelta: Math.max(region.latitudeDelta / 2, 0.00005), longitudeDelta: Math.max(region.longitudeDelta / 2, 0.00005) })}>
          <View style={styles.cluster}><Text style={styles.clusterText}>{group.items.length}</Text></View>
        </Marker>;
        const item = group.items[0];
        const config = moduleConfigs[item.type];

        return (
          <Marker
            key={`${item.type}-${item.id}`}
            coordinate={{ latitude: item.latitude, longitude: item.longitude }}
            pinColor={config.color}
            title={item.title}
            description={item.subtitle}
          >
            <Callout onPress={() => onSelect(item)}>
              <View style={styles.callout}>
                <Text style={styles.calloutType}>{config.label}</Text>
                <Text style={styles.calloutTitle}>{item.title}</Text>
                {!!item.image && <Image source={{ uri: item.image }} style={styles.calloutImage} accessibilityLabel={item.title} />}
                <Text style={styles.calloutText}>{item.subtitle || item.description}</Text>
                <Text style={styles.calloutLink}>Ver ficha</Text>
              </View>
            </Callout>
          </Marker>
        );
      })}
    </MapView>
  );
}

const styles = StyleSheet.create({
  cluster: { minWidth: 44, minHeight: 44, padding: 8, borderRadius: 22, backgroundColor: '#0a7ea4', alignItems: 'center', justifyContent: 'center' },
  clusterText: { color: '#ffffff', fontWeight: '800', fontSize: 16 },
  calloutImage: { width: 210, height: 100, borderRadius: 8, marginBottom: 6 },
  callout: { width: 220, padding: 4 },
  calloutType: { color: '#0891b2', fontWeight: '900', fontSize: 12, marginBottom: 3 },
  calloutTitle: { color: '#0f172a', fontSize: 16, fontWeight: '900', marginBottom: 4 },
  calloutText: { color: '#475569', lineHeight: 18 },
  calloutLink: { color: '#0891b2', fontWeight: '900', marginTop: 8 },
});
