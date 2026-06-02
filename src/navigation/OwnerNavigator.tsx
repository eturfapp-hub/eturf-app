import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { OwnerTabParamList, OwnerDashboardStackParamList } from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

import OwnerDashboardScreen from '../features/owner/screens/OwnerDashboardScreen';
import SlotManagementScreen from '../features/owner/screens/SlotManagementScreen';
import AddGroundScreen      from '../features/owner/screens/AddGroundScreen';
import EditGroundScreen     from '../features/owner/screens/EditGroundScreen';
import MyBookingsScreen     from '../features/player/screens/MyBookingsScreen';

const Tab          = createBottomTabNavigator<OwnerTabParamList>();
const DashStack    = createNativeStackNavigator<OwnerDashboardStackParamList>();

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
}

function DashboardStackNavigator() {
  return (
    <DashStack.Navigator screenOptions={{ headerShown: false }}>
      <DashStack.Screen name="OwnerDashboard"  component={OwnerDashboardScreen} />
      <DashStack.Screen name="SlotManagement"  component={SlotManagementScreen} />
      <DashStack.Screen name="AddGround"       component={AddGroundScreen} />
      <DashStack.Screen name="EditGround"      component={EditGroundScreen} />
    </DashStack.Navigator>
  );
}

export default function OwnerNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor:   Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: styles.tabLabel,
      }}
    >
      <Tab.Screen name="DashboardTab" component={DashboardStackNavigator}
        options={{ title: 'Dashboard', tabBarIcon: ({ focused }) => <TabIcon emoji="📊" focused={focused} /> }} />
      <Tab.Screen name="BookingsTab"  component={MyBookingsScreen}
        options={{ title: 'Bookings',  tabBarIcon: ({ focused }) => <TabIcon emoji="📅" focused={focused} /> }} />
      <Tab.Screen name="ReportsTab"   component={OwnerDashboardScreen}
        options={{ title: 'Reports',   tabBarIcon: ({ focused }) => <TabIcon emoji="📈" focused={focused} /> }} />
      <Tab.Screen name="SettingsTab"  component={OwnerDashboardScreen}
        options={{ title: 'Settings',  tabBarIcon: ({ focused }) => <TabIcon emoji="⚙️" focused={focused} /> }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar:   { backgroundColor: Colors.white, borderTopColor: Colors.border, borderTopWidth: 1, height: 60, paddingBottom: 8 },
  tabLabel: { fontSize: Typography.fontSize.xs, fontWeight: Typography.fontWeight.medium },
});
