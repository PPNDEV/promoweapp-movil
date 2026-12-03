import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useIsFocused } from '@react-navigation/native';
import { matchesWebSlug } from '../../services/webContracts';
import { siteOrigin } from '../../services/backend';
import { useTourismContent } from '../../context/TourismContentContext';

export default function QRScannerScreen({ navigation }: any) {
  const { items, findById, findItem } = useTourismContent();
  const focused = useIsFocused();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [message, setMessage] = useState('');
  const [torch, setTorch] = useState(false);

  useEffect(() => {
    if (!focused) return;
    setScanned(false);
    setMessage('');
    void Camera.requestCameraPermissionsAsync().then(({ status }) => {
      setHasPermission(status === 'granted');
    }).catch(() => setHasPermission(false));
  }, [focused]);

  const handleBarCodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    const value = data.trim();
    let item;
    if (value.startsWith('https://')) {
      try {
        const url = new URL(value);
        if (url.origin === new URL(siteOrigin).origin) {
          if (['/encuesta', '/encuesta-satisfaccion', '/survey'].includes(url.pathname.replace(/\/$/, ''))) {
            navigation.navigate('PublicForm', { mode: 'survey' });
            return;
          }
          const path = url.pathname.split('/').filter(Boolean);
          const type = path.at(-2);
          const slug = path.at(-1);
          item = slug && items.find((entry) =>
            (entry.type === type || (entry.type === 'hospedajes' && type === 'hospedaje') ||
              (entry.type === 'floraFauna' && type === 'flora-fauna')) &&
            matchesWebSlug(entry.type, entry.raw, entry.title, slug));
        }
      } catch { /* El QR debe contener una URL turística válida. */ }
    } else if (/^[a-zA-Z0-9:_-]+$/.test(value)) {
      const [type, id] = value.split(':');
      item = id ? findItem(type as Parameters<typeof findItem>[0], id) : findById(type);
    }
    if (item) navigation.navigate('PlaceDetailsScreen', { type: item.type, id: item.id });
    else setMessage('QR no reconocido. Escanea un código de Promoweapp.');
  };

  if (!focused) return null;

  if (hasPermission === null) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-outline" size={36} color="#0891b2" />
        <Text style={styles.centerTitle}>Solicitando permiso de cámara...</Text>
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.center}>
        <Ionicons name="camera-reverse-outline" size={42} color="#94a3b8" />
        <Text style={styles.centerTitle}>Sin acceso a la cámara</Text>
        <Text style={styles.centerText}>Activa el permiso para escanear señalética turística.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
      >
        <View style={styles.overlay}>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={torch ? 'Apagar flash' : 'Encender flash'}
            style={[styles.scanAgain, { position: 'absolute', bottom: 104 }]} onPress={() => setTorch((value) => !value)}>
            <Ionicons name={torch ? 'flash' : 'flash-outline'} size={20} color="#ffffff" />
            <Text style={styles.scanAgainText}>{torch ? 'Apagar flash' : 'Encender flash'}</Text>
          </TouchableOpacity>
          <View style={styles.topCard}>
            <Text style={styles.subtitle}>Apunta a la señalética del atractivo o servicio turístico.</Text>
          </View>

          <View style={styles.scanFrame}>
            <View style={[styles.corner, styles.cornerTopLeft]} />
            <View style={[styles.corner, styles.cornerTopRight]} />
            <View style={[styles.corner, styles.cornerBottomLeft]} />
            <View style={[styles.corner, styles.cornerBottomRight]} />
          </View>

          {scanned && (
            <TouchableOpacity style={styles.scanAgain} onPress={() => { setScanned(false); setMessage(''); }}>
              <Ionicons name="refresh-outline" size={18} color="#ffffff" />
              <Text style={styles.scanAgainText}>{message || 'Escanear de nuevo'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  camera: { flex: 1 },
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.18)' },
  topCard: {
    position: 'absolute',
    top: 24,
    left: 18,
    right: 18,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    borderRadius: 18,
    padding: 16,
  },
  subtitle: { color: '#cbd5e1', lineHeight: 19 },
  scanFrame: { width: 250, height: 250 },
  corner: { position: 'absolute', width: 54, height: 54, borderColor: '#22d3ee' },
  cornerTopLeft: { top: 0, left: 0, borderTopWidth: 5, borderLeftWidth: 5, borderTopLeftRadius: 18 },
  cornerTopRight: { top: 0, right: 0, borderTopWidth: 5, borderRightWidth: 5, borderTopRightRadius: 18 },
  cornerBottomLeft: { bottom: 0, left: 0, borderBottomWidth: 5, borderLeftWidth: 5, borderBottomLeftRadius: 18 },
  cornerBottomRight: { bottom: 0, right: 0, borderBottomWidth: 5, borderRightWidth: 5, borderBottomRightRadius: 18 },
  scanAgain: {
    position: 'absolute',
    bottom: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0891b2',
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 20,
  },
  scanAgainText: { color: '#ffffff', fontWeight: '900' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#f8fafc' },
  centerTitle: { color: '#0f172a', fontSize: 18, fontWeight: '900', marginTop: 12, textAlign: 'center' },
  centerText: { color: '#64748b', textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
