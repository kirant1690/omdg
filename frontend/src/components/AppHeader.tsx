
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

type AppHeaderProps = {
  userName: string;
};

export default function AppHeader({ userName }: AppHeaderProps) {
  const firstName = userName.trim().split(' ')[0] || 'there';

  return (
    <View style={styles.container}>
      <View>
        <Text style={styles.brand}>OMDG</Text>
        {/* <Text style={styles.greeting}>Hello, {firstName}</Text> */}
      </View>

      <View style={styles.logoCircle}>
        <Text style={styles.logo}>9</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.screenHorizontal,
    paddingVertical: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  brand: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.extraBold,
    letterSpacing: 3,
    color: colors.primary,
  },

  greeting: {
    fontSize: typography.fontSize.sm,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  logoCircle: {
    width: 42,
    height: 42,
    borderRadius: spacing.radius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logo: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.regular,
    color: colors.surface,
  },
});
