import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Animated as NativeAnimated, Platform, View, Text, Pressable, StyleSheet } from 'react-native';
import { router, useIsFocused } from 'expo-router';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { GestureHandlerRootView, Pressable as GesturePressable } from 'react-native-gesture-handler';

import { PageHeader } from '@/src/components/PageHeader';
import { ListSkeleton } from '@/src/components/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/EmptyState';
import { RefreshScrollView } from '@/src/components/RefreshScrollView';
import { useLotteries } from '@/src/hooks/useLotteries';
import { Colors, FontWeight } from '@/src/theme';
import { formatINRCompact, formatDrawTime, todayWeekdayInBusinessTz } from '@/src/utils/format';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useI18n } from '@/src/i18n';

import type { LotteryMeta } from '@/src/api/ts/result';

const CATEGORY_HEADER_HEIGHT = 44;
const INITIAL_INTRO_HEIGHT = 15 + 20 + 10 + 14 + 14;
const INITIAL_PAGE_HEADER_HEIGHT = 60;
const CategoryTabPressable = Platform.OS === 'android' ? GesturePressable : Pressable;

/**
 * Lotteries tab：彩种中心（设计 40:4138）。
 * 页头（带投影）→ 标题区（Kerala State Lotteries 20/700 + 副题 12/400 #5E6662）
 * → Weekly/Bumper 分类分段卡（白底 r12 + 1px 描边，选中列 14/600 绿字 + 底部 2px #075B49 指示线）
 * → 彩种卡列表（351×170 r12 白卡，当日卡右端"Draws today"绿胶囊，其余卡为灰时间胶囊）。
 */
export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const scrollY = useSharedValue(0);
  const [category, setCategory] = useState<'weekly' | 'bumper'>('weekly');
  const [introHeight, setIntroHeight] = useState(INITIAL_INTRO_HEIGHT);
  const [pageHeaderHeight, setPageHeaderHeight] = useState(() => Math.max(insets.top, 0) + INITIAL_PAGE_HEADER_HEIGHT);
  const { data: lotteries, isLoading, isError, refresh } = useLotteries({ includeHistory: true });
  const { t, language } = useI18n();
  // The Figma frame uses a fixed Monday sample. Keep live gateway cards date-driven.
  const isMockEnabled = process.env.EXPO_PUBLIC_USE_MOCK === '1';

  const weekly = lotteries?.filter((m) => m.category === 'weekly') ?? [];
  const bumpers = lotteries?.filter((m) => m.category === 'bumper') ?? [];
  const active = category === 'weekly' ? weekly : bumpers;
  const todayWeekday = isMockEnabled ? 1 : todayWeekdayInBusinessTz();
  const isAndroid = Platform.OS === 'android';
  const isWeb = Platform.OS === 'web';
  const { scrollRef, androidHeaderStyle } = useAndroidCategoryHeader(introHeight);

  const categoryTabsContent = () => (
    <View style={styles.categoryTabs}>
      <View style={styles.categoryTab}>
        <CategoryTabPressable
          accessibilityRole="tab"
          accessibilityState={{ selected: category === 'weekly' }}
          style={styles.tabBtn}
          onPress={() => setCategory('weekly')}
        >
          <Text
            numberOfLines={1}
            pointerEvents={isAndroid ? 'none' : 'auto'}
            style={[
              styles.tabText,
              {
                color: category === 'weekly' ? Colors.primary : Colors.muted,
                fontWeight: category === 'weekly' ? FontWeight.semibold : FontWeight.medium,
              },
            ]}
          >
            {t('draw.weeklyDraws', { count: weekly.length })}
          </Text>
        </CategoryTabPressable>
        {category === 'weekly' ? <View style={styles.tabIndicator} /> : null}
      </View>
      <View style={styles.categoryTab}>
        <CategoryTabPressable
          accessibilityRole="tab"
          accessibilityState={{ selected: category === 'bumper' }}
          style={styles.tabBtn}
          onPress={() => setCategory('bumper')}
        >
          <Text
            numberOfLines={1}
            pointerEvents={isAndroid ? 'none' : 'auto'}
            style={[
              styles.tabText,
              {
                color: category === 'bumper' ? Colors.primary : Colors.muted,
                fontWeight: category === 'bumper' ? FontWeight.semibold : FontWeight.medium,
              },
            ]}
          >
            {t('draw.bumperDraws', { count: bumpers.length })}
          </Text>
        </CategoryTabPressable>
        {category === 'bumper' ? <View style={styles.tabIndicator} /> : null}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <GestureHandlerRootView style={styles.viewport}>
        {/* 设计 40:4138 页头为 0/1 r2 #000@10% 投影（40:4266），非 1px 灰线 */}
        <View
          onLayout={(event) => setPageHeaderHeight(event.nativeEvent.layout.height)}
          pointerEvents="box-none"
          style={styles.pageHeader}
        >
          <PageHeader withHeaderShadow />
        </View>
        <RefreshScrollView
          ref={isAndroid ? scrollRef : undefined}
          isActive={isFocused}
          onRefresh={() => refresh()}
          enablePullToRefresh
          enableLoadMore={false}
          scrollOffset={scrollY}
          style={isWeb ? undefined : { marginTop: pageHeaderHeight }}
          contentContainerStyle={isWeb ? [styles.content, { paddingTop: pageHeaderHeight }] : styles.content}
          stickyHeaderIndices={Platform.OS === 'ios' ? [1] : undefined}
          contentInsetAdjustmentBehavior="never"
          showsVerticalScrollIndicator={false}
        >
          <View onLayout={(event) => setIntroHeight(event.nativeEvent.layout.height)} style={styles.intro}>
            <Text style={styles.title}>{t('history.title')}</Text>
            <Text style={styles.subtitle}>{t('history.subtitle')}</Text>
          </View>

          {isAndroid ? (
            <View style={styles.categoryPlaceholder} />
          ) : (
            <View
              style={[styles.categoryHeader, isWeb && styles.webCategoryHeader, isWeb && { top: pageHeaderHeight }]}
            >
              {categoryTabsContent()}
            </View>
          )}

          <View>
            {isLoading ? (
              <ListSkeleton rows={3} />
            ) : isError ? (
              <ErrorState
                title={t('draw.loadLotteriesError')}
                subtitle={t('draw.checkConnection')}
                onRetry={() => void refresh()}
              />
            ) : active.length === 0 ? (
              <EmptyState
                title={t('draw.noLotteries')}
                subtitle={category === 'weekly' ? t('draw.weeklyNotConfigured') : t('draw.bumperNotConfigured')}
              />
            ) : (
              <View style={styles.cards}>
                {active.map((meta) => (
                  <MetaCard
                    key={meta.code}
                    meta={meta}
                    todayWeekday={todayWeekday}
                    useFigmaSample={isMockEnabled}
                    language={language}
                    t={t}
                  />
                ))}
              </View>
            )}
          </View>
        </RefreshScrollView>
        {isAndroid ? (
          <NativeAnimated.View
            pointerEvents="box-none"
            style={[styles.categoryHeader, styles.androidCategoryHeader, { top: pageHeaderHeight }, androidHeaderStyle]}
          >
            {categoryTabsContent()}
          </NativeAnimated.View>
        ) : null}
      </GestureHandlerRootView>
    </View>
  );
}

// Android keeps the category bar in the same position as its list placeholder until it reaches the top.
function useAndroidCategoryHeader(distance: number) {
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const [offset] = useState(() => (Platform.OS === 'android' ? new NativeAnimated.Value(0) : null));

  useEffect(() => {
    if (!offset) return;
    const view = scrollRef.current?.getNativeScrollRef();
    if (!view) return;
    const mapping = [{ nativeEvent: { contentOffset: { y: offset } } }];
    const binding = NativeAnimated.attachNativeEvent(view, 'onScroll', mapping, null);
    return () => binding.detach();
  }, [offset]);

  const androidHeaderStyle = useMemo(() => {
    if (!offset) return undefined;
    const remaining = offset.interpolate({
      inputRange: [0, distance],
      outputRange: [distance, 0],
      extrapolate: 'clamp',
    });
    return { transform: [{ translateY: remaining }] };
  }, [distance, offset]);

  return { scrollRef, androidHeaderStyle };
}

/**
 * 彩种卡（40:4149, 351×170 r12 白底 1px #000@10%）：
 * 信息区 10 内边距（40:4151, 331×150）——顶行(星期徽章+星期 左 / 时间或"Draws today"胶囊 右, 24h, 行间距 10)
 * → 名称 20/700 + 马拉雅拉姆副名 12/400 + 奖金额/票面价双胶囊（40:4162, 行间距 8）
 * → 分割线 #000@10% → 底行"Weekly Draw · 3:00 PM" 12/400 左 + "View Details ›" 12/600 主色 右。
 */
function MetaCard({
  meta,
  todayWeekday,
  useFigmaSample,
  language,
  t,
}: {
  meta: LotteryMeta;
  todayWeekday: number;
  useFigmaSample: boolean;
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}) {
  const timeLabel = formatDrawTime(meta.drawTime ?? null);
  const isToday = meta.drawWeekday === todayWeekday;
  const sampleName = useFigmaSample && meta.category === 'weekly' ? 'Bhagyathara' : meta.name;
  const sampleMalayalamName = useFigmaSample && meta.category === 'weekly' ? 'ഭാഗ്യതാര' : meta.malayalamName;
  const weekday = meta.drawWeekday
    ? new Date(Date.UTC(2024, 0, meta.drawWeekday)).toLocaleDateString(language, { weekday: 'long', timeZone: 'UTC' })
    : '';
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.96 }]}
      onPress={() => router.navigate({ pathname: '/lottery-history', params: { code: meta.code, from: 'history' } })}
    >
      <View style={styles.cardInfo}>
        <View style={styles.cardTopGroup}>
          <View style={styles.cardTopRow}>
            <View style={styles.weekRow}>
              <View style={styles.weekBadge}>
                <Text style={styles.weekBadgeText}>{meta.shortCode}</Text>
              </View>
              <Text style={styles.weekName}>{weekday}</Text>
            </View>
            {isToday ? (
              <View style={styles.todayPill}>
                <View style={styles.todayDot} />
                <Text style={styles.todayText}>{t('draw.drawsToday')}</Text>
              </View>
            ) : timeLabel ? (
              <View style={styles.timePill}>
                <Text style={styles.timeText}>{timeLabel}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.cardMid}>
            <Text style={styles.name} numberOfLines={1}>
              {sampleName}
            </Text>
            <Text style={styles.nameMl} numberOfLines={1}>
              {sampleMalayalamName ?? ''}
            </Text>
            <View style={styles.chipRow}>
              {meta.firstPrize ? (
                <View style={styles.prizeChip}>
                  <Text style={styles.prizeChipText}>
                    {t('draw.firstPrize')} · {formatINRCompact(meta.firstPrize)}
                  </Text>
                </View>
              ) : null}
              {meta.ticketPrice ? (
                <View style={styles.ticketChip}>
                  <Text style={styles.ticketChipText}>
                    {t('draw.ticket', { amount: formatINRCompact(meta.ticketPrice) })}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.cardBottomRow}>
          <Text style={styles.bottomMeta}>
            {meta.category === 'weekly' ? t('draw.weeklyDraw') : t('draw.bumperDraw')}
            {timeLabel ? ` · ${timeLabel}` : ''}
          </Text>
          <Text style={styles.viewDetails}>
            {t('draw.viewDetails')} <Text style={styles.chevron}>›</Text>
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  viewport: { flex: 1 },
  pageHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    elevation: 3,
  },
  content: { paddingBottom: 12 },
  intro: { paddingBottom: 14 },
  categoryHeader: {
    height: CATEGORY_HEADER_HEIGHT,
    paddingHorizontal: 12,
    backgroundColor: Colors.background,
  },
  webCategoryHeader: {
    position: 'sticky' as 'absolute',
    top: 0,
    zIndex: 2,
  },
  androidCategoryHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    elevation: 2,
  },
  categoryPlaceholder: {
    height: CATEGORY_HEADER_HEIGHT,
    backgroundColor: Colors.background,
  },
  /* 标题区（40:4139: 334 宽 @ x=12，页头底 → 标题 15px；标题 20/700，副题 12/400 #5E6662 行距 10） */
  title: {
    fontSize: 20,
    lineHeight: 20,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginHorizontal: 12,
    marginTop: 15,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 14,
    color: Colors.muted,
    marginHorizontal: 12,
    marginTop: 10,
  },
  /* 分类分段卡（40:4142/4143: 351×44 @ x=12 白底 r12 1px 描边；内容高 42（border-box 44），
     选中列 tabBtn 40h 居中，指示线 116×2 #075B49 贴底） */
  categoryTabs: {
    flexDirection: 'row',
    height: 44,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    overflow: 'hidden',
  },
  categoryTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtn: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabText: {
    fontSize: 14,
    lineHeight: 14,
    fontWeight: FontWeight.medium,
  },
  /* 指示线（40:4340: 116×2 #075B49 贴底；设计 x=40，列内容左 13 → 列内 left 27） */
  tabIndicator: {
    position: 'absolute',
    left: 27,
    bottom: 0,
    width: 116,
    height: 2,
    backgroundColor: Colors.primary,
  },
  /* 卡片列表（40:4149/4177/4204: 351×170 @ x=12，卡间距 12） */
  cards: {
    marginHorizontal: 12,
    marginTop: 15,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    height: 170,
    marginBottom: 12,
    overflow: 'hidden',
  },
  /* 信息区（40:4151: 331×150；外层 1px 描边计入卡片尺寸后使用 9px 内缩） */
  cardInfo: {
    margin: 9,
    height: 150,
  },
  /* 顶组（40:4152: 顶行 24h + 中部 78h，行间距 10） */
  cardTopGroup: {
    marginBottom: 12,
  },
  cardTopRow: {
    height: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  /* 星期徽章（40:4155: 24×24 r4 #FBC64E，缩写 11.14/600 居中） */
  weekBadge: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: Colors.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekBadgeText: {
    fontSize: 11.14,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    includeFontPadding: false,
  },
  weekName: {
    fontSize: 12,
    lineHeight: 14,
    color: Colors.text,
    marginLeft: 6,
  },
  /* "Draws today" 胶囊（40:4158: 99×24 r12 #E8F3EB，点 4×4 #075B49 + 12/400 lh11 主色，间距 4） */
  todayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surfaceTint,
    paddingHorizontal: 10,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
    marginRight: 4,
  },
  /* 固定高 24 胶囊内垂直居中：Android 默认 includeFontPadding 会把字顶偏下（weekBadgeText 同口径） */
  todayText: {
    fontSize: 12,
    lineHeight: 11,
    color: Colors.primary,
    includeFontPadding: false,
  },
  /* 非当日时间胶囊（40:4186: 灰 #5F5F5F@9% r12，12/400 lh11 #5E6662） */
  timePill: {
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(95,95,95,0.09)',
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  timeText: {
    fontSize: 12,
    lineHeight: 11,
    color: Colors.muted,
    /* 固定高 24 胶囊内垂直居中：Android 默认 includeFontPadding 会把字顶偏下 */
    includeFontPadding: false,
  },
  /* 名称区（40:4162: 名称列(20/700 lh24 + 马拉雅拉姆 12/400 间距 8) + 双胶囊行(40:4166, 左对齐, 间距 6)，行间距 8，整体 78h） */
  cardMid: {},
  name: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  nameMl: {
    fontSize: 12,
    lineHeight: 14,
    color: Colors.muted,
    marginTop: 8,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    height: 24,
    marginTop: 8,
  },
  /* 奖金额胶囊（40:4167: 122×24 r6 #FEF3C7，12/500 lh14 #92460D，padding 5/8） */
  prizeChip: {
    borderRadius: 6,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  prizeChipText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: FontWeight.medium,
    color: '#92460D',
  },
  /* 票面价胶囊（40:4169: 77×24 r6 #F2F2F2，12/500 lh14 #5E6662） */
  ticketChip: {
    borderRadius: 6,
    backgroundColor: '#F2F2F2',
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginLeft: 6,
  },
  ticketChipText: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: FontWeight.medium,
    color: Colors.muted,
  },
  /* 卡内分割线（40:4171: 1px #000@10%，上方 12、下方 11 到顶行/底行） */
  divider: {
    height: 1,
    backgroundColor: Colors.strokeSoft,
    marginBottom: 11,
  },
  /* 底行（40:4172: "Weekly Draw · 3:00 PM" 12/400 lh14 #5E6662 左；"View Details" 12/600 lh14 主色 + 4×7 chevron，右） */
  cardBottomRow: {
    height: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomMeta: {
    fontSize: 12,
    lineHeight: 14,
    color: Colors.muted,
  },
  viewDetails: {
    fontSize: 12,
    lineHeight: 14,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  chevron: {
    fontSize: 14,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
  },
});
