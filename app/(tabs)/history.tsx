import { useState } from 'react';
import { View, Text, Pressable, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import { router } from 'expo-router';

import { PageHeader } from '@/src/components/PageHeader';
import { LotteryBadge } from '@/src/components/LotteryCard';
import { ListSkeleton } from '@/src/components/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/EmptyState';
import { useLotteries } from '@/src/hooks/useLotteries';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatINRCompact } from '@/src/utils/format';

import type { LotteryMeta } from '@/src/api/ts/result';

/** Lotteries tab：彩种中心。顶部 Weekly/Bumper 分类切换 + 星期分组 + 彩种卡片。 */
export default function HistoryScreen() {
  const [category, setCategory] = useState<'weekly' | 'bumper'>('weekly');
  const { data: lotteries, isLoading, isError, refetch, isRefetching } = useLotteries();

  const weekly = lotteries?.filter((m) => m.category === 'weekly') ?? [];
  const bumpers = lotteries?.filter((m) => m.category === 'bumper') ?? [];
  const active = category === 'weekly' ? weekly : bumpers;

  return (
    <View style={styles.screen}>
      <PageHeader />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => refetch().then(() => undefined)}
            tintColor={Colors.primary}
          />
        }
      >
        <Text style={styles.title}>Kerala State Lotteries</Text>
        <Text style={styles.subtitle}>Browse weekly draws and annual bumpers</Text>

        <View style={styles.categoryTabs}>
          <CategoryTab
            label={`Weekly Draws (${weekly.length})`}
            isOn={category === 'weekly'}
            onPress={() => setCategory('weekly')}
          />
          <CategoryTab
            label={`Bumper Draws (${bumpers.length})`}
            isOn={category === 'bumper'}
            onPress={() => setCategory('bumper')}
          />
        </View>

        {isLoading ? (
          <ListSkeleton rows={3} />
        ) : isError ? (
          <ErrorState
            title="Unable to load lotteries"
            subtitle="Check your connection and try again."
            onRetry={() => refetch()}
          />
        ) : active.length === 0 ? (
          <EmptyState
            title="No lotteries in this category"
            subtitle={
              category === 'weekly' ? 'Weekly draws are not configured yet.' : 'Annual bumpers are not configured yet.'
            }
          />
        ) : (
          <WeekGroups meta={active} />
        )}
      </ScrollView>
    </View>
  );
}

function CategoryTab({ label, isOn, onPress }: { label: string; isOn: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isOn }}
      style={styles.categoryTab}
      onPress={onPress}
    >
      <Text style={[styles.categoryTabText, { color: isOn ? Colors.white : Colors.text }]}>{label}</Text>
    </Pressable>
  );
}

const WEEK_NAMES: Record<number, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  7: 'Sunday',
};

function WeekGroups({ meta }: { meta: LotteryMeta[] }) {
  const byWeekday = new Map<number, LotteryMeta[]>();
  const undated: LotteryMeta[] = [];
  for (const m of meta) {
    if (m.drawWeekday) {
      const arr = byWeekday.get(m.drawWeekday) ?? [];
      arr.push(m);
      byWeekday.set(m.drawWeekday, arr);
    } else {
      undated.push(m);
    }
  }
  return (
    <View style={styles.groups}>
      {[1, 2, 3, 4, 5, 6, 7].map((weekday) => {
        const group = byWeekday.get(weekday);
        if (!group) return null;
        return (
          <View key={weekday} style={styles.weekGroup}>
            <Text style={styles.weekLabel}>{WEEK_NAMES[weekday]}</Text>
            {group.map((m) => (
              <LotteryMetaCard
                key={m.code}
                meta={m}
                onPress={() => router.push({ pathname: '/lottery-history', params: { code: m.code } })}
              />
            ))}
          </View>
        );
      })}
      {undated.length > 0 ? (
        <View style={styles.weekGroup}>
          <Text style={styles.weekLabel}>Other</Text>
          {undated.map((m) => (
            <LotteryMetaCard
              key={m.code}
              meta={m}
              onPress={() => router.push({ pathname: '/lottery-history', params: { code: m.code } })}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function LotteryMetaCard({ meta, onPress }: { meta: LotteryMeta; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.metaCard, pressed && { backgroundColor: Colors.surfaceTint }]}
      onPress={onPress}
    >
      <View style={styles.metaTop}>
        <LotteryBadge code={meta.shortCode} size={44} />
        <View style={styles.metaInfo}>
          <Text style={styles.metaName}>{meta.name}</Text>
          {meta.drawWeekday ? <Text style={styles.metaWeek}>{WEEK_NAMES[meta.drawWeekday]}</Text> : null}
        </View>
      </View>
      {meta.firstPrize ? <Text style={styles.metaPrize}>1st Prize · {formatINRCompact(meta.firstPrize)}</Text> : null}
      {meta.ticketPrice ? <Text style={styles.metaSub}>Ticket {formatINRCompact(meta.ticketPrice)}</Text> : null}
      <Text style={styles.viewDetails}>View Details</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingVertical: Space.x6, gap: Space.x6 },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginHorizontal: Space.x8,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.muted,
    marginHorizontal: Space.x8,
    marginTop: -Space.x4,
  },
  categoryTabs: {
    flexDirection: 'row',
    marginHorizontal: Space.x8,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    overflow: 'hidden',
  },
  categoryTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Space.x5,
  },
  categoryTabText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  groups: {
    gap: Space.x6,
    marginHorizontal: Space.x8,
  },
  weekGroup: {
    gap: Space.x4,
  },
  weekLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  metaCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x6,
    gap: Space.x3,
  },
  metaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x5,
  },
  metaInfo: {
    flex: 1,
    gap: 2,
  },
  metaName: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  metaWeek: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  metaPrize: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: '#92470D',
  },
  metaSub: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  viewDetails: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
    marginTop: Space.x2,
  },
});
