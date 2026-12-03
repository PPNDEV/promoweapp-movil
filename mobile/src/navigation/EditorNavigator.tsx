import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardEditor from '../screens/editor/DashboardEditor';
import CreateContentScreen from '../screens/editor/CreateContentScreen';
import { AccountSettingsScreen } from '../screens/tourist/TouristSettingsScreen';

const Stack = createNativeStackNavigator();

export default function EditorNavigator() {
  return (
    <Stack.Navigator initialRouteName="DashboardEditor" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="DashboardEditor" component={DashboardEditor} />
      <Stack.Screen name="CreateContentScreen" component={CreateContentScreen} />
      <Stack.Screen name="AppSettings" component={AccountSettingsScreen} />
    </Stack.Navigator>
  );
}
