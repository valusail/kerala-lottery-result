import { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Animated, StyleSheet } from 'react-native';

import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { Images } from '@/src/assets/images';
import { LinearGradient } from '@/src/components/LinearGradient';
import { StyleSheet375 } from '@/src/lib/style-sheet-375';

/** 扫光统一口径（antd 式克制）：光带窄（块宽 35%）、峰值仅 0.08（浅灰底上几乎察觉不到的弱亮带）、
 *  两端宽缓过渡、周期 2000ms 慢扫——「隐约亮一下」而非「一道白光扫过」。 */
function useSweep(bandRatio = 0.35, duration = 2000) {
  const [blockW, setBlockW] = useState(0);
  const progress = useRef(new Animated.Value(0)).current;
  const bandW = blockW ? Math.max(1, Math.round(blockW * bandRatio)) : 0;

  useEffect(() => {
    if (!bandW) return;
    progress.setValue(0);
    const sweep = Animated.sequence([
      Animated.timing(progress, { toValue: 1, duration, useNativeDriver: true }),
      // 零时长把 progress 复位到 0（band 瞬移回左端），下一轮无缝接续 → 循环不冻结
      Animated.timing(progress, { toValue: 0, duration: 0, useNativeDriver: true }),
    ]);
    const loop = Animated.loop(sweep);
    loop.start();
    return () => loop.stop();
  }, [bandW, progress, duration]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-(bandW + 8), blockW + 8],
  });

  return {
    bandW,
    translateX,
    onLayout: (e: { nativeEvent: { layout: { width: number } } }) => setBlockW(e.nativeEvent.layout.width),
  };
}

/**
 * 扫光渐变块（antd 式克制）：灰底 + 一条窄而极淡的「透明→浅白→透明」光带循环划过，
 * 光带占宽 35%、峰值 0.08、周期 2s，观感「一块在慢慢亮」而非「一道白线扫过」。
 */
function ShimmerBlock({
  width,
  height,
  radius = Radius.md,
  base = Colors.surfaceAlt,
  bandColors,
  style,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number;
  base?: string;
  /** 光带渐变（默认极淡白色光带；白底块上可换浅灰光带） */
  bandColors?: readonly string[];
  style?: object;
}) {
  const { bandW, translateX, onLayout } = useSweep();
  return (
    <View
      onLayout={onLayout}
      style={[{ width, height, borderRadius: radius, backgroundColor: base, overflow: 'hidden' }, style]}
      accessibilityRole="image"
      accessibilityLabel="Loading"
    >
      {bandW ? (
        <Animated.View style={[styles.band, { width: bandW }, { transform: [{ translateX }] }]} pointerEvents="none">
          <LinearGradient
            colors={(bandColors ?? ['rgba(255,255,255,0)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']) as never}
            locations={[0, 0.5, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** 骨架屏基础块（默认浅灰 + 圆角 + 扫光动画，尺寸由 props 控制）。 */
export function SkeletonBlock(props: {
  width?: number | string;
  height?: number | string;
  radius?: number;
  base?: string;
  bandColors?: readonly string[];
  style?: object;
}) {
  return <ShimmerBlock {...props} />;
}

/** 广告位骨架：与 AdCard 同宽高比（351:80）整卡浅灰扫光块（antd 式克道光带）+ 左上 AD 角标（与 AdCard 一致），出数据后整卡替换无位移。 */
export function AdCardSkeleton() {
  const { bandW, translateX, onLayout } = useSweep();
  return (
    <View onLayout={onLayout} style={styles.adSkeleton} accessibilityRole="image" accessibilityLabel="Loading">
      {bandW ? (
        <Animated.View style={[styles.band, { width: bandW }, { transform: [{ translateX }] }]} pointerEvents="none">
          <LinearGradient
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)'] as never}
            locations={[0, 0.5, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
          />
        </Animated.View>
      ) : null}
      {/* AD 角标（与 AdCard adBadge 同口径：35×20 贴左上）：加载时也保持展示 */}
      <View style={styles.adBadge}>
        <Text style={styles.adBadgeText}>AD</Text>
      </View>
    </View>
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

/**
 * 首页 Explore 双列卡骨架：与 LotteryCard 同宽高比（170:125）且渲染同一张卡面整图
 * （白身+绿票条+虚线+水印），只在数据文字区（状态/金色徽章/名称/星期/期号/票条日期）
 * 叠灰块占位——有数据后灰块被真实文字原位替换，零布局抖动。
 */
export function LotteryCardSkeleton() {
  return (
    <View style={styles.exploreCard}>
      {/* 卡面整图与真实卡完全一致（LotteryCard cardFace 口径） */}
      <Image
        source={Images.exploreCardFace}
        style={styles.exploreCardFace}
        resizeMode="cover"
        accessibilityElementsHidden
      />
      {/* 顶行：状态灰条（左）+ 徽章灰块（右，与金色徽章同尺寸 30×16） */}
      <View style={styles.exploreTopRow}>
        <View style={styles.exploreStatus}>
          <SkeletonBlock width={4} height={4} radius={2} />
          <SkeletonBlock width={54} height={10} radius={5} style={{ marginLeft: 4 }} />
        </View>
        <SkeletonBlock width={30} height={16} radius={6} />
      </View>
      {/* 中部三行（位置与 LotteryCard 名称/星期/期号文字区一致）：整行容器 absolute + alignItems:center，
          灰块居中在 Android Yoga 与 Web 都成立（百分比 width 的 absolute 元素 auto margin 在 Android 不生效，勿用） */}
      <View style={styles.exploreNameRow}>
        <SkeletonBlock width="52%" height={16} radius={6} />
      </View>
      <View style={styles.exploreWeekRow}>
        <SkeletonBlock width="32%" height={12} radius={6} />
      </View>
      <View style={styles.exploreDrawNoRow}>
        <SkeletonBlock width="48%" height={12} radius={6} />
      </View>
      {/* 票条日期灰块（票条本身已烘焙进卡面图，只占位日期文字；绿底上用白底灰块保证可见，光带换浅灰） */}
      <View style={styles.exploreStripRow}>
        <SkeletonBlock
          width={64}
          height={12}
          radius={6}
          base="rgba(255,255,255,0.6)"
          bandColors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0)']}
        />
      </View>
    </View>
  );
}

/** 奖级卡头行（左：真实奖杯/奖牌图标 + 真实档位名；右：金额 = 数据位 → 灰块）。
 *  完全复刻 PrizeTierCard head/headLeft/headIcon/tierLabel/amount 布局与素材，出数据后原位替换、零漂移。
 *  pending（partial 态 1st）头行仅真实文字 "Partial · Prize pending"（PrizeTierCard pendingTitle 口径）。 */
function DetailCardHead({
  icon,
  label,
  pending,
  amountW,
}: {
  icon?: number;
  label?: string;
  pending?: boolean;
  amountW?: number;
}) {
  return (
    <View style={styles.detailHead}>
      <View style={styles.detailHeadLeft}>
        {icon ? <Image source={icon} style={styles.detailHeadIcon} resizeMode="contain" /> : null}
        {pending ? <Text style={styles.detailTierLabel}>Partial · Prize pending</Text> : null}
        {label ? <Text style={styles.detailTierLabel}>{label}</Text> : null}
      </View>
      {/* 金额灰块贴卡右缘（真实 head 为 space-between）：占位撑满剩余宽度，灰块右对齐 */}
      {amountW ? (
        <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'flex-end' }}>
          <SkeletonBlock width={amountW} height={14} radius={7} />
        </View>
      ) : null}
    </View>
  );
}

/** 1st 金色带：与 PrizeTierCard band 同素材同定位（已公布态整图 history-gold-bg / pending 态渐变 +
 *  cup 三件素材），只有大号号码是数据位 → 带内叠半透明白灰块。静态层已在原位 → 出数据零漂移 */
function RealGoldBand({ pending, headToRow }: { pending: boolean; headToRow: number }) {
  return (
    <View style={{ position: 'relative', marginTop: headToRow }}>
      <View style={styles.detailBand}>
        {pending ? (
          <LinearGradient
            colors={['#FBC64E', '#FBB40A']}
            start={[0.02, 0.07]}
            end={[0.95, 0.96]}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <Image source={Images.historyGoldBg} style={StyleSheet.absoluteFill} resizeMode="cover" />
        )}
        {pending ? (
          <>
            <Image source={Images.detailBannerCup} style={styles.detailBandCup} resizeMode="contain" />
            <Image source={Images.detailBannerTrophySmall} style={styles.detailBandTrophySmall} resizeMode="cover" />
            <Image source={Images.detailBannerTrophy} style={styles.detailBandTrophyRight} resizeMode="cover" />
          </>
        ) : null}
        <View style={styles.detailBandNumberSlot}>
          <SkeletonBlock width="30%" height={24} radius={6} base="rgba(255,255,255,0.55)" />
        </View>
      </View>
    </View>
  );
}

/** Find your number（静态层真实渲染：真实标签 + 真实白输入框 + 放大镜图标 + 真实占位文字；
 *  仅 hint 行（含奖级数 N，数据依赖）灰块占位，宽度≈真实 hint 文案） */
function DetailFinder() {
  return (
    <View style={styles.detailFinderWrap}>
      <Text style={styles.detailFinderLabel}>Find your number</Text>
      <View style={styles.detailFinder}>
        <Image source={Images.icSearch} style={styles.detailFinderIcon} resizeMode="contain" />
        <Text style={styles.detailFinderPlaceholder}>Series, ticket number or last digits</Text>
      </View>
      {/* hint（真实 finderHint：10 号灰字、行高 12、上距 14）：灰块同高同距，下边由 wrap mb12 收 */}
      <SkeletonBlock width={230} height={12} radius={4} style={{ marginTop: 14 }} />
    </View>
  );
}

/** 4/行 数字芯片（真实 flex:1 等分 → 单枚 ~23% 宽；行距 6，首行距头 headToRow 12；末行不足补空槽左对齐，不拉伸） */
function ChipsRow4({ short = 4, first = false }: { short?: number; first?: boolean }) {
  return (
    <View style={[styles.detailChipsRow, { marginTop: first ? 12 : 6 }]}>
      {[0, 1, 2, 3].map((c) =>
        c < short ? (
          <SkeletonBlock
            key={c}
            width="23%"
            height={36}
            radius={Radius.sm}
            style={c < short - 1 ? { marginRight: 6 } : undefined}
          />
        ) : null,
      )}
    </View>
  );
}

/** 2/行 系列长号芯片（真实 perRow 2 → 单枚 ~48% 宽；行距 10，首行距头 12） */
function ChipsRow2({ short = 2, first = false }: { short?: number; first?: boolean }) {
  return (
    <View style={[styles.detailChipsRow, { marginTop: first ? 12 : 10 }]}>
      {[0, 1].map((c) =>
        c < short ? (
          <SkeletonBlock
            key={c}
            width="48%"
            height={36}
            radius={Radius.sm}
            style={c < short - 1 ? { marginRight: 10 } : undefined}
          />
        ) : null,
      )}
    </View>
  );
}

/**
 * 详情页骨架（按结果状态分变体，紧贴 DrawDetailScreen 各状态真实渲染，跳转时传 status/name/drawNo）：
 * - full（COMPLETE/CORRECTED）：标题/meta → Find your number → 1st 金色带 → 奖级卡 ×3 → 实心按钮 h44 → About
 * - partial（PARTIAL）：无 Find your number；1st 卡为 pending 样式（"Partial · Prize pending" 头 + 金带无大号）；描边按钮 h46
 * - pending（PENDING）：有 Find your number；无奖级卡（号码未公布 → 居中「No prize numbers published」灰块区）；实心按钮 h44
 * - unknown（无 status 参数兜底）：宽松全量占位
 */
export function DetailSkeleton({
  variant = 'full',
  name,
  drawNo,
}: {
  variant?: 'full' | 'partial' | 'pending' | 'unknown';
  /** 跳转携带的彩种名（已知时直接渲染真实文字，避免骨架标题块与出数据后标题跳动） */
  name?: string;
  /** 跳转携带的期号（同上） */
  drawNo?: string;
}) {
  const showFinder = variant !== 'partial';
  const showPrizeCards = variant === 'full' || variant === 'unknown';
  const showEmptyNumbers = variant === 'pending';
  const showPendingPrize = variant === 'partial';
  /** 描边按钮 h46 仅 PARTIAL（draw-detail isPendingDetail ? verifyBtnOutline） */
  const outlineButton = variant === 'partial';

  return (
    <View style={styles.detail}>
      {/* 标题：已知 name 时直接用真实文字（与出数据后一致，零跳动） */}
      {name ? <Text style={styles.detailName}>{name}</Text> : <SkeletonBlock width="45%" height={24} radius={8} />}
      {/* 副标题（meta 行）：按用户要求整行灰块遮住。灰块宽/高对齐真实 metaLine
          （"21/12/2026 · KR-638 · 3:00 PM IST"，12 灰、行高 14、≈190px）→ 出数据后真实文字原位替换，零漂移 */}
      <View style={styles.detailMetaRow}>
        <SkeletonBlock width={190} height={14} radius={5} />
      </View>

      {/* Find your number（partial 态整块不渲染，与真实页一致，不留占位） */}
      {showFinder ? <DetailFinder /> : null}

      {/* 1st 奖级卡：白卡/光晕/奖杯图标/档位名/金色带+奖杯素材全部原位真实渲染（与 PrizeTierCard 同素材同定位），
          仅数据位灰块——金额（头行右）、金带内大号号码、带下地区（full） */}
      <View style={showPendingPrize ? [styles.detailCard, styles.detailCardPending] : styles.detailCard}>
        {!showPendingPrize ? (
          <Image
            source={Images.prizeCardGlow1st}
            style={[styles.detailGlow, styles.detailGlow1st]}
            resizeMode="cover"
          />
        ) : null}
        <View style={styles.detailCardInner}>
          {showPendingPrize ? (
            <DetailCardHead pending />
          ) : (
            <DetailCardHead icon={Images.prizeTrophy} label="1st Prize" amountW={90} />
          )}
          <RealGoldBand pending={showPendingPrize} headToRow={showPendingPrize ? 12 : 19} />
          {!showPendingPrize ? (
            <SkeletonBlock width={64} height={12} radius={5} style={styles.detailRegionCenter} />
          ) : null}
        </View>
      </View>

      {/* full/unknown：其余奖级卡（档位名/奖牌图标/光晕为静态层真实渲染；金额、号码、地区为数据位灰块。
          顺序与 mock res_bt_85 一致：Consolation 在 2nd/3rd 前） */}
      {showPrizeCards ? (
        <>
          {/* Consolation prize（无图标：系列长号 2/行，共 11 个 = 5 组 BL/BM + 末行 1 个 BL；
              与 mock res_bt_85 一致 → 骨架与出数据后完全同行数，零跳动） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="Consolation prize" amountW={50} />
              <ChipsRow2 first />
              <ChipsRow2 />
              <ChipsRow2 />
              <ChipsRow2 />
              <ChipsRow2 />
              <ChipsRow2 short={1} />
            </View>
          </View>
          {/* 2nd Prize（奖牌 + 光晕 h97 + 地区长号 Kollam） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <Image
              source={Images.prizeCardGlow2nd}
              style={[styles.detailGlow, styles.detailGlow2nd]}
              resizeMode="cover"
            />
            <View style={styles.detailCardInner}>
              <DetailCardHead icon={Images.prizeMedal} label="2nd Prize" amountW={82} />
              <View style={[styles.detailRegionRow, { marginTop: 19 }]}>
                <SkeletonBlock width={158} height={36} radius={Radius.sm} />
                <View style={{ flex: 1 }} />
                <SkeletonBlock width={42} height={12} radius={5} />
              </View>
            </View>
          </View>
          {/* 3rd Prize（铜牌 + 光晕 h97 + 地区长号 Kannur） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <Image
              source={Images.prizeCardGlow3rd}
              style={[styles.detailGlow, styles.detailGlow3rd]}
              resizeMode="cover"
            />
            <View style={styles.detailCardInner}>
              <DetailCardHead icon={Images.prizeMedalBronze} label="3rd Prize" amountW={66} />
              <View style={[styles.detailRegionRow, { marginTop: 19 }]}>
                <SkeletonBlock width={158} height={36} radius={Radius.sm} />
                <View style={{ flex: 1 }} />
                <SkeletonBlock width={44} height={12} radius={5} />
              </View>
            </View>
          </View>
          {/* 4th Prize（15 个 → 4/行 ×4，末行 3） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="4th Prize" amountW={50} />
              <ChipsRow4 first />
              <ChipsRow4 />
              <ChipsRow4 />
              <ChipsRow4 short={3} />
            </View>
          </View>
          {/* 5th Prize（6 个 → 4/行 ×2，末行 2） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="5th Prize" amountW={48} />
              <ChipsRow4 first />
              <ChipsRow4 short={2} />
            </View>
          </View>
          {/* 6th Prize（24 个 → 4/行 ×6） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="6th Prize" amountW={46} />
              <ChipsRow4 first />
              <ChipsRow4 />
              <ChipsRow4 />
              <ChipsRow4 />
              <ChipsRow4 />
              <ChipsRow4 />
            </View>
          </View>
          {/* 7th Prize（10 个「整串」 → 4/行 ×3，末行 2） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="7th Prize" amountW={38} />
              <ChipsRow4 first />
              <ChipsRow4 />
              <ChipsRow4 short={2} />
            </View>
          </View>
          {/* 9th Prize（1 个 → 末行 1 枚 4 等分槽位） */}
          <View style={[styles.detailCard, { marginTop: 16 }]}>
            <View style={styles.detailCardInner}>
              <DetailCardHead label="9th Prize" amountW={34} />
              <ChipsRow4 short={1} first />
            </View>
          </View>
        </>
      ) : null}

      {/* pending：号码未公布 → 居中真实文案（draw-detail emptyPrize 静态文字，出数据后零变化） */}
      {showEmptyNumbers ? (
        <View style={styles.detailEmptyPrize}>
          <Text style={styles.detailEmptyPrizeText}>No prize numbers have been published for this draw yet.</Text>
        </View>
      ) : null}

      {/* 核验按钮：partial 态按设计稿（首页卡片详情骨架）直接渲染真实描边按钮（透明底 + #008365 描边/文字, h46），
          出数据后与 draw-detail verifyBtnOutline 原位重合；其余变体灰块盖住（不渲染真实按钮外观） */}
      {outlineButton ? (
        <View style={styles.detailVerifyOutline}>
          <Text style={styles.detailVerifyTextOutline}>Verify on official website</Text>
        </View>
      ) : (
        <SkeletonBlock height={44} radius={Radius.md} style={{ marginTop: 23 }} />
      )}

      {/* About 区（静态文案，与 draw-detail about 一致——直接渲染真实文字，不依赖接口，出数据后零变化） */}
      <Text style={styles.detailAboutTitle}>About Results</Text>
      <Text style={styles.detailAboutBody}>
        {
          'Results are collected from publicly available sources. While\nwe make every effort to be accurate, always verify awinning\nticket against the official Kerala Lottery result\nbefore claiming a prize.'
        }
      </Text>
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

/** 本组件所有长度均按 375 设计稿尺寸书写，经 StyleSheet375 随屏宽等比缩放。 */
const styles = StyleSheet375.create({
  /* Explore 双列卡骨架：外层与真实卡同宽高比（LotteryCard cardFace 170:125），卡面图 + 数据区灰块 */
  exploreCard: {
    width: '100%',
    aspectRatio: 170 / 125,
    borderRadius: 10,
    overflow: 'hidden',
  },
  /* 卡面整图（同 LotteryCard cardFace 口径：1:1 等比铺满） */
  exploreCardFace: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  /* 顶行（同 LotteryCard topRow：top 6.4% / 左右 5.88%） */
  exploreTopRow: {
    position: 'absolute',
    top: '6.4%',
    left: '5.88%',
    right: '5.88%',
    height: '12.8%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exploreStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  /* 中部三行灰块（整行 absolute 容器对齐 LotteryCard name/week/drawNo 基线；
     宽度必须给显式 %（left 5.88% + width 88.24%）：auto 宽度父容器上 Android Yoga 解析不了
     子块百分比宽，会导致灰块贴左；alignItems/justifyContent 双保险居中） */
  exploreNameRow: {
    position: 'absolute',
    top: '33.6%',
    left: '5.88%',
    width: '88.24%',
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreWeekRow: {
    position: 'absolute',
    top: '48.8%',
    left: '5.88%',
    width: '88.24%',
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exploreDrawNoRow: {
    position: 'absolute',
    top: '64%',
    left: '5.88%',
    width: '88.24%',
    height: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* 票条日期灰块（同 LotteryCard stripRow：top 84% 居中；容器全宽显式，子块固定宽） */
  exploreStripRow: {
    position: 'absolute',
    top: '84%',
    left: 0,
    width: '100%',
    height: '9.6%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  block: {
    backgroundColor: Colors.surfaceAlt,
  },
  /* 扫光带（块内 absolute，transform 平移；高度撑满块） */
  band: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
  },
  /* 详情页骨架根：外层 ScrollView 已带 contentContainerStyle（p12/t16/b24，draw-detail styles.content），
     骨架**不可再加 padding**——加一遍就与数据分支的 padding 叠加，整块向下偏移 16px、横向内缩 12px，
     数据到位后必然横向/纵向漂移（用户反馈"没盖在原位置"的直接根因）。此处保持无 padding */
  detail: {},
  /* 标题（draw-detail name 20/700） */
  detailName: {
    fontSize: 20,
    fontWeight: 700,
    color: Colors.text,
    marginBottom: 10,
    includeFontPadding: false,
  },
  /* meta 行（期号 + 时间/日期，12 灰，与 draw-detail metaLine 对齐） */
  detailMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  detailMetaText: {
    fontSize: 12,
    color: Colors.muted,
    includeFontPadding: false,
  },
  /* Find your number 标签（PrizeTierCard finderLabel 12/500 主色） */
  detailFinderLabel: {
    fontSize: 12,
    fontWeight: 500,
    color: Colors.primary,
    marginBottom: 7,
    includeFontPadding: false,
  },
  /* Find 容器（draw-detail finderWrap：下边距 12） */
  detailFinderWrap: {
    marginBottom: 12,
  },
  /* 输入框内放大镜（PrizeTierCard finderIcon 20×20 右距 10） */
  detailFinderIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  /* 占位符文字（PrizeTierCard finderText：12 灰，flex:1） */
  detailFinderPlaceholder: {
    flex: 1,
    fontSize: 12,
    color: Colors.muted,
    includeFontPadding: false,
  },
  /* 档位名（PrizeTierCard tierLabel 14/600 黑） */
  detailTierLabel: {
    fontSize: 14,
    fontWeight: 600,
    color: Colors.text,
    includeFontPadding: false,
  },
  /* 头行左组（headLeft：row center，图标右距 4） */
  detailHeadLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailHeadIcon: {
    width: 18,
    height: 18,
    marginRight: 4,
  },
  /* 卡内光晕（PrizeTierCard cardGlow 同口径：absolute 贴卡顶、宽铺满，高度取各档设计稿尺寸） */
  detailGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    pointerEvents: 'none',
  },
  /* 1st 349×132（随屏宽等比） */
  detailGlow1st: {
    height: 132,
  },
  /* 2nd/3rd 349×97 */
  detailGlow2nd: {
    height: 97,
  },
  detailGlow3rd: {
    height: 97,
  },
  /* pending 态 1st 卡描边（PrizeTierCard pendingCard #F9B91B） */
  detailCardPending: {
    borderColor: Colors.goldBorder,
  },
  /* 1st 金带（PrizeTierCard band：h60 r12 居中；absolute 奖杯素材与 PrizeTierCard 同定位同尺寸） */
  detailBand: {
    height: 60,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  detailBandNumberSlot: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBandTrophyRight: {
    position: 'absolute',
    left: 276,
    top: 20,
    width: 72,
    height: 48,
  },
  detailBandCup: {
    position: 'absolute',
    left: -13,
    top: 20,
    width: 62.5,
    height: 57.5,
    transform: [{ rotateZ: '-2.72deg' }],
  },
  detailBandTrophySmall: {
    position: 'absolute',
    left: 110.4,
    top: -17,
    width: 46.875,
    height: 45,
  },
  /* 金带下地区（PrizeTierCard regionCenter：mt6 12 灰 居中） */
  detailRegionCenter: {
    marginTop: 6,
    alignSelf: 'center',
  },
  /* About 标题（draw-detail aboutTitle 12/600 灰 mt22 mb12） */
  detailAboutTitle: {
    fontSize: 12,
    fontWeight: 600,
    color: Colors.muted,
    marginTop: 22,
    marginBottom: 12,
    includeFontPadding: false,
  },
  /* 核验按钮（draw-detail verifyBtn：mt23 绿底 r10 h44 文字 16/600 白） */
  detailVerify: {
    marginTop: 23,
    backgroundColor: Colors.verify,
    borderRadius: Radius.md,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* partial 描边版（verifyBtnOutline：透明底 + #008365 描边/文字 h46, marginTop 23） */
  detailVerifyOutline: {
    marginTop: 23,
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.verify,
    height: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailVerifyText: {
    fontSize: 16,
    fontWeight: 600,
    color: Colors.white,
    includeFontPadding: false,
  },
  detailVerifyTextOutline: {
    fontSize: 16,
    fontWeight: 600,
    color: Colors.verify,
    includeFontPadding: false,
  },
  /* pending 空态文案（draw-detail emptyPrizeText：14 灰 居中） */
  detailEmptyPrizeText: {
    fontSize: 14,
    color: Colors.muted,
    textAlign: 'center',
    includeFontPadding: false,
  },
  /* About 正文（draw-detail aboutText 12/muted 行高16，静态文案直接渲染） */
  detailAboutBody: {
    fontSize: 12,
    color: Colors.muted,
    lineHeight: 16,
    includeFontPadding: false,
  },
  /* 地区行（长号码 chip 158.5 + 地区位右对齐，PrizeTierCard regionRow） */
  detailRegionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginTop: 8,
  },
  /* pending 空态区（draw-detail emptyPrize：垂直居中，占位「No prize numbers published」文案位） */
  detailEmptyPrize: {
    alignItems: 'center',
    paddingVertical: 24,
    marginTop: 12,
  },
  /* 奖级卡壳（PrizeTierCard card：白 r12 描边，无 padding——光晕直接挂壳上，absolute width:100% 铺满整卡宽） */
  detailCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  /* 内容 padding 内层（与 PrizeTierCard cardInner 同口径，保证骨架与真实卡同几何） */
  detailCardInner: {
    padding: 12,
  },
  /* 卡头行（左图标/档位名 + 右金额位） */
  detailHead: {
    flexDirection: 'row',
    alignItems: 'center',
    /* 与真实 PrizeTierCard head 一致：左组（图标/档位名）与金额位两端对齐，金额灰块贴卡右缘 */
    justifyContent: 'space-between',
  },
  /* Find your number 输入框（h44 r10，真实 finderInput 紧跟 label(mb7) 无上距——
     误加 marginTop 会让 1st 卡整体下偏，出数据后 7px 漂移；去掉） */
  detailFinder: {
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  /* 号码芯片行（4/行或 2/行；行距由调用方按真实 PrizeTierCard 口径传入：4/行 6、2/行 10、头行距 12/19） */
  detailChipsRow: {
    flexDirection: 'row',
  },
  /* 广告位骨架：与 AdCard 同宽高比（351:80）+ 同圆角，整卡浅灰块 + 扫光带 */
  adSkeleton: {
    width: '100%',
    aspectRatio: 351 / 80,
    borderRadius: Radius.lg,
    backgroundColor: Colors.surfaceAlt,
    overflow: 'hidden',
  },
  /* AD 角标（同 AdCard adBadge：35×20 贴左上，左上 r12 裁圆、右下 r12，#EAEAEA 底 + #38B1C9 字） */
  adBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 35,
    height: 20,
    backgroundColor: '#EAEAEA',
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adBadgeText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.medium,
    color: '#38B1C9',
    includeFontPadding: false,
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
