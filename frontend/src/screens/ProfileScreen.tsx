
import React from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

type ProfileScreenProps = {
  userName: string;
  userEmail: string;
  onLogout: () => void;
};

export default function ProfileScreen({
  userName,
  userEmail,
  onLogout,
}: ProfileScreenProps) {
  const initial = userName.trim().charAt(0).toUpperCase() || 'U';

  function confirmLogout() {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out of OMDG?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: onLogout,
        },
      ],
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.profileCircle}>
        <Text style={styles.profileInitial}>{initial}</Text>
      </View>

      <Text style={styles.name}>{userName || 'User'}</Text>
      <Text style={styles.email}>{userEmail}</Text>

      <View style={styles.accountCard}>
        <Text style={styles.cardTitle}>Account Information</Text>

        <View style={styles.divider} />

        <Text style={styles.label}>NAME</Text>
        <Text style={styles.value}>{userName || 'Not available'}</Text>

        <Text style={styles.label}>EMAIL ADDRESS</Text>
        <Text style={styles.value}>{userEmail}</Text>

        <Text style={styles.label}>SIGN-IN METHOD</Text>
        <Text style={styles.value}>Google</Text>
      </View>

      <TouchableOpacity
        style={styles.logoutButton}
        onPress={confirmLogout}
        activeOpacity={0.8}
      >
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>

      <Text style={styles.version}>OMDG · Version 1.0.0</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: 45,
  },

  profileCircle: {
    width: 85,
    height: 85,
    borderRadius: 43,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileInitial: {
    fontSize: 36,
    color: colors.surface,
    fontWeight: typography.fontWeight.semibold,
  },

  name: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginTop: spacing.lg,
  },

  email: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  accountCard: {
    width: '100%',
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.large,
    padding: spacing.lg,
    marginTop: spacing.xxxl,
    borderWidth: 1,
    borderColor: colors.border,
  },

  cardTitle: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },

  label: {
    fontSize: typography.fontSize.xs,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 1,
    marginTop: spacing.md,
  },

  value: {
    fontSize: typography.fontSize.body,
    color: colors.textPrimary,
    marginTop: spacing.xs,
  },

  logoutButton: {
    width: '100%',
    minHeight: 52,
    borderRadius: spacing.radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.xl,
  },

  logoutText: {
    color: colors.primary,
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },

  version: {
    color: colors.textMuted,
    fontSize: typography.fontSize.xs,
    marginTop: spacing.xxl,
  },
});
