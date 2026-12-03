import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useAppPalette } from '../theme';

export default function LoginScreen() {
  const theme = useAppPalette();
  const { bottom } = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (loading) return;
    if (!email.trim() || !password) {
      setError('Ingresa tu correo y contraseña.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (error: any) {
      setError(error.code === 'auth/network-request-failed' ? 'Comprueba la conexión.' : 'Comprueba el correo y la contraseña.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.screen, { backgroundColor: theme.background }]}
      contentContainerStyle={[styles.container, { paddingBottom: bottom + 28 }]} keyboardShouldPersistTaps="handled">
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={[styles.icon, { backgroundColor: theme.accentSurface }]}>
          <Ionicons name="storefront-outline" size={27} color={theme.accent} />
        </View>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.text }]}>Inicia sesión</Text>
        <Text style={[styles.description, { color: theme.muted }]}>Ingresa con tu cuenta de editor para gestionar tu negocio.</Text>
        <Text style={[styles.label, { color: theme.text }]}>Correo electrónico</Text>
        <View style={[styles.inputRow, { backgroundColor: theme.soft, borderColor: theme.border }]}>
          <Ionicons name="mail-outline" size={19} color={theme.accent} />
          <TextInput accessibilityLabel="Correo electrónico" style={[styles.input, { color: theme.text }]}
            value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false}
            keyboardType="email-address" autoComplete="email" />
        </View>
        <Text style={[styles.label, { color: theme.text }]}>Contraseña</Text>
        <View style={[styles.inputRow, { backgroundColor: theme.soft, borderColor: theme.border }]}>
          <Ionicons name="lock-closed-outline" size={19} color={theme.accent} />
          <TextInput accessibilityLabel="Contraseña" style={[styles.input, { color: theme.text }]}
            value={password} onChangeText={setPassword} autoCapitalize="none" autoComplete="current-password"
            secureTextEntry={!showPassword} returnKeyType="go" onSubmitEditing={() => void handleLogin()} />
          <Pressable accessibilityRole="button" accessibilityLabel={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            style={styles.eye} onPress={() => setShowPassword((current) => !current)}>
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={theme.muted} />
          </Pressable>
        </View>
        {!!error && <Text accessibilityRole="alert" style={[styles.error, { color: theme.text }]}>{error}</Text>}
        <Pressable accessibilityRole="button" style={[styles.button, { backgroundColor: theme.primary }, loading && styles.disabled]}
          onPress={handleLogin} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Ionicons name="log-in-outline" size={20} color="#fff" />}
          <Text style={styles.buttonText}>{loading ? 'Entrando…' : 'Iniciar sesión'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: 18 },
  card: { width: '100%', maxWidth: 440, alignSelf: 'center', padding: 22, borderRadius: 22, borderWidth: 1 },
  icon: { width: 52, height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  title: { fontSize: 27, fontWeight: '900', marginBottom: 6 },
  description: { lineHeight: 21, marginBottom: 22 },
  label: { fontSize: 14, fontWeight: '800', marginBottom: 7 },
  inputRow: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 9, borderWidth: 1, borderRadius: 13, paddingHorizontal: 12, marginBottom: 15 },
  input: { flex: 1, minHeight: 48, fontSize: 16 },
  eye: { width: 42, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  error: { borderColor: '#ef4444', borderWidth: 1, borderRadius: 12, padding: 10, marginBottom: 10 },
  button: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 14, marginTop: 4 },
  disabled: { opacity: 0.65 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '900' },
});
