import { useState, useEffect, useRef } from 'react';
import { View, Text, TextInput, Pressable, Image, ScrollView, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { TimeFilterPicker } from '@/src/components/TimeFilterPicker';
import { AdCard } from '@/src/components/AdCard';
import { LinearGradient } from '@/src/components/LinearGradient';
import { useLotteries } from '@/src/hooks/useLotteries';
import { fetchResultsApi, fetchTicketCheckApi } from '@/src/api/results';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import {
  formatDateDDMMYYYY,
  formatYearSlashMonthSlashDay,
  todayInBusinessTz,
  isValidTicketInput,
} from '@/src/utils/format';

import type { LotteryMeta, ResultStatus } from '@/src/api/ts/result';

/** 绿色渐变 Select Draw 票卡（设计 13:1665, 151×62 r11, #087D51→#075B49 斜向；
 * 右侧撕票竖虚线（白 4,4 @30%）+ 上下两个 #D9D9D9 小圆；code 金/白圆片 26×26。 */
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

/** Search 页（设计 13:1192）：白大卡 r12 内 票号输入 → 日期行(Reset) → Check 按钮行(刷新) → OR → Select Draw 绿票卡。 */
export default function CheckScreen() {
  const [ticket, setTicket] = useState('');
  const [drawDate, setDrawDate] = useState<string | null>(todayInBusinessTz());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedLotteryCode, setSelectedLotteryCode] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const { data: lotteries } = useLotteries();

  /* 默认选中第一张票卡（设计 26:1548 首卡即选中态）：数据加载后只设一次，不覆盖用户后续选择 */
  const didInitSelection = useRef(false);
  useEffect(() => {
    if (!didInitSelection.current && lotteries?.length) {
      didInitSelection.current = true;
      setSelectedLotteryCode(lotteries[0].code);
    }
  }, [lotteries]);

  const normalized = ticket.trim().toUpperCase();
  const canCheck = isValidTicketInput(normalized) && drawDate !== null && !checking;
  /** 输入非空且不满足校验（设计 26:1650 Notice + 26:1497 输入框红描边） */
  const showHint = normalized.length > 0 && !isValidTicketInput(normalized);
  /* 日期显示 26:1510: 2026/12/21（YYYY/MM/DD），与本页 Notice 文案口径一致 */
  const dateLabel = drawDate ? formatYearSlashMonthSlashDay(drawDate) : 'Select a date';

  const reset = () => {
    setTicket('');
    setDrawDate(todayInBusinessTz());
    setSelectedLotteryCode(null);
  };

  const onCheck = async () => {
    if (!canCheck || drawDate === null) return;
    const numbers = normalized.split(/\s+/).filter(Boolean);
    setChecking(true);
    Toast.loading('Checking…');
    try {
      const { items } = await fetchResultsApi({ from: drawDate, to: drawDate, pageSize: 50 });
      const target = selectedLotteryCode
        ? (items.find((i) => i.lotteryCode === selectedLotteryCode) ?? items[0])
        : items[0];
      if (!target) {
        Toast.hide();
        Toast.show('No draw found for this date');
        return;
      }
      const notReady: ResultStatus[] = ['PENDING', 'UNAVAILABLE', 'PARSE_FAILED'];
      if (notReady.includes(target.status)) {
        Toast.hide();
        Toast.show('Result is not ready yet');
        return;
      }
      const res = await fetchTicketCheckApi(target.id, numbers);
      Toast.hide();
      if (res.unavailableReason) {
        Toast.show(res.unavailableReason);
        return;
      }
      const matched = res.items.filter((i) => i.matched);
      Toast.show(
        matched.length > 0 ? `Matched ${matched.length} prize(s) in ${target.lotteryName}` : 'No match for this draw',
      );
    } catch {
      Toast.hide();
      Toast.show('Unable to check ticket');
    } finally {
      setChecking(false);
    }
  };

  return (
    <View style={styles.screen}>
      <PageHeader withDivider />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.titleBlock}>
          <Text style={styles.title}>Search</Text>
          <Text style={styles.subtitle}>Check a single ticket against Kerala lottery results by date or draw.</Text>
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
              Please enter at least 4 digits to search(e.g.
              {'\n'}
              6935,BT 236935)
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          {/* 票号输入行（13:1607: 输入 273×44 #F2F2F2 r10 + 相机钮 44×44 #E8F3EB r10；
              校验不通过时输入框红描边 #EB3E3E 1px（设计 26:1497）） */}
          <Text style={styles.label}>Ticket Number</Text>
          <View style={styles.ticketRow}>
            <TextInput
              value={ticket}
              onChangeText={setTicket}
              placeholder="BJ 834015"
              placeholderTextColor={Colors.muted}
              autoCapitalize="characters"
              style={[styles.input, showHint && styles.inputError]}
              accessibilityLabel="Ticket number"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan ticket with camera"
              style={styles.sqBtn}
              onPress={() => Toast.show('OCR scanning is coming soon')}
            >
              <Image source={Images.camera} style={styles.sqIcon} resizeMode="contain" />
            </Pressable>
          </View>

          {/* 日期行（13:1605: 灰条 327×44，日期 14/400 左 + 日历图标 + Reset 14/700 主色） */}
          <Text style={styles.label}>Draw Date(Mandatory)</Text>
          <View style={styles.dateRow}>
            <Pressable accessibilityRole="button" style={styles.dateRowOpen} onPress={() => setDatePickerOpen(true)}>
              <Text style={styles.dateText}>{dateLabel}</Text>
              <View style={styles.dateTail}>
                <Image source={Images.calendarThree} style={styles.dateIcon} resizeMode="contain" />
              </View>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={reset} style={styles.resetPad}>
              <Text style={styles.resetText}>Reset</Text>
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
              <Text style={styles.checkBtnText}>Check Winning Ticket</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.sqBtn} onPress={reset}>
              <Image source={Images.refresh} style={styles.sqIcon} resizeMode="contain" />
            </Pressable>
          </View>

          {/* OR 分割线（13:1633: 两侧 hairline 灰线 + 中间 OR 12/400 灰） */}
          <View style={styles.orDivider}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.orLine} />
          </View>

          {/* Select Draw：绿色渐变票卡横向滚动（13:1723, 卡 151×62 间距 ~10） */}
          <Text style={styles.label}>Select Draw</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.drawRow}>
            {(lotteries ?? []).map((meta) => (
              <DrawCard
                key={meta.code}
                meta={meta}
                dateLabel={drawDate ? formatDateDDMMYYYY(drawDate) : 'Select a date'}
                selected={selectedLotteryCode === meta.code}
                onPress={() => setSelectedLotteryCode(selectedLotteryCode === meta.code ? null : meta.code)}
              />
            ))}
          </ScrollView>
        </View>

        {/* P2 低干扰广告位（APNIC 351×50，设计 26:1561），AD 角标贴右上，左右 12 边距（父容器） */}
        <View style={styles.adSlot}>
          <AdCard image={Images.searchAdApnic} ratio={351 / 50} badgeAlign="right" onPress={() => undefined} />
        </View>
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
    backgroundColor: Colors.borderSoft,
  },
  orText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  drawRow: {
    gap: 10,
    paddingRight: Space.x4,
  },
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
});
