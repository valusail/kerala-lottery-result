import { View, Text, Image, Pressable, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { Colors, FontWeight } from '@/src/theme';
import { formatDateDDMMYYYY, formatDrawTime, formatWeekday } from '@/src/utils/format';
import { RESULT_CARD_STATUS } from '@/src/components/StatusBadge';
import { useI18n } from '@/src/i18n';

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

function weekLabel(weekday: number | undefined, locale: string): string {
  if (!weekday) return '';
  const monday = new Date(Date.UTC(2024, 0, 1));
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(
    new Date(monday.getTime() + ((weekday - 1 + 7) % 7) * 86400000),
  );
}

/**
 * 首页 Explore 开奖卡（设计 66:4305, 170×125 r10）：
 * 白卡 + 左侧浅绿水波水印 + 顶部(状态/金色徽章) + 名称/星期/期号时间 + 底部绿渐变票条。
 * 票条（13:444）：宽 186 超出卡左右各 8 裁切，顶边波浪，上方白虚线（13:443），
 * 票条顶线左右各一个 10×10 #D9D9D9 小圆（13:440/441），下半可见。
 * 宽度随屏宽（父级 flex 双列），高度固定 125。
 */
export function LotteryCard({ item, meta, onPress, statusLabelOverride, statusColorOverride }: LotteryCardProps) {
  const { language, t } = useI18n();
  const name = meta?.name ?? item.lotteryName;
  const code = meta?.shortCode ?? item.lotteryCode;
  const weekday = weekLabel(meta?.drawWeekday, language) || formatWeekday(item.drawDate, language);
  const timeLabel = formatDrawTime(meta?.drawTime ?? item.drawTime ?? null);
  const defaultStatus = RESULT_CARD_STATUS[item.status] ?? RESULT_CARD_STATUS.PENDING;
  const statusLabel = statusLabelOverride ?? t(defaultStatus.labelKey);
  const statusColor = statusColorOverride ?? defaultStatus.color;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.92 }]}
    >
      {/* 左侧淡绿水波水印（60:4219: 89.7×89.7 @5% @ 卡相对 -27,24，超出左边缘被卡裁切） */}
      <Image
        source={Images.exploreCardWater}
        style={styles.watermark}
        resizeMode="contain"
        accessibilityElementsHidden
      />

      {/* 顶部：状态（左 10,10.5: 4×4 点 + 10/400 主色字）+ 金色徽章（右 130,8: 30×16） */}
      <View style={styles.topRow}>
        <View style={styles.status}>
          <View style={[styles.dot, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
        <LotteryBadge code={code} />
      </View>

      {/* 中部（信息区 66:4322: 名称 y36 居中 / 星期 y55 居中 / 期号·时间 y74 左，均为 115 宽列 @ x27.5） */}
      <View style={styles.centerCol}>
        <Text style={styles.name} numberOfLines={1}>
          {name}
        </Text>
        <Text style={styles.week}>{weekday}</Text>
        <Text style={styles.drawNo} numberOfLines={1}>
          {item.drawNo}
          {timeLabel ? ` · ${timeLabel} IST` : ''}
        </Text>
      </View>

      {/* 底部（设计 13:443/444）：绿票条 186×32 顶边 y=97；绿色虚线 #37A77D（4,4/1px）在票条上方的白底区
          （y=96），与票条顶边紧贴无缝；两个 10×10 #D9D9D9 小圆跨线上下各半 */}
      <View style={styles.stripWrap} pointerEvents="none">
        <Image source={Images.exploreCardStrip} style={styles.stripBg} resizeMode="cover" accessibilityElementsHidden />
        <View style={styles.dashLine} />
        <View style={[styles.hole, styles.holeLeft]} />
        <View style={[styles.hole, styles.holeRight]} />
        {/* 票条内容（66:4334: 图标 12×12 + 日期 12/600 白，整体水平居中于卡片） */}
        <View style={styles.stripRow}>
          <Image source={Images.planIcon} style={styles.stripIcon} resizeMode="contain" />
          <Text style={styles.stripText}>{formatDateDDMMYYYY(item.drawDate, language)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    height: 125,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  /* 水波水印（60:4219: 89.7×89.7 @ 卡相对 -27,24） */
  watermark: {
    position: 'absolute',
    left: -27,
    top: 24,
    width: 89.7,
    height: 89.7,
  },
  /* 顶行（66:4323: y 8..24）：状态点+字 左 10 / 金色徽章 右 30×16 */
  topRow: {
    position: 'absolute',
    top: 8,
    left: 10,
    right: 10,
    height: 16,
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
  /* "Published" 10/400 主色（66:4325/4326） */
  statusText: {
    fontSize: 10,
    fontWeight: FontWeight.regular,
    color: Colors.primary,
  },
  /* 中部信息区：三行各自绝对定位（行距 36/55/74 取设计），列宽随卡自适应、左右各 10px，避免长名截断 */
  centerCol: {
    position: 'absolute',
    top: 36,
    left: 10,
    right: 10,
    height: 49,
  },
  name: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    fontSize: 14,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 星期（66:4332: y=55 → 行内 19, 12/400 灰 居中） */
  week: {
    position: 'absolute',
    top: 19,
    left: 0,
    right: 0,
    fontSize: 12,
    fontWeight: FontWeight.regular,
    color: Colors.muted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 期号·时间（66:4333: y=74 → 行内 38, 12/400 灰 左对齐） */
  drawNo: {
    position: 'absolute',
    top: 38,
    left: 0,
    right: 0,
    fontSize: 12,
    fontWeight: FontWeight.regular,
    color: Colors.muted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* 票条区（定稿：绿条顶边 y=97，绿虚线 y=96 在其上沿白底区，紧贴无白缝、不盖线；随卡宽铺满左右边缘） */
  stripWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 97,
    height: 32,
  },
  /* 绿虚线（13:443: 4,4 / 1px, #37A77D）：卡相对 y=96，左右各缩 7（设计 7..163 @ 170 卡） */
  dashLine: {
    position: 'absolute',
    top: -1,
    left: 7,
    right: 7,
    height: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#37A77D',
  },
  /* 绿色票条（13:444: 横向渐变 #37A77D→#0F8168）：铺满卡宽，顶边紧贴虚线下沿 */
  stripBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  /* 两个"透明裁掉"小半圆（13:440/441: 10×10）：圆心压在卡片左右边缘、y=96，
     填充=页面背景色（#EFF5F1）→ 视觉上等于裁穿卡片，透出背景 */
  hole: {
    position: 'absolute',
    top: -6,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.background,
  },
  holeLeft: {
    left: -5,
  },
  holeRight: {
    right: -5,
  },
  /* 票条内容（66:4334: 卡相对 y=105..117 → 相对票条顶 8, 12 高; 图标 12×12 + 日期 12/600 白, 居中于卡 170 宽） */
  stripRow: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    height: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripIcon: {
    width: 12,
    height: 12,
    marginRight: 8,
  },
  stripText: {
    fontSize: 12,
    fontWeight: FontWeight.semibold,
    color: Colors.white,
  },
});
