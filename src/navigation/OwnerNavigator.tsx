import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type {
  OwnerTabParamList,
  OwnerDashboardStackParamList,
  OwnerGroundsStackParamList,
  OwnerSettingsStackParamList,
} from '../types/navigation';
import { useAuthStore } from '../store/authStore';
import { useStaffAccessStore, useAccess } from '../store/staffAccessStore';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing } from '../theme/spacing';
import { IconName } from '../components/ui/Icon';
import { TabBarIcon } from '../components/ui/TabBarIcon';
import { TabBarButton } from '../components/ui/TabBarButton';

import OwnerDashboardScreen      from '../features/owner/screens/OwnerDashboardScreen';
import OwnerNotificationsScreen  from '../features/owner/screens/OwnerNotificationsScreen';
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
import ChangeEmailScreen         from '../features/shared/screens/ChangeEmailScreen';
import TaxDocumentsScreen        from '../features/owner/screens/TaxDocumentsScreen';
import BusinessDetailsScreen     from '../features/owner/screens/BusinessDetailsScreen';
import ContactSupportScreen      from '../features/owner/screens/ContactSupportScreen';
import LegalScreen               from '../features/owner/screens/LegalScreen';
import OwnerGroundDetailsScreen  from '../features/owner/screens/OwnerGroundDetailsScreen';
import OwnerReviewsScreen        from '../features/owner/screens/OwnerReviewsScreen';
import StaffManagementScreen    from '../features/owner/screens/StaffManagementScreen';

const Tab         = createBottomTabNavigator<OwnerTabParamList>();
const DashStack   = createNativeStackNavigator<OwnerDashboardStackParamList>();
const GroundStack = createNativeStackNavigator<OwnerGroundsStackParamList>();
const SettStack   = createNativeStackNavigator<OwnerSettingsStackParamList>();

function DashboardStackNavigator() {
  return (
    <DashStack.Navigator screenOptions={{ headerShown: false }}>
      <DashStack.Screen name="OwnerDashboard"       component={OwnerDashboardScreen} />
      <DashStack.Screen name="OwnerNotifications"   component={OwnerNotificationsScreen} />
      <DashStack.Screen name="SlotManagement"       component={SlotManagementScreen} />
      <DashStack.Screen name="ManualBooking"        component={ManualBookingScreen} />
      <DashStack.Screen name="ManualBookingSuccess" component={ManualBookingSuccessScreen} />
      <DashStack.Screen name="MyGrounds"            component={MyGroundsScreen} />
      <DashStack.Screen name="AddGround"            component={AddGroundScreen} />
      <DashStack.Screen name="EditGround"           component={EditGroundScreen} />
      <DashStack.Screen name="OwnerGroundDetails"   component={OwnerGroundDetailsScreen} />
      <DashStack.Screen name="BookingHistory"       component={BookingHistoryScreen} />
      <DashStack.Screen name="OwnerReviews"         component={OwnerReviewsScreen} />
    </DashStack.Navigator>
  );
}

function GroundsStackNavigator() {
  return (
    <GroundStack.Navigator screenOptions={{ headerShown: false }}>
      <GroundStack.Screen name="MyGrounds"          component={MyGroundsScreen} />
      <GroundStack.Screen name="OwnerGroundDetails" component={OwnerGroundDetailsScreen} />
      <GroundStack.Screen name="AddGround"          component={AddGroundScreen} />
      <GroundStack.Screen name="EditGround"         component={EditGroundScreen} />
    </GroundStack.Navigator>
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
      <SettStack.Screen name="ChangeEmail"       component={ChangeEmailScreen} />
      <SettStack.Screen name="MyGrounds"         component={MyGroundsScreen} />
      <SettStack.Screen name="AddGround"         component={AddGroundScreen} />
      <SettStack.Screen name="EditGround"        component={EditGroundScreen} />
      <SettStack.Screen name="OwnerGroundDetails" component={OwnerGroundDetailsScreen} />
      <SettStack.Screen name="OwnerReviews"       component={OwnerReviewsScreen} />
      <SettStack.Screen name="TaxDocuments"      component={TaxDocumentsScreen} />
      <SettStack.Screen name="BusinessDetails"   component={BusinessDetailsScreen} />
      <SettStack.Screen name="StaffManagement"   component={StaffManagementScreen} />
      <SettStack.Screen name="ContactSupport"    component={ContactSupportScreen} />
      <SettStack.Screen name="Legal"             component={LegalScreen} />
    </SettStack.Navigator>
  );
}

function tabIcon(active: IconName, inactive: IconName) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <TabBarIcon active={active} inactive={inactive} focused={focused} color={color} />
  );
}

const tabBarButton = (props: any) => <TabBarButton {...props} />;

export default function OwnerNavigator() {
  const userId = useAuthStore((s) => s.user?._id);
  const { isStaff, can } = useAccess();
  const loadStaffAccess = useStaffAccessStore((s) => s.load);
  const resetStaffAccess = useStaffAccessStore((s) => s.reset);

  // Staff: fetch what they are allowed to do. Reloaded when the signed-in person changes; owners need nothing.
  useEffect(() => {
    if (isStaff) loadStaffAccess(); else resetStaffAccess();
  }, [isStaff, userId]);

  // Revenue reports are for owners, and for staff holding view_financials on at least one venue (D-10).
  const showReports = !isStaff || can('view_financials');

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor:   Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarAllowFontScaling: false,
        tabBarItemStyle: { paddingTop: 6 },
        tabBarButton,
      }}
    >
      <Tab.Screen
        name="DashboardTab"
        component={DashboardStackNavigator}
        options={{ title: 'Dashboard', tabBarIcon: tabIcon('grid', 'grid-outline') }}
      />
      <Tab.Screen
        name="GroundsTab"
        component={GroundsStackNavigator}
        options={{ title: 'My Grounds', tabBarIcon: tabIcon('football', 'football-outline') }}
      />
      {showReports && (
        <Tab.Screen
          name="ReportsTab"
          component={OwnerReportsScreen}
          options={{ title: 'Reports', tabBarIcon: tabIcon('bar-chart', 'bar-chart-outline') }}
        />
      )}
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
    borderTopWidth: 2,
    height: 84,
    paddingBottom: 24,
    paddingTop: 6,
    paddingHorizontal: Spacing[4],
  },
  tabLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    marginTop: 3,
    backgroundColor: 'transparent',
  },
});
