import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, Pressable } from 'react-native';
import { Colors } from '../../theme/colors';
import { Typography } from '../../theme/typography';
import { BorderRadius, Spacing } from '../../theme/spacing';
import { Icon } from '../ui/Icon';

interface AuthGateModalProps {
  visible: boolean;
  onClose: () => void;
  onSignIn: () => void;
  title?: string;
  subtitle?: string;
}

export function AuthGateModal({
  visible,
  onClose,
  onSignIn,
  title = 'Sign in to Save Ground',
  subtitle = 'Create a free account or sign in to save your favorite turfs and view them anytime.',
}: AuthGateModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.lockBg}>
            <Icon name="lock-closed" size={34} color={Colors.primary} />
          </View>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.sub}>{subtitle}</Text>

          <TouchableOpacity style={styles.btn} activeOpacity={0.85} onPress={onSignIn}>
            <Text style={styles.btnText}>Sign In / Register</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backBtn} activeOpacity={0.7} onPress={onClose}>
            <Text style={styles.backText}>Back to browsing</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing[6],
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius['3xl'],
    paddingHorizontal: Spacing[6],
    paddingTop: Spacing[8],
    paddingBottom: Spacing[6],
    alignItems: 'center',
    shadowColor: Colors.textPrimary,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.18,
    shadowRadius: 24,
    elevation: 12,
  },
  lockBg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[5],
  },
  title: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize['2xl'],
    color: Colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: Spacing[2.5],
    textAlign: 'center',
  },
  sub: {
    fontFamily: Typography.Fonts.bodyRegular,
    fontSize: Typography.fontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Spacing[6],
    paddingHorizontal: Spacing[2],
  },
  btn: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius['2xl'],
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing[2],
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  btnText: {
    fontFamily: Typography.Fonts.displayBold,
    fontSize: Typography.fontSize.base,
    color: Colors.white,
  },
  backBtn: {
    paddingVertical: Spacing[2.5],
    paddingHorizontal: Spacing[4],
  },
  backText: {
    fontFamily: Typography.Fonts.bodyMedium,
    fontSize: Typography.fontSize.sm,
    color: Colors.textTertiary,
  },
});
