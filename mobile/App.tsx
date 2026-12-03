import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { PreferencesProvider, usePreferences } from './src/context/PreferencesContext';
import { TourismContentProvider } from './src/context/TourismContentContext';
import AppNavigator from './src/navigation/AppNavigator';
import { PushSubscription } from './src/services/push';
import './src/locales/i18n'; // Inicializar traducciones

function AppShell() {
  const { darkMode } = usePreferences();

  return (
    <>
      <AppNavigator />
      <PushSubscription />
      <StatusBar style={darkMode ? 'light' : 'dark'} />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AuthProvider>
        <PreferencesProvider>
          <TourismContentProvider>
            <AppShell />
          </TourismContentProvider>
        </PreferencesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
