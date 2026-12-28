/**
 * 图片资源统一出口（require 常量枚举）。
 * 切换图片只改这里，页面代码不动。命名按具体功能。
 * 素材来源: Figma RjfahQTpUYjVirfXygD0NL 节点 22:174（REST 导出, 2x/3x）。
 */
export const Images = {
  /** 头部品牌 Logo（绿色 K 方块 + KERALA 字标, 108×108 @3x）。 */
  logo: require('@/assets/images/logo.png'),
  /** 底部 tab 栏: 首页（未选中 / 选中）。 */
  tabHome: require('@/assets/images/tab-home.png'),
  tabHomeActive: require('@/assets/images/tab-home-active.png'),
  /** 底部 tab 栏: 搜索（未选中 / 选中）。 */
  tabSearch: require('@/assets/images/tab-search.png'),
  tabSearchActive: require('@/assets/images/tab-search-active.png'),
  /** 底部 tab 栏: 彩种中心（未选中 / 选中）。 */
  tabLotteries: require('@/assets/images/tab-lotteries.png'),
  tabLotteriesActive: require('@/assets/images/tab-lotteries-active.png'),
  /** 底部 tab 栏: 设置（未选中 / 选中）。 */
  tabSettings: require('@/assets/images/tab-settings.png'),
  tabSettingsActive: require('@/assets/images/tab-settings-active.png'),
  /** Search 页 Ticket Number 输入框右侧的 OCR 相机按钮。 */
  camera: require('@/assets/images/ic-camera.png'),
  /** Search 页 Draw Date 行的日历图标。 */
  calendar: require('@/assets/images/ic-calendar.png'),
  /** Search 页 Check 按钮旁的重置图标。 */
  refresh: require('@/assets/images/ic-refresh.png'),
  /** 设置页 Language 行的地球图标。 */
  globe: require('@/assets/images/ic-globe.png'),
  /** 设置页 Privacy policy 行的锁图标。 */
  lock: require('@/assets/images/ic-lock.png'),
  /** 设置页分组展开/收起的 chevron（右 / 下）。 */
  chevronRight: require('@/assets/images/ic-chevron-right.png'),
  chevronDown: require('@/assets/images/ic-chevron-down.png'),
  /** 详情/历史页返回按钮 chevron。 */
  chevronLeft: require('@/assets/images/ic-chevron-left.png'),
  /** 奖级卡片的奖杯图标。 */
  trophy: require('@/assets/images/ic-trophy.png'),
} as const;

export type ImageKey = keyof typeof Images;
