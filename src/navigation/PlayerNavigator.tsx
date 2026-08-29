import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type {
  PlayerTabParamList, PlayerHomeStackParamList, PlayerNearMeStackParamList,
  PlayerBookingsStackParamList, PlayerProfileStackParamList,
} from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { Spacing } from '../theme/spacing';
import { IconName } from '../components/ui/Icon';
import { TabBarIcon } from '../components/ui/TabBarIcon';
import { TabBarButton } from '../components/ui/TabBarButton';

// Screens
import HomeScreen            from '../features/player/screens/HomeScreen';
import NearMeScreen          from '../features/player/screens/NearMeScreen';
import NotificationsScreen   from '../features/player/screens/NotificationsScreen';
import GroundDetailsScreen   from '../features/player/screens/GroundDetailsScreen';
import BookingCheckoutScreen from '../features/player/screens/BookingCheckoutScreen';
import BookingConfirmScreen  from '../features/player/screens/BookingConfirmScreen';
import RateMatchScreen       from '../features/player/screens/RateMatchScreen';
import MyBookingsScreen      from '../features/player/screens/MyBookingsScreen';
// import FriendsScreen         from '../features/player/screens/FriendsScreen'; // Friends feature on hold
import UserProfileScreen     from '../features/player/screens/UserProfileScreen';
import EditProfileScreen     from '../features/player/screens/EditProfileScreen';
import PointsScreen          from '../features/player/screens/PointsScreen';
import ReferralCodeScreen    from '../features/player/screens/ReferralCodeScreen';
import OffersScreen          from '../features/player/screens/OffersScreen';
import FavoritesScreen       from '../features/player/screens/FavoritesScreen';
import SupportScreen         from '../features/player/screens/SupportScreen';
import LegalDocumentsScreen  from '../features/player/screens/LegalDocumentsScreen';
import LegalScreen           from '../features/owner/screens/LegalScreen';
import SupportTopicScreen    from '../features/player/screens/SupportTopicScreen';
import SupportArticleScreen  from '../features/player/screens/SupportArticleScreen';
import IdentityVerificationScreen from '../features/owner/screens/IdentityVerificationScreen';
import GroundDetailsFormScreen    from '../features/owner/screens/GroundDetailsFormScreen';

const Tab          = createBottomTabNavigator<PlayerTabParamList>();
const HomeStack    = createNativeStackNavigator<PlayerHomeStackParamList>();
const NearMeStack  = createNativeStackNavigator<PlayerNearMeStackParamList>();
const BookingsStack= createNativeStackNavigator<PlayerBookingsStackParamList>();
const ProfileStack = createNativeStackNavigator<PlayerProfileStackParamList>();

const noHeader = { headerShown: false } as const;

function HomeStackNavigator() {
  return (
    <HomeStack.Navigator screenOptions={noHeader}>
      <HomeStack.Screen name="Home"            component={HomeScreen} />
      <HomeStack.Screen name="Notifications"   component={NotificationsScreen} />
      <HomeStack.Screen name="GroundDetails"   component={GroundDetailsScreen} />
      <HomeStack.Screen name="BookingCheckout" component={BookingCheckoutScreen} />
      <HomeStack.Screen name="BookingConfirm"  component={BookingConfirmScreen} />
      <HomeStack.Screen name="RateMatch"       component={RateMatchScreen} />
    </HomeStack.Navigator>
  );
}

function NearMeStackNavigator() {
  return (
    <NearMeStack.Navigator screenOptions={noHeader}>
      <NearMeStack.Screen name="NearMe"          component={NearMeScreen} />
      <NearMeStack.Screen name="GroundDetails"   component={GroundDetailsScreen} />
      <NearMeStack.Screen name="BookingCheckout" component={BookingCheckoutScreen} />
      <NearMeStack.Screen name="BookingConfirm"  component={BookingConfirmScreen} />
      <NearMeStack.Screen name="RateMatch"       component={RateMatchScreen} />
    </NearMeStack.Navigator>
  );
}

function BookingsStackNavigator() {
  return (
    <BookingsStack.Navigator screenOptions={noHeader}>
      <BookingsStack.Screen name="MyBookings" component={MyBookingsScreen} />
      <BookingsStack.Screen name="RateMatch"  component={RateMatchScreen} />
    </BookingsStack.Navigator>
  );
}

function ProfileStackNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={noHeader}>
      <ProfileStack.Screen name="Profile"      component={UserProfileScreen} />
      <ProfileStack.Screen name="EditProfile"  component={EditProfileScreen} />
      {/* <ProfileStack.Screen name="Friends"      component={FriendsScreen} /> */}
      <ProfileStack.Screen name="Points"       component={PointsScreen} />
      <ProfileStack.Screen name="ReferralCode" component={ReferralCodeScreen} />
      <ProfileStack.Screen name="Offers"       component={OffersScreen} />
      <ProfileStack.Screen name="Favorites"    component={FavoritesScreen} />
      <ProfileStack.Screen name="Support"        component={SupportScreen} />
      <ProfileStack.Screen name="SupportTopic"   component={SupportTopicScreen} />
      <ProfileStack.Screen name="SupportArticle" component={SupportArticleScreen} />
      <ProfileStack.Screen name="LegalDocuments" component={LegalDocumentsScreen} />
      <ProfileStack.Screen name="Legal"          component={LegalScreen} />
      <ProfileStack.Screen name="OwnerVerifyIdentity" component={IdentityVerificationScreen} />
      <ProfileStack.Screen name="OwnerGroundDetails"  component={GroundDetailsFormScreen} />
    </ProfileStack.Navigator>
  );
}

function tabIcon(active: IconName, inactive: IconName) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <TabBarIcon active={active} inactive={inactive} focused={focused} color={color} />
  );
}

const tabBarButton = (props: any) => <TabBarButton {...props} />;

export default function PlayerNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarActiveTintColor:   Colors.primary,
        tabBarInactiveTintColor: Colors.textTertiary,
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: { paddingTop: 6 },
        tabBarButton,
      }}
    >
      <Tab.Screen name="HomeTab"     component={HomeStackNavigator}
        options={{ title: 'Home',     tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tab.Screen name="NearMeTab"   component={NearMeStackNavigator}
        options={{ title: 'Near Me',  tabBarIcon: tabIcon('location', 'location-outline') }} />
      <Tab.Screen name="BookingsTab" component={BookingsStackNavigator}
        options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar', 'calendar-outline') }} />
      <Tab.Screen name="ProfileTab"  component={ProfileStackNavigator}
        options={{ title: 'Profile',  tabBarIcon: tabIcon('person', 'person-outline') }}
        listeners={({ navigation }) => ({
          // Cross-tab jumps (e.g. a Home promo banner pushing "Offers" into this tab's stack)
          // otherwise leave that screen stuck as this tab's state — tapping the Profile icon
          // should always land on Profile itself. preventDefault stops the default tabPress
          // action from also firing and racing with this reset.
          tabPress: (e: any) => {
            e.preventDefault();
            (navigation as any).navigate('ProfileTab', { screen: 'Profile' });
          },
        })} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor:  Colors.borderLight,
    borderTopWidth:  1,
    height:          84,
    paddingBottom:   24,
    paddingTop:      6,
    paddingHorizontal: Spacing[4],
  },
  tabLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    marginTop: 2,
  },
});
import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type {
  PlayerTabParamList, PlayerHomeStackParamList, PlayerNearMeStackParamList,
  PlayerBookingsStackParamList, PlayerProfileStackParamList,
} from '../types/navigation';
import { Colors } from '../theme/colors';
import { Typography } from '../theme/typography';
import { IconName } from '../components/ui/Icon';
import { TabBarIcon } from '../components/ui/TabBarIcon';

// Screens
import HomeScreen            from '../features/player/screens/HomeScreen';
import NearMeScreen          from '../features/player/screens/NearMeScreen';
import NotificationsScreen   from '../features/player/screens/NotificationsScreen';
import GroundDetailsScreen   from '../features/player/screens/GroundDetailsScreen';
import BookingCheckoutScreen from '../features/player/screens/BookingCheckoutScreen';
import BookingConfirmScreen  from '../features/player/screens/BookingConfirmScreen';
import RateMatchScreen       from '../features/player/screens/RateMatchScreen';
import MyBookingsScreen      from '../features/player/screens/MyBookingsScreen';
// import FriendsScreen         from '../features/player/screens/FriendsScreen'; // Friends feature on hold
import UserProfileScreen     from '../features/player/screens/UserProfileScreen';
import EditProfileScreen     from '../features/player/screens/EditProfileScreen';
import PointsScreen          from '../features/player/screens/PointsScreen';
import ReferralCodeScreen    from '../features/player/screens/ReferralCodeScreen';
import OffersScreen          from '../features/player/screens/OffersScreen';
import FavoritesScreen       from '../features/player/screens/FavoritesScreen';
import SupportScreen         from '../features/player/screens/SupportScreen';
import LegalDocumentsScreen  from '../features/player/screens/LegalDocumentsScreen';
import LegalScreen           from '../features/owner/screens/LegalScreen';
import SupportTopicScreen    from '../features/player/screens/SupportTopicScreen';
import SupportArticleScreen  from '../features/player/screens/SupportArticleScreen';
import IdentityVerificationScreen from '../features/owner/screens/IdentityVerificationScreen';
import GroundDetailsFormScreen    from '../features/owner/screens/GroundDetailsFormScreen';

const Tab          = createBottomTabNavigator<PlayerTabParamList>();
const HomeStack    = createNativeStackNavigator<PlayerHomeStackParamList>();
const NearMeStack  = createNativeStackNavigator<PlayerNearMeStackParamList>();
const BookingsStack= createNativeStackNavigator<PlayerBookingsStackParamList>();
const ProfileStack = createNativeStackNavigator<PlayerProfileStackParamList>();

const noHeader = { headerShown: false } as const;

function HomeStackNavigator() {
  return (
    <HomeStack.Navigator screenOptions={noHeader}>
      <HomeStack.Screen name="Home"            component={HomeScreen} />
      <HomeStack.Screen name="Notifications"   component={NotificationsScreen} />
      <HomeStack.Screen name="GroundDetails"   component={GroundDetailsScreen} />
      <HomeStack.Screen name="BookingCheckout" component={BookingCheckoutScreen} />
      <HomeStack.Screen name="BookingConfirm"  component={BookingConfirmScreen} />
      <HomeStack.Screen name="RateMatch"       component={RateMatchScreen} />
    </HomeStack.Navigator>
  );
}

function NearMeStackNavigator() {
  return (
    <NearMeStack.Navigator screenOptions={noHeader}>
      <NearMeStack.Screen name="NearMe"          component={NearMeScreen} />
      <NearMeStack.Screen name="GroundDetails"   component={GroundDetailsScreen} />
      <NearMeStack.Screen name="BookingCheckout" component={BookingCheckoutScreen} />
      <NearMeStack.Screen name="BookingConfirm"  component={BookingConfirmScreen} />
      <NearMeStack.Screen name="RateMatch"       component={RateMatchScreen} />
    </NearMeStack.Navigator>
  );
}

function BookingsStackNavigator() {
  return (
    <BookingsStack.Navigator screenOptions={noHeader}>
      <BookingsStack.Screen name="MyBookings" component={MyBookingsScreen} />
      <BookingsStack.Screen name="RateMatch"  component={RateMatchScreen} />
    </BookingsStack.Navigator>
  );
}

function ProfileStackNavigator() {
  return (
    <ProfileStack.Navigator screenOptions={noHeader}>
      <ProfileStack.Screen name="Profile"      component={UserProfileScreen} />
      <ProfileStack.Screen name="EditProfile"  component={EditProfileScreen} />
      {/* <ProfileStack.Screen name="Friends"      component={FriendsScreen} /> */}
      <ProfileStack.Screen name="Points"       component={PointsScreen} />
      <ProfileStack.Screen name="ReferralCode" component={ReferralCodeScreen} />
      <ProfileStack.Screen name="Offers"       component={OffersScreen} />
      <ProfileStack.Screen name="Favorites"    component={FavoritesScreen} />
      <ProfileStack.Screen name="Support"        component={SupportScreen} />
      <ProfileStack.Screen name="SupportTopic"   component={SupportTopicScreen} />
      <ProfileStack.Screen name="SupportArticle" component={SupportArticleScreen} />
      <ProfileStack.Screen name="LegalDocuments" component={LegalDocumentsScreen} />
      <ProfileStack.Screen name="Legal"          component={LegalScreen} />
      <ProfileStack.Screen name="OwnerVerifyIdentity" component={IdentityVerificationScreen} />
      <ProfileStack.Screen name="OwnerGroundDetails"  component={GroundDetailsFormScreen} />
    </ProfileStack.Navigator>
  );
}

function tabIcon(active: IconName, inactive: IconName) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <TabBarIcon active={active} inactive={inactive} focused={focused} color={color} />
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
        tabBarItemStyle: { paddingTop: 6 },
      }}
    >
      <Tab.Screen name="HomeTab"     component={HomeStackNavigator}
        options={{ title: 'Home',     tabBarIcon: tabIcon('home', 'home-outline') }} />
      <Tab.Screen name="NearMeTab"   component={NearMeStackNavigator}
        options={{ title: 'Near Me',  tabBarIcon: tabIcon('location', 'location-outline') }} />
      <Tab.Screen name="BookingsTab" component={BookingsStackNavigator}
        options={{ title: 'Bookings', tabBarIcon: tabIcon('calendar', 'calendar-outline') }} />
      <Tab.Screen name="ProfileTab"  component={ProfileStackNavigator}
        options={{ title: 'Profile',  tabBarIcon: tabIcon('person', 'person-outline') }}
        listeners={({ navigation }) => ({
          // Cross-tab jumps (e.g. a Home promo banner pushing "Offers" into this tab's stack)
          // otherwise leave that screen stuck as this tab's state — tapping the Profile icon
          // should always land on Profile itself. preventDefault stops the default tabPress
          // action from also firing and racing with this reset.
          tabPress: (e: any) => {
            e.preventDefault();
            (navigation as any).navigate('ProfileTab', { screen: 'Profile' });
          },
        })} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Colors.card,
    borderTopColor:  Colors.borderLight,
    borderTopWidth:  1,
    height:          84,
    paddingBottom:   24,
    paddingTop:      6,
  },
  tabLabel: {
    fontFamily: Typography.Fonts.bodySemiBold,
    fontSize: Typography.fontSize.xs,
    marginTop: 2,
  },
});
