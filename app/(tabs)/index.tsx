import { View, ScrollView, Text, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { UploadedRightArrow } from '@/src/components/UploadedArrows';
import { LotteryCard } from '@/src/components/LotteryCard';
import { AdCard } from '@/src/components/AdCard';
import { AdCardSkeleton, LotteryCardSkeleton } from '@/src/components/Skeleton';
import { ErrorState, EmptyState } from '@/src/components/EmptyState';
import { TodayDrawCard } from '@/src/components/TodayDrawCard';
import { useLotteries } from '@/src/hooks/useLotteries';
import { useHome } from '@/src/hooks/useHome';
import { toResultSummary } from '@/src/api/results';
import { useI18n } from '@/src/i18n';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { chunkPairs } from '@/src/utils/format';

import type { ResultSummary } from '@/src/api/ts/result';

const M = 12; // 内容左右边距（设计 375 宽，内容 351 → 各 12）

export default function HomeScreen() {
  const home = useHome();
  const { data: lotteries } = useLotteries();
  const { t } = useI18n();
  const todayItems = home.data?.today ?? [];
  const recentItems = home.data?.recent ?? [];
  const latest: ResultSummary | undefined = todayItems[0]
    ? toResultSummary(todayItems[0])
    : recentItems[0]
      ? toResultSummary(recentItems[0])
      : undefined;
  const exploreItems = recentItems.map(toResultSummary);
  const metaByCode = new Map((lotteries ?? []).map((m) => [m.code, m]));

  // Push a new detail entry so the back action returns to the exact Home state
  // that opened it, including the Explore scroll position.
  // 跳转详情带上 status/name/drawNo（详情页按真实状态出骨架），保留 release 的 from 回退参数
  const openDetail = (item: ResultSummary) =>
    router.navigate({
      pathname: '/draw-detail',
      params: { id: item.id, status: item.status, name: item.lotteryName, drawNo: item.drawNo, from: 'home' },
    });

  return (
    <View style={styles.screen}>
      <PageHeader withBand />
      <ScrollView
        contentContainerStyle={styles.content}
        scrollEnabled={!home.isLoading}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={home.isRefetching} onRefresh={() => home.refresh()} tintColor={Colors.primary} />
        }
      >
        <TodayDrawCard
          latest={latest}
          onPress={latest ? () => openDetail(latest) : undefined}
          loading={home.isLoading}
        />
        <View style={styles.adSlot}>
          {home.isLoading ? <AdCardSkeleton /> : <AdCard image={Images.homeAdEtMoney} onPress={() => undefined} />}
        </View>

        <View style={styles.exploreHead}>
          <Text style={styles.sectionTitle}>{t('home.explore')}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate({ pathname: '/draw-list', params: { from: 'home' } })}
            style={styles.seeAll}
          >
            <Text style={styles.seeAllText}>{t('home.seeAll')}</Text>
            <UploadedRightArrow style={styles.seeAllChevron} />
          </Pressable>
        </View>

        {/* 局部骨架：仅在首次无数据加载中替换接口数据区（Today 文字位 + Explore 卡内容位）；
            有缓存数据/出错时不出现整页骨架，静态卡面图/广告图/标题始终渲染，数据到位无抖动 */}
        {home.isLoading ? (
          <View style={styles.grid}>
            {[0, 1, 2].map((row) => (
              <View key={row} style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <LotteryCardSkeleton />
                </View>
                <View style={styles.gridCol}>
                  <LotteryCardSkeleton />
                </View>
              </View>
            ))}
          </View>
        ) : home.isError ? (
          <ErrorState
            title={t('error.resultsUnavailable')}
            subtitle={t('error.sourceDidNotRespond')}
            onRetry={() => void home.refresh()}
          />
        ) : exploreItems.length === 0 ? (
          <EmptyState title={t('home.noDrawsPublished')} subtitle={t('home.checkBack')} />
        ) : (
          <View style={styles.grid}>
            {chunkPairs(exploreItems).map(([first, second]) => (
              <View key={first.id} style={styles.gridRow}>
                <View style={styles.gridCol}>
                  <LotteryCard
                    item={first}
                    meta={metaByCode.get(first.lotteryCode)}
                    onPress={() => openDetail(first)}
                  />
                </View>
                {second ? (
                  <View style={styles.gridCol}>
                    <LotteryCard
                      item={second}
                      meta={metaByCode.get(second.lotteryCode)}
                      onPress={() => openDetail(second)}
                    />
                  </View>
                ) : (
                  <View style={styles.gridCol} />
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingTop: 15, paddingBottom: 24 },
  adSlot: {
    marginHorizontal: M,
    marginBottom: 16,
  },
  exploreHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: M,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  seeAllChevron: {
    width: 14,
    height: 14,
    marginLeft: 4,
  },
  /* 双列网格（用户标注：左右外边距 10、卡间距 8、行距 40，卡宽随屏宽自适应） */
  grid: {
    marginHorizontal: 10,
    rowGap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    columnGap: 8,
  },
  gridCol: {
    /* 原生 Yoga 不解析 CSS calc() 也不信任 flexWrap+flex:1 换行；按行 flex 1 等分即 (可用宽-8)/2。 */
    flex: 1,
  },
});
