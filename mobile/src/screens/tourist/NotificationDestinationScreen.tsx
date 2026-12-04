import React from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { useTourismContent } from '../../context/TourismContentContext';
import { matchesWebSlug } from '../../services/webContracts';
import { notificationDestination } from '../../services/notificationDestination';
import { type TourismModuleKey } from '../../services/tourismContent';
import { useAppPalette } from '../../theme';
import PlaceDetailsScreen from './PlaceDetailsScreen';
import PublicFormScreen from './PublicFormScreen';
import CatalogScreen from './CatalogScreen';

const moduleRoutes: Record<string, TourismModuleKey> = { gastronomia: 'gastronomia', hospedaje: 'hospedajes', hospedajes: 'hospedajes', actividades: 'actividades', eventos: 'eventos', transporte: 'cooperativas', 'flora-fauna': 'floraFauna', floraFauna: 'floraFauna' };

export default function NotificationDestinationScreen({ route, navigation }: any) {
  const { items, loading } = useTourismContent();
  const theme = useAppPalette();
  const path = notificationDestination({ path: route.params?.path });
  if (!path) return <View style={{ padding: 24 }}><Text style={{ color: theme.text }}>El destino de esta alerta no está disponible.</Text></View>;
  const parts = path.split('?')[0].split('/').filter(Boolean);
  if (['encuesta', 'encuesta-satisfaccion', 'survey'].includes(parts[0])) return <PublicFormScreen navigation={navigation} route={{ params: { mode: 'survey' } }} />;
  const type = moduleRoutes[parts[0]];
  if (type && parts[1]) {
    if (loading) return <ActivityIndicator color={theme.accent} accessibilityLabel="Cargando el destino de la alerta" />;
    const slug = decodeURIComponent(parts[1]);
    const item = items.find((entry) => entry.type === type && (entry.id === slug || matchesWebSlug(type, entry.raw, entry.title, slug)));
    return <PlaceDetailsScreen navigation={navigation} route={{ params: { type, id: item?.id || slug } }} />;
  }
  return <CatalogScreen navigation={navigation} route={{ params: { initialType: type } }} />;
}
