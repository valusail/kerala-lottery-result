import { Platform } from 'react-native';

/** 业务时区: 开奖日期/时间按 Asia/Kolkata 展示。 */
export const TIME_ZONE = 'Asia/Kolkata';

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function zonedParts(input: string | Date): { y: number; m: number; d: number; ms: number } {
  const date = typeof input === 'string' ? new Date(input) : input;
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts: Record<string, string> = {};
  for (const { type, value } of fmt.formatToParts(date)) parts[type] = value;
  const y = Number(parts.year);
  const m = Number(parts.month);
  const d = Number(parts.day);
  const h = Number(parts.hour) % 24;
  const mi = Number(parts.minute);
  const s = Number(parts.second);
  return { y, m, d, ms: Date.UTC(y, m - 1, d, h, mi, s) };
}

/** 当前日期在 Asia/Kolkata 的 `YYYY-MM-DD`。 */
export function todayInBusinessTz(): string {
  const { y, m, d } = zonedParts(new Date());
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** 当天在 Asia/Kolkata 的星期（1=周一…7=周日）。 */
export function todayWeekdayInBusinessTz(): number {
  const { y, m, d } = zonedParts(new Date());
  const js = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=周日…6=周六
  return js === 0 ? 7 : js;
}

/** 日期转 `DD/MM/YYYY`（按 Asia/Kolkata）。 */
export function formatDateDDMMYYYY(iso: string | Date, locale = 'en-IN'): string {
  const { y, m, d } = zonedParts(iso);
  return `${pad(d)}/${pad(m)}/${y}`;
}

/** 日期转 `YYYY/MM/DD`（按 Asia/Kolkata；设计 26:1454 票检页 26:1510 显示 2026/12/21）。 */
export function formatYearSlashMonthSlashDay(iso: string | Date): string {
  const { y, m, d } = zonedParts(iso);
  return `${y}/${pad(m)}/${pad(d)}`;
}

/** 日期转 `YYYY-MM-DD`（按 Asia/Kolkata，供接口 from/to）。 */
export function formatDateISO(iso: string | Date): string {
  const { y, m, d } = zonedParts(iso);
  return `${y}-${pad(m)}-${pad(d)}`;
}

/** 星期按当前界面的语言格式化。 */
export function formatWeekday(iso: string | Date, locale = 'en-IN'): string {
  const { y, m, d } = zonedParts(iso);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString(locale, { weekday: 'long', timeZone: 'UTC' });
}

/** 开奖时间 `HH:mm` → `3:00 PM`；完整 ISO 按 Asia/Kolkata 转 12 小时制。 */
export function formatDrawTime(time: string | null): string | null {
  if (!time) return null;
  if (/^\d{1,2}(:\d{2}){1,2}$/.test(time)) {
    const [hRaw, mRaw = '00'] = time.split(':');
    let h = Number(hRaw);
    const m = Number(mRaw);
    if (Number.isNaN(h)) return time;
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${pad(m)} ${suffix}`;
  }
  try {
    const { ms } = zonedParts(time);
    const t = new Date(ms);
    let h = t.getUTCHours();
    const m = t.getUTCMinutes();
    const s = t.getUTCSeconds();
    const suffix = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `${h}:${pad(m)}${s ? `:${pad(s)}` : ''} ${suffix}`;
  } catch {
    return time;
  }
}

/** `HH:mm:ss` 或 ISO 时间 → `15:12`。 */
export function formatClockTime(iso: string | null): string {
  if (!iso) return '';
  try {
    const { ms } = zonedParts(iso);
    const t = new Date(ms);
    return `${pad(t.getUTCHours())}:${pad(t.getUTCMinutes())}`;
  } catch {
    return '';
  }
}

/** 金额格式化: `10000000` → `₹1,00,00,000`（印度数字分组，Lakhs/Crores）。 */
export function formatINR(value: string | number | null): string {
  if (value === null || value === '' || value === undefined) return '';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

/** 金额简写: `10000000` → `₹1 Crore`（用于彩种卡片概览）。 */
export function formatINRCompact(value: string | number | null): string {
  if (value === null || value === '' || value === undefined) return '';
  const num = Number(value);
  if (Number.isNaN(num)) return String(value);
  if (num >= 1_00_00_000) {
    const crore = num / 1_00_00_000;
    return `₹${Number.isInteger(crore) ? crore : crore.toFixed(1)} Crore`;
  }
  if (num >= 1_00_000) {
    const lakh = num / 1_00_000;
    return `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} Lakh`;
  }
  return formatINR(value);
}

/** 号码标准化: 大写、去空格/逗号/换行，保留前导零与系列字母。 */
export function normalizeTicket(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .split(/[,\s\n]+/)
    .filter(Boolean)
    .map((s) => s.replace(/\s+/g, ''))
    .join(' ');
}

/** 单个号码是否满足最小输入（4 位数字）。 */
export function isValidTicketInput(value: string): boolean {
  const digits = value.replace(/[^0-9]/g, '');
  return digits.length >= 4;
}

/** 号码系列字母提取（`BJ 834015` → `BJ`，纯数字 → 空）。 */
export function ticketSeries(value: string): string {
  const m = value
    .trim()
    .toUpperCase()
    .match(/^[A-Z]+/);
  return m ? m[0] : '';
}

export function isWeb(): boolean {
  return Platform.OS === 'web';
}

/** 双列网格分行（原生 Yoga 不信任 flexWrap + flex:1 的换行）：每 2 个一组，末组不足 2 个留空位。 */
export function chunkPairs<T>(items: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push([items[i], items[i + 1]]);
  }
  return rows;
}
