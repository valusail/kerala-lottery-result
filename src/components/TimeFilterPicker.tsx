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
 * 点标题 "December 2026 ▼" 在日视图与年月手风琴视图（设计稿 45:1708）间切换；
 * 月份/年份状态在组件内持久（如停在 2027年10月, 再次进来仍是 2027年10月）,
 * 进年月面板时展开当前查看月份所属的年份块。
 * - 标题右侧 X 关闭 24×24 #5E6662 w2
 * - 年份行 600/16 #075B49 + 上下折线（展开年=上折线, 收起=下折线, 描边 #075B49 w2）
 * - 展开年下方 4×3 月份网格: 格 87×30, 文案 Inter 500/14 #000; 选中月 r8 #075B49 底, 白字 700/14
 * - 年份行之间 1px 分割线 #000000@0.10
 * - 选月份后回日视图; X / 遮罩点击 关闭弹框
 *
 * 切月只走左右 chevron 按钮（按交互原型, 不做左右滑切月）: 按按钮换月时,
 * 网格从目标月方向平移 FLIP_OFFSET 并淡入 FLIP_MS（原生驱动管线）; 非按钮路径
 * （Today/年月选月/首次进入）直接就位, 不播动画。
 *
 * 选中态直接以宿主 value 为唯一来源（Clear 后 value=null 自动取消选中，无需重挂载/effect 同步）。
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Easing, View, Text, Pressable, StyleSheet } from 'react-native';
import Svg, { Line, Path, Polygon, Rect } from 'react-native-svg';
import { TinyColor } from '@ctrl/tinycolor';

import { Popup } from '@/src/components/Popup';
import { Colors, FontSize, FontWeight } from '@/src/theme';
import { useI18n } from '@/src/i18n';
import { todayInBusinessTz } from '@/src/utils/format';

interface TimeFilterPickerProps {
  visible: boolean;
  /** 当前选中日期（ISO `YYYY-MM-DD`, Asia/Kolkata）, 未选为 null。 */
  value: string | null;
  /** 可选下限（ISO）: 早于该日的日期不可选（置灰禁点），用于日期范围联动。 */
  minDate?: string | null;
  /** 可选上限（ISO）: 晚于该日的日期不可选（置灰禁点），用于日期范围联动。 */
  maxDate?: string | null;
  /** 点中越界置灰日（或越界的 Today）时回调，宿主自行处理提示（组件内不做 toast）。 */
  onDisable?: (iso: string) => void;
  /** 点选日期或 "Today" 时回调。 */
  onSelect: (iso: string) => void;
  /** 点 "Clear" 时回调（清除选中）。 */
  onClear: () => void;
  onClose: () => void;
}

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
/** 年月网格展开态高度 = 上间距 10 + (3 行×30 + 2 行距×6 = 102)（手风琴高度动画用）。 */
const MONTH_GRID_OPEN_H = 112;
/** 按钮切月: 网格平移入场距离（px）与时长（原生驱动, 真机丝滑）。 */
const FLIP_OFFSET = 32;
const FLIP_MS = 260;
/** 箭头禁用态浅灰: tinycolor 把 muted(#5E6662) 向白混 55%, 保持灰调不漂色。 */
const CHEVRON_DISABLED = new TinyColor(Colors.muted).mix(Colors.white, 55).toHexString();

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m: (m ?? 1) - 1, d: d ?? 1 };
}

/** 左右 chevron（45:1217/45:1214: 24×24 容器内 6×12 折线, 描边 #008365 w2；窗口边界禁用态用 tinycolor 浅灰 CHEVRON_DISABLED）。 */
function MonthChevron({ direction, disabled }: { direction: 'prev' | 'next'; disabled?: boolean }) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      {direction === 'prev' ? (
        <Path
          d="M14.5 6.5 9.5 12l5 5.5"
          stroke={disabled ? CHEVRON_DISABLED : Colors.accent}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      ) : (
        <Path
          d="M9.5 6.5 14.5 12l-5 5.5"
          stroke={disabled ? CHEVRON_DISABLED : Colors.accent}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Svg>
  );
}

/** 年份手风琴折线（45:1897 等: 24×24 内 12×6 折线, 描边 #075B49 w2）。渲染朝下, 展开时由父级 Animated 旋转 180°。 */
function YearChevron() {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d="M6 9.5l6 5 6-5"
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

export function TimeFilterPicker({
  visible,
  value,
  minDate,
  maxDate,
  onDisable,
  onSelect,
  onClear,
  onClose,
}: TimeFilterPickerProps) {
  const { language, t } = useI18n();
  // 年窗口 = 最近 3 年（按 Asia/Kolkata 当前年, 如 2026 → 2024–2026）; 视图始终约束在窗口内,
  // value 落在窗口外（如 2023）时初始视图回落当前年月
  const todayParts = useMemo(() => parseISO(todayInBusinessTz()), []);
  const years = useMemo(() => [todayParts.y - 2, todayParts.y - 1, todayParts.y], [todayParts]);
  const inWindow = (y: number) => y >= years[0] && y <= years[years.length - 1];
  const [month, setMonth] = useState(() => {
    const src = value ? parseISO(value) : todayParts;
    return inWindow(src.y) ? src.m : todayParts.m;
  });
  const [year, setYear] = useState(() => {
    const src = value ? parseISO(value) : todayParts;
    return inWindow(src.y) ? src.y : todayParts.y;
  });
  // 视图: day=单月日历, year=年月手风琴（点标题切换, 45:1708）
  const [view, setView] = useState<'day' | 'year'>('day');
  // 手风琴展开的年份（互斥，同时只展开一个；默认展开当前年）
  const [expanded, setExpanded] = useState<number | null>(year);

  const todayIso = useMemo(() => todayInBusinessTz(), []);
  // 选中态直接读宿主 value（Clear → null 即取消选中，无需内部 state 同步）
  const isSel = (iso: string) => iso === value;

  // min/max 越界判断（ISO 字符串按字典序即可比较）: 越界日置灰禁选, 点击回调宿主 onDisable 提示
  const isOutOfBound = (iso: string) => (minDate ? iso < minDate : false) || (maxDate ? iso > maxDate : false);

  const selectDate = (iso: string) => {
    if (isOutOfBound(iso)) {
      onDisable?.(iso);
      return;
    }
    onSelect(iso);
  };

  // 每次进入面板（visible 变 true）默认展开当前选中年的年份块（手风琴互斥）。
  // 渲染期推导（React 官方"state 随 props 调整"模式）: visible 变化即同步, 不用 effect 避免级联渲染
  /** 进年月面板时展开的年份块: 当前查看年在最近 3 年窗口内展开它, 否则回落最后一块（当前年）。 */
  const expandYearOf = () => (inWindow(year) ? year : years[years.length - 1]);

  const [lastVisible, setLastVisible] = useState(visible);
  if (visible !== lastVisible) {
    setLastVisible(visible);
    if (visible) setExpanded(expandYearOf());
  }

  const monthRef = useRef(month);
  monthRef.current = month;
  const yearRef = useRef(year);
  yearRef.current = year;

  // 窗口边界: 年列表为最近 3 年（如 2024–2026），首块 1 月禁左、末块 12 月禁右
  const canGoPrev = !(year === years[0] && month === 0);
  const canGoNext = !(year === years[years.length - 1] && month === 11);

  /** 按 ±1 翻月（越界换年）。读 ref 故 useCallback 稳定；越出 3 年窗口则不动。 */
  const changeMonth = useCallback(
    (dir: 1 | -1) => {
      const m = monthRef.current;
      const y = yearRef.current;
      const nextM = m + dir;
      if (dir === -1 && y === years[0] && m === 0) return; // 窗口最早月，左箭头禁用
      if (dir === 1 && y === years[years.length - 1] && m === 11) return; // 窗口最晚月，右箭头禁用
      if (nextM < 0) {
        setMonth(11);
        setYear(y - 1);
      } else if (nextM > 11) {
        setMonth(0);
        setYear(y + 1);
      } else setMonth(nextM);
    },
    [monthRef, yearRef, years, setMonth, setYear],
  );

  // 按钮切月入场动画: 网格从目标月方向平移 ±FLIP_OFFSET 并淡入（原生驱动）
  const flipX = useRef(new Animated.Value(0)).current;
  const flipOpacity = useRef(new Animated.Value(1)).current;
  /** 切月动画进行中标记: 期间忽略新按压, 避免动画中途改向。 */
  const flipLockRef = useRef(false);

  /** chevron 按按钮切月: 先换数据, 再让新网格从「上一月→左入 / 下一月→右入」方向平移淡入。 */
  const flipMonth = (dir: 1 | -1) => {
    if (flipLockRef.current) return;
    flipLockRef.current = true;
    changeMonth(dir);
    flipX.setValue(dir * FLIP_OFFSET);
    flipOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(flipX, {
        toValue: 0,
        duration: FLIP_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(flipOpacity, {
        toValue: 1,
        duration: FLIP_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      flipLockRef.current = false;
    });
  };

  /** 按 (年,月) 生成 35 格日期（Mon 起始, 含前后月占位）。 */
  const buildCells = useCallback((y: number, m: number) => {
    const first = new Date(Date.UTC(y, m, 1));
    const lead = (first.getUTCDay() + 6) % 7; // Mon 起始
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const prevDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells: { iso: string; text: number; out: boolean }[] = [];
    for (let i = 0; i < lead; i += 1)
      cells.push({ iso: toISO(y, m - 1, prevDays - lead + 1 + i), text: prevDays - lead + 1 + i, out: true });
    for (let d = 1; d <= daysInMonth; d += 1) cells.push({ iso: toISO(y, m, d), text: d, out: false });
    let next = 1;
    while (cells.length % 7 !== 0 || cells.length < 35) {
      cells.push({ iso: toISO(y, m + 1, next), text: next, out: true });
      next += 1;
    }
    return cells;
  }, []);

  // 当月网格（切月时整月重建, 由 flipX/flipOpacity 做平移淡入入场）
  const cells = useMemo(() => buildCells(year, month), [buildCells, year, month]);

  // i18n（release 口径）: 月名/星期按当前语言用 Intl 本地化, 缺省回落英文常量
  const monthNames = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        new Intl.DateTimeFormat(language, { month: 'long' }).format(new Date(Date.UTC(2024, index, 1))),
      ),
    [language],
  );
  const monthNamesShort = useMemo(
    () =>
      Array.from({ length: 12 }, (_, index) =>
        new Intl.DateTimeFormat(language, { month: 'short' }).format(new Date(Date.UTC(2024, index, 1))),
      ),
    [language],
  );
  const weekdays = useMemo(() => {
    const monday = new Date(Date.UTC(2024, 0, 1));
    return Array.from({ length: 7 }, (_, index) =>
      new Intl.DateTimeFormat(language, { weekday: 'short' }).format(new Date(monday.getTime() + index * 86400000)),
    );
  }, [language]);

  const monthLabel = `${monthNames[month] ?? MONTHS[month]} ${year}`;

  /** 点标题 "December 2026 ▼"：日视图 → 年月手风琴（45:1708）；再点回日视图。
   *  不重置 month/year（保留上次停的月份，如 2027年10月）；进年月面板时展开「当前查看年」块,
   *  若查看年不在最近 3 年列表内则回落到当前年块。 */
  const toggleView = () => {
    if (view === 'year') setView('day');
    else {
      setExpanded(expandYearOf());
      setView('year');
    }
  };

  /** 年行点击：展开/收起该年的月份网格（手风琴互斥，同时只展开一个；再点当前展开年则收起）。 */
  const toggleYear = (y: number) => {
    setExpanded((prev) => (prev === y ? null : y));
  };

  /** 选月份：设月 + 选中年（如 2027 块的 Oct → 2027年10月），回日视图（非按钮路径, 直接就位不播切月动画）。 */
  const pickMonth = (y: number, m: number) => {
    setYear(y);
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
      renderHandle
      dragToDismiss
    >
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('common.close')}
              style={styles.closeBtn}
              onPress={onClose}
            >
              <CloseIcon />
            </Pressable>
          </View>

          {/* 标题下分割线 (45:1895 Line 359, y=65, #000@0.10) */}
          <View style={styles.dividerTitle} />

          {/* 年 + 月份手风琴 (45:1899~45:1940)：每块 = 年行(+展开月网格, 本地直切无动画)+年块间分割线 */}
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
                    {/* 折线: 收起态朝下 ▼, 展开态旋转 180° 朝上 ▲(本地直切, 无动画) */}
                    <View style={[styles.yearChevronBox, isOpen && styles.yearChevronOpen]}>
                      <YearChevron />
                    </View>
                  </Pressable>
                  {isOpen ? (
                    /* 展开态内容 = 上间距 10 + 网格 102, 固定高 MONTH_GRID_OPEN_H, 收起时整块移除（本地直切, 无动画） */
                    <View style={[styles.monthGrid, { height: MONTH_GRID_OPEN_H }]}>
                      <View style={styles.monthGridInner}>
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
                                  onPress={() => pickMonth(y, i)}
                                >
                                  <Text style={[styles.monthText, on && styles.monthTextOn]}>
                                    {monthNamesShort[i] ?? MONTHS_SHORT[i]}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>
                        ))}
                      </View>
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
                accessibilityLabel={t('date.previousMonth')}
                accessibilityState={{ disabled: !canGoPrev }}
                style={styles.chevronBtn}
                disabled={!canGoPrev}
                onPress={() => flipMonth(-1)}
              >
                <MonthChevron direction="prev" disabled={!canGoPrev} />
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('date.nextMonth')}
                accessibilityState={{ disabled: !canGoNext }}
                style={styles.chevronBtn}
                disabled={!canGoNext}
                onPress={() => flipMonth(1)}
              >
                <MonthChevron direction="next" disabled={!canGoNext} />
              </Pressable>
            </View>
          </View>

          {/* 星期表头 + 日期网格: 切月只走 chevron 按钮; 换月后整月网格平移淡入入场
              （flipX/flipOpacity 原生驱动, 非按钮路径直接就位不播动画） */}
          <Animated.View style={{ opacity: flipOpacity, transform: [{ translateX: flipX }] }}>
            <View style={styles.weekRow}>
              {weekdays.map((w) => (
                <Text key={w} style={styles.weekday}>
                  {w}
                </Text>
              ))}
            </View>
            <View style={styles.grid}>
              {cells.map((cell) => {
                const on = isSel(cell.iso);
                const disabled = isOutOfBound(cell.iso);
                return (
                  <Pressable
                    key={cell.iso + (cell.out ? '-out' : '')}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on, disabled }}
                    style={styles.cell}
                    onPress={() => selectDate(cell.iso)}
                  >
                    {on ? <View style={styles.cellOn} /> : null}
                    <View style={styles.cellTextWrap}>
                      <Text
                        style={[
                          styles.cellText,
                          cell.out ? styles.cellTextOut : null,
                          disabled ? styles.cellTextDisabled : null,
                          on ? styles.cellTextSel : null,
                        ]}
                      >
                        {cell.text}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </Animated.View>

          {/* 分割线 (45:1321, y=313, #000000@0.10) */}
          <View style={styles.divider} />
        </>
      )}

      {/* footer: Clear + Today (45:1333, y=329); 年月视图按 45:1708 无 footer */}
      {view === 'day' ? (
        <View style={styles.footer}>
          {/* Clear 同时清选并关弹框（用户口径：点 Clear 即收起） */}
          <Pressable
            accessibilityRole="button"
            style={styles.clearBtn}
            onPress={() => {
              onClear();
              onClose();
            }}
          >
            <TrashIcon />
            <Text style={styles.clearText}>{t('common.clear')}</Text>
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
            <Text style={styles.todayText}>{t('common.today')}</Text>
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
  /* 抓手条 54×4 r2 #C5C4C5 (45:1209) 由 Popup renderHandle 内置, 支持下拖关闭 */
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
    paddingBottom: 20,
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
  /* 年份行折线容器: 24×24 居中, 展开态旋转 180°（朝上 ▲）, 本地直切无动画 */
  yearChevronBox: {
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  yearChevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  /* 展开年的月份网格 (45:1928: 4×3, 格 87×30, 行距 36, 总宽 348 左对齐)。
     上间距 10 放内层 monthGridInner; 固定高 MONTH_GRID_OPEN_H, 收起时整块移除（本地直切, 无动画） */
  monthGrid: {
    overflow: 'hidden',
  },
  monthGridInner: {
    marginTop: 10,
  },
  monthRowInner: {
    flexDirection: 'row',
    height: 30,
  },
  monthRowGap: {
    marginBottom: 6,
  },
  /* 月份格: 每行 4 列平分（写死 87 在窄机型上溢出）; 选中 r8 为设计固定元素保留 */
  monthCell: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: '25%',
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
  /* 星期表头: 7 列平分容器实际宽度（写死 50 在窄于 375 的机型上第 7 列会换行;
     flexBasis 14.28% + grow 1 + shrink 0: 每行恰好 7 个并等宽撑满） */
  weekday: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: '14.28%',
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
  /* 日期格: 每行 7 列平分（与星期表头等宽对齐）; 选中圆 30×30 为设计固定元素保留 */
  cell: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: '14.28%',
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
  /* min/max 越界日: 置灰禁选（点击仅 toast, 不联动） */
  cellTextDisabled: {
    color: Colors.hint,
    opacity: 0.45,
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
    marginBottom: 16,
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
