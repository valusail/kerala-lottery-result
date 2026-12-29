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
  /** 卡片/搜索框 1px 描边（DSL #000@10%, 40:3993 / 40:4074） */
  strokeSoft: 'rgba(0,0,0,0.1)',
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
  goldText: '#92470D',
  /** 彩种缩写徽章底（取 DSL 统一值） */
  badgeBg: '#FBC64E',
  /** 开奖卡绿色底边（取 DSL 渐变端点） */
  cardGreenFrom: '#37A77D',
  cardGreenTo: '#108068',
  /** 错误 */
  danger: '#EB3E3E',
  /** 详情页待发布状态卡描边（21:2801，取 DSL #F9B91B） */
  goldBorder: '#F9B91B',
  /** 详情页 "Verify on official website" 描边/文字（21:2810/21:2811，取 DSL #008365） */
  verify: '#008365',
  white: '#FFFFFF',
  /** 弹层/输入框浅灰底（时间筛选 sheet 45:1037、Search 页输入行） */
  sheet: '#F2F2F2',
  /** 弹层抓手条（45:1209, 54×4, r2） */
  handle: '#C5C4C5',
  /** 深青强调 #008365: 日历 chevron（45:1217）、Check 主按钮 */
  accent: '#008365',
  /** 设置页开关(40:3512/40:3987): 开=轨道绿 #00A361, 关=轨道灰 #DFE4DE + 灰钮 #727872 */
  switchOn: '#00A361',
  switchOff: '#DFE4DE',
  switchOffKnob: '#727872',
  /** 今日卡深色文字（叠在金色渐变上的次级文案，DSL 实测 #000@0.5~0.7） */
  onGoldPrimary: 'rgba(0,0,0,0.7)',
  onGoldSecondary: 'rgba(0,0,0,0.5)',
} as const;

/** 渐变 token（RN 渐变或图片裁切用，端点取 DSL）。 */
export const Gradients = {
  /** 首页今日开奖卡金色底 */
  todayCard: { from: '#FBC64D', to: '#FBB40A', angle: 135 },
  /** 绿底（部分场景） */
  green: { from: '#087D51', to: '#075B49', angle: 135 },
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
