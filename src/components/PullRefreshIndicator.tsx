import { Circle, G, Path, Svg } from 'react-native-svg';

import { Colors } from '@/src/theme';

/** Kerala Results 主色系下拉刷新指示器，使用矢量图形保持原生与 Web 清晰度一致。 */
export function PullRefreshIndicator() {
  return (
    <Svg width={84} height={84} viewBox="0 0 84 84" accessible={false}>
      <Circle cx="42" cy="42" r="21" fill={Colors.surfaceTint} />
      <Circle cx="42" cy="42" r="20" fill="none" stroke={Colors.borderSoft} strokeWidth="1" />
      <G transform="translate(24 24) scale(1.5)">
        <Path
          d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8S7.58 20 12 20c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35Z"
          fill={Colors.primary}
        />
      </G>
    </Svg>
  );
}
