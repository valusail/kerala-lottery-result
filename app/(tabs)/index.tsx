import { View, ScrollView, Text, Pressable, Image, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { LotteryCard } from '@/src/components/LotteryCard';
import { AdCard } from '@/src/components/AdCard';
import { AdCardSkeleton, LotteryCardSkeleton } from '@/src/components/Skeleton';
import { ErrorState, EmptyState } from '@/src/components/EmptyState';
import { TodayDrawCard } from '@/src/components/TodayDrawCard';
import { useLotteries } from '@/src/hooks/useLotteries';
import { useResults } from '@/src/hooks/useResults';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { chunkPairs } from '@/src/utils/format';

import type { ResultSummary } from '@/src/api/ts/result';

const M = 12; // 内容左右边距（设计 375 宽，内容 351 → 各 12）

export default function HomeScreen() {
  const today = useResults({ pageSize: 50 });
  const { data: lotteries } = useLotteries();
  const latest: ResultSummary | undefined = today.data?.items[0];
  const exploreItems = today.data?.items ?? [];
  const metaByCode = new Map((lotteries ?? []).map((m) => [m.code, m]));

  /** 跳转详情时带上 status/name/drawNo，让详情页加载期骨架紧贴真实状态（不猜、不跳动）。 */
  const openDetail = (item: ResultSummary) =>
    router.navigate({
      pathname: '/draw-detail',
      params: { id: item.id, status: item.status, name: item.lotteryName, drawNo: item.drawNo },
    });

  return (
    <View style={styles.screen}>
      <PageHeader withBand />
      <ScrollView
        contentContainerStyle={styles.content}
        scrollEnabled={!today.isLoading}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={today.isRefetching}
            onRefresh={() => today.refetch().then(() => undefined)}
            tintColor={Colors.primary}
          />
        }
      >
        <Text style={styles.pageTitle}>Kerala Lottery Results</Text>
        <TodayDrawCard
          latest={latest}
          onPress={latest ? () => openDetail(latest) : undefined}
          loading={today.isLoading}
        />
        <View style={styles.adSlot}>
          {today.isLoading ? <AdCardSkeleton /> : <AdCard image={Images.homeAdEtMoney} onPress={() => undefined} />}
        </View>

        <View style={styles.exploreHead}>
          <Text style={styles.sectionTitle}>Explore</Text>
          <Pressable accessibilityRole="button" onPress={() => router.navigate('/draw-list')} style={styles.seeAll}>
            <Text style={styles.seeAllText}>See all</Text>
            <Image source={Images.chevronRightMuted} style={styles.seeAllChevron} resizeMode="contain" />
          </Pressable>
        </View>

        {/* 局部骨架：仅在首次无数据加载中替换接口数据区（Today 文字位 + Explore 卡内容位）；
            有缓存数据/出错时不出现整页骨架，静态卡面图/广告图/标题始终渲染，数据到位无抖动 */}
        {today.isLoading ? (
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
        ) : today.isError ? (
          <ErrorState
            title="Results unavailable"
            subtitle="The source did not respond. Keep your cached data and retry."
            onRetry={() => today.refetch()}
          />
        ) : exploreItems.length === 0 ? (
          <EmptyState title="No draws published yet" subtitle="Check back after the next draw window." />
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
  content: { paddingTop: 16, paddingBottom: 24 },
  pageTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    marginHorizontal: M,
    marginBottom: 12,
  },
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
  /* 双列网格（设计 66:4305）：屏宽自适应——左右外边距 10、列距 8、行距 10，列 flex:1 等分；
     卡高 = 宽×125/170 由 aspectRatio 自适应，图 1:1 等比铺满 */
  grid: {
    marginHorizontal: 10,
    rowGap: 10,
  },
  gridRow: {
    flexDirection: 'row',
    columnGap: 8,
  },
  gridCol: {
    flex: 1,
  },
});
