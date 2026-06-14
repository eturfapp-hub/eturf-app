import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type {
  OwnerTabParamList,
  OwnerDashboardStackParamList,
  OwnerBookingsStackParamList,
  OwnerSettingsStackParamList,
} from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Icon, IconName } from '../components/ui/Icon';

import OwnerDashboardScreen      from '../features/owner/screens/OwnerDashboardScreen';
import SlotManagementScreen      from '../features/owner/screens/SlotManagementScreen';
import ManualBookingScreen       from '../features/owner/screens/ManualBookingScreen';
import ManualBookingSuccessScreen from '../features/owner/screens/ManualBookingSuccessScreen';
import MyGroundsScreen           from '../features/owner/screens/MyGroundsScreen';
import AddGroundScreen           from '../features/owner/screens/AddGroundScreen';
import EditGroundScreen          from '../features/owner/screens/EditGroundScreen';
import BookingHistoryScreen      from '../features/owner/screens/BookingHistoryScreen';
import OwnerReportsScreen        from '../features/owner/screens/OwnerReportsScreen';
import OwnerSettingsScreen       from '../features/owner/screens/OwnerSettingsScreen';
import SecuritySettingsScreen    from '../features/owner/screens/SecuritySettingsScreen';
import PayoutMethodsScreen       from '../features/owner/screens/PayoutMethodsScreen';
import MFSGatewaysScreen         from '../features/owner/screens/MFSGatewaysScreen';
import AddBankAccountScreen      from '../features/owner/screens/AddBankAccountScreen';
import EditPayoutDetailsScreen   from '../features/owner/screens/EditPayoutDetailsScreen';
import OwnerEditProfileScreen    from '../features/owner/screens/OwnerEditProfileScreen';

const Tab         = createBottomTabNavigator<OwnerTabParamList>();
const DashStack   = createNativeStackNavigator<OwnerDashboardStackParamList>();
const BookStack   = createNativeStackNavigator<OwnerBookingsStackParamList>();
const SettStack   = createNativeStackNavigator<OwnerSettingsStackParamList>();

function DashboardStackNavigator() {
  return (
    <DashStack.Navigator screenOptions={{ headerShown: false }}>
      <DashStack.Screen name="OwnerDashboard"       component={OwnerDashboardScreen} />
      <DashStack.Screen name="SlotManagement"       component={SlotManagementScreen} />
      <DashStack.Screen name="ManualBooking"        component={ManualBookingScreen} />
      <DashStack.Screen name="ManualBookingSuccess" component={ManualBookingSuccessScreen} />
      <DashStack.Screen name="MyGrounds"            component={MyGroundsScreen} />
      <DashStack.Screen name="AddGround"            component={AddGroundScreen} />
      <DashStack.Screen name="EditGround"           component={EditGroundScreen} />
      <DashStack.Screen name="BookingHistory"       component={BookingHistoryScreen} />
    </DashStack.Navigator>
  );
}

function BookingsStackNavigator() {
  return (
    <BookStack.Navigator screenOptions={{ headerShown: false }}>
      <BookStack.Screen name="BookingHistory" component={BookingHistoryScreen} />
    </BookStack.Navigator>
  );
}

function SettingsStackNavigator() {
  return (
    <SettStack.Navigator screenOptions={{ headerShown: false }}>
      <SettStack.Screen name="OwnerSettings"     component={OwnerSettingsScreen} />
      <SettStack.Screen name="SecuritySettings"  component={SecuritySettingsScreen} />
      <SettStack.Screen name="PayoutMethods"     component={PayoutMethodsScreen} />
      <SettStack.Screen name="MFSGateways"       component={MFSGatewaysScreen} />
      <SettStack.Screen name="AddBankAccount"    component={AddBankAccountScreen} />
      <SettStack.Screen name="EditPayoutDetails" component={EditPayoutDetailsScreen} />
      <SettStack.Screen name="OwnerEditProfile"  component={OwnerEditProfileScreen} />
      <SettStack.Screen name="MyGrounds"         component={MyGroundsScreen} />
      <SettStack.Screen name="AddGround"         component={AddGroundScreen} />
      <SettStack.Screen name="EditGround"        component={EditGroundScreen} />
    </SettStack.Navigator>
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
      <Tab.Screen
        name="DashboardTab"
        component={DashboardStackNavigator}
        options={{ title: 'Dashboard', tabBarIcon: tabIcon('grid', 'grid-outline') }}
      />
      <Tab.Screen
        name="BookingsTab"
        component={BookingsStackNavigator}
        options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar', 'calendar-outline') }}
      />
      <Tab.Screen
        name="ReportsTab"
        component={OwnerReportsScreen}
        options={{ title: 'Reports', tabBarIcon: tabIcon('bar-chart', 'bar-chart-outline') }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsStackNavigator}
        options={{ title: 'Settings', tabBarIcon: tabIcon('settings', 'settings-outline') }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor: Colors.borderLight,
    borderTopWidth: 1,
    height: 84,
    paddingBottom: 24,
    paddingTop: 6,
  },
  tabLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    marginTop: 2,
  },
});
