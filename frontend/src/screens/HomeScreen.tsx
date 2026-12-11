
import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

type HomeScreenProps = {
  userName: string;
  onAskQuestion: () => void;
};

export default function HomeScreen({
  userName,
  onAskQuestion,
}: HomeScreenProps) {
  const firstName = userName.trim().split(' ')[0] || 'there';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Greeting */}
      <View style={styles.greetingSection}>
        <Text style={styles.greeting}>Hello, {firstName}</Text>
        <Text style={styles.subtitle}>
          Take a moment. Your thoughts matter.
        </Text>
      </View>

      {/* Thought of the Day */}
      <View style={styles.quoteCard}>
        {/* <Text style={styles.quoteMark}>“</Text> */}

        {/* TODO: Load an automatically generated daily quote */}
        <Text style={styles.quoteText}>
          Sometimes, a single question can open the door to a new perspective.
        </Text>

        <View style={styles.quoteDivider} />
      </View>

      {/* Ask a Question */}
      <Text style={styles.sectionTitle}>
        Your moment starts here
      </Text>

      <TouchableOpacity
        style={styles.askCard}
        onPress={onAskQuestion}
        activeOpacity={0.8}
      >
        <View style={styles.askIcon}>
          <Text style={styles.askIconText}>?</Text>
        </View>

        <View style={styles.askTextContainer}>
          <Text style={styles.askTitle}>Ask a Question</Text>
          <Text style={styles.askSubtitle}>
            Share what's on your mind.
          </Text>
        </View>

        <Text style={styles.arrow}>›</Text>
      </TouchableOpacity>

      {/* GODMODE */}
      <View style={styles.godModeCard}>
        {/* <View style={styles.godModeTop}>
          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>INACTIVE</Text>
          </View>
        </View> */}

        <View style={styles.godModeTitleRow}>
          <Text style={styles.godModeTitle}>GODMODE</Text>
          <Text style={styles.godModeSymbol}>✦</Text>
        </View>

        <View style={styles.goldDivider} />

        <Text style={styles.godModeDescription}>
          Wanna bless more people?
        </Text>

        <TouchableOpacity
          style={styles.godModeButton}
          activeOpacity={0.8}
          onPress={() =>
            alert('GODMODE activation will be available soon.')
          }
        >
          <Text style={styles.godModeButtonText}>
            EXPLORE GODMODE
          </Text>

          <Text style={styles.godModeButtonArrow}>›</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    paddingHorizontal: spacing.screenHorizontal,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xxxl,
  },

  /* Greeting */

  greetingSection: {
    marginBottom: spacing.xl + 4,
  },

  greeting: {
    fontSize: typography.fontSize.heading,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
  },

  subtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },

  /* Thought of the Day */

  quoteCard: {
    backgroundColor: colors.primary,
    borderRadius: spacing.radius.extraLarge,
    padding: spacing.xl + 4,
    marginBottom: spacing.xxxl - 2,
  },

  quoteMark: {
    fontSize: 42,
    color: colors.accent,
    height: 43,
  },

  quoteText: {
    fontSize: typography.fontSize.lg,
    lineHeight: 26,
    color: colors.surface,
    fontWeight: typography.fontWeight.medium,
  },

  quoteDivider: {
    height: 2,
    width: 35,
    backgroundColor: colors.accent,
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },

  /* Ask a Question */

  sectionTitle: {
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
    color: colors.primary,
    marginBottom: spacing.md,
  },

  askCard: {
    backgroundColor: colors.surface,
    borderRadius: spacing.radius.large,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
  },

  askIcon: {
    width: 47,
    height: 47,
    borderRadius: spacing.radius.medium,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  askIconText: {
    fontSize: 28,
    fontWeight: typography.fontWeight.medium,
    color: colors.primary,
  },

  askTextContainer: {
    flex: 1,
    marginLeft: spacing.md + 2,
  },

  askTitle: {
    fontSize: typography.fontSize.md,
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },

  askSubtitle: {
    fontSize: typography.fontSize.xs + 2,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  arrow: {
    fontSize: 30,
    color: colors.primary,
  },

  /* GODMODE */

  godModeCard: {
    backgroundColor: '#102B52',
    borderRadius: spacing.radius.extraLarge,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: '#C9A85D',
  },

  godModeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },

  statusBadge: {
    backgroundColor: '#294362',
    borderRadius: spacing.radius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#A0AABB',
    marginRight: spacing.sm - 2,
  },

  statusText: {
    color: '#E1E7F0',
    fontSize: 9,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 1,
  },

  godModeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
  },

  godModeTitle: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: typography.fontWeight.extraBold,
    letterSpacing: 4,
  },

  godModeSymbol: {
    color: '#E8C77A',
    fontSize: 25,
    marginLeft: spacing.md,
  },

  goldDivider: {
    height: 2,
    width: 48,
    backgroundColor: '#E8C77A',
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },

  godModeDescription: {
    color: '#FFFFFF',
    fontSize: typography.fontSize.lg,
    fontWeight: typography.fontWeight.bold,
  },

  godModeButton: {
    backgroundColor: '#E8C77A',
    borderRadius: spacing.radius.medium,
    minHeight: 48,
    marginTop: spacing.xl,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  godModeButtonText: {
    color: '#102B52',
    fontSize: typography.fontSize.xs + 1,
    fontWeight: typography.fontWeight.extraBold,
    letterSpacing: 1,
  },

  godModeButtonArrow: {
    color: '#102B52',
    fontSize: 25,
  },
});
