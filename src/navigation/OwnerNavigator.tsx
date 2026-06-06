import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { OwnerTabParamList, OwnerDashboardStackParamList } from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Icon, IconName } from '../components/ui/Icon';

import OwnerDashboardScreen from '../features/owner/screens/OwnerDashboardScreen';
import SlotManagementScreen from '../features/owner/screens/SlotManagementScreen';
import AddGroundScreen      from '../features/owner/screens/AddGroundScreen';
import EditGroundScreen     from '../features/owner/screens/EditGroundScreen';
import MyBookingsScreen     from '../features/player/screens/MyBookingsScreen';
import { ComingSoonScreen } from '../components/shared/ComingSoonScreen';

const ReportsScreen  = () => <ComingSoonScreen title="Analytics & Reports" icon="bar-chart-outline" note="Revenue charts and weekly breakdowns land here." />;
const SettingsScreen = () => <ComingSoonScreen title="Settings" icon="settings-outline" note="Profile, notifications and payout settings." />;

const Tab       = createBottomTabNavigator<OwnerTabParamList>();
const DashStack = createNativeStackNavigator<OwnerDashboardStackParamList>();

function DashboardStackNavigator() {
  return (
    <DashStack.Navigator screenOptions={{ headerShown: false }}>
      <DashStack.Screen name="OwnerDashboard" component={OwnerDashboardScreen} />
      <DashStack.Screen name="SlotManagement" component={SlotManagementScreen} />
      <DashStack.Screen name="AddGround"      component={AddGroundScreen} />
      <DashStack.Screen name="EditGround"     component={EditGroundScreen} />
    </DashStack.Navigator>
  );
}

function tabIcon(active: IconName, inactive: IconName) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <Icon name={focused ? active : inactive} size={24} color={color} />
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
        tabBarItemStyle: { paddingTop: 6 },
      }}
    >
      <Tab.Screen name="DashboardTab" component={DashboardStackNavigator}
        options={{ title: 'Dashboard', tabBarIcon: tabIcon('grid', 'grid-outline') }} />
      <Tab.Screen name="BookingsTab"  component={MyBookingsScreen}
        options={{ title: 'Bookings',  tabBarIcon: tabIcon('calendar', 'calendar-outline') }} />
      <Tab.Screen name="ReportsTab"   component={ReportsScreen}
        options={{ title: 'Reports',   tabBarIcon: tabIcon('bar-chart', 'bar-chart-outline') }} />
      <Tab.Screen name="SettingsTab"  component={SettingsScreen}
        options={{ title: 'Settings',  tabBarIcon: tabIcon('settings', 'settings-outline') }} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar:   { backgroundColor: Colors.card, borderTopColor: Colors.borderLight, borderTopWidth: 1, height: 84, paddingBottom: 24, paddingTop: 6 },
  tabLabel: { fontFamily: Typography.Fonts.bodySemiBold, fontSize: Typography.fontSize.xs, marginTop: 2 },
});
