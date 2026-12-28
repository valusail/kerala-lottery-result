import { View, ScrollView, Text, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { PageHeader } from '@/src/components/PageHeader';
import { LotteryCard } from '@/src/components/LotteryCard';
import { ListSkeleton } from '@/src/components/Skeleton';
import { ErrorState, EmptyState } from '@/src/components/EmptyState';
import { StatusBadge, statusSubtitle } from '@/src/components/StatusBadge';
import { useLotteries } from '@/src/hooks/useLotteries';
import { useResults } from '@/src/hooks/useResults';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatINR, todayInBusinessTz } from '@/src/utils/format';

import type { ResultSummary } from '@/src/api/ts/result';

export default function HomeScreen() {
  const today = useResults({ from: todayInBusinessTz(), to: todayInBusinessTz(), pageSize: 50 });
  const { data: lotteries } = useLotteries();
  const latest: ResultSummary | undefined = today.data?.items[0];

  const explore = useResults({ pageSize: 12 });
  const exploreItems = explore.data?.items ?? [];
  const metaByCode = new Map(lotteries?.map((m) => [m.code, m]));

  const openDetail = (id: string) => router.push({ pathname: '/draw-detail', params: { id } });

  return (
    <View style={styles.screen}>
      <PageHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={explore.isRefetching}
            onRefresh={() => explore.refetch().then(() => undefined)}
            tintColor={Colors.primary}
          />
        }
      >
        <TodayDrawCard latest={latest} onPress={latest ? () => openDetail(latest.id) : undefined} />
        <View style={styles.exploreHead}>
          <Text style={styles.sectionTitle}>Explore</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/history')} style={styles.seeAll}>
            <Text style={styles.seeAllText}>See all</Text>
          </Pressable>
        </View>
        {explore.isLoading ? (
          <ListSkeleton rows={3} />
        ) : explore.isError ? (
          <ErrorState
            title="Results unavailable"
            subtitle="The source did not respond. Keep your cached data and retry."
            onRetry={() => explore.refetch()}
          />
        ) : exploreItems.length === 0 ? (
          <EmptyState title="No draws published yet" subtitle="Check back after the next draw window." />
        ) : (
          <View style={styles.grid}>
            {exploreItems.map((item) => (
              <LotteryCard
                key={item.id}
                item={item}
                meta={metaByCode.get(item.lotteryCode)}
                onPress={() => openDetail(item.id)}
              />
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

function TodayDrawCard({ latest, onPress }: { latest?: ResultSummary; onPress?: () => void }) {
  if (!latest) {
    return (
      <View style={styles.todayCard}>
        <Text style={styles.todayKicker}>Today&apos;s Draw</Text>
        <Text style={styles.todayEmpty}>No result published for today yet.</Text>
      </View>
    );
  }
  const subtitle = statusSubtitle(latest.status);
  const open = () => onPress?.();
  const content = (
    <>
      <View style={styles.todayHead}>
        <View style={{ flex: 1 }}>
          <Text style={styles.todayKicker}>Today&apos;s Draw</Text>
          <Text style={styles.todayName}>{latest.lotteryName}</Text>
          <Text style={styles.todayMeta}>{`${formatDateDDMMYYYY(latest.drawDate)} · ${latest.drawNo}`}</Text>
        </View>
        <StatusBadge status={latest.status} />
      </View>
      {subtitle ? <Text style={styles.todaySub}>{subtitle}</Text> : null}
      {latest.firstPrize ? <Text style={styles.todayPrize}>1st Prize · {formatINR(latest.firstPrize)}</Text> : null}
    </>
  );
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.todayCard, pressed && { backgroundColor: Colors.surfaceTint }]}
      onPress={open}
    >
      {content}
    </Pressable>
  ) : (
    <View style={styles.todayCard}>{content}</View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingVertical: Space.x6, gap: Space.x8 },
  todayCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    marginHorizontal: Space.x8,
    padding: Space.x8,
    gap: Space.x4,
  },
  todayHead: {
    flexDirection: 'row',
    gap: Space.x4,
    alignItems: 'flex-start',
  },
  todayKicker: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    fontWeight: FontWeight.medium,
  },
  todayName: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginTop: Space.x2,
  },
  todayMeta: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: 2,
  },
  todaySub: {
    fontSize: FontSize.sm,
    color: Colors.statusPartial,
  },
  todayPrize: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: '#92470D',
  },
  todayEmpty: {
    fontSize: FontSize.md,
    color: Colors.muted,
  },
  exploreHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: Space.x8,
    marginBottom: Space.x4,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  seeAll: {
    paddingHorizontal: Space.x4,
  },
  seeAllText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Space.x5,
    marginHorizontal: Space.x8,
  },
});
