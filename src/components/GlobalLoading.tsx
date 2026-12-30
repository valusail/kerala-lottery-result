import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Colors } from '@/src/theme';
import { useI18n } from '@/src/i18n';

/** 全屏初始请求加载态。下拉刷新使用 RefreshScrollView 自带的顶部指示器。 */
export function GlobalLoading({ show }: { show: boolean }) {
  const { t } = useI18n();
  if (!show) return null;
  return (
    <View
      accessible
      accessibilityLabel={t('common.loading')}
      accessibilityRole="progressbar"
      accessibilityState={{ busy: true }}
      pointerEvents="auto"
      style={styles.overlay}
    >
      <ActivityIndicator size="large" color={Colors.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2000,
  },
});
