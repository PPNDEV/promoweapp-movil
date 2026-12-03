import { Alert, Platform } from 'react-native';

export function confirmAction(title: string, message: string, action: () => void, destructive = false) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) action();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Confirmar', style: destructive ? 'destructive' : 'default', onPress: action },
  ]);
}
