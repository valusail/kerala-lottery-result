import { View, Text, Image, Pressable, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, Radius } from '@/src/theme';
import { LANGUAGE_OPTIONS, type AppLanguage } from '@/src/lib/app-language';

interface LanguageBubbleProps {
  value: AppLanguage;
  onSelect: (code: AppLanguage) => void;
}

/**
 * 语言选择气泡卡片（设计 66:5083，挂在页头语言胶囊 66:4564 右缘正下方 9）。
 * 卡片 131×122 白底 r10, 投影 (-1,2) r1.4 #000@10%；
 * 3 行 119×34 间距 4, 行内边距 6/10, 内容 107×14：语言名 Inter 12/400 lh14 #000 + 右对勾 14×14；
 * 选中行浅绿底 #E8F3EB r6 + 绿对勾（66:5093 #008365），未选对勾隐藏。
 * 由 PageHeader 在打开时渲染（与 LanguageBubbleBackdrop 成对, 蒙层先渲染）。
 * 屏幕坐标：顶 = 安全区 top + 54（页头行顶 12 + 半差 3 + 胶囊 30 + 间隙 9 + 胶囊偏移…取实测 54）, 右缘距屏 12（与胶囊同列）。
 */
export function LanguageBubble({ value, onSelect }: LanguageBubbleProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bubble, styles.bubbleShadow, { top: Math.max(insets.top, 0) + 54 }]} pointerEvents="box-none">
      {LANGUAGE_OPTIONS.map(({ code, label }, index) => {
        const isSelected = code === value;
        return (
          <Pressable
            key={code}
            accessibilityRole="button"
            accessibilityLabel={`Select ${label}`}
            accessibilityState={{ selected: isSelected }}
            style={[styles.row, index > 0 && styles.rowGap, isSelected && styles.rowSelected]}
            onPress={() => onSelect(code)}
          >
            <View style={styles.rowContent}>
              <Text style={styles.label}>{label}</Text>
              {isSelected ? <Image source={Images.checkGreen} style={styles.check} resizeMode="contain" /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * 全屏透明蒙层：点击关闭气泡（zIndex 低于气泡卡片, 必须渲染在 LanguageBubble 之前）。
 * 用窗口高度撑满全屏（PageHeader wrap 只到页头, 不能靠页头内定位）。
 */
export function LanguageBubbleBackdrop({ onRequestClose }: { onRequestClose: () => void }) {
  const { height: windowHeight } = useWindowDimensions();
  return (
    <Pressable
      style={[styles.backdrop, { height: windowHeight }]}
      accessibilityRole="button"
      accessibilityLabel="Close language options"
      onPress={onRequestClose}
    />
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: 'transparent',
    zIndex: 10,
  },
  /* 卡片 131×122（66:5083: 内边距 6, 行距 4） */
  bubble: {
    position: 'absolute',
    right: 12,
    zIndex: 20,
    width: 131,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
  },
  /* 投影（66:5083 DROP_SHADOW: -1x +2y r1.4 #000@10%；原生 shadow* / Web boxShadow） */
  bubbleShadow: Platform.select({
    web: {
      boxShadow: '-1px 2px 1.4px rgba(0,0,0,0.1)',
    },
    default: {
      shadowColor: '#000000',
      shadowOpacity: 0.1,
      shadowOffset: { width: -1, height: 2 },
      shadowRadius: 1.4,
      elevation: 2,
    },
  }),
  /* 行 119×34（66:5084 等: 内容 107 垂直居中, 左右内边距 6） */
  row: {
    height: 34,
    paddingHorizontal: 6,
    justifyContent: 'center',
    borderRadius: Radius.sm,
  },
  /* 行间距 4（66:5083 itemSpacing 4；规范用 margin, 不用 gap） */
  rowGap: {
    marginTop: 4,
  },
  rowSelected: {
    backgroundColor: Colors.surfaceTint,
  },
  /* 行内容 107×14：语言名 + 对勾两端对齐（66:5085, counterAxis CENTER） */
  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: FontSize.sm,
    fontWeight: '400',
    lineHeight: 14,
    color: Colors.text,
  },
  /* 对勾 14×14（66:5093: 12×8.8 居中, #008365, 素材 66:5092 @4x） */
  check: {
    width: 14,
    height: 14,
  },
});
