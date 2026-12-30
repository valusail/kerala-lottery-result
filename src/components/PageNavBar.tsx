import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { useI18n } from '@/src/i18n';

/**
 * 二级页（Stack 路由）公共顶部导航（设计 23:890 / 40:3992 / 160:773）：
 * 状态栏避让（insets.top）+ 高 44 行（页底色）：左侧 24×24 chevron 返回（@x12）、
 * 居中标题 16/600（可带 12 号副标题），行底部投影 0/1 r2 #000@10%（各设计页头行同规格，无灰线）。
 * 与 PageHeader（tab 页 Logo 头）互为姊妹组件，共用 safe-area 避让逻辑。
 * right 插槽用于 lottery-history 的绝对定位星标（right:12 top:6）。
 */
export function PageNavBar({
  title,
  subtitle,
  align,
  right,
  onBack,
}: {
  /** 主标题（居中；draw-detail 传「Name · CODE」）。缺省时不渲染中间区。 */
  title?: string;
  /** 副标题（lottery-history：星期 · N Draws）。 */
  subtitle?: string;
  /** 标题对齐：默认居中（draw-list/draw-detail）；'left' 用于 lottery-history（40:4095）。 */
  align?: 'center' | 'left';
  /** 右侧插槽（如 lottery-history 星标，内部用绝对定位）。 */
  right?: React.ReactNode;
  /** 返回行为：各页用 useCanGoBack 决定 back / navigate 兜底。 */
  onBack: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const isLeft = align === 'left';
  return (
    <View style={[styles.wrap, { paddingTop: Math.max(insets.top, 0) }]} pointerEvents="box-none">
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.back')}
          hitSlop={8}
          style={styles.back}
          onPress={onBack}
        >
          <Image source={Images.chevronLeft} style={styles.backIcon} resizeMode="contain" />
        </Pressable>
        {(title || subtitle) && (
          <View style={isLeft ? [styles.titleBlock, styles.titleBlockLeft] : styles.titleBlock}>
            {title ? (
              <Text style={styles.title} numberOfLines={1}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        )}
        {right}
      </View>
      {/* 行底 4pt 设计阴影条（素材 40:4095 导出像素: 峰值 ~8.6% 高斯衰减, 像素级对齐设计; 顶部零阴影） */}
      <Image source={Images.headerShadowStrip} style={styles.navShadowStrip} resizeMode="stretch" />
    </View>
  );
}

const M = 12;

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: Colors.background,
  },
  row: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: M,
    paddingRight: M,
    /* 设计 40:4095/160:773: 导航行 375×44 填页底色 #EFF5F1 */
    backgroundColor: Colors.background,
  },
  /* 导航投影（素材 40:4095 导出像素提取: 峰值 8.6%、3pt 内归零；整宽贴行底, 顶部零阴影） */
  navShadowStrip: {
    width: '100%',
    height: 3,
  },
  /* 返回按钮（160:773：chevron 24 @x12，44 高行内垂直居中 → top:10） */
  back: {
    position: 'absolute',
    zIndex: 2,
    elevation: 2,
    left: M,
    top: 10,
    width: 24,
    height: 24,
  },
  backIcon: {
    width: 24,
    height: 24,
  },
  titleBlock: {
    flex: 1,
    alignItems: 'center',
    overflow: 'hidden',
  },
  /* 左对齐（40:4095）：标题块从返回按钮右侧 14px 开始，左对齐 */
  titleBlockLeft: {
    flex: 1,
    marginLeft: 38,
    paddingRight: 44,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    lineHeight: 19,
  },
  subtitle: {
    marginTop: 4,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
});
