import { View, Text, Image, Pressable, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { useI18n } from '@/src/i18n';

interface EmptyStateProps {
  title: string;
  subtitle?: string;
  /** 有 onAction 时渲染操作按钮（如清除筛选/重试）。 */
  actionLabel?: string;
  onAction?: () => void;
}

/** 空态：无数据 / 筛选无结果 / 期次不存在等。 */
export function EmptyState({ title, subtitle, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" style={styles.action} onPress={onAction}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

interface ErrorStateProps {
  title: string;
  subtitle?: string;
  /** 网络/来源失败时提供重试入口。 */
  onRetry?: () => void;
}

/** 错误态：网络失败 / 来源不可用。 */
export function ErrorState({ title, subtitle, onRetry }: ErrorStateProps) {
  const { t } = useI18n();
  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: Colors.danger }]}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {onRetry ? (
        <Pressable accessibilityRole="button" style={styles.retry} onPress={onRetry}>
          <Image source={Images.refresh} style={styles.retryIcon} resizeMode="contain" />
          <Text style={styles.retryText}>{t('common.retry')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Space.x12,
    paddingHorizontal: Space.x12,
    gap: Space.x4,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    textAlign: 'center',
    lineHeight: 18,
  },
  action: {
    marginTop: Space.x4,
    paddingHorizontal: Space.x8,
    paddingVertical: Space.x4,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.primary,
  },
  actionText: {
    color: Colors.primary,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
  retry: {
    marginTop: Space.x4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x3,
    backgroundColor: Colors.surface,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.border,
    paddingHorizontal: Space.x8,
    paddingVertical: Space.x4,
  },
  retryIcon: {
    width: 16,
    height: 16,
  },
  retryText: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
});
