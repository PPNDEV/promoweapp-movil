import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardEditor from '../screens/editor/DashboardEditor';
import CreateContentScreen from '../screens/editor/CreateContentScreen';
import { AccountSettingsScreen } from '../screens/tourist/TouristSettingsScreen';
import TouristNavigator from './TouristNavigator';
import NotificationDestinationScreen from '../screens/tourist/NotificationDestinationScreen';
import PublicFormScreen from '../screens/tourist/PublicFormScreen';
import PlaceDetailsScreen from '../screens/tourist/PlaceDetailsScreen';

const Stack = createNativeStackNavigator();

export default function EditorNavigator() {
  return (
    <Stack.Navigator initialRouteName="DashboardEditor" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardEditor" component={DashboardEditor} />
      <Stack.Screen name="CreateContentScreen" component={CreateContentScreen} />
      <Stack.Screen name="AppSettings" component={AccountSettingsScreen} />
      <Stack.Screen name="PublicPortal" component={TouristNavigator} />
      <Stack.Screen name="NotificationDestination" component={NotificationDestinationScreen} />
      <Stack.Screen name="PublicForm" component={PublicFormScreen} />
      <Stack.Screen name="PlaceDetailsScreen" component={PlaceDetailsScreen} />
    </Stack.Navigator>
  );
}
