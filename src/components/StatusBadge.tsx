import { Text, StyleSheet, View } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { useI18n } from '@/src/i18n';

import type { ResultStatus } from '@/src/api/ts/result';

/** 状态展示规格：A4 未定前，按技术方案六态映射文案与配色。 */
export interface StatusMeta {
  label: string;
  labelKey?: string;
  color: string;
  bg: string;
}

export const STATUS_META: Record<string, StatusMeta> = {
  PENDING: { label: 'Pending', labelKey: 'status.pending', color: Colors.statusPending, bg: Colors.statusPendingBg },
  PARTIAL: { label: 'Partial', labelKey: 'status.partial', color: Colors.statusPartial, bg: Colors.statusPartialBg },
  PROVISIONAL: {
    label: 'Provisional',
    labelKey: 'status.provisional',
    color: Colors.statusPublished,
    bg: Colors.statusPublishedBg,
  },
  COMPLETE: {
    label: 'Published',
    labelKey: 'status.complete',
    color: Colors.statusPublished,
    bg: Colors.statusPublishedBg,
  },
  CORRECTED: {
    label: 'Corrected',
    labelKey: 'status.corrected',
    color: Colors.statusCorrected,
    bg: Colors.statusCorrectedBg,
  },
  PARSE_FAILED: { label: 'Processing', labelKey: 'status.parseFailed', color: Colors.muted, bg: Colors.surfaceAlt },
  UNAVAILABLE: { label: 'Unavailable', labelKey: 'status.unavailable', color: Colors.danger, bg: '#FDECEC' },
  REVIEWING: { label: 'Under review', labelKey: 'status.reviewing', color: Colors.muted, bg: Colors.surfaceAlt },
};

/** 结果状态标签：文字 + 底色双通道表达（状态枚举 A4 定稿后调整文案）。 */
export function StatusBadge({ status, style }: { status: ResultStatus | string; style?: object }) {
  const { t } = useI18n();
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  return (
    <View style={[styles.badge, { backgroundColor: meta.bg }, style]}>
      <Text style={[styles.text, { color: meta.color }]}>{meta.labelKey ? t(meta.labelKey) : meta.label}</Text>
    </View>
  );
}

/**
 * 结果卡状态标签三态规则（2026-12-28 用户拍板）：
 * 已开奖(COMPLETE/CORRECTED)=绿 #075B49 · 未开奖(PENDING/PARSE_FAILED/UNAVAILABLE)=灰 #5E6662 ·
 * 部分开奖(PARTIAL)=蓝 #0050A9。首页 Explore 卡、Draw list 卡共用。
 */
export const RESULT_CARD_STATUS: Record<string, { label: string; labelKey: string; color: string }> = {
  PENDING: { label: 'Pending', labelKey: 'status.pending', color: Colors.muted },
  PARSE_FAILED: { label: 'Pending', labelKey: 'status.pending', color: Colors.muted },
  UNAVAILABLE: { label: 'Pending', labelKey: 'status.pending', color: Colors.muted },
  REVIEWING: { label: 'Under review', labelKey: 'status.reviewing', color: Colors.muted },
  PARTIAL: { label: 'Flash', labelKey: 'status.flash', color: Colors.statusPending },
  PROVISIONAL: { label: 'Published', labelKey: 'status.provisional', color: Colors.primary },
  COMPLETE: { label: 'Published', labelKey: 'status.complete', color: Colors.primary },
  CORRECTED: { label: 'Corrected', labelKey: 'status.corrected', color: Colors.primary },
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
