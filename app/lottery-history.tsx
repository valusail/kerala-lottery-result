import { View, Text, Pressable, ScrollView, Image, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { Images } from '@/src/assets/images';
import { LotteryCard } from '@/src/components/LotteryCard';
import { ListSkeleton } from '@/src/components/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/EmptyState';
import { useLotteries } from '@/src/hooks/useLotteries';
import { useResults } from '@/src/hooks/useResults';
import { Colors, FontSize, FontWeight, Space } from '@/src/theme';

/** 单彩种历史开奖列表：按该 code 查结果，点击进入详情。 */
export default function LotteryHistoryScreen() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const { data: lotteries } = useLotteries();
  const meta = lotteries?.find((m) => m.code === code) ?? lotteries?.find((m) => m.shortCode === code);

  const results = useResults({ lotteryCode: code, pageSize: 20 });

  return (
    <View style={styles.screen}>
      <View style={styles.topBar}>
        <Pressable accessibilityRole="button" style={styles.backBtn} onPress={() => router.back()}>
          <Image source={Images.chevronLeft} style={styles.backIcon} resizeMode="contain" />
        </Pressable>
        <Text style={styles.topTitle}>{meta?.name ?? code ?? 'Draws'}</Text>
      </View>

      {results.isLoading ? (
        <ListSkeleton rows={4} />
      ) : results.isError ? (
        <ErrorState
          title="History unavailable"
          subtitle="The source did not respond."
          onRetry={() => results.refetch()}
        />
      ) : (results.data?.items ?? []).length === 0 ? (
        <EmptyState title="No draws yet" subtitle="This lottery has no published results in the selected range." />
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {(results.data?.items ?? []).map((item) => (
            <LotteryCard
              key={item.id}
              item={item}
              meta={meta}
              onPress={() => router.push({ pathname: '/draw-detail', params: { id: item.id } })}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: Space.x4,
    paddingVertical: Space.x4,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backIcon: {
    width: 20,
    height: 20,
  },
  topTitle: {
    flex: 1,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  content: {
    marginHorizontal: Space.x8,
    gap: Space.x5,
    paddingVertical: Space.x6,
  },
});
