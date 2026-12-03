import React, { useMemo } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signOut } from 'firebase/auth';
import { ManagementButton, ManagementPage } from '../../components/ManagementControls';
import { createManagementStyles } from '../../components/managementStyles';
import { auth } from '../../services/firebase';
import { useAppPalette } from '../../theme';

const tools = [
  { route: 'ValidateAccountsScreen', icon: 'person-add-outline', title: 'Solicitudes de editor', description: 'Verifica el RUC y activa cuentas de negocios.' },
  { route: 'AdminModerationScreen', icon: 'documents-outline', title: 'Moderar publicaciones', description: 'Revisa las propuestas que enviaron los editores.' },
  { route: 'AdminReviewScreen', icon: 'chatbox-ellipses-outline', title: 'Moderar reseñas', description: 'Revisa opiniones antes de que sean públicas.' },
  { route: 'AdminSurveysScreen', icon: 'bar-chart-outline', title: 'Encuestas de satisfacción', description: 'Consulta las calificaciones de los visitantes.' },
  { route: 'AdminPushScreen', icon: 'notifications-outline', title: 'Enviar alertas', description: 'Envía avisos a quienes activaron las notificaciones.' },
] as const;

export default function AdminDashboardScreen({ navigation }: any) {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  return (
    <ManagementPage styles={styles}>
      {tools.map(({ route, icon, title, description }) => (
        <Pressable key={route} accessibilityRole="button" accessibilityLabel={title} accessibilityHint={description}
          style={({ pressed }) => [styles.card, styles.row, pressed && styles.pressed]} onPress={() => navigation.navigate(route)}>
          <View style={styles.iconBox}><Ionicons name={icon} size={22} color={theme.accent} /></View>
          <View style={styles.grow}>
            <Text style={styles.label}>{title}</Text>
            <Text style={styles.muted}>{description}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.muted} />
        </Pressable>
      ))}
      <ManagementButton styles={styles} title="Cerrar sesión" icon="log-out-outline" onPress={() =>
        void signOut(auth).catch(() => Alert.alert('Sesión', 'No se pudo cerrar la sesión.'))} />
    </ManagementPage>
  );
}
