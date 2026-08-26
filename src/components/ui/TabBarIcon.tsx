import React from 'react';
import { Icon, IconName } from './Icon';

interface TabBarIconProps {
  active:   IconName;
  inactive: IconName;
  focused:  boolean;
  color:    string;
}

export function TabBarIcon({ active, inactive, focused, color }: TabBarIconProps) {
  return <Icon name={focused ? active : inactive} size={22} color={color} />;
}
