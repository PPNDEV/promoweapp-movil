import React, { useCallback, useRef, useState } from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer, useNavigationContainerRef } from '@react-navigation/native';
import type { Route } from '@react-navigation/native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import AppHeader from '../components/AppHeader';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { activeHeaderTitle, hasStackHistory } from './headerState';
import { usePushDestinations } from '../services/push';
import UnverifiedScreen from '../screens/UnverifiedScreen';

import EditorNavigator from './EditorNavigator';
import TouristNavigator from './TouristNavigator';
import AdminNavigator from './AdminNavigator';


type HeaderDestinations = {
  TouristTabs: { screen: 'Ajustes' };
  AppSettings: undefined;
  NotificationDestination: { path: string };
};

export default function AppNavigator() {
  const { user, loading } = useAuth();
  const { darkMode, language } = usePreferences();
  const navigation = useNavigationContainerRef<HeaderDestinations>();
  const pendingNotification = useRef<string | null>(null);
  const openNotification = useCallback((path: string) => {
    if (navigation.isReady()) navigation.navigate('NotificationDestination', { path });
    else pendingNotification.current = path;
  }, [navigation]);
  usePushDestinations(openNotification);
  const [header, setHeader] = useState<{ route?: Route<string>; showBack: boolean }>({ showBack: false });
  const admin = user?.role === 'administrador';
  const editor = user?.role === 'editor';
  const activeRoute = loading ? undefined : header.route;
  const settingsActive = activeRoute?.name === 'Ajustes' || activeRoute?.name === 'AppSettings';
  const theme = darkMode ? DarkTheme : DefaultTheme;

  const syncHeader = () => {
    if (pendingNotification.current && navigation.isReady()) {
      const path = pendingNotification.current;
      pendingNotification.current = null;
      navigation.navigate('NotificationDestination', { path });
    }
    setHeader({ route: navigation.getCurrentRoute(), showBack: hasStackHistory(navigation.getRootState()) });
  };

  const openSettings = () => {
    if (!navigation.isReady() || settingsActive) return;
    const root = navigation.getRootState();
    if (root.routes[root.index]?.name === 'TouristTabs') {
      navigation.navigate('TouristTabs', { screen: 'Ajustes' });
    } else {
      navigation.navigate('AppSettings');
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <AppHeader
        title={activeHeaderTitle(activeRoute, language, admin ? 'DashboardMain' : editor ? 'DashboardEditor' : 'Inicio')}
        settingsActive={settingsActive}
        onSettings={loading ? undefined : openSettings}
        onBack={!loading && header.showBack ? () => {
          if (navigation.canGoBack()) navigation.goBack();
        } : undefined}
      />
      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color="#0891b2" />
        </View>
      ) : user?.requiresEmailVerification ? <UnverifiedScreen /> : (
        <NavigationContainer key={`${user?.uid || 'visitor'}:${user?.role || 'visualizador'}`} ref={navigation} theme={theme} onReady={syncHeader} onStateChange={syncHeader}>
          {admin ? <AdminNavigator /> : editor ? <EditorNavigator /> : <TouristNavigator />}
        </NavigationContainer>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
