import React, { useEffect, useMemo, useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import regionalMap from '../../../assets/gulf-of-guayaquil.json';
import { moduleConfigs, TourismItem } from '../../services/tourismContent';
import { useAppPalette } from '../../theme';

const tileSize = 256;
const tileUrl = process.env.EXPO_PUBLIC_MAP_TILE_URL;
const tileAttribution = process.env.EXPO_PUBLIC_MAP_TILE_ATTRIBUTION;
const initialZoom = 11;

function project(latitude: number, longitude: number, zoom: number) {
  const span = tileSize * 2 ** zoom;
  const radians = Math.max(-85, Math.min(latitude, 85)) * Math.PI / 180;
  return {
    x: (longitude + 180) / 360 * span,
    y: (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2 * span,
  };
}

type Point = { latitude: number; longitude: number };

export default function TileMap({ center, position, items, onSelect }: {
  center: Point;
  position?: Point;
  items: Array<TourismItem & Point>;
  onSelect: (item: TourismItem) => void;
}) {
  const theme = useAppPalette();
  const [zoom, setZoom] = useState(initialZoom);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const landPath = useMemo(() => regionalMap.land.map((ring) =>
    ring.map(([longitude, latitude], index) => {
      const { x, y } = project(latitude, longitude, zoom);
      return `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ') + 'Z',
  ).join(' '), [zoom]);

  useEffect(() => { setOffset({ x: 0, y: 0 }); }, [center]);

  const projected = project(center.latitude, center.longitude, zoom);
  const left = projected.x - size.width / 2 + offset.x;
  const top = projected.y - size.height / 2 + offset.y;
  const tiles = [];
  if (tileUrl && size.width && size.height) {
    for (let x = Math.floor(left / tileSize); x <= Math.floor((left + size.width) / tileSize); x += 1) {
      for (let y = Math.floor(top / tileSize); y <= Math.floor((top + size.height) / tileSize); y += 1) {
        const world = 2 ** zoom;
        if (y < 0 || y >= world) continue;
        const wrappedX = (x % world + world) % world;
        tiles.push(<Image key={`${zoom}:${x}:${y}`} style={{
          position: 'absolute', left: x * tileSize - left, top: y * tileSize - top,
          width: tileSize, height: tileSize,
        }} source={{ uri: tileUrl.replace('{z}', String(zoom)).replace('{x}', String(wrappedX)).replace('{y}', String(y)) }} />);
      }
    }
  }
  const location = position && project(position.latitude, position.longitude, zoom);
  const controlStyle = [styles.control, { backgroundColor: theme.card, color: theme.text }];
  return (
    <View style={[styles.map, { backgroundColor: theme.accentSurface }]} onLayout={({ nativeEvent }) => setSize(nativeEvent.layout)}>
      {size.width > 0 && size.height > 0 && (
        <Svg pointerEvents="none" width={size.width} height={size.height} viewBox={`${left} ${top} ${size.width} ${size.height}`}>
          <Path d={landPath} fill={theme.soft} fillRule="evenodd" stroke={theme.muted} strokeWidth={1} strokeOpacity={0.55} />
        </Svg>
      )}
      {!tileUrl && regionalMap.towns.map(({ name, coordinates: [longitude, latitude] }) => {
        const point = project(latitude, longitude, zoom);
        return <Text key={`${name}:${longitude}:${latitude}`} pointerEvents="none" style={[styles.town, {
          left: point.x - left, top: point.y - top, color: theme.text, backgroundColor: theme.soft,
        }]}>{name}</Text>;
      })}
      {tiles}
      {items.map((item) => {
        const point = project(item.latitude, item.longitude, zoom);
        return <Pressable key={`${item.type}:${item.id}`} accessibilityLabel={item.title}
          style={[styles.marker, { left: point.x - left - 12, top: point.y - top - 12,
            backgroundColor: moduleConfigs[item.type].color }]} onPress={() => onSelect(item)} />;
      })}
      {location && <View accessibilityLabel="Mi ubicación" style={[styles.marker, {
        left: location.x - left - 12, top: location.y - top - 12, backgroundColor: '#0277bd',
      }]} />}
      <View style={styles.controls}>
        <Text accessibilityRole="button" accessibilityLabel="Mover a la izquierda" style={controlStyle} onPress={() => setOffset(({ x, y }) => ({ x: x - 110, y }))}>←</Text>
        <Text accessibilityRole="button" accessibilityLabel="Mover a la derecha" style={controlStyle} onPress={() => setOffset(({ x, y }) => ({ x: x + 110, y }))}>→</Text>
        <Text accessibilityRole="button" accessibilityLabel="Mover al norte" style={controlStyle} onPress={() => setOffset(({ x, y }) => ({ x, y: y - 110 }))}>↑</Text>
        <Text accessibilityRole="button" accessibilityLabel="Mover al sur" style={controlStyle} onPress={() => setOffset(({ x, y }) => ({ x, y: y + 110 }))}>↓</Text>
        <Text accessibilityRole="button" accessibilityLabel="Alejar mapa" style={controlStyle} onPress={() => setZoom((z) => Math.max(tileUrl ? 5 : 8, z - 1))}>−</Text>
        <Text accessibilityRole="button" accessibilityLabel="Acercar mapa" style={controlStyle} onPress={() => setZoom((z) => Math.min(tileUrl ? 18 : 13, z + 1))}>+</Text>
      </View>
      <Text style={[styles.attribution, { color: theme.muted, backgroundColor: theme.card }]}
        onPress={tileUrl && tileAttribution ? undefined : () => void Linking.openURL('https://www.naturalearthdata.com/about/terms-of-use/')}>
        {tileUrl && tileAttribution ? `${tileAttribution} · Natural Earth` : 'Mapa regional · Natural Earth'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1, overflow: 'hidden' },
  town: { position: 'absolute', fontSize: 11, fontWeight: '700', paddingHorizontal: 3 },
  marker: { position: 'absolute', width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#fff' },
  controls: { position: 'absolute', right: 8, top: '33%', gap: 3 },
  control: { textAlign: 'center', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6, fontSize: 19 },
  attribution: { position: 'absolute', left: 8, bottom: 108, borderRadius: 6, padding: 4, fontSize: 11 },
});
