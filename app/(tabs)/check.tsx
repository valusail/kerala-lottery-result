import { useState } from 'react';
import { View, Text, TextInput, Pressable, Image, ScrollView, StyleSheet } from 'react-native';

import { Images } from '@/src/assets/images';
import { PageHeader } from '@/src/components/PageHeader';
import { DateRangePicker } from '@/src/components/DateRangePicker';
import { LotteryBadge } from '@/src/components/LotteryCard';
import { useLotteries } from '@/src/hooks/useLotteries';
import { fetchResultsApi, fetchTicketCheckApi } from '@/src/api/results';
import { Toast } from '@/src/lib/toast';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';
import { formatDateDDMMYYYY, formatWeekday, todayInBusinessTz, isValidTicketInput } from '@/src/utils/format';

import type { ResultStatus } from '@/src/api/ts/result';

/** 号码核验：单号输入 + 日期 + "Select Draw" 快选。OCR 相机为 P1，先占位提示。 */
export default function CheckScreen() {
  const [ticket, setTicket] = useState('');
  const [drawDate, setDrawDate] = useState(todayInBusinessTz());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedLotteryCode, setSelectedLotteryCode] = useState<string | null>(null);

  const { data: lotteries } = useLotteries();
  const [checking, setChecking] = useState(false);

  const normalized = ticket.trim().toUpperCase();
  const canCheck = isValidTicketInput(normalized) && drawDate !== '';
  const hint =
    normalized.length > 0 && !canCheck ? 'Please enter at least 4 digits to search (e.g. 6935, BT 236935)' : '';

  const reset = () => {
    setTicket('');
    setDrawDate(todayInBusinessTz());
    setSelectedLotteryCode(null);
  };

  const onCheck = async () => {
    if (!canCheck || checking) return;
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
      <PageHeader />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Search</Text>
        <Text style={styles.subtitle}>Check a single ticket against Kerala lottery results by date or draw.</Text>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Ticket Number</Text>
          <View style={styles.ticketRow}>
            <TextInput
              value={ticket}
              onChangeText={setTicket}
              placeholder="BJ 834015"
              placeholderTextColor={Colors.hint}
              autoCapitalize="characters"
              style={styles.ticketInput}
              accessibilityLabel="Ticket number"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Scan ticket"
              style={styles.cameraBtn}
              onPress={() => Toast.show('OCR scanning is coming soon')}
            >
              <Image source={Images.camera} style={styles.cameraIcon} resizeMode="contain" />
            </Pressable>
          </View>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}

          <Text style={styles.fieldLabel}>Draw Date (Mandatory)</Text>
          <View style={styles.dateRow}>
            <Pressable accessibilityRole="button" style={styles.dateRowInner} onPress={() => setDatePickerOpen(true)}>
              <Text style={styles.dateText}>{formatDateDDMMYYYY(drawDate)}</Text>
              <Image source={Images.calendar} style={styles.calendarIcon} resizeMode="contain" />
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.resetBtn} onPress={reset}>
              <Text style={styles.resetText}>Reset</Text>
            </Pressable>
          </View>

          <Pressable
            accessibilityRole="button"
            style={[styles.checkBtn, !canCheck && styles.checkBtnOff]}
            onPress={onCheck}
            disabled={!canCheck || checking}
          >
            <Text style={styles.checkBtnText}>Check Winning Ticket</Text>
          </Pressable>

          <View style={styles.orDivider}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>OR</Text>
            <View style={styles.orLine} />
          </View>

          <Text style={styles.fieldLabel}>Select Draw</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.drawRow}>
            {(lotteries ?? []).map((meta) => {
              const isOn = selectedLotteryCode === meta.code;
              return (
                <Pressable
                  key={meta.code}
                  accessibilityRole="button"
                  style={[styles.drawCard, isOn ? styles.drawCardOn : null]}
                  onPress={() => setSelectedLotteryCode(isOn ? null : meta.code)}
                >
                  <View style={styles.drawInfo}>
                    <Text style={[styles.drawName, isOn && { color: Colors.white }]} numberOfLines={1}>
                      {meta.name}
                    </Text>
                    <Text style={[styles.drawDate, isOn && { color: 'rgba(255,255,255,0.8)' }]}>
                      {formatWeekday(drawDate)}
                    </Text>
                  </View>
                  <LotteryBadge code={meta.shortCode} size={36} />
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>

      <DateRangePicker
        visible={datePickerOpen}
        from={drawDate}
        to={drawDate}
        onClose={() => setDatePickerOpen(false)}
        onConfirm={(from) => {
          setDrawDate(from);
          setDatePickerOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { paddingVertical: Space.x6 },
  title: {
    fontSize: FontSize.xl,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginHorizontal: Space.x8,
  },
  subtitle: {
    fontSize: FontSize.md,
    color: Colors.muted,
    marginHorizontal: Space.x8,
    marginTop: Space.x3,
    marginBottom: Space.x6,
    lineHeight: 20,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    marginHorizontal: Space.x8,
    padding: Space.x8,
    gap: Space.x5,
  },
  fieldLabel: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
  },
  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
  },
  ticketInput: {
    flex: 1,
    padding: Space.x5,
    fontSize: FontSize.md,
    color: Colors.text,
  },
  cameraBtn: {
    padding: Space.x4,
    margin: Space.x2,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceTint,
  },
  cameraIcon: {
    width: 24,
    height: 24,
  },
  hint: {
    fontSize: FontSize.sm,
    color: Colors.statusPartial,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
  },
  dateRowInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x4,
    padding: Space.x5,
  },
  dateText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  calendarIcon: {
    width: 20,
    height: 20,
  },
  resetBtn: {
    paddingHorizontal: Space.x6,
    paddingVertical: Space.x5,
  },
  resetText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  checkBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.sm,
    alignItems: 'center',
    paddingVertical: Space.x6,
    marginTop: Space.x2,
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
    gap: Space.x5,
    paddingRight: Space.x4,
  },
  drawCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Space.x4,
    backgroundColor: Colors.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: Colors.borderSoft,
    padding: Space.x5,
  },
  drawCardOn: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  drawInfo: {
    gap: 2,
  },
  drawName: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.text,
    maxWidth: 120,
  },
  drawDate: {
    fontSize: FontSize.xs,
    color: Colors.muted,
  },
});
