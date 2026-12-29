import type { JSX, ComponentProps } from 'react';
import { LinearGradient as ExpoLinearGradient } from 'expo-linear-gradient';

export type LinearGradientProps = ComponentProps<typeof ExpoLinearGradient>;

/**
 * 类型安全 wrapper。
 * expo-linear-gradient 的 d.ts 继承自旧版 React class 组件类型，与本项目 React 19
 * 的 JSX 元素类型不匹配（直接引用报 TS2786 "cannot be used as a JSX component"）。
 * 运行时它就是原生组件，行为正常；这里只在类型层做断言，不改运行逻辑。
 */
export const LinearGradient = ExpoLinearGradient as unknown as (props: LinearGradientProps) => JSX.Element;
