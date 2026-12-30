import { useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Linking } from 'react-native';
import { router, useCanGoBack, useLocalSearchParams } from 'expo-router';

import { DetailSkeleton, CardSkeleton } from '@/src/components/Skeleton';
import { ErrorState } from '@/src/components/EmptyState';
import { PageNavBar } from '@/src/components/PageNavBar';
import { PrizeTierCard, NumberFinder, filterPrizesByQuery } from '@/src/components/PrizeTierCard';
import { useResultDetail } from '@/src/hooks/useResultDetail';
import { useConfig } from '@/src/hooks/useConfig';
import { useI18n } from '@/src/i18n';
import { Toast } from '@/src/lib/toast';
import { StyleSheet375 } from '@/src/lib/style-sheet-375';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime } from '@/src/utils/format';
import { useRouteBack } from '@/src/hooks/useRouteBack';

export default function DrawDetailScreen() {
  const canGoBack = useCanGoBack();
  /** 路由参数：跳转时携带 status/name/drawNo，让加载期骨架紧贴真实状态渲染（不猜、不跳动）；
      from 为 release 回退模型参数（决定返回走向），与骨架参数并存。 */
  const { id, from, status, name, drawNo } = useLocalSearchParams<{
    id?: string;
    from?: string;
    status?:
      'PENDING' | 'PARTIAL' | 'PROVISIONAL' | 'UNAVAILABLE' | 'PARSE_FAILED' | 'REVIEWING' | 'COMPLETE' | 'CORRECTED';
    name?: string;
    drawNo?: string;
  }>();
  const hasSource = typeof from === 'string' && from.length > 0;
  const replaceWithFallback = useRouteBack({ hasSource, fallback: '/draw-list' });
  const resultId = id ?? null;
  const detail = useResultDetail(resultId);
  const config = useConfig();
  const { t, language } = useI18n();
  const [query, setQuery] = useState('');

  const d = detail.data;
  /** 非已公布态（release 口径：PENDING/PARTIAL/PROVISIONAL/UNAVAILABLE/PARSE_FAILED/REVIEWING）：
      不显示 Find your number，按钮为描边样式。已公布（COMPLETE/CORRECTED）用我方全量渲染。 */
  const isPendingDetail = Boolean(
    d && ['PENDING', 'PARTIAL', 'PROVISIONAL', 'UNAVAILABLE', 'PARSE_FAILED', 'REVIEWING'].includes(d.status),
  );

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
    const url = config.data?.officialUrl;
    if (!url) {
      Toast.show(t('error.officialLinkUnavailable'));
      return;
    }
    Linking.openURL(url).catch(() => Toast.show(t('error.unableToOpenLink')));
  };

  return (
    <View style={styles.screen}>
      {/* 顶部导航（23:201）：状态栏避让 + chevron 24 + 居中标题 "Name · CODE" 16/600。
          标题优先用数据，缺省时用跳转携带的 name/drawNo，加载期也能直接出真实标题（不占位、不跳动） */}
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
        onBack={() => (canGoBack && hasSource ? router.back() : replaceWithFallback())}
      />

      {/* 内容区恒为 ScrollView（骨架/错误/数据同容器，加载完成无结构跳动）；加载期禁止滚动。
          跳转携带 status/name/drawNo 时按真实状态出骨架（不猜、不跳动），缺省按 unknown 全量占位 */}
      <ScrollView contentContainerStyle={styles.content} scrollEnabled={!detail.isLoading}>
        {detail.isLoading ? (
          skeletonVariant === 'partial' || skeletonVariant === 'pending' ? (
            <CardSkeleton />
          ) : (
            <DetailSkeleton variant={skeletonVariant} name={name} drawNo={drawNo} />
          )
        ) : detail.isError || !d ? (
          <ErrorState
            title={t('error.resultUnavailable')}
            subtitle={t('error.drawCouldNotLoad')}
            onRetry={() => void detail.refresh()}
          />
        ) : (
          <View>
            <View>
              <Text style={styles.name}>{d.lotteryName}</Text>
              <Text style={styles.metaLine}>
                {formatDateDDMMYYYY(d.drawDate, language)} · {d.drawNo}
                {d.drawTime ? ` · ${formatDrawTime(d.drawTime)} IST` : ''}
              </Text>
            </View>

            {/* Partial 态（设计 21:2762）不显示 "Find your number" 区，仅已公布态（23:184/27:2080）显示 */}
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
                  <Text style={styles.emptyPrizeText}>{t('draw.noPrizeMatch', { query })}</Text>
                </View>
              ) : (
                <View style={styles.emptyPrize}>
                  <Text style={styles.emptyPrizeText}>{t('draw.noPrizePublished')}</Text>
                </View>
              );
            })()}

            <Pressable
              accessibilityRole="button"
              style={[styles.verifyBtn, isPendingDetail ? styles.verifyBtnOutline : null]}
              onPress={openOfficial}
            >
              <Text style={[styles.verifyBtnText, isPendingDetail ? styles.verifyBtnTextOutline : null]}>
                {t('draw.officialWebsite')}
              </Text>
            </Pressable>

            <View style={styles.about}>
              <Text style={styles.aboutTitle}>{t('draw.aboutResults')}</Text>
              <Text style={styles.aboutText}>{t('draw.aboutText')}</Text>
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/** 本文件所有长度均按 375 设计稿尺寸书写，经 StyleSheet375.create 随屏宽等比缩放。 */
const styles = StyleSheet375.create({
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
    marginTop: 16,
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
