import { useMemo, useState } from 'react';
import { ActivityIndicator, Platform, View, Text, Image, Pressable, TextInput, StyleSheet } from 'react-native';
import { router, useCanGoBack, useIsFocused, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import Animated, { useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Images } from '@/src/assets/images';
import { EmptyState, ErrorState } from '@/src/components/EmptyState';
import { GlobalLoading } from '@/src/components/GlobalLoading';
import { PageNavBar } from '@/src/components/PageNavBar';
import { RefreshScrollView } from '@/src/components/RefreshScrollView';
import {
  UploadedHistoryChevron,
  UploadedHistoryCopy,
  UploadedHistoryTrophy,
} from '@/src/components/UploadedHistoryIcons';
import { useLottery, useLotteries } from '@/src/hooks/useLotteries';
import { useResults } from '@/src/hooks/useResults';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime, formatINR, formatINRCompact } from '@/src/utils/format';
import { useRouteBack } from '@/src/hooks/useRouteBack';
import { useI18n } from '@/src/i18n';

import type { ResultSummary } from '@/src/api/ts/result';

function copyText(value: string, label = 'Copied', unavailableLabel = 'Copy not available'): void {
  Clipboard.setStringAsync(value)
    .then(() => Toast.show(label))
    .catch(() => Toast.show(unavailableLabel));
}

/** 单彩种历史开奖列表（设计 40:3992）：导航 + 金色概览卡 + 搜索 + 结果卡列表。 */
export default function LotteryHistoryScreen() {
  const { t, language } = useI18n();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const scrollY = useSharedValue(0);
  const [pageNavHeight, setPageNavHeight] = useState(() => Math.max(insets.top, 0) + 45);
  const canGoBack = useCanGoBack();
  const { code, from } = useLocalSearchParams<{ code?: string; from?: string }>();
  const hasSource = typeof from === 'string' && from.length > 0;
  const replaceWithFallback = useRouteBack({ hasSource, fallback: '/history' });
  const { data: lotteries } = useLotteries();
  const lottery = useLottery(code ?? null);
  const meta = lottery.data ?? lotteries?.find((m) => m.code === code) ?? lotteries?.find((m) => m.shortCode === code);

  const results = useResults({
    lotteryCode: code,
    statusGroup: 'FULL',
    includeFirstPrizes: true,
    pageSize: 5,
  });
  const [query, setQuery] = useState('');

  const all = useMemo(() => results.items, [results.items]);
  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((it) =>
      [it.drawNo, it.lotteryName, formatDateDDMMYYYY(it.drawDate, language), it.firstPrizeNumber ?? ''].some((v) =>
        String(v).toLowerCase().includes(q),
      ),
    );
  }, [all, language, query]);

  const latest = all[0];
  const drawsCount = results.total ?? all.length;
  // `/draws` is the source of the latest result. Its DTO does not include a
  // ticket price, and scheduledAt can be null, so keep the card labels visible
  // and use a placeholder when either field is missing.
  const overviewPrize = latest?.firstPrize ?? null;
  const overviewDrawTime = latest?.drawTime ?? null;
  const overviewTicketPrice = latest?.ticketPrice ?? null;
  const weekday = meta?.drawWeekday
    ? new Date(Date.UTC(2024, 0, meta.drawWeekday)).toLocaleDateString(language, {
        weekday: 'long',
        timeZone: 'UTC',
      })
    : '';

  const openDetail = (item: ResultSummary) => {
    router.navigate({
      pathname: '/draw-detail',
      params: {
        id: item.id,
        status: item.status,
        name: item.lotteryName,
        drawNo: item.drawNo,
        from: 'lottery-history',
      },
    });
  };

  const loadMoreResults = () => {
    if (results.hasNextPage && !results.isError && !results.isFetching && !results.isFetchingNextPage) {
      void results.fetchNextPage({ cancelRefetch: false });
    }
  };

  const retryLoadMoreResults = () => {
    void results.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <View style={styles.screen}>
      {/* 导航（40:4095）：绝对定位覆盖在滚动视口上，坐标结构对齐 orders。 */}
      <Animated.View
        pointerEvents="box-none"
        style={styles.pageHeader}
        onLayout={(event) => setPageNavHeight(event.nativeEvent.layout.height)}
      >
        <PageNavBar
          align="left"
          title={`${meta?.name ?? code ?? t('draw.draws')} · ${latest?.drawNo ?? code}`}
          subtitle={[weekday, t('draw.draws', { count: drawsCount })].filter(Boolean).join(' · ')}
          onBack={() => (canGoBack && hasSource ? router.back() : replaceWithFallback())}
          right={
            <View style={styles.navStarBox}>
              <Image source={Images.historyNavStar} style={styles.navStarIcon} resizeMode="contain" />
            </View>
          }
        />
      </Animated.View>

      {results.isLoading ? null : results.isError ? (
        <View style={[styles.stateContent, { paddingTop: pageNavHeight }]}>
          <ErrorState
            title={t('error.historyUnavailable')}
            subtitle={t('error.sourceDidNotRespond')}
            onRetry={() => void results.refreshFirstPage()}
          />
        </View>
      ) : (
        <RefreshScrollView
          isActive={isFocused}
          enablePullToRefresh
          enableLoadMore
          onRefresh={() => results.refreshFirstPage()}
          onEndReached={loadMoreResults}
          scrollOffset={scrollY}
          style={Platform.OS === 'web' ? undefined : { marginTop: pageNavHeight }}
          contentContainerStyle={
            Platform.OS === 'web'
              ? [styles.content, { paddingTop: pageNavHeight, paddingBottom: Math.max(insets.bottom, Space.x12) }]
              : [styles.content, { paddingBottom: Math.max(insets.bottom, Space.x12) }]
          }
          showsVerticalScrollIndicator={false}
        >
          {/* 金色概览卡（40:4080）：整图底 351×80 + 左侧 1st Prize / 右侧 时间+票面 */}
          <View style={styles.goldCard}>
            <View style={styles.goldCardBackground} pointerEvents="none">
              <Image source={Images.historyGoldBg} style={styles.goldCardImage} resizeMode="stretch" />
            </View>
            <View style={styles.goldContent}>
              <View style={styles.goldCol}>
                <Text style={styles.goldKicker}>{t('draw.firstPrize')}</Text>
                <Text style={styles.goldValue}>{overviewPrize ? formatINRCompact(overviewPrize) : '—'}</Text>
              </View>
              <View style={styles.goldCol}>
                <Text style={styles.goldTime}>
                  {overviewDrawTime ? `${formatDrawTime(overviewDrawTime)} IST` : '-'}
                </Text>
                <Text style={styles.goldTicket}>
                  {t('draw.ticket', { amount: overviewTicketPrice ? formatINR(overviewTicketPrice) : '-' })}
                </Text>
              </View>
            </View>
          </View>

          {/* 搜索框（40:4074）：Filter by date, draw or ticket */}
          <View style={styles.search}>
            <Image source={Images.icSearch} style={styles.searchIcon} resizeMode="contain" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('draw.filterPlaceholder')}
              placeholderTextColor={Colors.muted}
              style={styles.searchText}
              accessibilityLabel={t('draw.filterPlaceholder')}
            />
            {query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('common.clear')}
                hitSlop={4}
                onPress={() => setQuery('')}
              >
                <Image source={Images.icClose} style={styles.searchIcon} resizeMode="contain" />
              </Pressable>
            ) : null}
          </View>

          {items.length === 0 ? (
            query ? (
              <EmptyState title={t('empty.noMatchingDraws')} subtitle={t('empty.noMatchingDrawsSubtitle')} />
            ) : (
              <EmptyState title={t('empty.noDraws')} subtitle={t('empty.noDrawsSubtitle')} />
            )
          ) : (
            <View>
              {items.map((item) => (
                <HistoryCard
                  key={item.id}
                  item={item}
                  onOpen={() => openDetail(item)}
                  onCopy={() =>
                    copyText(item.firstPrizeNumber ?? item.drawNo, t('common.copied'), t('common.copyUnavailable'))
                  }
                />
              ))}
              {results.isFetchingNextPage ? (
                <ActivityIndicator size="small" color={Colors.primary} style={styles.loadMoreIndicator} />
              ) : results.isFetchNextPageError ? (
                <Pressable accessibilityRole="button" style={styles.loadMoreRetry} onPress={retryLoadMoreResults}>
                  <Text style={styles.loadMoreRetryText}>{t('common.retry')}</Text>
                </Pressable>
              ) : null}
            </View>
          )}
        </RefreshScrollView>
      )}
      <GlobalLoading show={results.isLoading} />
    </View>
  );
}

/** 结果卡（40:3993）：白卡 r12 p10；日期行 + 金色期号徽章 + 名称 + 绿色块(1st pill/Copy/号码/地区) + 分割线 + View Full Results 行。 */
function HistoryCard({ item, onOpen, onCopy }: { item: ResultSummary; onOpen: () => void; onCopy: () => void }) {
  const { t, language } = useI18n();
  const number = item.firstPrizeNumber;
  const region = item.firstPrizeRegion;
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardDate}>{formatDateDDMMYYYY(item.drawDate, language)}</Text>
        <View style={styles.codeBadge}>
          <Text style={styles.codeBadgeText}>{item.drawNo}</Text>
        </View>
      </View>
      <Text style={styles.cardName}>{item.lotteryName}</Text>

      <View style={styles.prizeBlock}>
        <View style={styles.prizeRow}>
          <View style={styles.trophyPill}>
            <View style={styles.trophyPillIcon}>
              <UploadedHistoryTrophy />
            </View>
            <Text style={styles.trophyPillText}>{t('draw.firstPrize')}</Text>
          </View>
          <View style={styles.prizeRowSpacer} />
          <View style={styles.copyPill}>
            <View style={styles.copyPillIcon}>
              <UploadedHistoryCopy />
            </View>
            <Text style={styles.copyPillText}>{t('draw.copy')}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('draw.copy')}
              style={StyleSheet.absoluteFill}
              onPress={onCopy}
            />
          </View>
        </View>
        <Text style={styles.prizeNumber} numberOfLines={1}>
          {number ?? '—'}
        </Text>
        <Text style={styles.prizeRegion}>
          {[region, item.firstPrize ? formatINR(item.firstPrize) : ''].filter(Boolean).join(' · ')}
        </Text>
      </View>

      <View style={styles.divider} />
      <Pressable accessibilityRole="button" style={styles.openRow} onPress={onOpen}>
        <Text style={styles.openRowText}>{t('draw.viewFullResults')}</Text>
        <UploadedHistoryChevron />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pageHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    elevation: 3,
  },
  stateContent: {
    flex: 1,
  },
  navStarBox: {
    position: 'absolute',
    right: 12,
    top: 6,
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navStarIcon: {
    width: 18,
    height: 18,
  },
  content: {
    paddingHorizontal: Space.x6,
    paddingTop: 14,
    paddingBottom: Space.x12,
  },
  /* 金色概览卡 */
  goldCard: {
    position: 'relative',
    height: 80,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  goldCardBackground: {
    ...StyleSheet.absoluteFill,
  },
  goldCardImage: {
    width: '100%',
    height: '100%',
  },
  goldContent: {
    position: 'absolute',
    left: 12,
    right: 12,
    top: 17,
    bottom: 17,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  /* 金卡文字列（40:4080：内容区 46 高，左列 kicker+金额 / 右列 时间+票价） */
  /* 列高 46 + space-between：左列 kicker 顶/金额 底，右列 时间 顶/票价 底，与设计稿一致；
     列内间距（金额 mt12、票价 mt13）保留，多余自由空间由 space-between 分配 */
  goldCol: {
    height: 46,
    justifyContent: 'space-between',
  },
  /* 固定高内容区内 Android 默认 includeFontPadding 会把字顶偏下（weekBadgeText 同口径）；
     lineHeight 逐字段取 DSL 原始值（40:4080: kicker 14 / 金额 14 / 时间 11 / 票价 14） */
  goldKicker: {
    fontSize: FontSize.sm,
    lineHeight: 14,
    color: Colors.text,
    includeFontPadding: false,
  },
  goldValue: {
    marginTop: 12,
    fontSize: FontSize.xl,
    lineHeight: 14,
    color: Colors.text,
    includeFontPadding: false,
  },
  goldTime: {
    fontSize: FontSize.sm,
    lineHeight: 11,
    color: Colors.muted,
    textAlign: 'right',
    includeFontPadding: false,
  },
  goldTicket: {
    marginTop: 13,
    fontSize: FontSize.sm,
    lineHeight: 14,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'right',
    includeFontPadding: false,
  },
  /* 搜索框（40:4074: 白底 r10 + 1px #000@10% 描边） */
  search: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Space.x6,
    marginTop: Space.x6,
    marginBottom: Space.x6,
  },
  searchIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  searchText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text,
    outlineWidth: 0,
    outlineColor: 'transparent',
  },
  loadMoreIndicator: {
    alignSelf: 'center',
    marginVertical: 8,
  },
  loadMoreRetry: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  loadMoreRetryText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  /* 结果卡（40:3993: 白底 r12 + 1px #000@10% 描边） */
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    padding: 10,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 24,
  },
  cardDate: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  codeBadge: {
    backgroundColor: Colors.gold,
    borderRadius: 4,
    paddingTop: 5,
    paddingBottom: 5,
    paddingLeft: 5,
    paddingRight: 3,
  },
  codeBadgeText: {
    fontSize: 11,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  cardName: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginTop: 10,
  },
  prizeBlock: {
    backgroundColor: Colors.surfaceTint,
    borderRadius: Radius.md,
    marginTop: 10,
    padding: 8,
  },
  prizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
  },
  trophyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.statusPartialBg,
    borderRadius: Radius.sm,
    paddingTop: 5,
    paddingBottom: 5,
    paddingLeft: 8,
    paddingRight: 8,
  },
  trophyPillIcon: {
    width: 14,
    height: 14,
    marginRight: 4,
  },
  /* 固定高 24 pill 内垂直居中：Android 默认 includeFontPadding 会把字顶偏下（TodayDrawCard 同口径） */
  trophyPillText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.goldText,
    includeFontPadding: false,
  },
  prizeRowSpacer: {
    flex: 1,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    paddingTop: 5,
    paddingBottom: 5,
    paddingLeft: 8,
    paddingRight: 10,
  },
  copyPillIcon: {
    width: 14,
    height: 14,
    marginRight: 4,
  },
  copyPillText: {
    fontSize: FontSize.sm,
    color: Colors.primary,
    /* 固定高 24 pill 内垂直居中：Android 默认 includeFontPadding 会把字顶偏下 */
    includeFontPadding: false,
  },
  prizeNumber: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    lineHeight: 20,
    marginTop: 7,
  },
  prizeRegion: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: 7,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.borderSoft,
    marginTop: 12,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  openRowText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  openRowChevron: {
    width: 14,
    height: 14,
  },
});
