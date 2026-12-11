
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import colors from '../theme/colors';
import spacing from '../theme/spacing';
import typography from '../theme/typography';

export type Tab = 'Home' | 'Activity' | 'Profile';

type BottomNavigationProps = {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
};

const tabs: { name: Tab; icon: string }[] = [
  { name: 'Home', icon: '⌂' },
  { name: 'Activity', icon: '↗' },
  { name: 'Profile', icon: '○' },
];

export default function BottomNavigation({
  activeTab,
  onTabChange,
}: BottomNavigationProps) {
  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const selected = activeTab === tab.name;

        return (
          <TouchableOpacity
            key={tab.name}
            style={styles.navItem}
            onPress={() => onTabChange(tab.name)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.icon,
                selected && styles.activeIcon,
              ]}
            >
              {tab.icon}
            </Text>

            <Text
              style={[
                styles.label,
                selected && styles.activeLabel,
              ]}
            >
              {tab.name}
            </Text>

            {selected && <View style={styles.indicator} />}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 68,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  navItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },

  icon: {
    fontSize: 23,
    color: colors.textMuted,
  },

  activeIcon: {
    color: colors.primary,
  },

  label: {
    fontSize: typography.fontSize.xs + 1,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },

  activeLabel: {
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },

  indicator: {
    position: 'absolute',
    top: 0,
    width: 25,
    height: 3,
    borderBottomLeftRadius: spacing.radius.small,
    borderBottomRightRadius: spacing.radius.small,
    backgroundColor: colors.primary,
  },
});
