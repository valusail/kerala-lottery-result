import { useMemo } from 'react';
import { View, Text, Image, Pressable, TextInput, StyleSheet } from 'react-native';
import * as Clipboard from 'expo-clipboard';

import { LinearGradient } from '@/src/components/LinearGradient';
import { Images } from '@/src/assets/images';
import { Toast } from '@/src/lib/toast';
import { StyleSheet375 } from '@/src/lib/style-sheet-375';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatINR } from '@/src/utils/format';
import { useI18n } from '@/src/i18n';

import type { PrizeGroup } from '@/src/api/ts/result';

/** 1st/2nd/3rd 头行图标（DSL 仅这三档带图标；其余档位无）。 */
const ICONS: Record<string, number> = {
  first: Images.prizeTrophy,
  second: Images.prizeMedal,
  third: Images.prizeMedalBronze,
};

/**
 * 卡片不规则光晕（设计 Rectangle 34625180 矢量，自 Figma 导出 @3x，带斜切边+圆角，→白 @0.5）：
 * 仅 1st/2nd/3rd 三档有；色晕集中在左上标题区。素材 1047×396 / 1047×291（@1x 对应 349×132、349×97，已裁 1px 边框）。
 * 光晕是「无 padding 卡片壳」的直接绝对定位子级：width:100% 铺满整卡宽（原生与 Web 口径一致，
 * 斜切弧线/右侧 swoosh 贴卡右缘，不被 padding 截断）。高度直接写设计稿值（132 / 97），
 * 随屏宽由 StyleSheet375 统一等比缩放，无需手算宽高比。
 */
const GLOW: Record<string, { img: number; height: 'cardGlowFirst' | 'cardGlowSecond' | 'cardGlowThird' }> = {
  first: { img: Images.prizeCardGlow1st, height: 'cardGlowFirst' },
  second: { img: Images.prizeCardGlow2nd, height: 'cardGlowSecond' },
  third: { img: Images.prizeCardGlow3rd, height: 'cardGlowThird' },
};

function copyNumber(value: string): void {
  Clipboard.setStringAsync(value)
    .then(() => Toast.show('Copied'))
    .catch(() => Toast.show('Copy not available'));
}

/**
 * 号码查询匹配（设计 27:2080 "show the last four digits"）：
 * 纯数字尾号包含关系（834015 → 4015 / 15）或系列字母前缀（BV → "BV 673124"）。
 * query 为空视为无查询。
 */
export function numberMatchesQuery(n: string, query: string): boolean {
  const q = query.trim();
  if (!q) return false;
  const digits = q.replace(/[^0-9]/g, '');
  const prefix = q.toUpperCase();
  const d = n.replace(/\D/g, '');
  return (digits.length > 0 && d.endsWith(digits)) || n.toUpperCase().startsWith(prefix);
}

function Chip({ value, last, gap }: { value: string; last: boolean; gap: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Copy ${value}`}
      style={[styles.chip, last ? null : { marginRight: gap }]}
      onPress={() => copyNumber(value)}
    >
      <Text style={styles.chipText} numberOfLines={1}>
        {value}
      </Text>
    </Pressable>
  );
}

/**
 * 奖级卡（设计 23:184 / 27:2080）：白卡 r12 p12，无描边。
 * 头行：[图标18 + 4 + 档位名 14/600 黑] … [金额 14/600 #075B49]；
 * 1st：金色渐变带 327×60 r12（#FBC64E→#FBB40A，135°）内 白色光弧 + 右侧奖杯 + 24/700 大号号码；
 *       左侧奖杯溢出带顶；带下 12/400 地区居中（23:238）。
 * 2nd/3rd：头行(18) + 19 + 半宽长号码(158.5) + 右侧地区(12/400)（23:863）。
 * 4th 起：头行 + 12 + 4 位数字芯片(4/行, 行距 6)；长号码 2/行(行距 10)。
 *
 * 本文件所有长度均按 375 设计稿尺寸书写，经 StyleSheet375.create 随屏宽等比缩放。
 */
export function PrizeTierCard({ group, isFirst }: { group: PrizeGroup; isFirst: boolean }) {
  const { t } = useI18n();
  const icon = ICONS[group.tier];
  const glow = GLOW[group.tier];
  /**
   * 系列长号码：带字母前缀（BL 834015 / BM … / BV …）。
   * 纯数字串（"1788 1856 1880 2895"）虽含空格但不是系列 → 归 4 位数字类。
   */
  const hasSeries = group.numbers.some((n) => /^[A-Za-z]{1,3}\s/.test(n));
  /**
   * 每行个数（用户确认规则）：
   * - 4th 起所有纯数字奖级（4th/5th/6th/7th/9th）：4 个/行，芯片恒 1/4 宽，超长尾部省略；
   * - 带字母前缀的系列长号码（Consolation 的 BL/BM/BV）：2 个/行，芯片恒 1/2 宽；
   * 末行不足 perRow 个时补 null 空槽右留空，不拉满、不拉伸（一行 N 个就是 N 等分）。
   */
  const perRow = hasSeries ? 2 : 4;
  const rowGap = hasSeries ? 10 : 6;
  /**
   * 行分组（设计 3.png / 4.png + 用户确认）：所有卡均为固定网格，
   * 末行补 null 空槽，芯片恒 1/perRow 宽、左对齐、右留空。
   */
  const rows = useMemo(() => {
    const out: (string | null)[][] = [];
    for (let i = 0; i < group.numbers.length; i += perRow) {
      const slice = group.numbers.slice(i, i + perRow) as (string | null)[];
      while (slice.length < perRow) slice.push(null);
      out.push(slice);
    }
    return out;
  }, [group.numbers, perRow]);
  const regionRow = !isFirst && group.region != null && group.numbers.length > 0;
  /** 头行 → 首行 的间距：带图标 19 / 纯文字 12（DSL 23:848 vs 23:387）。 */
  const headToRow = icon ? 19 : 12;
  /** 待发布态：一等奖金额未公布（设计 21:2762），头行仅 "Partial · Prize pending"，卡片描边金色 #F9B91B。 */
  const isPending = isFirst && !group.amount;

  const head = isPending ? (
    <View style={styles.head}>
      <Text style={styles.pendingTitle}>{`${t('status.partial')} · ${t('status.prizePending')}`}</Text>
    </View>
  ) : (
    <View style={styles.head}>
      <View style={styles.headLeft}>
        {icon ? <Image source={icon} style={styles.headIcon} resizeMode="contain" /> : null}
        <Text style={styles.tierLabel}>{group.label}</Text>
      </View>
      {group.amount ? <Text style={styles.amount}>{formatINR(group.amount)}</Text> : null}
    </View>
  );

  return (
    <View style={[styles.card, isPending ? styles.pendingCard : null]}>
      {/* 不规则光晕（23:828/847/873 矢量层，整卡尺寸）：仅已公布态 1st/2nd/3rd 有；待发布态卡片纯白（21:2801 DSL 无渐变层）。
          是卡片壳（无 padding）的直接子级，absolute 铺满整卡宽——padding 移到内层 cardInner，
          否则原生 Yoga 会按 content-box 解析 width:100%，光晕被 padding 吃掉、右缘差一截（Web 无此问题）。 */}
      {glow && !isPending ? (
        <Image source={glow.img} style={[styles.cardGlow, styles[glow.height]]} resizeMode="cover" />
      ) : null}
      <View style={styles.cardInner}>
        {isFirst ? (
          <>
            {head}
            <View style={[styles.bandArea, { marginTop: isPending ? 12 : headToRow }]}>
              <View style={styles.band}>
                {isPending ? (
                  <LinearGradient
                    colors={['#FBC64E', '#FBB40A']}
                    start={[0.02, 0.07]}
                    end={[0.95, 0.96]}
                    style={StyleSheet.absoluteFill}
                  />
                ) : (
                  <Image source={Images.historyGoldBg} style={StyleSheet.absoluteFill} resizeMode="cover" />
                )}
                {isPending ? (
                  <>
                    <Image source={Images.detailBannerCup} style={styles.pendingCup} resizeMode="contain" />
                    <Image
                      source={Images.detailBannerTrophySmall}
                      style={styles.pendingTrophySmall}
                      resizeMode="cover"
                    />
                    <Text style={styles.firstNumber}>{group.numbers[0] ?? '—'}</Text>
                    <Image source={Images.detailBannerTrophy} style={styles.pendingTrophyRight} resizeMode="cover" />
                  </>
                ) : (
                  <Text style={styles.firstNumber}>{group.numbers[0] ?? '—'}</Text>
                )}
              </View>
            </View>
            {group.region ? <Text style={styles.regionCenter}>{group.region}</Text> : null}
            {isPending && group.numbers.length === 0 ? (
              <Text style={styles.pending}>{t('status.prizePending')}</Text>
            ) : null}
          </>
        ) : group.numbers.length > 0 ? (
          <>
            {head}
            {regionRow ? (
              <View style={[styles.regionRow, { marginTop: headToRow }]}>
                <View style={styles.regionChip}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Copy ${group.numbers[0]}`}
                    style={styles.regionChipPressable}
                    onPress={() => copyNumber(group.numbers[0])}
                  >
                    <Text style={styles.chipText}>{group.numbers[0]}</Text>
                  </Pressable>
                </View>
                <View style={styles.spacer} />
                <Text style={styles.region}>{group.region}</Text>
              </View>
            ) : (
              <View>
                {rows.map((row, ri) => (
                  <View key={ri} style={[styles.numbersRow, { marginTop: ri === 0 ? headToRow : rowGap }]}>
                    {row.map((n, ci) =>
                      n == null ? (
                        <View
                          key={`empty-${ci}`}
                          style={[styles.chipSlot, ci !== row.length - 1 ? { marginRight: rowGap } : null]}
                        />
                      ) : (
                        <Chip key={`${n}-${ci}`} value={n} last={ci === row.length - 1} gap={rowGap} />
                      ),
                    )}
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <>
            {head}
            <Text style={styles.pending}>{t('status.prizePending')}</Text>
          </>
        )}
      </View>
    </View>
  );
}

/** 按查询过滤奖级：有查询时只保留含命中号码的奖级（设计 27:2080 只显示命中的卡）。 */
export function filterPrizesByQuery(prizes: PrizeGroup[], query: string): PrizeGroup[] {
  const q = query.trim();
  if (!q) return prizes;
  return prizes.filter((g) => g.numbers.some((n) => numberMatchesQuery(n, q)));
}

/**
 * 详情页 "Find your number"（设计 23:226/23:235，搜索态 27:2412）：
 * 标签 12/500 #075B49；白输入框 r10 h44 + 放大镜 20 + 占位 12/400 #5E6662；
 * 有查询时文本 14/400 黑 + 右侧清除按钮；提示行 10/400：
 * 无查询 "Tap to copy · Prizes N + show the last four digits"，有查询 "N results · Tap to copy"。
 */
export function NumberFinder({
  prizes,
  query,
  onQueryChange,
}: {
  prizes: PrizeGroup[];
  query: string;
  onQueryChange: (v: string) => void;
}) {
  const isQuery = query.trim().length > 0;
  /** 命中号码总数（按 numberMatchesQuery 规则，"show the last four digits"）。 */
  const total = useMemo(
    () =>
      isQuery ? prizes.reduce((acc, g) => acc + g.numbers.filter((n) => numberMatchesQuery(n, query)).length, 0) : 0,
    [prizes, query, isQuery],
  );

  return (
    <View>
      <Text style={styles.finderLabel}>Find your number</Text>
      <View style={styles.finderInput}>
        <Image source={Images.icSearch} style={styles.finderIcon} resizeMode="contain" />
        <TextInput
          value={query}
          onChangeText={onQueryChange}
          placeholder="Series, ticket number or last digits"
          placeholderTextColor={Colors.muted}
          autoCapitalize="characters"
          style={isQuery ? styles.finderTextActive : styles.finderText}
          accessibilityLabel="Find your number"
        />
        {isQuery ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Clear"
            hitSlop={4}
            style={styles.finderClear}
            onPress={() => onQueryChange('')}
          >
            <Image source={Images.icClose} style={styles.finderIcon} resizeMode="contain" />
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.finderHint}>
        {isQuery
          ? `${total} result${total === 1 ? '' : 's'} · Tap to copy`
          : `Tap to copy · Prizes ${prizes.length} + show the last four digits`}
      </Text>
    </View>
  );
}

/** 本组件所有长度均按 375 设计稿尺寸书写，经 StyleSheet375 随屏宽等比缩放。 */
const styles = StyleSheet375.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    overflow: 'hidden',
  },
  /** 内容 padding 独立内层：光晕是 card 壳（无 padding）的直接子级，absolute width:100% 才能铺满整卡宽。 */
  cardInner: {
    padding: Space.x6,
  },
  /** 待发布态卡片描边（21:2801 DSL #F9B91B）。 */
  pendingCard: {
    borderColor: Colors.goldBorder,
  },
  /* 不规则光晕矢量图（23:828/847/873）：贴卡顶、宽铺满，高度取各档设计稿尺寸 */
  cardGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    pointerEvents: 'none',
  },
  /* 1st 349×132（设计 @1x，随屏宽等比） */
  cardGlowFirst: {
    height: 132,
  },
  /* 2nd/3rd 349×97 */
  cardGlowSecond: {
    height: 97,
  },
  cardGlowThird: {
    height: 97,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headIcon: {
    width: 18,
    height: 18,
    marginRight: 4,
  },
  tierLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  amount: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  /* 1st 金色带（23:192） */
  bandArea: {
    position: 'relative',
  },
  band: {
    height: 60,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* 待发布态（21:2762）金色带装饰：奖杯杯组 69:5147 / 69:5149 / 69:5150（透明度已烘焙进 PNG）。 */
  pendingCup: {
    position: 'absolute',
    left: -13,
    top: 20,
    width: 62.5,
    height: 57.5,
    transform: [{ rotateZ: '-2.72deg' }],
  },
  pendingTrophySmall: {
    position: 'absolute',
    left: 110.4,
    top: -17,
    width: 46.875,
    height: 45,
  },
  pendingTrophyRight: {
    position: 'absolute',
    left: 276,
    top: 20,
    width: 72,
    height: 48,
  },
  pendingTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    lineHeight: 14,
  },
  firstNumber: {
    fontSize: FontSize.xxl,
    fontWeight: FontWeight.bold,
    letterSpacing: 3.6,
    color: Colors.text,
    /* 金色带固定高 60 内垂直居中，Android 关字体度量边距 */
    includeFontPadding: false,
  },
  regionCenter: {
    marginTop: 6,
    fontSize: FontSize.sm,
    color: Colors.muted,
    textAlign: 'center',
  },
  /* 号码芯片行 */
  numbersRow: {
    flexDirection: 'row',
  },
  chip: {
    flex: 1,
    height: 36,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /** 末行空槽：与 chip 同宽(1/perRow)占位，保证芯片不拉伸（设计 23:406/408）。 */
  chipSlot: {
    flex: 1,
    height: 36,
  },
  chipText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    flexShrink: 1,
    overflow: 'hidden',
    paddingHorizontal: 6,
    textAlign: 'center',
    /* 固定高 36 chip 内垂直居中：Android 默认 includeFontPadding 会把字顶偏下 */
    includeFontPadding: false,
  },
  /* 地区行（23:863）：长号码 chip 高 36，地区文字与 chip 底边对齐（23:866 Kollam 底部齐平） */
  regionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  regionChip: {
    width: 158.5,
    height: 36,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  regionChipPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    flex: 1,
  },
  /* 地区文字：DSL 中与号码行底部对齐（Kollam y=808 vs 行 786–822，底边齐平） */
  region: {
    flexShrink: 1,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  pending: {
    marginTop: 12,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  /* Find your number */
  finderLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: Colors.primary,
    marginBottom: 7,
  },
  finderInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    height: 44,
    paddingHorizontal: Space.x6,
  },
  finderIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  finderClear: {
    marginLeft: 10,
  },
  finderText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  finderTextActive: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  finderHint: {
    marginTop: 14,
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
});
