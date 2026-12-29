import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';

import { Colors } from '@/src/theme';

/**
 * iOS 风格开关（设计 40:3512 / 40:3987: 轨道 40×24 r12, 圆钮 18 r9 偏移 3）。
 * 开 = #00A361 轨道 + 白色圆钮居右; 关 = #DFE4DE 轨道 + #727872 圆钮居左。
 * 圆钮横移用 RN Animated(useNativeDriver) 平滑过渡。
 */
export interface SwitchProps {
  value: boolean;
  onValueChange: (value: boolean) => void;
  accessibilityLabel?: string;
  style?: object;
}

const TRACK_WIDTH = 40;
const TRACK_HEIGHT = 24;
const THUMB = 18;
const THUMB_PAD = 3;
const ON_X = TRACK_WIDTH - THUMB - THUMB_PAD;
const OFF_X = THUMB_PAD;

export function Switch({ value, onValueChange, accessibilityLabel, style }: SwitchProps) {
  const knobX = useRef(new Animated.Value(value ? ON_X : OFF_X)).current;

  useEffect(() => {
    Animated.spring(knobX, {
      toValue: value ? ON_X : OFF_X,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    }).start();
  }, [value, knobX]);

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.wrap, style, pressed && styles.pressed]}
      onPress={() => onValueChange(!value)}
    >
      <View style={[styles.track, !value ? styles.trackOff : null]}>
        <Animated.View
          style={[styles.thumbBase, { transform: [{ translateX: knobX }] }, !value ? styles.thumbOff : null]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
  },
  pressed: {
    opacity: 0.85,
  },
  track: {
    width: TRACK_WIDTH,
    height: TRACK_HEIGHT,
    borderRadius: TRACK_HEIGHT / 2,
    backgroundColor: Colors.switchOn,
    overflow: 'hidden',
    // 开态内阴影(40:3512: #000@20% 右 1 模糊 1.3 / #000@25% 左 1 模糊 1.6)
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 1.3,
  },
  trackOff: {
    backgroundColor: Colors.switchOff,
    // 关态轨道 1px #727872 描边（40:3790/40:3987）
    borderWidth: 1,
    borderColor: Colors.switchOffKnob,
    shadowColor: 'transparent',
    shadowOpacity: 0,
  },
  thumbBase: {
    position: 'absolute',
    top: THUMB_PAD,
    left: 0,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: Colors.white,
    // 圆钮投影(40:3512: #000@25%, 偏移 -1/1, 模糊 1.4)
    shadowColor: '#000',
    shadowOffset: { width: -1, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 1.4,
  },
  thumbOff: {
    backgroundColor: Colors.switchOffKnob,
  },
});
