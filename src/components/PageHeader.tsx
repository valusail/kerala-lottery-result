import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

interface PageHeaderProps {
  /** 语言文案（默认 English）。点击触发 onLanguagePress。 */
  language?: string;
  onLanguagePress?: () => void;
}

/**
 * 首页/各 tab 顶部公共头：品牌 Logo + "Kerala Lottery Results" 双行字标 + 右侧语言切换胶囊。
 */
export function PageHeader({ language = 'English', onLanguagePress }: PageHeaderProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, Space.x4) + Space.x2 }]}>
      <View style={styles.row}>
        <View style={styles.brand}>
          <Image source={Images.logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.brandText}>
            Kerala <Text style={styles.brandAccent}>Lottery</Text>
            <Text style={styles.brandResults}> Results</Text>
          </Text>
        </View>
        {onLanguagePress ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Language ${language}`}
            style={styles.langPill}
            onPress={onLanguagePress}
          >
            <Image source={Images.globe} style={styles.globe} resizeMode="contain" />
            <Text style={styles.langText}>{language}</Text>
            <Image source={Images.chevronDown} style={styles.chevron} resizeMode="contain" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: Colors.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.x8,
    paddingVertical: Space.x4,
  },
  brand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x4,
  },
  logo: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
  },
  brandText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    lineHeight: 19,
  },
  brandAccent: {
    color: Colors.primary,
    fontStyle: 'italic',
  },
  brandResults: {
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x3,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    paddingHorizontal: Space.x5,
    paddingVertical: Space.x4,
  },
  globe: {
    width: 16,
    height: 16,
  },
  langText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  chevron: {
    width: 12,
    height: 12,
  },
});
