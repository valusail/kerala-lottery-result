import { View, StyleSheet } from 'react-native';

import { Colors, Radius, Space } from '@/src/theme';
import { useI18n } from '@/src/i18n';

/** 骨架屏基础块（灰块 + 圆角，尺寸由 props 控制）。 */
export function SkeletonBlock({
  width,
  height,
  radius = Radius.md,
  style,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number;
  style?: object;
}) {
  const { t } = useI18n();
  return (
    <View
      style={[styles.block, { width, height, borderRadius: radius }, style]}
      accessibilityRole="image"
      accessibilityLabel={t('common.loading')}
    />
  );
}

/** 列表骨架：两列卡片占位。 */
export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <View style={styles.wrap}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={styles.row}>
          <SkeletonBlock width="48%" height={i % 4 === 0 ? 56 : 84} style={{ flex: 1 }} />
          <SkeletonBlock width="48%" height={i % 4 === 1 ? 84 : 56} style={{ flex: 1 }} />
        </View>
      ))}
    </View>
  );
}

/** 整卡骨架（详情页用）。 */
export function CardSkeleton() {
  return (
    <View style={styles.card}>
      <SkeletonBlock width={40} height={40} radius={12} />
      <SkeletonBlock height={16} style={{ marginTop: Space.x6, width: '60%' }} radius={8} />
      <SkeletonBlock height={12} style={{ marginTop: Space.x4, width: '40%' }} radius={8} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    backgroundColor: Colors.surfaceAlt,
  },
  wrap: {
    gap: Space.x5,
    paddingHorizontal: Space.x8,
    paddingVertical: Space.x6,
  },
  row: {
    flexDirection: 'row',
    gap: Space.x5,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    padding: Space.x6,
  },
});
