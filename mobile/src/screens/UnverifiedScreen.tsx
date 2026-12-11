import React, { useMemo, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { sendEmailVerification, signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { ManagementButton, ManagementPage } from '../components/ManagementControls';
import { createManagementStyles } from '../components/managementStyles';
import { useAppPalette } from '../theme';

export default function UnverifiedScreen() {
  const theme = useAppPalette();
  const styles = useMemo(() => createManagementStyles(theme), [theme]);
  const [busy, setBusy] = useState(false);
  async function check(resend = false) {
    if (!auth.currentUser || busy) return;
    setBusy(true);
    try {
      if (resend) {
        await sendEmailVerification(auth.currentUser);
        Alert.alert('Correo solicitado', 'Revisa tu bandeja de entrada o spam.');
      } else {
        await auth.currentUser.reload();
        if (!auth.currentUser.emailVerified) Alert.alert('Verificación pendiente', 'Abre el enlace recibido en tu correo y vuelve a comprobar.');
        else await auth.currentUser.getIdToken(true);
      }
    } catch { Alert.alert('No se pudo completar', 'Comprueba la conexión y vuelve a intentar.'); }
    finally { setBusy(false); }
  }
  return <ManagementPage styles={styles}>
    <View style={styles.card}>
      <Text style={styles.heading}>Verifica tu correo</Text>
      <Text style={styles.muted}>Antes de acceder al panel, abre el enlace de verificación de tu correo. La solicitud de editor también necesita aprobación administrativa.</Text>
      <ManagementButton styles={styles} title="Ya verifiqué mi correo" icon="checkmark-circle-outline" variant="primary" busy={busy} onPress={() => void check()} />
      <ManagementButton styles={styles} title="Reenviar verificación" icon="mail-outline" disabled={busy} onPress={() => void check(true)} />
      <ManagementButton styles={styles} title="Cerrar sesión" disabled={busy} icon="log-out-outline" onPress={() => void signOut(auth)} />
    </View>
  </ManagementPage>;
}
