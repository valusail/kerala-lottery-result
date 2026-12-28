import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight, Space } from '@/src/theme';

export type TabKey = 'home' | 'search' | 'lotteries' | 'settings';

const TAB_ICONS: Record<TabKey, { idle: number; active: number; label: string }> = {
  home: { idle: Images.tabHome, active: Images.tabHomeActive, label: 'Home' },
  search: { idle: Images.tabSearch, active: Images.tabSearchActive, label: 'Search' },
  lotteries: { idle: Images.tabLotteries, active: Images.tabLotteriesActive, label: 'Lotteries' },
  settings: { idle: Images.tabSettings, active: Images.tabSettingsActive, label: 'Settings' },
};

export const TAB_ORDER: TabKey[] = ['home', 'search', 'lotteries', 'settings'];

interface TabBarProps {
  active: TabKey;
  /** 各 tab 的 onPress；未提供时用 onTabPress 兜底。 */
  onTabPress?: (key: TabKey) => void;
}

/** 首页 4 个 tab 公用的底部标签栏（白底、图标+文字、选中=品牌绿）。 */
export function TabBar({ active, onTabPress }: TabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, Space.x4) }]} accessibilityRole="tabbar">
      {TAB_ORDER.map((key) => {
        const icon = TAB_ICONS[key];
        const isActive = key === active;
        return (
          <Pressable
            key={key}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            accessibilityLabel={icon.label}
            style={styles.item}
            onPress={() => onTabPress?.(key)}
          >
            <Image
              source={isActive ? icon.active : icon.idle}
              style={styles.icon}
              resizeMode="contain"
              accessibilityElementsHidden
            />
            <Text
              style={[
                styles.label,
                {
                  color: isActive ? Colors.primary : Colors.muted,
                  fontWeight: isActive ? FontWeight.semibold : FontWeight.medium,
                },
              ]}
            >
              {icon.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    paddingTop: Space.x4,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Space.x2,
    paddingVertical: Space.x3,
    // 点击区 ≥ 44pt
    minHeight: 56,
  },
  icon: {
    width: 24,
    height: 24,
  },
  label: {
    fontSize: FontSize.sm,
  },
});
