import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppPalette } from '../theme';

import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AdminContenidoScreen from '../screens/admin/AdminContenidoScreen';
import GenericAdminScreen from '../screens/admin/GenericAdminScreen';
import AdminMensajesScreen from '../screens/admin/AdminMensajesScreen';
import AdminUsuariosScreen from '../screens/admin/AdminUsuariosScreen';
import ValidateAccountsScreen from '../screens/admin/ValidateAccountsScreen';
import AdminModerationScreen from '../screens/admin/AdminModerationScreen';
import AdminPushScreen from '../screens/admin/AdminPushScreen';
import AdminSurveysScreen from '../screens/admin/AdminSurveysScreen';
import { AccountSettingsScreen } from '../screens/tourist/TouristSettingsScreen';
import TouristNavigator from './TouristNavigator';
import NotificationDestinationScreen from '../screens/tourist/NotificationDestinationScreen';
import PublicFormScreen from '../screens/tourist/PublicFormScreen';
import PlaceDetailsScreen from '../screens/tourist/PlaceDetailsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function ContenidoStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ContenidoList" component={AdminContenidoScreen} />
      <Stack.Screen name="GenericAdminScreen" component={GenericAdminScreen} />
    </Stack.Navigator>
  );
}

function DashboardStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardMain" component={AdminDashboardScreen} />
      <Stack.Screen name="ValidateAccountsScreen" component={ValidateAccountsScreen} />
      <Stack.Screen name="AdminModerationScreen" component={AdminModerationScreen} />
      <Stack.Screen name="AdminReviewScreen" component={AdminModerationScreen} initialParams={{ kind: 'review' }} />
      <Stack.Screen name="AdminPushScreen" component={AdminPushScreen} />
      <Stack.Screen name="AdminSurveysScreen" component={AdminSurveysScreen} />
    </Stack.Navigator>
  );
}

function AdminTabs() {
  const theme = useAppPalette();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'home';
          if (route.name === 'Inicio') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'Contenido') iconName = focused ? 'list' : 'list-outline';
          else if (route.name === 'Mensajes') iconName = focused ? 'mail' : 'mail-outline';
          else if (route.name === 'Usuarios') iconName = focused ? 'people' : 'people-outline';
          return <Ionicons name={iconName as any} size={size} color={color} />;
        },
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          height: 66 + bottom,
          paddingTop: 8,
          paddingBottom: 8 + bottom,
          backgroundColor: theme.card,
          borderTopColor: theme.border,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '800' },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Inicio" component={DashboardStack} />
      <Tab.Screen name="Contenido" component={ContenidoStack} />
      <Tab.Screen name="Mensajes" component={AdminMensajesScreen} />
      <Tab.Screen name="Usuarios" component={AdminUsuariosScreen} />
    </Tab.Navigator>
  );
}

export default function AdminNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="AdminTabs" component={AdminTabs} />
      <Stack.Screen name="AppSettings" component={AccountSettingsScreen} />
      <Stack.Screen name="PublicPortal" component={TouristNavigator} />
      <Stack.Screen name="NotificationDestination" component={NotificationDestinationScreen} />
      <Stack.Screen name="PublicForm" component={PublicFormScreen} />
      <Stack.Screen name="PlaceDetailsScreen" component={PlaceDetailsScreen} />
    </Stack.Navigator>
  );
}
