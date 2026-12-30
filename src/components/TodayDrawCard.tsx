import { View, Text, Image, Pressable, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { RESULT_CARD_STATUS } from '@/src/components/StatusBadge';
import { SkeletonBlock } from '@/src/components/Skeleton';
import { Colors, FontSize, FontWeight, Radius } from '@/src/theme';
import { formatDrawTime, formatClockTime } from '@/src/utils/format';

import type { ResultSummary } from '@/src/api/ts/result';

function statusLabel(status: ResultSummary['status']): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'PARTIAL':
      return 'Partial';
    case 'CORRECTED':
      return 'Corrected';
    default:
      return 'Complete';
  }
}

/**
 * 首页今日开奖卡（设计 66:4570, 351×174）：
 * 金色渐变整图底 todayCardBg；右上角白 pill（点+状态）；meta 行票券/时钟图标；
 * 白内卡 331×50 r12（票券插画 + "Partial number available / Prize pending"）；底 source 行。
 */
export function TodayDrawCard({
  latest,
  onPress,
  loading = false,
}: {
  latest?: ResultSummary;
  onPress?: () => void;
  loading?: boolean;
}) {
  const partial = latest?.status === 'PARTIAL';
  /** 状态三态色（已开奖=绿 / 未开奖=灰 / 部分开奖=蓝），与结果卡共用 RESULT_CARD_STATUS。 */
  const statusColor = latest ? (RESULT_CARD_STATUS[latest.status]?.color ?? Colors.primary) : Colors.primary;

  const inner = (
    <>
      {/* 顶部（11:286/11:287）："Today's Draw" 12/600 @0.7 (10,10) + 彩种名 24/700 (10,31) */}
      <Text style={styles.kicker}>Today&apos;s Draw</Text>
      {loading ? (
        <SkeletonBlock width="50.43%" height={24} radius={8} style={styles.name} />
      ) : (
        <Text style={styles.name} numberOfLines={1}>
          {latest ? latest.lotteryName : 'No result yet'}
        </Text>
      )}

      {/* 状态 pill（12:315: 白 r12 高24, 右10 @ y10; 点 4×4 #075B49 + 状态 12/400 黑） */}
      {loading ? (
        <View style={styles.statusPill}>
          <SkeletonBlock width={4} height={4} radius={2} />
          <SkeletonBlock width={56} height={10} radius={5} style={{ marginLeft: 4 }} />
        </View>
      ) : latest ? (
        <View style={styles.statusPill}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={styles.statusText}>{statusLabel(latest.status)}</Text>
        </View>
      ) : null}

      {/* meta 行（12:318 @ y64: 票券图标+期号 12/600 左 / 时钟+时间 12/400 @0.7 右） */}
      {loading ? (
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            <Image source={Images.ticketIcon} style={styles.metaIcon} resizeMode="contain" />
            <SkeletonBlock width={54} height={10} radius={5} />
          </View>
          <View style={styles.metaRight}>
            <Image source={Images.clockSmall} style={styles.metaIcon} resizeMode="contain" />
            <SkeletonBlock width={44} height={10} radius={5} />
          </View>
        </View>
      ) : latest ? (
        <View style={styles.metaRow}>
          <View style={styles.metaLeft}>
            <Image source={Images.ticketIcon} style={styles.metaIcon} resizeMode="contain" />
            <Text style={styles.metaCode}>{latest.drawNo}</Text>
          </View>
          <View style={styles.metaRight}>
            <Image source={Images.clockSmall} style={styles.metaIcon} resizeMode="contain" />
            <Text style={styles.metaTime}>{(formatDrawTime(latest.drawTime) ?? '') + ' IST'}</Text>
          </View>
        </View>
      ) : (
        <Text style={styles.metaTime}>Check back after the next draw window</Text>
      )}

      {/* 白内卡（12:389: 331×50 r12 @ (10,93); 底板 12:387 图含撕票缺口真透明 + 竖向虚线；插画 35×34 左10 + 文案 @ x77） */}
      <View style={styles.whiteCard}>
        <Image
          source={Images.todayCardWhitecard}
          style={styles.whiteCardBg}
          resizeMode="cover"
          accessibilityElementsHidden
        />
        <Image source={Images.ticketIllustration} style={styles.whiteCardArt} resizeMode="contain" />
        {loading ? (
          <View style={styles.whiteCardText}>
            {/* 标题位 + 副标题位两行灰块（对齐 Partial 态双行高度，避免出数据后第二行闪入跳动） */}
            <SkeletonBlock width="62%" height={16} radius={6} />
            <SkeletonBlock width="40%" height={10} radius={5} style={{ marginTop: 4 }} />
          </View>
        ) : (
          <View style={styles.whiteCardText}>
            <Text style={styles.whiteCardTitle}>{partial ? 'Partial number available' : 'Result available'}</Text>
            {partial ? <Text style={styles.whiteCardSub}>Prize pending</Text> : null}
          </View>
        )}
      </View>

      {/* source 行（12:302: 12/400 @0.5, (11,153)） */}
      {loading ? (
        <SkeletonBlock width="40%" height={10} radius={5} style={styles.sourceLine} />
      ) : latest ? (
        <Text style={styles.sourceLine}>
          Source status · demo fixture · updated {formatClockTime(latest.updatedAt)}
        </Text>
      ) : null}
    </>
  );

  const container = onPress ? (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.95 }]}
      onPress={onPress}
    >
      <Image source={Images.todayCardBg} style={styles.cardBg} resizeMode="cover" accessibilityElementsHidden />
      {inner}
    </Pressable>
  ) : (
    <View style={styles.card}>
      <Image source={Images.todayCardBg} style={styles.cardBg} resizeMode="cover" accessibilityElementsHidden />
      {inner}
    </View>
  );

  return <View style={styles.slot}>{container}</View>;
}

const styles = StyleSheet.create({
  slot: {
    marginHorizontal: 10,
    marginBottom: 12,
  },
  card: {
    /* 宽度随屏宽，高 = 宽×174/351 自适应；金底图/白卡图 1:1 等比铺满 */
    width: '100%',
    aspectRatio: 351 / 174,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.gold,
    position: 'relative',
  },
  /* 金色渐变整图底（79:756）：绝对铺满 */
  cardBg: {
    ...StyleSheet.absoluteFill,
    width: '100%',
    height: '100%',
  },
  /* "Today's Draw"（11:286: (10,10) @351×174 → 2.85%/5.75%，12/600 黑@0.7） */
  kicker: {
    position: 'absolute',
    left: '2.85%',
    top: '5.75%',
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: 'rgba(0,0,0,0.7)',
    /* Android 默认字体度量边距会让绝对定位文字偏下，统一关闭 */
    includeFontPadding: false,
  },
  /* 彩种名（11:287: (10,31) → 2.85%/17.82%，24/700，宽 177 → 50.43%） */
  name: {
    position: 'absolute',
    left: '2.85%',
    top: '17.82%',
    width: '64%',
    fontSize: 24,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    includeFontPadding: false,
  },
  /* 状态 pill（12:315: (276,10) → right 2.85%/top 5.75%，白 r12 高 24 → 13.79%） */
  statusPill: {
    position: 'absolute',
    right: '2.85%',
    top: '5.75%',
    height: '13.79%',
    paddingLeft: 10,
    paddingRight: 10,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primary,
    marginRight: 4,
  },
  statusText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.regular,
    color: Colors.text,
    /* 固定高 24 pill 内垂直居中：Android 默认 includeFontPadding 会把字顶偏下，Web 无此度量 */
    includeFontPadding: false,
  },
  /* meta 行（12:318: (11,64) → 3.13%/36.78%；票券+期号 12/600 左 / 时钟+时间 12/400@0.7 右，图标固定 14pt） */
  metaRow: {
    position: 'absolute',
    left: '3.13%',
    right: '3.13%',
    top: '36.78%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaIcon: {
    width: 14,
    height: 14,
    marginRight: 4,
  },
  metaCode: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    includeFontPadding: false,
  },
  metaTime: {
    fontSize: FontSize.sm,
    color: 'rgba(0,0,0,0.7)',
    includeFontPadding: false,
  },
  /* 白内卡（12:389: (10,93) @351×174 → 2.85%/53.45%，宽 331 → 94.30%、高 50 → 28.74%）；底板图自带缺口（真透明） */
  whiteCard: {
    position: 'absolute',
    left: '2.85%',
    right: '2.85%',
    top: '53.45%',
    height: '28.74%',
  },
  /* 白卡底板（12:387 @2x 662×100 = 331×50）：缺口 alpha=0，透出的正是金色卡底。
     stretch 等比铺满：卡随屏宽缩放，图按 331:50 宽高比同步伸缩，缺口/竖线位置不变形 */
  whiteCardBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    height: '100%',
    width: '100%',
  },
  /* 票券插画（白卡 331×50 内 (10,9) 35×34 → 3.02%/18%，35→10.57%、34→68%） */
  whiteCardArt: {
    position: 'absolute',
    left: '3.02%',
    top: '18%',
    width: '10.57%',
    height: '68%',
  },
  /* 文案列（白卡内 x77 @331 → 23.26%，y9 @50 → 18%，右 10 → 3.02%） */
  whiteCardText: {
    position: 'absolute',
    left: '23.26%',
    top: '18%',
    right: '3.02%',
  },
  whiteCardTitle: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    includeFontPadding: false,
  },
  whiteCardSub: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: 2,
    includeFontPadding: false,
  },
  /* source 行（12:302: (11,153) @351×174 → 3.13%/87.93%，12/400 黑@0.5） */
  sourceLine: {
    position: 'absolute',
    left: '3.13%',
    top: '87.93%',
    fontSize: FontSize.sm,
    color: 'rgba(0,0,0,0.5)',
    includeFontPadding: false,
  },
});
