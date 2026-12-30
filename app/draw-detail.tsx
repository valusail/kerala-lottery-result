import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { router, useCanGoBack, useLocalSearchParams } from 'expo-router';

import { DetailSkeleton } from '@/src/components/Skeleton';
import { ErrorState } from '@/src/components/EmptyState';
import { PageNavBar } from '@/src/components/PageNavBar';
import { PrizeTierCard, NumberFinder, filterPrizesByQuery } from '@/src/components/PrizeTierCard';
import { useResultDetail, useResultSource } from '@/src/hooks/useResultDetail';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime } from '@/src/utils/format';

export default function DrawDetailScreen() {
  const canGoBack = useCanGoBack();
  /** 路由参数：跳转时携带 status/name/drawNo，让加载期骨架紧贴真实状态渲染（不猜、不跳动）。 */
  const { id, status, name, drawNo } = useLocalSearchParams<{
    id?: string;
    status?: 'PENDING' | 'PARTIAL' | 'COMPLETE' | 'CORRECTED';
    name?: string;
    drawNo?: string;
  }>();
  const resultId = id ?? null;
  const detail = useResultDetail(resultId);
  const source = useResultSource(resultId);
  const [query, setQuery] = useState('');

  const d = detail.data;
  /** Partial 态（设计 21:2762）：不显示 Find your number，按钮为描边样式。 */
  const isPendingDetail = d?.status === 'PARTIAL';

  /** 骨架变体：优先用路由携带的 status，缺省 unknown（宽松全量占位）。 */
  const skeletonVariant = (() => {
    switch (status) {
      case 'PARTIAL':
        return 'partial';
      case 'PENDING':
        return 'pending';
      case 'COMPLETE':
      case 'CORRECTED':
        return 'full';
      default:
        return 'unknown';
    }
  })();

  const openOfficial = () => {
    const url = source.data?.resultUrl;
    if (!url) {
      Toast.show('Official link is not available yet');
      return;
    }
    Linking.openURL(url).catch(() => Toast.show('Unable to open link'));
  };

  return (
    <View style={styles.screen}>
      {/* 顶部导航（23:201）：状态栏避让 + chevron 24 + 居中标题 "Name · CODE" 16/600。
          标题优先用数据，缺省时用跳转携带的 name/drawNo，加载期也能直接出真实标题（不占位） */}
      <PageNavBar
        title={
          d
            ? `${d.lotteryName} · ${d.drawNo}`
            : name && drawNo
              ? `${name} · ${drawNo}`
              : name || drawNo
                ? (name ?? drawNo)
                : undefined
        }
        onBack={() => (canGoBack ? router.back() : router.navigate('/draw-list'))}
      />

      {/* 内容区恒为 ScrollView（骨架/错误/数据同容器，加载完成无结构跳动）；加载期禁止滚动 */}
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={!detail.isLoading}>
        {detail.isLoading ? (
          <DetailSkeleton variant={skeletonVariant} name={name} drawNo={drawNo} />
        ) : detail.isError || !d ? (
          <ErrorState
            title="Result unavailable"
            subtitle="This draw could not be loaded. It may not be published yet."
            onRetry={() => detail.refetch()}
          />
        ) : (
          <>
            <View>
              <Text style={styles.name}>{d.lotteryName}</Text>
              <Text style={styles.metaLine}>
                {formatDateDDMMYYYY(d.drawDate)} · {d.drawNo} · {formatDrawTime(d.drawTime) ?? ''} IST
              </Text>
            </View>

            {/* Partial 态（设计 21:2762）不显示 “Find your number” 区，仅已公布态（23:184/27:2080）显示 */}
            {!isPendingDetail ? (
              <View style={styles.finderWrap}>
                <NumberFinder prizes={d.prizes} query={query} onQueryChange={setQuery} />
              </View>
            ) : null}

            {/* 有查询时只显示命中的奖级卡（设计 27:2080） */}
            {(() => {
              const shown = filterPrizesByQuery(d.prizes, query);
              const searching = query.trim().length > 0;
              return shown.length > 0 ? (
                <View>
                  {shown.map((group, i) => (
                    <View key={group.tier} style={[styles.prizeCard, i > 0 ? styles.prizeCardGap : null]}>
                      <PrizeTierCard group={group} isFirst={group.tier === 'first'} />
                    </View>
                  ))}
                </View>
              ) : searching ? (
                <View style={styles.emptyPrize}>
                  <Text style={styles.emptyPrizeText}>No prize numbers match “{query}”.</Text>
                </View>
              ) : (
                <View style={styles.emptyPrize}>
                  <Text style={styles.emptyPrizeText}>No prize numbers have been published for this draw yet.</Text>
                </View>
              );
            })()}

            <Pressable
              accessibilityRole="button"
              style={[styles.verifyBtn, isPendingDetail ? styles.verifyBtnOutline : null]}
              onPress={openOfficial}
            >
              <Text style={[styles.verifyBtnText, isPendingDetail ? styles.verifyBtnTextOutline : null]}>
                Verify on official website
              </Text>
            </Pressable>

            <View style={styles.about}>
              <Text style={styles.aboutTitle}>About Results</Text>
              <Text style={styles.aboutText}>
                Results are collected from publicly available sources. While
                {'\n'}
                we make every effort to be accurate, always verify awinning
                {'\n'}
                ticket against the official Kerala Lottery result
                {'\n'}
                before claiming a prize.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Space.x6,
    paddingTop: 16,
    paddingBottom: Space.x12,
  },
  name: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginBottom: 10,
  },
  metaLine: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginBottom: 14,
  },
  finderWrap: {
    marginBottom: 12,
  },
  prizeCard: {
    marginBottom: 0,
  },
  prizeCardGap: {
    marginTop: 12,
  },
  emptyPrize: {
    alignItems: 'center',
    paddingVertical: Space.x12,
  },
  emptyPrizeText: {
    fontSize: FontSize.md,
    color: Colors.muted,
    textAlign: 'center',
  },
  verifyBtn: {
    marginTop: 23,
    backgroundColor: Colors.verify,
    borderRadius: Radius.md,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
  },
  /* Partial/搜索态描边版（21:2810 / 69:5155）：透明底 + #008365 描边/文字, r10, h46 */
  verifyBtnOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.verify,
    height: 46,
  },
  verifyBtnTextOutline: {
    color: Colors.verify,
  },
  about: {
    marginTop: 22,
  },
  aboutTitle: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.muted,
    marginBottom: 12,
  },
  aboutText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 16,
  },
});
