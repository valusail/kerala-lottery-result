import { Text, StyleSheet, View } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

import type { ResultStatus } from '@/src/api/ts/result';

/** 状态展示规格：A4 未定前，按技术方案六态映射文案与配色。 */
export interface StatusMeta {
  label: string;
  color: string;
  bg: string;
}

export const STATUS_META: Record<ResultStatus, StatusMeta> = {
  PENDING: { label: 'Pending', color: Colors.statusPending, bg: Colors.statusPendingBg },
  PARTIAL: { label: 'Partial', color: Colors.statusPartial, bg: Colors.statusPartialBg },
  COMPLETE: { label: 'Published', color: Colors.statusPublished, bg: Colors.statusPublishedBg },
  CORRECTED: { label: 'Corrected', color: Colors.statusCorrected, bg: Colors.statusCorrectedBg },
  PARSE_FAILED: { label: 'Processing', color: Colors.muted, bg: Colors.surfaceAlt },
  UNAVAILABLE: { label: 'Unavailable', color: Colors.danger, bg: '#FDECEC' },
};

/** 结果状态标签：文字 + 底色双通道表达（状态枚举 A4 定稿后调整文案）。 */
export function StatusBadge({ status, style }: { status: ResultStatus; style?: object }) {
  const meta = STATUS_META[status];
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }, style]}>
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

/**
 * 结果卡状态标签三态规则（2026-12-28 用户拍板）：
 * 已开奖(COMPLETE/CORRECTED)=绿 #075B49 · 未开奖(PENDING/PARSE_FAILED/UNAVAILABLE)=灰 #5E6662 ·
 * 部分开奖(PARTIAL)=蓝 #0050A9。首页 Explore 卡、Draw list 卡共用。
 */
export const RESULT_CARD_STATUS: Record<ResultStatus, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: Colors.muted },
  PARSE_FAILED: { label: 'Pending', color: Colors.muted },
  UNAVAILABLE: { label: 'Pending', color: Colors.muted },
  PARTIAL: { label: 'Flash', color: Colors.statusPending },
  COMPLETE: { label: 'Published', color: Colors.primary },
  CORRECTED: { label: 'Corrected', color: Colors.primary },
};

/** 次级状态文案（如 "Prize pending / Partial number available"）。 */
export function statusSubtitle(status: ResultStatus): string | null {
  switch (status) {
    case 'PARTIAL':
      return 'Prize pending · partial numbers available';
    case 'PENDING':
      return 'Result not yet published';
    case 'CORRECTED':
      return 'A corrected result version is available';
    default:
      return null;
  }
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: Radius.sm,
    paddingHorizontal: Space.x5,
    paddingVertical: 2,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
  },
});
