import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../types/navigation';
import { Colors } from '../theme/colors';

import WelcomeScreen      from '../features/auth/screens/WelcomeScreen';
import PhoneLoginScreen   from '../features/auth/screens/PhoneLoginScreen';
import OTPScreen          from '../features/auth/screens/OTPScreen';
import RoleSelectionScreen from '../features/auth/screens/RoleSelectionScreen';
import ProfileSetupScreen from '../features/auth/screens/ProfileSetupScreen';

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Colors.background },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="Welcome"      component={WelcomeScreen} />
      <Stack.Screen name="PhoneLogin"   component={PhoneLoginScreen} />
      <Stack.Screen name="OTP"          component={OTPScreen} />
      <Stack.Screen name="RoleSelect"   component={RoleSelectionScreen} />
      <Stack.Screen name="ProfileSetup" component={ProfileSetupScreen} />
    </Stack.Navigator>
  );
}
