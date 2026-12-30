import { View, Text, Image, Pressable, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { Colors, FontWeight } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime, formatWeekday } from '@/src/utils/format';
import { RESULT_CARD_STATUS } from '@/src/components/StatusBadge';

import type { LotteryMeta, ResultSummary } from '@/src/api/ts/result';

/** 彩种缩写金色徽章（#FBC64E, 30×16 r5.3, 黑字 12/600，设计 66:4327）。 */
export function LotteryBadge({ code, size = 30 }: { code: string; size?: number }) {
  return (
    <View
      style={{
        minWidth: size,
        height: size * 0.53,
        borderRadius: size * 0.177,
        backgroundColor: Colors.badgeBg,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: size * 0.13,
      }}
    >
      <Text
        style={{ fontSize: size * 0.4, fontWeight: FontWeight.semibold, color: Colors.text, includeFontPadding: false }}
      >
        {code}
      </Text>
    </View>
  );
}

interface LotteryCardProps {
  item: ResultSummary;
  meta?: LotteryMeta;
  onPress?: () => void;
  /** 覆盖状态文案与颜色（Draw list 四态, 设计 23:890）。缺省用首页 Published/Pending 映射。 */
  statusLabelOverride?: string;
  statusColorOverride?: string;
}

function weekLabel(weekday?: number): string {
  if (!weekday) return '';
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return names[(weekday - 1 + 7) % 7];
}

/**
 * 首页 Explore 开奖卡（设计 66:4305, 170×125 r10）：
 * 白卡 + 左侧浅绿水波水印 + 顶部(状态/金色徽章) + 名称/星期/期号时间 + 底部绿渐变票条。
 * 票条（13:444）：宽 186 超出卡左右各 8 裁切，顶边波浪，上方白虚线（13:443），
 * 票条顶线左右各一个 10×10 #D9D9D9 小圆（13:440/441），下半可见。
 * 宽度随屏宽（父级 flex 双列），高度固定 125。
 */
export function LotteryCard({ item, meta, onPress, statusLabelOverride, statusColorOverride }: LotteryCardProps) {
  const name = meta?.name ?? item.lotteryName;
  const code = meta?.shortCode ?? item.lotteryCode;
  const weekday = weekLabel(meta?.drawWeekday) || formatWeekday(item.drawDate);
  const timeLabel = formatDrawTime(meta?.drawTime ?? item.drawTime ?? null);
  const defaultStatus = RESULT_CARD_STATUS[item.status] ?? RESULT_CARD_STATUS.PENDING;
  const statusLabel = statusLabelOverride ?? defaultStatus.label;
  const statusColor = statusColorOverride ?? defaultStatus.color;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      {/* 整张卡正面（13:513）：白身 + 绿票条 + 虚线 + 水印 + 撕票缺口（真透明），文字层动态渲染。
          卡 aspectRatio=170/125 与图 1:1，cover 即等比铺满（不裁切不变形） */}
      <Image source={Images.exploreCardFace} style={styles.cardFace} resizeMode="cover" accessibilityElementsHidden />

      {/* 顶部：状态（左 10,10.5: 4×4 点 + 10/400 主色字）+ 金色徽章（右 130,8: 30×16） */}
      <View style={styles.topRow}>
        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
        <LotteryBadge code={code} />
      </View>

      {/* 中部三行（名称 y36 / 星期 y55 / 期号·时间 y74，@125 卡高）：百分比定位随卡等比缩放，字号固定 pt */}
      <Text style={styles.name} numberOfLines={1}>
        {name}
      </Text>
      <Text style={styles.week}>{weekday}</Text>
      <Text style={styles.drawNo} numberOfLines={1}>
        {item.drawNo}
        {timeLabel ? ` · ${timeLabel} IST` : ''}
      </Text>

      {/* 票条内容（66:4334: 图标 12×12 + 日期 12/600 白，整体水平居中于卡片；绿条/虚线/缺口已烘焙进 cardFace 图） */}
      <View style={styles.stripRow} pointerEvents="none">
        <Image source={Images.planIcon} style={styles.stripIcon} resizeMode="contain" />
        <Text style={styles.stripText}>{formatDateDDMMYYYY(item.drawDate)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    /* 宽度随屏宽（网格列 flex:1），高 = 宽×125/170 自适应；卡面图 1:1 等比铺满不变形。
       不设 backgroundColor：撕票缺口（真透明）直接透出页面背景，与 Figma 12:389 口径一致 */
    width: '100%',
    aspectRatio: 170 / 125,
    borderRadius: 10,
    overflow: 'hidden',
  },
  /* 卡正面整图（13:513 @2x 340×250 = 170×125 设计）：宽高 100% 铺满卡，缺口为真透明 */
  cardFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  /* 顶行（66:4323: y 8..24 @125, 左右 10 @170）：状态点+字 左 / 金色徽章 右，% 定位随卡等比 */
  topRow: {
    position: 'absolute',
    top: '6.4%',
    left: '5.88%',
    right: '5.88%',
    height: '12.8%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.primaryDeep,
    marginRight: 4,
  },
  /* "Published" 10/400 主色（66:4325/4326）：固定高 16 顶行内居中，Android 关字体度量边距 */
  statusText: {
    fontSize: 10,
    fontWeight: FontWeight.regular,
    color: Colors.primary,
    includeFontPadding: false,
  },
  /* 中部三行（66:4322/4332/4333：名称 y36 / 星期 y55 / 期号·时间 y74 @125, 左右各 10 @170）：
     百分比定位随卡等比缩放，字号固定 14/12/12 pt */
  name: {
    position: 'absolute',
    top: '28.8%',
    left: '5.88%',
    right: '5.88%',
    fontSize: 14,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 星期（66:4332: y=55，12/400 灰 居中） */
  week: {
    position: 'absolute',
    top: '44%',
    left: '5.88%',
    right: '5.88%',
    fontSize: 12,
    fontWeight: FontWeight.regular,
    color: Colors.muted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 期号·时间（66:4333: y=74，12/400 灰 居中） */
  drawNo: {
    position: 'absolute',
    top: '59.2%',
    left: '5.88%',
    right: '5.88%',
    fontSize: 12,
    fontWeight: FontWeight.regular,
    color: Colors.muted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 票条内容（66:4334: y=105 @125，图标 12×12 + 日期 12/600 白，整行居中）：
     绿条/虚线/缺口已烘焙进 cardFace 图（13:513），此处只叠动态文字层 */
  stripRow: {
    position: 'absolute',
    top: '84%',
    left: 0,
    right: 0,
    height: '9.6%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripIcon: {
    width: 12,
    height: 12,
    marginRight: 8,
  },
  /* 票条日期（66:4334: 12/600 白）：固定高 12 行内垂直居中，Android 关字体度量边距 */
  stripText: {
    fontSize: 12,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
    includeFontPadding: false,
  },
});
