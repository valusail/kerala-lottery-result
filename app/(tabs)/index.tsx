import { View, ScrollView, Text, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { UploadedRightArrow } from '@/src/components/UploadedArrows';
import { LotteryCard } from '@/src/components/LotteryCard';
import { AdCard } from '@/src/components/AdCard';
import { ListSkeleton } from '@/src/components/Skeleton';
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

  // Push a new detail entry so the back action returns to the exact Home state
  // that opened it, including the Explore scroll position.
  const openDetail = (id: string) => router.navigate({ pathname: '/draw-detail', params: { id, from: 'home' } });

  return (
    <View style={styles.screen}>
      <PageHeader withBand />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={today.isRefetching}
            onRefresh={() => today.refetch().then(() => undefined)}
            tintColor={Colors.primary}
          />
        }
      >
        <Text style={styles.pageTitle}>Kerala Lottery Results</Text>
        <TodayDrawCard latest={latest} onPress={latest ? () => openDetail(latest.id) : undefined} />
        <View style={styles.adSlot}>
          <AdCard image={Images.homeAdEtMoney} onPress={() => undefined} />
        </View>

        <View style={styles.exploreHead}>
          <Text style={styles.sectionTitle}>Explore</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate({ pathname: '/draw-list', params: { from: 'home' } })}
            style={styles.seeAll}
          >
            <Text style={styles.seeAllText}>See all</Text>
            <UploadedRightArrow style={styles.seeAllChevron} />
          </Pressable>
        </View>

        {today.isLoading ? (
          <ListSkeleton rows={3} />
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
                    onPress={() => openDetail(first.id)}
                  />
                </View>
                {second ? (
                  <View style={styles.gridCol}>
                    <LotteryCard
                      item={second}
                      meta={metaByCode.get(second.lotteryCode)}
                      onPress={() => openDetail(second.id)}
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
