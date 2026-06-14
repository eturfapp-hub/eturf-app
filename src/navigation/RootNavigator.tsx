import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../types/navigation';
import { useAuthStore } from '../store/authStore';

import AuthNavigator   from './AuthNavigator';
import PlayerNavigator from './PlayerNavigator';
import OwnerNavigator  from './OwnerNavigator';

const Root = createNativeStackNavigator<RootStackParamList>();

export default function RootNavigator() {
  const { isLoggedIn, role } = useAuthStore();

  return (
    <Root.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
      {isLoggedIn && role === 'owner' ? (
        <Root.Screen name="Owner"  component={OwnerNavigator} />
      ) : (
        <Root.Screen name="Player" component={PlayerNavigator} />
      )}
      {!isLoggedIn && (
        <Root.Screen
          name="Auth"
          component={AuthNavigator}
          options={{ animation: 'slide_from_bottom' }}
        />
      )}
    </Root.Navigator>
  );
}
