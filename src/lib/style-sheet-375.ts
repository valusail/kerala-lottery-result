import { useMemo } from 'react';
import { Dimensions, StyleSheet, useWindowDimensions } from 'react-native';

/**
 * 375 设计稿屏幕适配样式表。
 *
 * 本仓 UI 设计稿以 375pt 屏宽为基准。用本模块创建样式时，**所有长度类数值直接按设计稿尺寸写**
 * （如 132 / 97 / 12 / 14），无需再手算素材宽高比或屏幕折算系数；运行时按
 * 「当前屏宽 / 375」统一等比缩放，屏幕越宽数值越大，各端（Web 375、Android 412dp、真机 3×）
 * 布局相对设计稿保持一致。
 *
 * - `StyleSheet375.create(styles)`：静态版，用法与 `StyleSheet.create` 完全相同（把文件里的
 *   `StyleSheet` 换成 `StyleSheet375` 即可）。在模块加载时按当前窗口宽度求值一次。
 * - `useStyleSheet375(styles)`：Hook 版，随 `useWindowDimensions` 的屏宽实时重算（旋转 / 分屏 /
 *   窗口变化）。`styles` 请传模块级常量（不要在组件体内 new，否则每次渲染都重算）。
 *
 * 缩放范围（长度类数字键）：width/height、min/max、四方位 margin/padding、边框宽/圆角、
 * fontSize / lineHeight / letterSpacing。
 * 不缩放：颜色、flex、opacity、aspectRatio、transform（无量纲或为动画量）、百分比字符串
 * （`'100%'` 仍随父级铺满，与已缩放的固定值组合即为「100% 宽 + 设计稿高 × 屏宽系数」的等比效果）。
 */

/** 设计稿基准屏宽（pt）。 */
export const DESIGN_WIDTH = 375;

/** 需要随屏宽等比缩放的「长度类」样式键。其余键（颜色 / flex / opacity / transform 等）原样保留。 */
const DIMENSION_KEYS: ReadonlySet<string> = new Set([
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'top',
  'right',
  'bottom',
  'left',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'marginHorizontal',
  'marginVertical',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'paddingHorizontal',
  'paddingVertical',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderRadius',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'fontSize',
  'lineHeight',
  'letterSpacing',
]);

type AnyStyle = Record<string, unknown>;

/** 保留两位小数，避免 132 * 1.104 = 145.728 这类长尾。 */
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}

/** 递归缩放单个样式值（普通对象 / 组合数组）；非长度类数字、字符串、transform 等原样保留。 */
function scaleValue(value: unknown, factor: number): unknown {
  if (Array.isArray(value)) return value.map((v) => scaleValue(v, factor));
  if (value && typeof value === 'object') {
    const out: AnyStyle = {};
    for (const key of Object.keys(value as AnyStyle)) {
      const v = (value as AnyStyle)[key];
      out[key] = DIMENSION_KEYS.has(key) && typeof v === 'number' ? round2(v * factor) : v;
    }
    return out;
  }
  return value;
}

/** 缩放整套命名样式表；factor 为 1 时原样返回（避免无谓重建引用）。 */
function scaleStyles<S extends Record<string, unknown>>(styles: S, factor: number): S {
  if (factor === 1) return styles;
  const out = {} as S;
  for (const key of Object.keys(styles)) (out as AnyStyle)[key] = scaleValue((styles as AnyStyle)[key], factor);
  return out;
}

/** 当前缩放系数；无窗口宽度（Web SSR / 启动过早）时回退 1 = 设计稿基准。 */
function currentFactor(): number {
  let w = 0;
  try {
    w = Dimensions.get('window').width;
  } catch {
    w = 0;
  }
  return typeof w === 'number' && w > 0 ? w / DESIGN_WIDTH : 1;
}

/** 与原生 `StyleSheet.create` 同参（`____Styles_Internal`）：调用侧字面量类型（如 fontWeight: 600）的推断与原生一致。 */
type StylesInput = Parameters<typeof StyleSheet.create>[0];

/**
 * 静态版：按「当前窗口宽度 / 375」等比缩放，用法与 `StyleSheet.create` 完全相同（把文件里的
 * `StyleSheet` 换成本模块即可）。RN 的 `StyleSheet.create` 本身即恒等函数（不做注册优化），
 * 故这里直接返回缩放后的普通对象，调用侧类型保持输入的字面量类型。
 */
export const StyleSheet375 = {
  create<S extends StylesInput>(styles: S): S {
    return scaleStyles(styles as S, currentFactor());
  },
};

/**
 * Hook 版：屏宽变化（旋转 / 分屏 / 窗口 resize）时实时重算，返回普通 style 对象。
 * `styles` 传模块级常量；factor 仅在屏宽变化时变，useMemo 保证引用稳定。
 */
export function useStyleSheet375<S extends StylesInput>(styles: S): S {
  const { width } = useWindowDimensions();
  const factor = typeof width === 'number' && width > 0 ? width / DESIGN_WIDTH : 1;
  return useMemo(() => scaleStyles(styles as S, factor), [styles, factor]);
}
