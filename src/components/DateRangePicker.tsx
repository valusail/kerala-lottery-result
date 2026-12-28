import { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';

import { Popup } from '@/src/components/Popup';
import { Colors, FontSize, FontWeight, Radius, Space } from '@/src/theme';

interface DateRangePickerProps {
  visible: boolean;
  /** 当前起/止日期（ISO `YYYY-MM-DD`，Asia/Kolkata）。 */
  from: string;
  to: string;
  onConfirm: (from: string, to: string) => void;
  onClose: () => void;
  /** 可选手选范围限制（业务覆盖期）。 */
  minDate?: string;
  maxDate?: string;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function toISO(y: number, m: number, d: number): string {
  return `${y}-${pad(m + 1)}-${pad(d)}`;
}

function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: (m ?? 1) - 1, d: d ?? 1 };
}

/** 底部日历弹框：选起止日期（用于 Draw list 的日期筛选）。 */
export function DateRangePicker({ visible, from, to, onConfirm, onClose, minDate, maxDate }: DateRangePickerProps) {
  const init = parseISO(to);
  const [year, setYear] = useState(init.y);
  const [month, setMonth] = useState(init.m);
  const [selFrom, setSelFrom] = useState(from);
  const [selTo, setSelTo] = useState(to);

  const grid = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1));
    // 周一为一周首日: (weekday 0=Sun) → 偏移
    const weekday = (first.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < weekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(toISO(year, month, d));
    return cells;
  }, [year, month]);

  const years = useMemo(() => {
    const min = minDate ? parseISO(minDate).y : init.y - 1;
    const max = maxDate ? parseISO(maxDate).y : init.y + 1;
    const arr: number[] = [];
    for (let y = min; y <= max; y += 1) arr.push(y);
    return arr;
  }, [init.y, minDate, maxDate]);

  const isDisabled = (iso: string) => (minDate && iso < minDate ? true : maxDate && iso > maxDate ? true : false);
  const inRange = (iso: string) => iso >= selFrom && iso <= selTo;

  return (
    <Popup
      visible={visible}
      onClose={onClose}
      title="Select draw dates"
      maxHeight={520}
      contentStyle={styles.content}
      contentStyleScroll={styles.scroll}
    >
      <Pressable
        accessibilityRole="button"
        style={styles.monthRow}
        onPress={() => setMonth((m) => (m === 0 ? 11 : m - 1))}
      >
        <Text style={styles.nav}>{'<'}</Text>
      </Pressable>
      <View style={styles.monthLabelWrap}>
        <Text style={styles.monthLabel}>
          {new Date(Date.UTC(year, month, 1)).toLocaleString('en-US', {
            month: 'long',
            year: 'numeric',
            timeZone: 'UTC',
          })}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        style={styles.monthRow}
        onPress={() => setMonth((m) => (m === 11 ? 0 : m + 1))}
      >
        <Text style={styles.nav}>{'>'}</Text>
      </Pressable>

      <View style={styles.weekRow}>
        {WEEKDAYS.map((w) => (
          <Text key={w} style={styles.weekday}>
            {w}
          </Text>
        ))}
      </View>
      <View style={styles.grid}>
        {grid.map((iso, i) =>
          iso === null ? (
            <View key={`e${i}`} style={styles.cell} />
          ) : (
            <Pressable
              key={iso}
              accessibilityRole="button"
              accessibilityState={{ selected: iso === selFrom || iso === selTo }}
              style={[
                styles.cell,
                styles.cellBtn,
                inRange(iso) ? styles.cellRange : null,
                iso === selFrom || iso === selTo ? styles.cellSel : null,
                isDisabled(iso) ? styles.cellDisabled : null,
              ]}
              onPress={() => {
                if (selFrom === '' || selTo === '' || iso < selFrom) {
                  setSelFrom(iso);
                  setSelTo('');
                } else if (iso < selFrom) {
                  setSelFrom(iso);
                } else {
                  setSelTo(iso);
                }
              }}
            >
              <Text style={[styles.cellText, iso === selFrom || iso === selTo ? styles.cellTextSel : null]}>
                {Number(iso.slice(8))}
              </Text>
            </Pressable>
          ),
        )}
      </View>

      <View style={styles.yearPicker}>
        {years.map((y) => (
          <Pressable
            key={y}
            accessibilityRole="button"
            style={[styles.yearChip, y === year ? styles.yearChipOn : null]}
            onPress={() => setYear(y)}
          >
            <Text style={[styles.yearText, y === year ? { color: Colors.white } : null]}>{y}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.footer}>
        <Text style={styles.rangeText}>
          {selFrom
            ? `${selFrom.split('-').reverse().join('/')} – ${selTo ? `${selTo.split('-').reverse().join('/')}` : '…'}`
            : 'Pick a range'}
        </Text>
        <Pressable
          accessibilityRole="button"
          style={styles.confirmBtn}
          onPress={() => onConfirm(selFrom, selTo || selFrom)}
        >
          <Text style={styles.confirmText}>Apply</Text>
        </Pressable>
      </View>
    </Popup>
  );
}

const styles = StyleSheet.create({
  content: {
    backgroundColor: Colors.surface,
  },
  scroll: {
    paddingHorizontal: Space.x8,
  },
  monthRow: {
    position: 'absolute',
    top: 44,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nav: {
    fontSize: 20,
    color: Colors.muted,
  },
  monthLabelWrap: {
    alignItems: 'center',
  },
  monthLabel: {
    fontSize: FontSize.lg,
    fontWeight: FontWeight.bold,
    color: Colors.text,
    marginTop: 8,
  },
  weekRow: {
    flexDirection: 'row',
    marginTop: Space.x6,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.muted,
    paddingVertical: Space.x3,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '14.28%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellBtn: {
    borderRadius: Radius.full,
  },
  cellRange: {
    backgroundColor: Colors.surfaceTint,
  },
  cellSel: {
    backgroundColor: Colors.primary,
  },
  cellDisabled: {
    opacity: 0.3,
  },
  cellText: {
    fontSize: FontSize.md,
    color: Colors.text,
  },
  cellTextSel: {
    color: Colors.white,
    fontWeight: FontWeight.semibold,
  },
  yearPicker: {
    flexDirection: 'row',
    gap: Space.x4,
    marginTop: Space.x8,
    flexWrap: 'wrap',
  },
  yearChip: {
    paddingHorizontal: Space.x6,
    paddingVertical: Space.x3,
    borderRadius: Radius.full,
    backgroundColor: Colors.surfaceAlt,
  },
  yearChipOn: {
    backgroundColor: Colors.primary,
  },
  yearText: {
    fontSize: FontSize.sm,
    color: Colors.muted,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Space.x8,
    marginBottom: Space.x4,
  },
  rangeText: {
    fontSize: FontSize.md,
    color: Colors.text,
    fontWeight: FontWeight.medium,
  },
  confirmBtn: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.full,
    paddingHorizontal: Space.x12,
    paddingVertical: Space.x5,
  },
  confirmText: {
    color: Colors.white,
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
  },
});
