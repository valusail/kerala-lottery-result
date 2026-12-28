import { View, Text, StyleSheet, Pressable } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime, formatWeekday } from '@/src/utils/format';

import type { LotteryMeta, ResultSummary } from '@/src/api/ts/result';

/** 彩种缩写徽章（金色底，取设计稿统一色值 #FBC64E）。 */
export function LotteryBadge({ code, size = 40 }: { code: string; size?: number }) {
  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: Colors.gold,
          alignItems: 'center',
          justifyContent: 'center',
        },
      ]}
    >
      <Text style={[styles.badgeText, { fontSize: size * 0.32, color: Colors.text }]}>{code}</Text>
    </View>
  );
}

interface LotteryCardProps {
  /** 摘要数据；meta 缺省时用摘要里的 lotteryCode/lotteryName。 */
  item: ResultSummary;
  meta?: LotteryMeta;
  onPress?: () => void;
}

/** 首页 Explore / 彩种中心共用的开奖卡片。 */
export function LotteryCard({ item, meta, onPress }: LotteryCardProps) {
  const name = meta?.name ?? item.lotteryName;
  const code = meta?.shortCode ?? item.lotteryCode;
  const dayLabel = meta?.drawWeekday ? weekLabel(meta.drawWeekday) : formatWeekday(item.drawDate);
  const timeLabel = formatDrawTime(meta?.drawTime ?? item.drawTime ?? null);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <LotteryBadge code={code} size={40} />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.sub} numberOfLines={1}>
            {dayLabel}
          </Text>
          {timeLabel ? <Text style={styles.sub}>{`${code}-… · ${timeLabel} IST`}</Text> : null}
        </View>
      </View>
      <Text style={styles.date}>{formatDateDDMMYYYY(item.drawDate)}</Text>
    </Pressable>
  );
}

function weekLabel(weekday: number): string {
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return names[(weekday - 1 + 7) % 7];
}

const styles = StyleSheet.create({
  badge: {},
  badgeText: {
    color: Colors.text,
  },
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x6,
    gap: Space.x6,
  },
  pressed: {
    backgroundColor: Colors.surfaceTint,
  },
  top: {
    flexDirection: 'row',
    gap: Space.x5,
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  sub: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  date: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
});
