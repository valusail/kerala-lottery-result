import { useState } from 'react';
import { View, Text, Image, Pressable, StyleSheet, LayoutChangeEvent } from 'react-native';

import { Colors, FontSize, FontWeight, Radius } from '@/src/theme';

interface AdCardProps {
  /** 广告背景整图：按卡片宽度等比铺满（不做拉伸变形）。 */
  image: number;
  onPress?: () => void;
  /** 宽:高 比值。首页 351:80（默认），搜索页 351:50。 */
  ratio?: number;
  /** AD 角标：首页贴左上 / 搜索页贴右上。 */
  badgeAlign?: 'left' | 'right';
}

/**
 * 低干扰广告位（P2，设计 12:434 / 13:1737 / 26:1561）：
 * 卡片宽度随屏宽，高度按 ratio（默认 351:80）等比；AD 角标固定 UI，35×20 贴卡片左上(或右上)，
 * 左上随卡片 r12 裁圆，对角（右下 / 左下）另加 r8 圆角，文字 #38B1C9 12/500。
 */
export function AdCard({ image, onPress, ratio = 351 / 80, badgeAlign = 'left' }: AdCardProps) {
  const [w, setW] = useState(0);
  const h = w ? Math.round(w / ratio) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
      style={[styles.card, h ? { height: h } : null]}
      onPress={onPress}
    >
      <Image
        source={image}
        style={[styles.image, h ? { height: h } : null]}
        resizeMode="cover"
        accessibilityElementsHidden
      />
      <View style={[styles.adBadge, badgeAlign === 'right' ? styles.adBadgeRight : null]}>
        <Text style={styles.adBadgeText}>AD</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  image: {
    width: '100%',
  },
  /* AD 角标：贴左上，左上与右下圆角一致（r12，随卡片圆角） */
  adBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 35,
    height: 20,
    backgroundColor: '#EAEAEA',
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBadgeRight: {
    left: 'auto',
    right: 0,
    borderTopLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
  },
  adBadgeText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: '#38B1C9',
    /* 固定高 20 角标内垂直居中：Android 默认 includeFontPadding 会把字顶偏下 */
    includeFontPadding: false,
  },
});
