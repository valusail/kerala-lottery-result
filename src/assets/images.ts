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
  /** 与 orders 页面一致的下拉刷新指示器。 */
  homeRefresh: require('@/assets/images/home-refresh.png'),
  /** 设置页 Language 行的地球图标。 */
  globe: require('@/assets/images/ic-globe.png'),
  /** 设置页 Privacy policy 行的锁图标。 */
  lock: require('@/assets/images/ic-lock.png'),
  /** 搜索/详情 Find your number 输入框左侧放大镜图标（23:229, 60×60 @3x, 显示 20×20）。 */
  icSearch: require('@/assets/images/ic-search.png'),
  /** Draw list 搜索框左侧黑色放大镜（23:1075, DSL 描边 #000, 显示 20×20）。 */
  icSearchBlack: require('@/assets/images/ic-search-black.png'),
  /** 输入框右侧清除按钮（27:2492, 60×60 @3x, 显示 20×20）。 */
  icClose: require('@/assets/images/ic-close.png'),
  /** 设置页分组展开/收起的 chevron（右 / 下）。 */
  chevronRight: require('@/assets/images/ic-chevron-right.png'),
  chevronDown: require('@/assets/images/ic-chevron-down.png'),
  /** 详情/历史页返回按钮 chevron。 */
  chevronLeft: require('@/assets/images/ic-chevron-left.png'),
  /** 奖级卡片的奖杯图标。 */
  trophy: require('@/assets/images/ic-trophy.png'),
  /** 首页今日开奖卡金色渐变底（含光效与点阵装饰, 702×348 @2x, 卡片 351×174 拉伸铺满）。 */
  todayCardBg: require('@/assets/images/today-card-bg.png'),
  /** 今日开奖卡内白卡底板（12:387 @2x, 331×50, 含撕票缺口真透明+竖向虚线, 不含奖杯/文字）。 */
  todayCardWhitecard: require('@/assets/images/today-card-whitecard.png'),
  /** 开奖卡底部绿色锯齿日期条（含 1 条白线, 372×66 @2x, 设计宽 186）。 */
  cardZigzag: require('@/assets/images/card-zigzag.png'),
  /** 历史结果卡的金色彩种图标。 */
  star: require('@/assets/images/ic-star.png'),
  /** 奖级卡头图标: 1st 奖杯 / 2nd 银牌 / 3rd 铜牌（各 72×72 @4x, 显示 18×18）。 */
  prizeTrophy: require('@/assets/images/prize-trophy.png'),
  prizeMedal: require('@/assets/images/prize-medal.png'),
  prizeMedalBronze: require('@/assets/images/prize-medal-bronze.png'),
  /** 今日开奖白卡内的金色奖杯图标（105×102 @3x）。 */
  trophyCard: require('@/assets/images/ic-trophy-card.png'),
  /** 首页 Explore 卡整张背景（13:445 @3x, 设计 170×125）。 */
  exploreCardBg: require('@/assets/images/explore-card-bg.png'),
  /** Explore 卡左侧淡绿水波纹水印（66:4317 @4x, 89.7×89.7, 含 5% 透明度）。 */
  exploreCardWater: require('@/assets/images/explore-card-water.png'),
  /** Explore 卡底部绿色锯齿日期条（66:4315 @4x, 186×33, 超出卡左右裁切）。 */
  exploreCardStrip: require('@/assets/images/explore-card-strip.png'),
  /** Explore 卡整张正面（13:513 @2x, 170×125, 白身+绿票条+虚线+水印+撕票缺口真透明, 不含文字）。 */
  exploreCardFace: require('@/assets/images/explore-card-face.png'),
  /** "See all" 行右侧灰色 chevron（66:5025 @3x, 14×14, #5E6662）。 */
  chevronRightMuted: require('@/assets/images/ic-chevron-right-muted.png'),
  /** 历史卡 "View Full Results & Breakdown" 行右侧绿色 chevron（40:4019, 14×14, #075B49）。 */
  chevronRightGreen: require('@/assets/images/ic-chevron-right-green.png'),
  /** 1st 金色渐变带内装饰: 白色光弧 (23:193 @3x)。 */
  firstBandArc: require('@/assets/images/first-band-arc.png'),
  /** 1st 金色带右侧金色奖杯 (69:5142, 3x)。 */
  firstBandTrophyRight: require('@/assets/images/first-band-trophy-right.png'),
  /** 1st 金色带左侧金色奖杯 (69:5144, 3x)。 */
  firstBandTrophyLeft: require('@/assets/images/first-band-trophy-left.png'),
  /**
   * 奖级卡不规则光晕（设计 Rectangle 34625180 矢量，整卡尺寸带斜切边+圆角，→白 0.5）。
   * 仅 1st/2nd/3rd 三档有；已裁掉 1px 边框，与卡片 r12 对齐（349×132 / 349×97 @3x）。
   */
  prizeCardGlow1st: require('@/assets/images/prize-card-glow-1st.png'),
  prizeCardGlow2nd: require('@/assets/images/prize-card-glow-2nd.png'),
  prizeCardGlow3rd: require('@/assets/images/prize-card-glow-3rd.png'),
  /** 历史页金色彩种卡整图底（用户提供的 351×80 渐变与纹理原图）。 */
  historyGoldBg: require('@/assets/images/history-gold-banner.png'),
  /** 历史页导航右侧金色星标（40:4100, 72×69 @4x, 显示 18×18, 白色 32×32 r8 容器内）。 */
  historyNavStar: require('@/assets/images/history-nav-star.png'),
  /** 历史卡绿色块 1st Prize 金色 pill 内的奖杯小图标（40:4010, 56×56 @4x, 显示 14×14）。 */
  historyTrophyMini: require('@/assets/images/history-trophy-mini.png'),
  /** 历史卡 Copy 白色 pill 内的复制图标（40:4006, 56×56 @4x, 显示 14×14）。 */
  historyCopy: require('@/assets/images/history-copy.png'),
  /** 设置页 Draw alerts 行的铃铛图标（40:3504, 65×80 @4x, 显示 16×20, #E8F3EB 32×32 r8 底内）。 */
  bell: require('@/assets/images/ic-bell.png'),
  /** 彩种中心卡顶部星期行的金底方徽章内 star（未使用占位, 徽章本体为纯色块）。 */
  /** 设置页 Official website 行的地球图标（与 Language 行同素材）。 */
  /** 首页今日卡 meta 行的票券图标（66:4998, 56×56 @4x, 显示 14×14）。 */
  ticketIcon: require('@/assets/images/ic-ticket.png'),
  /** 首页今日卡 meta 行的小时钟图标（66:5001, 56×56 @4x, 显示 14×14）。 */
  clockSmall: require('@/assets/images/ic-clock-small.png'),
  /** 首页今日卡白内卡左侧的票券插画（66:5011, 140×136 @4x, 显示 35×34）。 */
  ticketIllustration: require('@/assets/images/ticket-illustration.png'),
  /** 首页 Explore 卡底部绿锯齿条上的日历小图标（66:4335, 48×48 @4x, 显示 12×12, 白色）。 */
  planIcon: require('@/assets/images/ic-plan.png'),
  /** Search 页日期行的三格日历图标（13:1602, 72×72 @4x, 显示 18×18）。 */
  calendarThree: require('@/assets/images/ic-calendar-three.png'),
  /** 首页广告位整图: ET Money（66:4500, 1053×240 @3x, 设计 351×80, 含 AD 角标）。 */
  homeAdEtMoney: require('@/assets/images/home-ad-etmoney.png'),
  /** Search 页广告位整图: APNIC（13:1737, 1053×150 @3x, 设计 351×50, 含 AD 角标）。 */
  searchAdApnic: require('@/assets/images/search-ad-apnic.png'),
  /** 首页顶部浅绿渐变 band（66:4265 @3x, 1125×486, 设计 375×163, 含 8 号球与票券装饰）。 */
  homeHeaderBand: require('@/assets/images/home-header-band.png'),
  /** 页头品牌字标 "KERALA LOTTERY / Results" 双行矢量图（13:1419 @4x, 设计 134×12）。 */
  brandWordmark: require('@/assets/images/brand-wordmark.png'),
  /** 设置页 Official website 行的地球图标（40:3530 @4x, 显示 18×17）。 */
  globeWeb: require('@/assets/images/ic-globe-web.png'),
  /**
   * 页头/二级页导航行底设计阴影条（40:4095 节点导出像素提取: 黑+alpha, 峰值 ~8.6% 高斯衰减,
   * 1125×12 @3x, 显示 4pt 高整宽 stretch 贴行底；替代 box-shadow/elevation, 顶部零阴影）。
   */
  headerShadowStrip: require('@/assets/images/header-shadow-strip.png'),
  /** 语言弹框选中行右侧绿色对勾（66:5088, 56×56 @4x, 显示 14×14, #008365）。 */
  checkGreen: require('@/assets/images/ic-check-green.png'),
  /** 首页 Explore 区的 ET Money 广告卡整图（1053×240 @3x, 设计 351×80）。 */
  adCardEtMoney: require('@/assets/images/ad-card-etmoney.png'),
  /** 详情 Partial 态金色带左上光杯 (69:5147 @3x, 显示 62.5×57.5, 透明度 0.17 已烘焙)。 */
  detailBannerCup: require('@/assets/images/detail-banner-cup.png'),
  /** 详情 Partial 态金色带右侧奖杯 (69:5149 @3x, 显示 72×48, 透明度 0.6 已烘焙)。 */
  detailBannerTrophy: require('@/assets/images/detail-banner-trophy.png'),
  /** 详情 Partial 态金色带中部小奖杯 (69:5150 @3x, 显示 46.9×45 顶部裁切, 透明度 0.2 已烘焙)。 */
  detailBannerTrophySmall: require('@/assets/images/detail-banner-trophy-small.png'),
  /** Search 页 Notice 提示卡红色警告图标（26:1647 "Attention (注意)" @4x, 显示 16×16, #EB3E3E）。 */
  icWarning: require('@/assets/images/ic-warning.png'),
} as const;

export type ImageKey = keyof typeof Images;
