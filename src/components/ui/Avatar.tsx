import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';

interface AvatarProps {
  uri?:   string;
  name?:  string;
  size?:  number;
  ring?:  boolean;   // white ring border (gallery style)
}

function initials(name?: string) {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? '')).toUpperCase();
}

export function Avatar({ uri, name, size = 48, ring = false }: AvatarProps) {
  const radius = size / 2;
  const base = {
    width: size,
    height: size,
    borderRadius: radius,
    ...(ring ? { borderWidth: 3, borderColor: Colors.white } : null),
  };

  if (uri) {
    return <Image source={{ uri }} style={[base, styles.img]} />;
  }
  return (
    <View style={[base, styles.fallback]}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  img:      { backgroundColor: Colors.interactive },
  fallback: { backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  initials: { fontFamily: Typography.Fonts.displayBold, color: Colors.primary },
});
