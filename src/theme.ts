/**
 * 设计变量统一出口。
 * 色值/字号/圆角/间距取自 Figma 设计稿 DSL 统计（节点 22:174），禁止截图取色。
 * 设计稿: https://www.figma.com/design/RjfahQTpUYjVirfXygD0NL/Kerala-Lottery?node-id=22-174
 */
export const Colors = {
  /** 页面底色 */
  background: '#EFF5F1',
  /** 卡片/弹层底色 */
  surface: '#FFFFFF',
  /** 次级卡片/分组底 */
  surfaceAlt: '#EEF1F0',
  /** 选中/强调浅底 */
  surfaceTint: '#E8F3EB',
  /** 主色（Logo、tab 选中、主按钮） */
  primary: '#075B49',
  /** 深青强调 */
  primaryDeep: '#097A62',
  /** 正文 */
  text: '#000000',
  /** 次级文字 */
  muted: '#5E6662',
  /** 占位/弱提示 */
  hint: '#8A918D',
  /** 分割线 */
  border: '#D9D9D9',
  borderSoft: '#EAEAEA',
  /** 状态: 已发布/完成 */
  statusPublished: '#038A01',
  statusPublishedBg: '#E8F3EB',
  /** 状态: 部分/更新中 */
  statusPartial: '#92470D',
  statusPartialBg: '#FEF3C7',
  /** 状态: 已更正 */
  statusCorrected: '#38B1C9',
  statusCorrectedBg: '#C2F0EB',
  /** 状态: 待发布 */
  statusPending: '#0050A9',
  statusPendingBg: '#E8F1FC',
  /** 奖金/奖杯金色系 */
  gold: '#FBC64E',
  /** 错误 */
  danger: '#EB3E3E',
  white: '#FFFFFF',
} as const;

export const FontSize = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const FontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const Radius = {
  sm: 6,
  md: 10,
  lg: 12,
  full: 999,
} as const;

export const Space = {
  x2: 4,
  x3: 6,
  x4: 8,
  x5: 10,
  x6: 12,
  x7: 14,
  x8: 16,
  x12: 24,
} as const;

export const HitSlop = 20;
