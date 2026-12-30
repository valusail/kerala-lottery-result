import { View, Text, Image, Pressable, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { RESULT_CARD_STATUS } from '@/src/components/StatusBadge';
import { Colors, FontSize, FontWeight, Radius } from '@/src/theme';
import { formatDrawTime, formatClockTime } from '@/src/utils/format';
import { useI18n } from '@/src/i18n';

import type { ResultSummary } from '@/src/api/ts/result';

function statusLabel(status: string, t: (key: string) => string): string {
  const keyByStatus: Record<string, string> = {
    PENDING: 'status.pending',
    PARTIAL: 'status.partial',
    PROVISIONAL: 'status.provisional',
    COMPLETE: 'status.complete',
    CORRECTED: 'status.corrected',
    PARSE_FAILED: 'status.parseFailed',
    UNAVAILABLE: 'status.unavailable',
    REVIEWING: 'status.reviewing',
  };
  return t(keyByStatus[status] ?? 'status.complete');
}

/**
 * 首页今日开奖卡（设计 66:4570, 351×174）：
 * 金色渐变整图底 todayCardBg；右上角白 pill（点+状态）；meta 行票券/时钟图标；
 * 白内卡 331×50 r12（票券插画 + "Partial number available / Prize pending"）；底 source 行。
 */
export function TodayDrawCard({ latest, onPress }: { latest?: ResultSummary; onPress?: () => void }) {
  const { t } = useI18n();
  const partial = latest?.status === 'PARTIAL';
  /** 状态三态色（已开奖=绿 / 未开奖=灰 / 部分开奖=蓝），与结果卡共用 RESULT_CARD_STATUS。 */
  const statusColor = latest ? (RESULT_CARD_STATUS[latest.status]?.color ?? Colors.primary) : Colors.primary;

  const inner = (
    <>
      {/* 顶部（11:286/11:287）："Today's Draw" 12/600 @0.7 (10,10) + 彩种名 24/700 (10,31) */}
      <Text style={styles.kicker}>{t('home.todayDraw')}</Text>
      <Text style={styles.name}>{latest ? latest.lotteryName : t('home.noResultYet')}</Text>

      {/* 状态 pill（12:315: 白 r12 高24, 右10 @ y10; 点 4×4 #075B49 + 状态 12/400 黑） */}
      {latest ? (
        <View style={styles.statusPill}>
          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
          <Text style={styles.statusText}>{statusLabel(latest.status, t)}</Text>
        </View>
      ) : null}

      {/* meta 行（12:318 @ y64: 票券图标+期号 12/600 左 / 时钟+时间 12/400 @0.7 右） */}
      {latest ? (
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
        <Text style={styles.metaTime}>{t('home.checkBack')}</Text>
      )}

      {/* 白内卡（12:389: 331×50 r12 @ (10,93); 插画 35×34 左10 + 标题 16/700 / 副 12/400 灰） */}
      <View style={styles.whiteCard}>
        <Image source={Images.ticketIllustration} style={styles.whiteCardArt} resizeMode="contain" />
        <View style={styles.whiteCardText}>
          <Text style={styles.whiteCardTitle}>
            {partial ? t('home.partialNumberAvailable') : t('home.resultAvailable')}
          </Text>
          {partial ? <Text style={styles.whiteCardSub}>{t('status.prizePending')}</Text> : null}
        </View>
      </View>

      {/* source 行（12:302: 12/400 @0.5, (11,153)） */}
      {latest ? (
        <Text style={styles.sourceLine}>
          {t('home.sourceStatus')} · {t('home.demoFixture')} · {t('home.updated')} {formatClockTime(latest.updatedAt)}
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
    marginHorizontal: 12,
    marginBottom: 12,
  },
  card: {
    height: 174,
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
  /* "Today's Draw"（11:286: (10,10), 12/600, 黑 @0.7） */
  kicker: {
    position: 'absolute',
    left: 10,
    top: 10,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: 'rgba(0,0,0,0.7)',
  },
  /* 彩种名（11:287: (10,31), 24/700, 宽 177） */
  name: {
    position: 'absolute',
    left: 10,
    top: 31,
    width: 177,
    fontSize: 24,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  /* 状态 pill（12:315: (276,10) 65×24 白 r12；点 4×4 主色 + 状态 12/400 黑） */
  statusPill: {
    position: 'absolute',
    right: 10,
    top: 10,
    height: 24,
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
  },
  /* meta 行（12:318: (11,64)；票券+期号 12/600 左 / 时钟+时间 12/400 @0.7 右） */
  metaRow: {
    position: 'absolute',
    left: 11,
    right: 11,
    top: 64,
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
  },
  metaTime: {
    fontSize: FontSize.sm,
    color: 'rgba(0,0,0,0.7)',
  },
  /* 白内卡（12:389: (10,93) 331×50 r12；插画 35×34 @ (20,102)；文案 @ x87） */
  whiteCard: {
    position: 'absolute',
    left: 10,
    right: 10,
    top: 93,
    height: 50,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  whiteCardArt: {
    position: 'absolute',
    left: 10,
    top: 9,
    width: 35,
    height: 34,
  },
  whiteCardText: {
    position: 'absolute',
    left: 77,
    top: 9,
    right: 10,
  },
  whiteCardTitle: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  whiteCardSub: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    marginTop: 2,
  },
  /* source 行（12:302: (11,153), 12/400, 黑 @0.5） */
  sourceLine: {
    position: 'absolute',
    left: 11,
    top: 153,
    fontSize: FontSize.sm,
    color: 'rgba(0,0,0,0.5)',
  },
});
