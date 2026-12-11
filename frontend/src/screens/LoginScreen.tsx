
import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

type LoginScreenProps = {
  loading: boolean;
  onGoogleLogin: () => void;
};

export default function LoginScreen({
  loading,
  onGoogleLogin,
}: LoginScreenProps) {
  return (
    <View style={styles.container}>
      <View style={styles.logoCircle}>
        <Text style={styles.logo}>9</Text>
      </View>

      <Text style={styles.brand}>OMDG</Text>
      <Text style={styles.tagline}>Oh My Dear God</Text>

      <View style={styles.loginSection}>
        <Text style={styles.heading}>
          A moment for yourself.
        </Text>

        <Text style={styles.description}>
          Ask a question. Share a thought. Find your moment of clarity.
        </Text>

        <TouchableOpacity
          style={styles.googleButton}
          onPress={onGoogleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text style={styles.googleButtonText}>
              Continue with Google
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.terms}>
          By continuing, you agree to our Terms & Conditions and Privacy Policy.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.screenHorizontal + 6,
    backgroundColor: colors.background,
  },

  logoCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },

  logo: {
    fontSize: 52,
    fontWeight: typography.fontWeight.regular,
    color: colors.surface,
  },

  brand: {
    fontSize: typography.fontSize.display,
    fontWeight: typography.fontWeight.extraBold,
    letterSpacing: 5,
    color: colors.primary,
  },

  tagline: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  loginSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: 65,
  },

  heading: {
    fontSize: typography.fontSize.xl,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    textAlign: 'center',
  },

  description: {
    fontSize: typography.fontSize.body,
    lineHeight: typography.lineHeight.body + 1,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.xxl + 8,
  },

  googleButton: {
    width: '100%',
    minHeight: 54,
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  googleButtonText: {
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
    color: colors.primary,
  },

  terms: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    marginTop: spacing.lg + 4,
  },
});
