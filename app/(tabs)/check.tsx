import { useState, useEffect, useRef, type ComponentRef } from 'react';
import {
  Platform,
  View,
  Text,
  TextInput,
  Pressable,
  Image,
  ScrollView,
  StyleSheet,
  type ViewStyle,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { TimeFilterPicker } from '@/src/components/TimeFilterPicker';
import { AdCard } from '@/src/components/AdCard';
import { LinearGradient } from '@/src/components/LinearGradient';
import { useLotteries } from '@/src/hooks/useLotteries';
import { fetchResultsApi, fetchTicketCheckApi } from '@/src/api/results';
import { useTicketRecognition } from '@/src/hooks/useTicketRecognition';
import { Toast } from '@/src/lib/toast';
import { useI18n } from '@/src/i18n';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import {
  formatDateDDMMYYYY,
  formatYearSlashMonthSlashDay,
  formatINR,
  todayInBusinessTz,
  isValidTicketInput,
} from '@/src/utils/format';

import type { LotteryMeta, ResultStatus, ResultSummary, TicketCheckResponse } from '@/src/api/ts/result';

type TicketCheckOutcome = {
  target: ResultSummary;
  ticketNumber: string;
  response: TicketCheckResponse | null;
  unavailableReason: string | null;
};

/** 绿色渐变 Select Draw 票卡（设计 13:1665, 151×62 r11, #087D51→#075B49 斜向；
 * 右侧撕票竖虚线（白 4,4 @30%）+ 上下两个 #D9D9D9 小圆；code 金/白圆片 26×26。 */
/** 票卡宽/间距常量（snapToInterval 吸附口径），不导出——路由文件具名导出会被 Expo SSR loader 特殊处理 */
const DRAW_CARD_WIDTH = 151;
const DRAW_CARD_GAP = 10;
function DrawCard({
  meta,
  dateLabel,
  selected,
  onPress,
}: {
  meta: LotteryMeta;
  dateLabel: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => [
        styles.drawCard,
        selected ? styles.drawCardOn : styles.drawCardOff,
        pressed && { opacity: 0.9 },
      ]}
      onPress={onPress}
    >
      {selected ? (
        <LinearGradient
          colors={['#087D51', '#075B49']}
          start={[0.07, 0.18]}
          end={[0.95, 0.91]}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      {/* 右侧撕票：竖虚线 + 上下两个半圆缺口（设计 26:1548: 整卡 Subtract，9.62 圆跨卡上下边缘各半，x≈110.1；
          26:1554 Line 白 30% 1.08px 虚线 4.3/4.3 @x≈114.4） */}
      <View style={styles.tearLine} />
      <View style={styles.tearHoleTop} />
      <View style={styles.tearHoleBottom} />
      {/* 内容：名称 14/600 + 日期 12/400（x9 y~10/36）+ code 圆片（x~121, 26×26） */}
      <Text style={[styles.drawName, { color: selected ? Colors.white : '#000' }]} numberOfLines={1}>
        {meta.name}
      </Text>
      <Text style={[styles.drawDate, { color: selected ? Colors.white : Colors.muted }]}>{dateLabel}</Text>
      <View
        style={[
          styles.drawCodeChip,
          {
            backgroundColor: selected ? Colors.badgeBg : Colors.surface,
            borderColor: selected ? 'transparent' : Colors.borderSoft,
          },
        ]}
      >
        {/* 26:1560 圆片内文字 12/600 #000（金底）；未选白底同口径 */}
        <Text style={[styles.drawCodeText, { color: '#000' }]}>{meta.shortCode}</Text>
      </View>
    </Pressable>
  );
}

function TicketCheckOutcomeView({
  outcome,
  onAnother,
  onViewDetail,
  onHome,
}: {
  outcome: TicketCheckOutcome;
  onAnother: () => void;
  onViewDetail: () => void;
  onHome: () => void;
}) {
  const { t, language } = useI18n();
  const matched = outcome.response?.items.filter((item) => item.matched) ?? [];
  const isUnconfirmed =
    outcome.response === null ||
    Boolean(outcome.unavailableReason) ||
    ['PENDING', 'PARTIAL', 'UNAVAILABLE', 'PARSE_FAILED'].includes(outcome.response.status);
  const title = isUnconfirmed
    ? t('search.unconfirmed')
    : matched.length > 0
      ? t('search.congratulations')
      : t('search.noPrizeFound');
  const note = isUnconfirmed
    ? (outcome.unavailableReason ?? t('search.waitForComplete'))
    : matched.length > 0
      ? t('search.ticketWon')
      : t('search.ticketNotInResult');

  return (
    <View style={styles.outcomeWrap}>
      <Text style={styles.outcomeEyebrow}>{t('search.resultEyebrow')}</Text>
      <View style={styles.outcomeCard}>
        <Text style={styles.outcomeTitle}>{title}</Text>
        {matched.length > 0 ? <Text style={styles.outcomeLead}>{t('search.ticketWon')}</Text> : null}
        {matched.map((item) => (
          <View key={`${item.ticketNumber}-${item.prizeTier ?? 'prize'}`} style={styles.outcomePrizeRow}>
            <Text style={styles.outcomePrizeTier}>{item.prizeTier ?? t('search.prize')}</Text>
            <Text style={styles.outcomePrizeAmount}>{formatINR(item.prizeAmount)}</Text>
          </View>
        ))}
        <Text style={styles.outcomeTicket}>{outcome.ticketNumber}</Text>
        <Text style={styles.outcomeNote}>{note}</Text>
        <View style={styles.outcomeStamp}>
          <View style={styles.outcomeStampText}>
            <Text style={styles.outcomeDrawName}>{outcome.target.lotteryName}</Text>
            <Text style={styles.outcomeDrawDate}>{formatDateDDMMYYYY(outcome.target.drawDate, language)}</Text>
          </View>
          <Text style={styles.outcomeDrawNo}>{outcome.target.drawNo}</Text>
        </View>
      </View>
      <Pressable accessibilityRole="button" style={styles.outcomePrimary} onPress={onAnother}>
        <Text style={styles.outcomePrimaryText}>{t('search.checkAnother')}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.outcomeSecondary} onPress={onViewDetail}>
        <Text style={styles.outcomeSecondaryText}>{t('search.viewFullResult')}</Text>
      </Pressable>
      <View style={styles.outcomeLinks}>
        <Pressable accessibilityRole="button" onPress={onHome}>
          <Text style={styles.outcomeLinkText}>{t('search.backHome')}</Text>
        </Pressable>
      </View>
      <Text style={styles.outcomeNotice}>{t('search.officialNotice')}</Text>
    </View>
  );
}

/** Search 页（设计 13:1192）：白大卡 r12 内 票号输入 → 日期行(Reset) → Check 按钮行(刷新) → OR → Select Draw 绿票卡。 */
export default function CheckScreen() {
  const { t } = useI18n();
  const [ticket, setTicket] = useState('');
  const [drawDate, setDrawDate] = useState<string | null>(todayInBusinessTz());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedLotteryCode, setSelectedLotteryCode] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<TicketCheckOutcome | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  /** Select Draw 票卡横向轮播 ref（点选后滚到该卡左对齐 + 按卡宽吸附） */
  const drawScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const { data: lotteries } = useLotteries();
  const ticketRecognition = useTicketRecognition();

  /* 默认选中第一张票卡（设计 26:1548 首卡即选中态）：数据加载后只设一次，不覆盖用户后续选择 */
  const didInitSelection = useRef(false);
  useEffect(() => {
    if (!didInitSelection.current && lotteries?.length) {
      didInitSelection.current = true;
      setSelectedLotteryCode(lotteries[0].code);
    }
  }, [lotteries]);

  useEffect(() => {
    if (!outcome) return;
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
  }, [outcome]);

  const normalized = ticket.trim().toUpperCase();
  const canCheck = isValidTicketInput(normalized) && drawDate !== null && !checking;
  /** 输入非空且不满足校验（设计 26:1650 Notice + 26:1497 输入框红描边） */
  const showHint = normalized.length > 0 && !isValidTicketInput(normalized);
  /* 日期显示 26:1510: 2026/12/21（YYYY/MM/DD），与本页 Notice 文案口径一致 */
  const dateLabel = drawDate ? formatYearSlashMonthSlashDay(drawDate) : t('common.selectDate');

  const reset = () => {
    setTicket('');
    setDrawDate(todayInBusinessTz());
    setSelectedLotteryCode(null);
    setOutcome(null);
  };

  const checkAnotherTicket = () => {
    setTicket('');
    setOutcome(null);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: 0, animated: false }));
  };

  const scanTicket = async () => {
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      const asset = picked.assets?.[0];
      if (picked.canceled || !asset) return;
      if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
        Toast.show(t('search.ocrFileTooLarge'));
        return;
      }
      Toast.loading(t('search.ocrSelecting'));
      const file = {
        uri: asset.uri,
        name: asset.fileName ?? 'ticket-image.jpg',
        type: asset.mimeType ?? 'image/jpeg',
        ...(Platform.OS === 'web' ? { blob: await fetch(asset.uri).then((response) => response.blob()) } : {}),
      };
      const recognized = await ticketRecognition.mutateAsync({ file });
      Toast.hide();
      if (!recognized.recognized || !recognized.ticketNumber) {
        Toast.show(t('search.ocrNotRecognized'));
        return;
      }
      setTicket(`${recognized.series ? `${recognized.series} ` : ''}${recognized.ticketNumber}`);
      if (recognized.drawDate) setDrawDate(recognized.drawDate);
      if (recognized.gameKey) setSelectedLotteryCode(recognized.gameKey);
      Toast.show(t('search.ocrRecognized'));
    } catch {
      Toast.hide();
      Toast.show(t('search.ocrNotRecognized'));
    }
  };

  const onCheck = async () => {
    if (!canCheck || drawDate === null) return;
    const numbers = [normalized];
    setChecking(true);
    Toast.loading(t('search.checking'));
    try {
      const { items } = await fetchResultsApi({ from: drawDate, to: drawDate, pageSize: 50 });
      const target = selectedLotteryCode
        ? (items.find((i) => i.lotteryCode === selectedLotteryCode) ?? items[0])
        : items[0];
      if (!target) {
        Toast.hide();
        Toast.show(t('search.noDrawFound'));
        return;
      }
      const notReady: ResultStatus[] = ['PENDING', 'UNAVAILABLE', 'PARSE_FAILED'];
      if (notReady.includes(target.status)) {
        Toast.hide();
        setOutcome({
          target,
          ticketNumber: normalized,
          response: null,
          unavailableReason: t('search.waitForComplete'),
        });
        return;
      }
      const res = await fetchTicketCheckApi(target.id, numbers);
      Toast.hide();
      setOutcome({
        target,
        ticketNumber: normalized,
        response: res,
        unavailableReason: res.unavailableReason,
      });
    } catch {
      Toast.hide();
      Toast.show(t('search.unableToCheck'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <PageHeader withDivider withHeaderShadow />
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {outcome ? (
          <TicketCheckOutcomeView
            outcome={outcome}
            onAnother={checkAnotherTicket}
            onViewDetail={() =>
              router.navigate({
                pathname: '/draw-detail',
                params: {
                  id: outcome.target.id,
                  status: outcome.target.status,
                  name: outcome.target.lotteryName,
                  drawNo: outcome.target.drawNo,
                  from: 'check',
                },
              })
            }
            onHome={() => {
              setOutcome(null);
              router.navigate('/');
            }}
          />
        ) : (
          <>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{t('tab.search')}</Text>
              <Text style={styles.subtitle}>{t('search.subtitle')}</Text>
            </View>

            {/* Notice 提示卡（设计 26:1650: 351×58 r12，底 #EB3E3E@13% + 描边 #EB3E3E 0.5，
            图标 16×16 @(10,21)，文字 Inter/Medium 14 #EB3E3E @(38,9) 宽 286 两行） */}
            {showHint ? (
              <View style={styles.notice}>
                <Image
                  source={Images.icWarning}
                  style={styles.noticeIcon}
                  resizeMode="contain"
                  accessibilityElementsHidden
                />
                <Text style={styles.noticeText}>
                  {t('search.invalidTicket')}
                  {'\n'}
                  (e.g.
                  {'\n'}
                  6935, BT 236935)
                </Text>
              </View>
            ) : null}

            <View style={styles.card}>
              {/* 票号输入行（13:1607: 输入 273×44 #F2F2F2 r10 + 相机钮 44×44 #E8F3EB r10；
              校验不通过时输入框红描边 #EB3E3E 1px（设计 26:1497）） */}
              <Text style={styles.label}>{t('search.ticketNumber')}</Text>
              <View style={styles.ticketRow}>
                <TextInput
                  value={ticket}
                  onChangeText={setTicket}
                  placeholder={t('search.ticketPlaceholder')}
                  placeholderTextColor={Colors.muted}
                  autoCapitalize="characters"
                  style={[styles.input, showHint && styles.inputError]}
                  accessibilityLabel={t('search.ticketNumber')}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('search.scanTicket')}
                  style={styles.sqBtn}
                  onPress={() => void scanTicket()}
                >
                  <Image source={Images.camera} style={styles.sqIcon} resizeMode="contain" />
                </Pressable>
              </View>

              {/* 日期行（13:1605: 灰条 327×44，日期 14/400 左 + 日历图标 + Reset 14/700 主色） */}
              <Text style={styles.label}>{t('search.drawDate')}</Text>
              <View style={styles.dateRow}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.dateRowOpen}
                  onPress={() => setDatePickerOpen(true)}
                >
                  <Text style={styles.dateText}>{dateLabel}</Text>
                  <View style={styles.dateTail}>
                    <Image source={Images.calendarThree} style={styles.dateIcon} resizeMode="contain" />
                  </View>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={reset} style={styles.resetPad}>
                  <Text style={styles.resetText}>{t('common.reset')}</Text>
                </Pressable>
              </View>

              {/* Check 按钮行（13:1610: 绿钮 273×44 #008365 r10 "Check Winning Ticket" 16/600 + 刷新钮 44×44） */}
              <View style={styles.checkRow}>
                <Pressable
                  accessibilityRole="button"
                  style={[styles.checkBtn, !canCheck && styles.checkBtnOff]}
                  onPress={onCheck}
                  disabled={!canCheck}
                >
                  <Text style={styles.checkBtnText}>{t('search.checkWinningTicket')}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" style={styles.sqBtn} onPress={reset}>
                  <Image source={Images.refresh} style={styles.sqIcon} resizeMode="contain" />
                </Pressable>
              </View>

              {/* OR 分割线（13:1632/13:1631：两侧 1px 渐变线 #5E6662 靠 OR 实色、外侧渐隐至透明，左右对称） */}
              <View style={styles.orDivider}>
                <LinearGradient
                  colors={[`${Colors.muted}00`, Colors.muted]}
                  start={[0, 0.5]}
                  end={[1, 0.5]}
                  style={styles.orLine}
                />
                <Text style={styles.orText}>{t('common.or')}</Text>
                <LinearGradient
                  colors={[Colors.muted, `${Colors.muted}00`]}
                  start={[0, 0.5]}
                  end={[1, 0.5]}
                  style={styles.orLine}
                />
              </View>

              {/* Select Draw：票卡横向滑动吸附（非循环、无自动播放）；点选即高亮并自动滚到最左侧
                  （13:1723, 卡 151×62 间距 10，吸附间隔 = 卡宽 + 间距） */}
              <Text style={styles.label}>{t('search.selectDraw')}</Text>
              <ScrollView
                ref={drawScrollRef}
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.drawRow}
                // Web：RNW 0.21 的 ScrollView 不透传 snapToInterval，且 StyleSheet.create 会剥掉
                // scrollSnapType 这类非 RN 属性；改走内联对象（RNW 会原样落到 CSS），容器按卡宽吸附。
                style={Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory' } as unknown as ViewStyle) : undefined}
                snapToInterval={DRAW_CARD_WIDTH + DRAW_CARD_GAP}
              >
                {(lotteries ?? []).map((meta, index) => (
                  <View
                    key={meta.code}
                    style={[
                      styles.drawItem,
                      // 末卡不加 marginRight，避免滚动到末尾多出一截空隙（间距只存在于卡与卡之间）
                      index < (lotteries ?? []).length - 1 && { marginRight: DRAW_CARD_GAP },
                      Platform.OS === 'web' && ({ scrollSnapAlign: 'start' } as unknown as ViewStyle),
                    ]}
                  >
                    <DrawCard
                      meta={meta}
                      dateLabel={drawDate ? formatDateDDMMYYYY(drawDate) : t('common.selectDate')}
                      selected={selectedLotteryCode === meta.code}
                      onPress={() => {
                        setSelectedLotteryCode(selectedLotteryCode === meta.code ? null : meta.code);
                        // 点选/取消都把该卡滚到视图最左侧（该卡左对齐视口），与参考轮播一致
                        const target = index * (DRAW_CARD_WIDTH + DRAW_CARD_GAP);
                        drawScrollRef.current?.scrollTo({ x: target, animated: true });
                      }}
                    />
                  </View>
                ))}
              </ScrollView>
            </View>

            {/* P2 低干扰广告位（APNIC 351×50，设计 26:1561），AD 角标贴右上，左右 12 边距（父容器） */}
            <View style={styles.adSlot}>
              <AdCard image={Images.searchAdApnic} ratio={351 / 50} badgeAlign="right" onPress={() => undefined} />
            </View>
          </>
        )}
      </ScrollView>

      <TimeFilterPicker
        visible={datePickerOpen}
        value={drawDate}
        onClose={() => setDatePickerOpen(false)}
        onSelect={(iso) => setDrawDate(iso)}
        onClear={() => setDrawDate(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingVertical: Space.x6, gap: Space.x6 },
  titleBlock: {
    marginHorizontal: Space.x6,
    gap: Space.x4,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.muted,
    lineHeight: 14,
  },
  /* 白大卡（26:1492: 351×386 r12 @x12，内边距 12） */
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    marginHorizontal: Space.x6,
    padding: Space.x6,
    gap: Space.x5,
  },
  label: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  ticketRow: {
    flexDirection: 'row',
    gap: Space.x5,
  },
  input: {
    flex: 1,
    height: 44,
    backgroundColor: '#F2F2F2',
    borderRadius: Radius.md,
    paddingHorizontal: Space.x6,
    justifyContent: 'center',
    fontSize: FontSize.md,
    color: Colors.text,
  },
  /* 校验不通过：红描边（设计 26:1497, #EB3E3E 1px，底色仍 #F2F2F2） */
  inputError: {
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  sqBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sqIcon: {
    width: 24,
    height: 24,
  },
  /* 广告位外层（设计 26:1561: 351 @x12，与本页白大卡同边距口径） */
  adSlot: {
    marginHorizontal: Space.x6,
  },
  /* Notice 提示卡（设计 26:1650: 351×58 r12，#EB3E3E@13% + 描边 #EB3E3E 0.5，
     图标 16×16 左边距 10 垂直居中（y21），文字 14/500 #EB3E3E 左边距 38、行高 20（26:1641），
     文字框 40 上下各 9 → 卡高 58） */
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Space.x6,
    backgroundColor: 'rgba(235, 62, 62, 0.13)',
    borderRadius: Radius.lg,
    borderWidth: 0.5,
    borderColor: Colors.danger,
    paddingLeft: 10,
    paddingRight: 12,
    paddingVertical: 9,
    gap: 12,
  },
  noticeIcon: {
    width: 16,
    height: 16,
  },
  noticeText: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.danger,
    lineHeight: 20,
  },
  /* 日期行（13:1604: 日期 14/400 左, 右端 日历图标 18×18 + Reset 14/700 主色） */
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    backgroundColor: '#F2F2F2',
    borderRadius: Radius.md,
    paddingHorizontal: Space.x6,
  },
  dateRowOpen: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  dateTail: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateIcon: {
    width: 18,
    height: 18,
  },
  resetPad: {
    marginLeft: 10,
    paddingVertical: 8,
  },
  resetText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  /* Check 按钮行（13:1611 绿钮 + 13:1613 刷新钮） */
  checkRow: {
    flexDirection: 'row',
    gap: Space.x5,
  },
  checkBtn: {
    flex: 1,
    height: 44,
    backgroundColor: '#008365',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBtnOff: {
    opacity: 0.45,
  },
  checkBtnText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  orDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x4,
  },
  orLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  orText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  /* 票卡间距 10（= snapToInterval 计算口径 DRAW_CARD_GAP）；间距只加在非末卡，末卡不留右空隙 */
  drawRow: {},
  drawItem: {},
  /* Select Draw 票卡（13:1665: 151×62 r11, 绿渐变 / 灰 #C7D1D1） */
  drawCard: {
    width: 151,
    height: 62,
    borderRadius: 11,
    overflow: 'hidden',
  },
  drawCardOn: {
    backgroundColor: Colors.primary,
  },
  drawCardOff: {
    backgroundColor: '#C7D1D1',
  },
  /* 撕票竖虚线（26:1554: 相对卡 x≈114.4，白 30% 1.08px，虚线 4.3/4.3，y≈6.5 高 50.2） */
  tearLine: {
    position: 'absolute',
    left: 114.4,
    top: 6.5,
    height: 50.2,
    borderLeftWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.3)',
  },
  /* 撕票半圆缺口（26:1552/26:1553: 相对卡 x≈110.1，圆 9.62 跨卡上下边缘各半；
     缺口处透明露出父级白卡 → 用父卡面色画半圆模拟，overflow hidden 只留卡内半圆） */
  tearHoleTop: {
    position: 'absolute',
    left: 110.1,
    top: -4.8,
    width: 9.6,
    height: 9.6,
    borderRadius: 4.8,
    backgroundColor: Colors.surface,
  },
  tearHoleBottom: {
    position: 'absolute',
    left: 110.1,
    bottom: -4.8,
    width: 9.6,
    height: 9.6,
    borderRadius: 4.8,
    backgroundColor: Colors.surface,
  },
  drawName: {
    position: 'absolute',
    left: 9,
    top: 10,
    right: 36,
    fontSize: 14,
    fontWeight: FontWeight.semibold,
  },
  drawDate: {
    position: 'absolute',
    left: 9,
    top: 36,
    right: 36,
    fontSize: 12,
    fontWeight: FontWeight.regular,
  },
  /* code 圆片（13:1676: 26×26 r4.3 @ x121 y17.6, 选中金底/未选白底） */
  drawCodeChip: {
    position: 'absolute',
    left: 118,
    top: 18,
    width: 26,
    height: 26,
    borderRadius: 4.3,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawCodeText: {
    fontSize: 12,
    fontWeight: FontWeight.semibold,
  },
  outcomeWrap: {
    marginHorizontal: Space.x6,
  },
  outcomeEyebrow: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.bold,
    letterSpacing: 1.2,
    color: Colors.muted,
    marginBottom: Space.x4,
  },
  outcomeCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.strokeSoft,
    padding: Space.x6,
  },
  outcomeTitle: {
    fontSize: FontSize.xxl,
    lineHeight: 30,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  outcomeLead: {
    marginTop: Space.x3,
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  outcomePrizeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Space.x4,
    paddingVertical: Space.x3,
    paddingHorizontal: Space.x4,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTint,
  },
  outcomePrizeTier: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  outcomePrizeAmount: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  outcomeTicket: {
    marginTop: Space.x6,
    paddingVertical: Space.x4,
    textAlign: 'center',
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceAlt,
    color: Colors.primary,
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    letterSpacing: 1,
  },
  outcomeNote: {
    marginTop: Space.x4,
    fontSize: FontSize.sm,
    lineHeight: 18,
    color: Colors.muted,
  },
  outcomeStamp: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: Space.x6,
    paddingTop: Space.x4,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  outcomeStampText: {
    flex: 1,
  },
  outcomeDrawName: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  outcomeDrawDate: {
    marginTop: 2,
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
  outcomeDrawNo: {
    marginLeft: Space.x4,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.bold,
    color: Colors.primary,
  },
  outcomePrimary: {
    height: 44,
    marginTop: Space.x6,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
  },
  outcomePrimaryText: {
    color: Colors.white,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  outcomeSecondary: {
    height: 44,
    marginTop: Space.x4,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outcomeSecondaryText: {
    color: Colors.primary,
    fontSize: FontSize.lg,
    fontWeight: FontWeight.semibold,
  },
  outcomeLinks: {
    alignItems: 'center',
    marginTop: Space.x6,
  },
  outcomeLinkText: {
    color: Colors.primary,
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
  },
  outcomeNotice: {
    marginTop: Space.x6,
    fontSize: FontSize.xs,
    lineHeight: 16,
    textAlign: 'center',
    color: Colors.muted,
  },
});
