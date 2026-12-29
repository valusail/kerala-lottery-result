/**
 * 时间筛选单月日历弹框（底部 sheet，套 Popup 组件获得遮罩 fade + 底部 slide-up 动画）。
 * 设计稿: Figma RjfahQTpUYjVirfXygD0NL 节点 45:1037「时间筛选-模态」（375×395）。
 * 色值/字号/间距均取自该节点 DSL, 禁止截图取色:
 * - sheet 底 #F2F2F2; 抓手 54×4 r2 #C5C4C5 (y=10)
 * - 月份标题 "December 2026" Inter 700/16 #000 + 黑色下拉三角 13×9
 * - 左右 chevron 24×24 tap, 描边 #008365 w2
 * - 星期表头 Inter 400/14 #5E6662; 日期 Inter 500/14 #000, 跨月日 400 #5E6662
 * - 选中日: 30×30 圆 #075B49, 文字白 700
 * - 分割线 1px rgba(0,0,0,0.10)
 * - footer: 垃圾桶 18×18 #5E6662 + "Clear" 600/14 #5E6662; "Today" 600/14 #075B49
 *
 * 点标题 "December 2026 ▼" 切换到年月手风琴视图（设计稿 45:1708）:
 * - 标题右侧 X 关闭 24×24 #5E6662 w2
 * - 年份行 600/16 #075B49 + 上下折线（展开年=上折线, 收起=下折线, 描边 #075B49 w2）
 * - 展开年下方 4×3 月份网格: 格 87×30, 文案 Inter 500/14 #000; 选中月 r8 #075B49 底, 白字 700/14
 * - 年份行之间 1px 分割线 #000000@0.10
 * - 选月份后回日视图; X / 遮罩点击 关闭弹框
 *
 * 选中态直接以宿主 value 为唯一来源（Clear 后 value=null 自动取消选中，无需重挂载/effect 同步）。
 */
import { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Svg, { Line, Path, Polygon, Rect } from 'react-native-svg';

import { Popup } from '@/src/components/Popup';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { todayInBusinessTz } from '@/src/utils/format';

interface TimeFilterPickerProps {
  visible: boolean;
  /** 当前选中日期（ISO `YYYY-MM-DD`, Asia/Kolkata）, 未选为 null。 */
  value: string | null;
  /** 点选日期或 "Today" 时回调。 */
  onSelect: (iso: string) => void;
  /** 点 "Clear" 时回调（清除选中）。 */
  onClear: () => void;
  onClose: () => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** 年月视图月份网格 4 列 3 行（45:1928）：[[0-3],[4-7],[8-11]]。 */
const MONTH_GRID_ROWS = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [8, 9, 10, 11],
];

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: (m ?? 1) - 1, d: d ?? 1 };
}

/** 左右 chevron（45:1217/45:1214: 24×24 容器内 6×12 折线, 描边 #008365 w2）。 */
function MonthChevron({ direction }: { direction: 'prev' | 'next' }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {direction === 'prev' ? (
        <Path
          d="M14.5 6.5 9.5 12l5 5.5"
          stroke={Colors.accent}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : (
        <Path
          d="M9.5 6.5 14.5 12l-5 5.5"
          stroke={Colors.accent}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Svg>
  );
}

/** 年份手风琴上/下折线（45:1897 等: 24×24 内 12×6 折线, 描边 #075B49 w2）。 */
function YearChevron({ up }: { up: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d={up ? 'M6 14.5 12 9.5l6 5' : 'M6 9.5l6 5 6-5'}
        stroke={Colors.primary}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}

/** 年月视图右上关闭 X（45:1949: 24×24, 10.4 对角线, 描边 #5E6662 w2）。 */
function CloseIcon() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path d="M7.8 7.8l8.4 8.4M16.2 7.8l-8.4 8.4" stroke={Colors.muted} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

/** 垃圾桶图标（45:1331: 18×18, 描边 #5E6662 w1.5）。 */
function TrashIcon() {
  return (
    <Svg width={18} height={18} viewBox="0 0 18 18">
      <Line x1={1} y1={4.5} x2={17} y2={4.5} stroke={Colors.muted} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={4.5} y1={4.5} x2={4.5} y2={3.5} stroke={Colors.muted} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={13.5} y1={4.5} x2={13.5} y2={3.5} stroke={Colors.muted} strokeWidth={1.5} strokeLinecap="round" />
      <Rect x={3.5} y={4.5} width={11} height={11.5} rx={2} fill="none" stroke={Colors.muted} strokeWidth={1.5} />
      <Line x1={7} y1={7.5} x2={7} y2={13} stroke={Colors.muted} strokeWidth={1.5} strokeLinecap="round" />
      <Line x1={11} y1={7.5} x2={11} y2={13} stroke={Colors.muted} strokeWidth={1.5} strokeLinecap="round" />
    </Svg>
  );
}

export function TimeFilterPicker({ visible, value, onSelect, onClear, onClose }: TimeFilterPickerProps) {
  const [month, setMonth] = useState(() => (value ? parseISO(value).m : parseISO(todayInBusinessTz()).m));
  const [year, setYear] = useState(() => (value ? parseISO(value).y : parseISO(todayInBusinessTz()).y));
  // 视图: day=单月日历, year=年月手风琴（点标题切换, 45:1708）
  const [view, setView] = useState<'day' | 'year'>('day');
  // 手风琴展开的年份（互斥，同时只展开一个；45:1708 中默认展开当前年 2026）
  const [expanded, setExpanded] = useState<number | null>(year);

  const todayIso = useMemo(() => todayInBusinessTz(), []);
  // 选中态直接读宿主 value（Clear → null 即取消选中，无需内部 state 同步）
  const isSel = (iso: string) => iso === value;

  // 年列表: 当前选中年 ~ +3（对齐设计稿 45:1708 的 2026/2027/2028/2029 手风琴结构）
  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = year; y <= year + 3; y += 1) arr.push(y);
    return arr;
  }, [year]);

  const grid = useMemo(() => {
    const first = new Date(Date.UTC(year, month, 1));
    const lead = (first.getUTCDay() + 6) % 7; // Mon 起始
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const prevDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const cells: { iso: string; text: number; out: boolean }[] = [];
    for (let i = 0; i < lead; i += 1)
      cells.push({ iso: toISO(year, month - 1, prevDays - lead + 1 + i), text: prevDays - lead + 1 + i, out: true });
    for (let d = 1; d <= daysInMonth; d += 1) cells.push({ iso: toISO(year, month, d), text: d, out: false });
    let next = 1;
    while (cells.length % 7 !== 0 || cells.length < 35) {
      cells.push({ iso: toISO(year, month + 1, next), text: next, out: true });
      next += 1;
    }
    return cells;
  }, [year, month]);

  const selectDate = (iso: string) => onSelect(iso);

  const monthLabel = `${MONTHS[month]} ${year}`;
  const goPrev = () => {
    if (month === 0) {
      setMonth(11);
      setYear((y) => y - 1);
    } else setMonth((m) => m - 1);
  };
  const goNext = () => {
    if (month === 11) {
      setMonth(0);
      setYear((y) => y + 1);
    } else setMonth((m) => m + 1);
  };

  /** 点标题 "December 2026 ▼"：日视图 → 年月手风琴（45:1708）；再点回日视图。 */
  const toggleView = () => {
    if (view === 'year') setView('day');
    else setView('year');
  };

  /** 年行点击：展开/收起该年的月份网格（手风琴互斥，同时只展开一个；再点当前展开年则收起）。 */
  const toggleYear = (y: number) => {
    setExpanded((prev) => (prev === y ? null : y));
  };

  /** 选月份：设 month + 年，回日视图。 */
  const pickMonth = (m: number) => {
    setMonth(m);
    setView('day');
  };

  const openYears = view === 'year' && expanded !== null ? expanded : null;

  return (
    <Popup
      visible={visible}
      onClose={onClose}
      contentBg={Colors.sheet}
      maxHeight={520}
      contentStyle={styles.content}
      contentStyleScroll={styles.contentScroll}
    >
      {/* 抓手条 54×4 r2 #C5C4C5 (45:1209) */}
      <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.handleBtn}>
        <View style={styles.handle} />
      </Pressable>

      {view === 'year' ? (
        /* ===== 年月手风琴视图 (45:1708) ===== */
        <>
          {/* 标题行：December 2026 ▼ + 右 X 关闭 (45:1953, y=31) */}
          <View style={[styles.monthRow, styles.titleRowYear]}>
            <Pressable accessibilityRole="button" style={styles.monthLabelBtn} onPress={toggleView}>
              <Text style={styles.monthLabel}>{monthLabel}</Text>
              {/* 展开态: 三角朝上 ▲ (收起=朝下 ▼, 见日视图) */}
              <Svg width={13} height={9} viewBox="0 0 13 9" style={styles.monthTriangle}>
                <Polygon points="6.5,0 0,9 13,9" fill={Colors.text} />
              </Svg>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" style={styles.closeBtn} onPress={onClose}>
              <CloseIcon />
            </Pressable>
          </View>

          {/* 标题下分割线 (45:1895 Line 359, y=65, #000@0.10) */}
          <View style={styles.dividerTitle} />

          {/* 年 + 月份手风琴 (45:1899~45:1940)：每块 = 年行(+展开月网格)+年块间分割线 */}
          <View style={styles.yearList}>
            {years.map((y, idx) => {
              const isOpen = openYears === y;
              const isCur = y === year;
              return (
                <View key={y}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isOpen }}
                    style={styles.yearRow}
                    onPress={() => toggleYear(y)}
                  >
                    <Text style={styles.yearText}>{y}</Text>
                    <YearChevron up={isOpen} />
                  </Pressable>
                  {isOpen ? (
                    <View style={styles.monthGrid}>
                      {MONTH_GRID_ROWS.map((row, ri) => (
                        <View
                          key={ri}
                          style={[styles.monthRowInner, ri < MONTH_GRID_ROWS.length - 1 && styles.monthRowGap]}
                        >
                          {row.map((i) => {
                            const on = isCur && i === month;
                            return (
                              <Pressable
                                key={i}
                                accessibilityRole="button"
                                accessibilityState={{ selected: on }}
                                style={[styles.monthCell, on && styles.monthCellOn]}
                                onPress={() => pickMonth(i)}
                              >
                                <Text style={[styles.monthText, on && styles.monthTextOn]}>{MONTHS_SHORT[i]}</Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      ))}
                    </View>
                  ) : null}
                  {idx < years.length - 1 ? <View style={styles.dividerYear} /> : null}
                </View>
              );
            })}
          </View>
        </>
      ) : (
        /* ===== 单月日历视图 (45:1037) ===== */
        <>
          {/* 月份行 (45:1220, y=34) */}
          <View style={styles.monthRow}>
            <Pressable accessibilityRole="button" style={styles.monthLabelBtn} onPress={toggleView}>
              <Text style={styles.monthLabel}>{monthLabel}</Text>
              <Svg width={13} height={9} viewBox="0 0 13 9" style={styles.monthTriangle}>
                <Polygon points="0,0 13,0 6.5,9" fill={Colors.text} />
              </Svg>
            </Pressable>
            <View style={styles.chevrons}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                style={styles.chevronBtn}
                onPress={goPrev}
              >
                <MonthChevron direction="prev" />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                style={styles.chevronBtn}
                onPress={goNext}
              >
                <MonthChevron direction="next" />
              </Pressable>
            </View>
          </View>

          {/* 星期表头 (45:1241, y=82) */}
          <View style={styles.weekRow}>
            {WEEKDAYS.map((w) => (
              <Text key={w} style={styles.weekday}>
                {w}
              </Text>
            ))}
          </View>

          {/* 日期网格 (45:1319, y=109) */}
          <View style={styles.grid}>
            {grid.map((cell) => {
              const on = isSel(cell.iso);
              return (
                <Pressable
                  key={cell.iso + (cell.out ? '-out' : '')}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  style={styles.cell}
                  onPress={() => selectDate(cell.iso)}
                >
                  {on ? <View style={styles.cellOn} /> : null}
                  <View style={styles.cellTextWrap}>
                    <Text
                      style={[styles.cellText, cell.out ? styles.cellTextOut : null, on ? styles.cellTextSel : null]}
                    >
                      {cell.text}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* 分割线 (45:1321, y=313, #000000@0.10) */}
          <View style={styles.divider} />
        </>
      )}

      {/* footer: Clear + Today (45:1333, y=329); 年月视图按 45:1708 无 footer */}
      {view === 'day' ? (
        <View style={styles.footer}>
          <Pressable accessibilityRole="button" style={styles.clearBtn} onPress={onClear}>
            <TrashIcon />
            <Text style={styles.clearText}>Clear</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.todayBtn}
            onPress={() => {
              setMonth(parseISO(todayIso).m);
              setYear(parseISO(todayIso).y);
              setView('day');
              selectDate(todayIso);
            }}
          >
            <Text style={styles.todayText}>Today</Text>
          </Pressable>
        </View>
      ) : null}
    </Popup>
  );
}

function toISO(y: number, m: number, d: number): string {
  // 处理跨月 m 越界
  const dt = new Date(Date.UTC(y, m, d));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

const styles = StyleSheet.create({
  /* Popup contentBg 已是 #F2F2F2; 取消 Popup 默认 scrollWrap padding (水平 20 / 垂直 8), 间距全部按设计坐标 */
  content: {},
  contentScroll: {
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  handleBtn: {
    alignItems: 'center',
    paddingTop: 10,
  },
  handle: {
    width: 54,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.handle,
  },
  /* 月份行 */
  monthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 20,
  },
  monthLabelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: FontWeight.bold,
    color: Colors.text,
  },
  monthTriangle: {
    marginLeft: 7,
  },
  chevrons: {
    flexDirection: 'row',
    gap: 24,
  },
  chevronBtn: {
    width: 24,
    height: 24,
  },
  /* 年月视图右上 X 关闭 (45:1949) */
  closeBtn: {
    width: 24,
    height: 24,
  },
  /* 年月视图标题行 (45:1953, y=31): handle 底 14 + 17 = 31 */
  titleRowYear: {
    marginTop: 17,
  },
  /* 标题下分割线 (45:1895 Line 359, y=65, #000@0.10) */
  dividerTitle: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.10)',
    marginHorizontal: 12,
    marginTop: 10,
  },
  /* 年份手风琴列表 (45:1899~45:1940): 年行 24 高, 各元素垂直间距 10 */
  yearList: {
    paddingHorizontal: 12,
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 24,
    marginTop: 10,
  },
  yearText: {
    fontSize: 16,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
  /* 展开年的月份网格 (45:1928: 4×3, 格 87×30, 行距 36, 总宽 348 左对齐) */
  monthGrid: {
    marginTop: 10,
  },
  monthRowInner: {
    flexDirection: 'row',
    height: 30,
  },
  monthRowGap: {
    marginBottom: 6,
  },
  monthCell: {
    width: 87,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthCellOn: {
    backgroundColor: Colors.primary,
    borderRadius: 8,
  },
  monthText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  monthTextOn: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  /* 年块间分割线 (45:1810/45:1929/45:1934, #000@0.10) */
  dividerYear: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.10)',
    marginTop: 10,
  },
  /* 星期表头 */
  weekRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginTop: 24,
  },
  weekday: {
    width: 50,
    textAlign: 'center',
    fontSize: FontSize.md,
    color: Colors.muted,
    lineHeight: 17,
  },
  /* 日期网格 */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 12,
    marginTop: 10,
  },
  cell: {
    width: 50,
    height: 36,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellOn: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.primary,
  },
  cellTextWrap: {
    position: 'relative',
    zIndex: 1,
  },
  cellText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.medium,
    color: Colors.text,
  },
  cellTextOut: {
    fontWeight: '400',
    color: Colors.muted,
  },
  cellTextSel: {
    color: Colors.white,
    fontWeight: FontWeight.bold,
  },
  /* 分割线 */
  divider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.10)',
    marginHorizontal: 12,
    marginTop: 24,
  },
  /* footer */
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 16,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clearText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.muted,
  },
  todayBtn: {
    flexDirection: 'row',
  },
  todayText: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.semibold,
    color: Colors.primary,
  },
});
