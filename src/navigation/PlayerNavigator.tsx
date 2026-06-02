import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { PlayerTabParamList, PlayerHomeStackParamList, PlayerProfileStackParamList } from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';

// Screens
import HomeScreen          from '../features/player/screens/HomeScreen';
import GroundDetailsScreen from '../features/player/screens/GroundDetailsScreen';
import RateMatchScreen     from '../features/player/screens/RateMatchScreen';
import MyBookingsScreen    from '../features/player/screens/MyBookingsScreen';
import FriendsScreen       from '../features/player/screens/FriendsScreen';
import UserProfileScreen   from '../features/player/screens/UserProfileScreen';
import EditProfileScreen   from '../features/player/screens/EditProfileScreen';
import PointsScreen        from '../features/player/screens/PointsScreen';
import ReferralCodeScreen  from '../features/player/screens/ReferralCodeScreen';
import SupportScreen       from '../features/player/screens/SupportScreen';

const Tab    = createBottomTabNavigator<PlayerTabParamList>();
const HomeStack    = createNativeStackNavigator<PlayerHomeStackParamList>();
const ProfileStack = createNativeStackNavigator<PlayerProfileStackParamList>();

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return (
    <View style={{ alignItems: 'center' }}>
      <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>
    </View>
  );
}

function HomeStackNavigator() {
  return (
    <HomeStack.Navigator screenOptions={{ headerShown: false }}>
      <HomeStack.Screen name="Home"           component={HomeScreen} />
      <HomeStack.Screen name="GroundDetails"  component={GroundDetailsScreen} />
      <HomeStack.Screen name="RateMatch"      component={RateMatchScreen} />
    </HomeStack.Navigator>
  );
}

function ProfileStackNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="Profile"      component={UserProfileScreen} />
      <ProfileStack.Screen name="EditProfile"  component={EditProfileScreen} />
      <ProfileStack.Screen name="Friends"      component={FriendsScreen} />
      <ProfileStack.Screen name="Points"       component={PointsScreen} />
      <ProfileStack.Screen name="ReferralCode" component={ReferralCodeScreen} />
      <ProfileStack.Screen name="Support"      component={SupportScreen} />
    </ProfileStack.Navigator>
  );
}

export default function PlayerNavigator() {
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
      <Tab.Screen
        name="HomeTab"
        component={HomeStackNavigator}
        options={{ title: 'Home', tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} /> }}
      />
      <Tab.Screen
        name="ExploreTab"
        component={HomeScreen}
        options={{ title: 'Explore', tabBarIcon: ({ focused }) => <TabIcon emoji="🔍" focused={focused} /> }}
      />
      <Tab.Screen
        name="BookingsTab"
        component={MyBookingsScreen}
        options={{ title: 'Bookings', tabBarIcon: ({ focused }) => <TabIcon emoji="📅" focused={focused} /> }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileStackNavigator}
        options={{ title: 'Profile', tabBarIcon: ({ focused }) => <TabIcon emoji="👤" focused={focused} /> }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.white,
    borderTopColor:  Colors.border,
    borderTopWidth:  1,
    height:          60,
    paddingBottom:   8,
  },
  tabLabel: {
    fontSize: Typography.fontSize.xs,
    fontWeight: Typography.fontWeight.medium,
  },
});
