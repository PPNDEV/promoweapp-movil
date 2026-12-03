import React, { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { callBackend, postPublicForm, siteOrigin } from '../../services/backend';
import { type AppPalette, useAppPalette } from '../../theme';

type Option = { value: string; label: string };
type Field = { key: string; label: string; secure?: boolean; numeric?: boolean; multiline?: boolean; options?: Option[] };
const contact: Field[] = [{ key: 'nombre', label: 'Nombre' }, { key: 'correo', label: 'Correo' }, { key: 'mensaje', label: 'Mensaje', multiline: true }];
const editor: Field[] = [
  { key: 'nombre', label: 'Nombre' }, { key: 'email', label: 'Correo' },
  { key: 'password', label: 'Contraseña (10 caracteres o más)', secure: true },
  { key: 'ruc', label: 'RUC de 13 dígitos', numeric: true }, { key: 'negocio', label: 'Negocio' },
  { key: 'isla', label: 'Isla o zona' }, { key: 'telefono', label: 'Teléfono' },
];
const scoreOptions = ['1', '2', '3', '4', '5'].map((value) => ({ value, label: value }));
const surveyGroups: { title: string; fields: Field[]; description?: string }[] = [
  { title: 'Datos de la visita', fields: [
    { key: 'visitor_type', label: 'Tipo de visitante', options: [
      { value: 'nacional', label: 'Nacional' }, { value: 'extranjero', label: 'Extranjero' },
    ] },
    { key: 'nombre', label: 'Nombre' }, { key: 'cedula', label: 'Identificación' },
    { key: 'country', label: 'País' }, { key: 'province', label: 'Provincia o ciudad' },
  ] },
  { title: 'Tu experiencia con Promoweapp', description: 'Califica de 1 (muy baja) a 5 (muy alta).', fields: [
    { key: 'usability_rating', label: 'Facilidad de uso', options: scoreOptions },
    { key: 'design_rating', label: 'Diseño', options: scoreOptions },
    { key: 'information_rating', label: 'Información', options: scoreOptions },
    { key: 'found_information', label: '¿Encontraste lo que buscabas?', options: [
      { value: 'si', label: 'Sí' }, { value: 'parcialmente', label: 'Parcialmente' }, { value: 'no', label: 'No' },
    ] },
    { key: 'comment', label: 'Comentarios (opcional)', multiline: true },
  ] },
];

const captchaKey = process.env.EXPO_PUBLIC_CAPTCHA_SITE_KEY;
const verificationUrl = captchaKey
  ? new URL(`/mobile-verificacion.html?sitekey=${encodeURIComponent(captchaKey)}`, siteOrigin).href
  : '';

export default function PublicFormScreen({ route, navigation }: any) {
  const mode = route.params?.mode === 'editor' ? 'editor' : route.params?.mode === 'contact' ? 'contact' : 'survey';
  const theme = useAppPalette();
  const styles = React.useMemo(() => createStyles(theme), [theme]);
  const { bottom } = useSafeAreaInsets();
  const groups: typeof surveyGroups = mode === 'survey' ? surveyGroups : [{
    title: mode === 'editor' ? 'Datos de tu negocio' : 'Escríbenos',
    fields: mode === 'editor' ? editor : contact,
  }];
  const [values, setValues] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);
  const sending = React.useRef(false);
  const setValue = (key: string, value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setFormError('');
  };

  async function submit(captchaToken = '') {
    if (sending.current) return;
    sending.current = true;
    setChecking(false);
    setBusy(true);
    try {
      if (mode === 'editor') {
        await callBackend('solicitarCuentaEditor', { ...values, captchaToken });
      } else {
        await postPublicForm(mode, { ...values, ...(mode === 'survey' ? { action: 'submit' } : {}), captchaToken });
      }
      setValues({});
      Alert.alert('Enviado', mode === 'editor' ? 'Tu solicitud quedó en revisión.' : 'Gracias por tu respuesta.');
      navigation.goBack();
    } catch (error) {
      const code = error instanceof Error ? error.message : '';
      const messages: Record<string, string> = {
        'duplicate-response': 'Ya existe una respuesta para esta identificación.',
        'invalid-cedula': 'Comprueba el número de identificación.',
        'invalid-survey': 'Revisa los datos y las calificaciones de la encuesta.',
        'captcha-required': 'Completa la verificación e intenta otra vez.',
      };
      setFormError(messages[code] || 'No se pudo enviar. Intenta nuevamente.');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  function send() {
    if (mode === 'survey' && surveyGroups.some(({ fields }) =>
      fields.some(({ key }) => key !== 'comment' && !values[key]?.trim()))) {
      setFormError('Completa tus datos y selecciona una opción en cada pregunta.');
      return;
    }
    setFormError('');
    if (verificationUrl) setChecking(true);
    else void submit();
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.form, { paddingBottom: bottom + 32 }]} keyboardShouldPersistTaps="handled">
      {groups.map(({ title, description, fields }) => (
        <View key={title} style={styles.card}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {description && <Text style={styles.muted}>{description}</Text>}
          {fields.map((field) => (
            <View key={field.key} style={styles.field}>
              <Text style={styles.label}>{field.label}</Text>
              {field.options ? (
                <View accessibilityRole="radiogroup" accessibilityLabel={field.label} style={styles.options}>
                  {field.options.map((option) => {
                    const checked = values[field.key] === option.value;
                    return (
                      <Pressable key={option.value} accessibilityRole="radio" aria-checked={checked}
                        style={[styles.option, checked && styles.optionChecked]} onPress={() => setValue(field.key, option.value)}>
                        <Text style={[styles.optionText, checked && styles.optionTextChecked]}>{option.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <TextInput accessibilityLabel={field.label} style={[styles.input, field.multiline && styles.multiline]}
                  value={values[field.key] || ''} secureTextEntry={field.secure} multiline={field.multiline}
                  inputMode={field.numeric || (field.key === 'cedula' && values.visitor_type === 'nacional') ? 'numeric' :
                    ['correo', 'email'].includes(field.key) ? 'email' : field.key === 'telefono' ? 'tel' : 'text'}
                  autoCapitalize={['cedula', 'password', 'correo', 'email'].includes(field.key) ? 'none' : 'sentences'}
                  onChangeText={(value) => setValue(field.key, value)} />
              )}
            </View>
          ))}
        </View>
      ))}
      {!!formError && <Text accessibilityRole="alert" style={styles.error}>{formError}</Text>}
      <Pressable accessibilityRole="button" style={[styles.button, busy && styles.disabled]} disabled={busy} onPress={send}>
        {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="send-outline" size={18} color="#fff" />}
        <Text style={styles.buttonText}>{busy ? 'Enviando…' : mode === 'survey' ? 'Enviar encuesta' : 'Enviar'}</Text>
      </Pressable>
      <Modal visible={checking} onRequestClose={() => setChecking(false)}>
        <SafeAreaProvider>
          <SafeAreaView style={styles.verification}>
            <Pressable accessibilityRole="button" style={styles.button} onPress={() => setChecking(false)}>
              <Text style={styles.buttonText}>Cancelar verificación</Text>
            </Pressable>
            {checking && <WebView source={{ uri: verificationUrl }} originWhitelist={[new URL(siteOrigin).origin]}
              onShouldStartLoadWithRequest={(request) => request.url === verificationUrl ||
                (!request.isTopFrame && request.url.startsWith('https://challenges.cloudflare.com/'))}
              onError={() => { setChecking(false); Alert.alert('Verificación', 'No se pudo cargar la verificación.'); }}
              onMessage={(event) => {
                if (event.nativeEvent.url !== verificationUrl) return;
                let message;
                try { message = JSON.parse(event.nativeEvent.data); } catch { return; }
                if (message.type === 'success' && typeof message.token === 'string' && message.token.length <= 2000) {
                  void submit(message.token);
                } else if (message.type === 'error') {
                  setChecking(false);
                  Alert.alert('Verificación', 'No se pudo completar. Intenta nuevamente.');
                }
              }} />}
          </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </ScrollView>
  );
}

const createStyles = (theme: AppPalette) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: theme.background },
  form: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: 18, gap: 16 },
  card: { borderRadius: 18, backgroundColor: theme.card, borderColor: theme.border, borderWidth: 1, padding: 16, gap: 16 },
  title: { color: theme.text, fontSize: 19, fontWeight: '900' },
  muted: { color: theme.muted, lineHeight: 20 },
  field: { gap: 8 },
  label: { color: theme.text, fontSize: 14, fontWeight: '800' },
  input: { minHeight: 48, color: theme.text, borderColor: theme.border, borderWidth: 1, borderRadius: 12, backgroundColor: theme.soft, paddingHorizontal: 12, fontSize: 16 },
  multiline: { minHeight: 92, textAlignVertical: 'top', paddingTop: 10 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { minWidth: 42, minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 12, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.soft },
  optionChecked: { backgroundColor: theme.primary, borderColor: theme.primary },
  optionText: { color: theme.text, fontWeight: '700' },
  optionTextChecked: { color: '#fff' },
  error: { color: theme.text, borderColor: '#ef4444', borderWidth: 1, borderRadius: 12, padding: 12 },
  button: { minHeight: 50, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.primary, borderRadius: 14, paddingHorizontal: 12 },
  buttonText: { color: '#fff', fontSize: 15, fontWeight: '900' },
  disabled: { opacity: 0.65 },
  verification: { flex: 1, backgroundColor: theme.background },
});
