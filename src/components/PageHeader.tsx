import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { useAppLanguage } from '@/src/lib/language-provider';
import { languageLabel } from '@/src/lib/app-language';

interface PageHeaderProps {
  /** 仅首页：页头后挂浅绿装饰 band（66:4265, 375×163, 含 8 号球与票券）。 */
  withBand?: boolean;
}

/**
 * 各 tab 顶部公共头（设计 13:1414 / 40:3451 / 40:4266 页头行同带投影）：
 * logo 36×36（绿色 K 方块）+ 双行字标（"KERALA" 黑 "LOTTERY" 绿 / "Results" 绿 14/600）；
 * 右侧白色语言胶囊 r14.5 h30（地球 14 + 语言名 12/600 + chevron 14），点击弹语言选择气泡（66:5083）；
 * 语言选择与持久化由 LanguageProvider 统一管理，四个 tab 页共用同一份状态；
 * 页头行底部统一投影 0/1 r2 #000@10%（设计稿各页头行均为投影，无灰线）。
 */
export function PageHeader({ withBand }: PageHeaderProps) {
  const insets = useSafeAreaInsets();
  const { language, toggleBubble } = useAppLanguage();
  // 用户口径（设计稿为准）：首页（withBand）页头不投影，其余 tab 页头带 0/1 r2 #000@10% 投影。
  const showShadow = !withBand;
  return (
    <View style={[styles.wrap, { marginTop: Math.max(insets.top, 0) }]} pointerEvents="box-none">
      {withBand ? <Image source={Images.homeHeaderBand} style={styles.band} resizeMode="cover" /> : null}
      <View style={styles.row}>
        <View style={styles.brand}>
          <Image source={Images.logo} style={styles.logo} resizeMode="cover" accessibilityElementsHidden />
          <View style={styles.wordmark}>
            <Image
              source={Images.brandWordmark}
              style={styles.wordmarkImg}
              resizeMode="contain"
              accessibilityElementsHidden
            />
            <Text style={styles.results}>Results</Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Language ${languageLabel(language)}`}
          style={styles.langPill}
          onPress={toggleBubble}
        >
          <Image source={Images.globe} style={styles.globe} resizeMode="contain" />
          <Text style={styles.langText}>{languageLabel(language)}</Text>
          <Image source={Images.chevronDown} style={styles.chevron} resizeMode="contain" />
        </Pressable>
      </View>
      {/* 行底 4pt 设计阴影条（素材 40:4095 导出像素: 峰值 ~8.6% 高斯衰减, 像素级对齐设计; 顶部零阴影） */}
      {showShadow ? (
        <Image source={Images.headerShadowStrip} style={styles.headerShadowStrip} resizeMode="stretch" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    backgroundColor: Colors.background,
  },
  band: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: 163,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    zIndex: 1,
  },
  /* 页头投影（素材 40:4095 导出像素提取: 峰值 8.6% 高斯衰减、3pt 内归零；整宽贴行底, 顶部零阴影） */
  headerShadowStrip: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    width: '100%',
    height: 3,
    zIndex: 1,
  },
  brand: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  /* logo 方块（40:4269: 36×36 r6） */
  logo: {
    width: 36,
    height: 36,
    borderRadius: 6,
  },
  wordmark: {
    marginLeft: 6,
  },
  /* 字标（40:4291: 134×12；下方 Results 间距 8，总高 31） */
  wordmarkImg: {
    width: 134,
    height: 12,
  },
  results: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14.5,
    height: 30,
    paddingLeft: 6,
    paddingRight: 6,
  },
  globe: {
    width: 14,
    height: 14,
    marginRight: 6,
  },
  langText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  chevron: {
    width: 14,
    height: 14,
    marginLeft: 6,
  },
});
