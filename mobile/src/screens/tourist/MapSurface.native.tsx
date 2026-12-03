import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { MAP_CENTER, moduleConfigs } from '../../services/tourismContent';
import type { MapSurfaceProps } from './MapSurface';
import TileMap from './TileMap';
import { usePreferences } from '../../context/PreferencesContext';

const mapPadding = { top: 0, right: 0, bottom: 96, left: 0 };

export default function MapSurface({ region, position, items, showsUserLocation, onRegionChange, onSelect }: MapSurfaceProps) {
  const { darkMode } = usePreferences();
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
      {items.map((item) => {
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
  callout: { width: 220, padding: 4 },
  calloutType: { color: '#0891b2', fontWeight: '900', fontSize: 12, marginBottom: 3 },
  calloutTitle: { color: '#0f172a', fontSize: 16, fontWeight: '900', marginBottom: 4 },
  calloutText: { color: '#475569', lineHeight: 18 },
  calloutLink: { color: '#0891b2', fontWeight: '900', marginTop: 8 },
});
