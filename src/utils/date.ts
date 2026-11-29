/**
 * Pure local-calendar date utilities using YYYY-MM-DD strings.
 * Never converts through UTC so timezone shifts never move a transaction across days.
 */

export interface LocalDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

export interface PeriodRange {
  periodMonth: string; // YYYY-MM
  startDate: string; // YYYY-MM-DD inclusive
  endDate: string; // YYYY-MM-DD inclusive
}

const MONTH_SHORT_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const MONTH_FULL_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getTodayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function parseLocalDate(ymd: string): LocalDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!match) {
    throw new Error(`Invalid local date: ${ymd}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const maxDay = daysInMonth(year, month);
  if (month < 1 || month > 12 || day < 1 || day > maxDay) {
    throw new Error(`Out-of-range local date: ${ymd}`);
  }
  return { year, month, day };
}

export function isValidLocalDate(ymd: string): boolean {
  try {
    parseLocalDate(ymd);
    return true;
  } catch {
    return false;
  }
}

export function formatLocalDate(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`;
}

export function daysInMonth(year: number, month: number): number {
  // month is 1..12; day 0 of next month gives last day of `month`
  return new Date(year, month, 0).getDate();
}

export function clampDay(year: number, month: number, targetDay: number): number {
  const safeTarget = Math.max(1, Math.min(31, Math.trunc(targetDay)));
  return Math.min(safeTarget, daysInMonth(year, month));
}

export function addMonthsToYearMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const totalMonths = year * 12 + (month - 1) + delta;
  const newYear = Math.floor(totalMonths / 12);
  const newMonth = ((totalMonths % 12) + 12) % 12 + 1;
  return { year: newYear, month: newMonth };
}

export function addMonthsToPeriod(periodMonth: string, delta: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(periodMonth);
  if (!match) {
    throw new Error(`Invalid period month: ${periodMonth}`);
  }
  const { year, month } = addMonthsToYearMonth(Number(match[1]), Number(match[2]), delta);
  return `${year}-${pad2(month)}`;
}

export function addDaysLocal(ymd: string, days: number): string {
  const { year, month, day } = parseLocalDate(ymd);
  const d = new Date(year, month - 1, day + days);
  return formatLocalDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

export function diffDaysLocal(fromYmd: string, toYmd: string): number {
  const a = parseLocalDate(fromYmd);
  const b = parseLocalDate(toYmd);
  // Use UTC midnight solely on validated calendar parts so DST never causes 23-hour day drift
  const utcA = Date.UTC(a.year, a.month - 1, a.day);
  const utcB = Date.UTC(b.year, b.month - 1, b.day);
  return Math.round((utcB - utcA) / 86_400_000);
}

/**
 * Computes the [startDate, endDate] inclusive range for a budget/report period
 * labelled by the month in which it starts.
 * If month lacks monthStartDay, uses its last day.
 */
export function getPeriodRange(periodMonth: string, monthStartDay: number): PeriodRange {
  const match = /^(\d{4})-(\d{2})$/.exec(periodMonth);
  if (!match) {
    throw new Error(`Invalid period month: ${periodMonth}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const startDay = clampDay(year, month, monthStartDay);
  const startDate = formatLocalDate(year, month, startDay);

  const next = addMonthsToYearMonth(year, month, 1);
  const nextStartDay = clampDay(next.year, next.month, monthStartDay);
  const nextStartDate = formatLocalDate(next.year, next.month, nextStartDay);
  const endDate = addDaysLocal(nextStartDate, -1);

  return { periodMonth, startDate, endDate };
}

/**
 * Given a local YYYY-MM-DD date and monthStartDay, returns the YYYY-MM period it belongs to.
 */
export function getPeriodForDate(ymd: string, monthStartDay: number): string {
  const { year, month, day } = parseLocalDate(ymd);
  const startDayInMonth = clampDay(year, month, monthStartDay);
  if (day >= startDayInMonth) {
    return `${year}-${pad2(month)}`;
  }
  const prev = addMonthsToYearMonth(year, month, -1);
  return `${prev.year}-${pad2(prev.month)}`;
}

export function getDaysLeftInPeriod(todayYmd: string, range: PeriodRange): number {
  if (todayYmd < range.startDate || todayYmd > range.endDate) {
    return 0;
  }
  return diffDaysLocal(todayYmd, range.endDate) + 1;
}

export function formatPeriodLabel(periodMonth: string, monthStartDay: number): string {
  const match = /^(\d{4})-(\d{2})$/.exec(periodMonth);
  if (!match) return periodMonth;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (monthStartDay === 1) {
    return `${MONTH_FULL_NAMES[month - 1]} ${year}`;
  }
  const range = getPeriodRange(periodMonth, monthStartDay);
  return `${MONTH_SHORT_NAMES[month - 1]} ${year} (${formatShortDate(range.startDate)} – ${formatShortDate(range.endDate)})`;
}

export function formatMonthShort(periodMonth: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(periodMonth);
  if (!match) return periodMonth;
  const year = Number(match[1]);
  const month = Number(match[2]);
  return `${MONTH_SHORT_NAMES[month - 1]} '${String(year).slice(-2)}`;
}

export function formatShortDate(ymd: string): string {
  const { year, month, day } = parseLocalDate(ymd);
  return `${day} ${MONTH_SHORT_NAMES[month - 1]} ${year}`;
}

export function formatReadableDateGroup(ymd: string, todayYmd: string = getTodayLocal()): string {
  if (ymd === todayYmd) return 'Today';
  if (ymd === addDaysLocal(todayYmd, -1)) return 'Yesterday';
  const { year, month, day } = parseLocalDate(ymd);
  const d = new Date(year, month - 1, day);
  const weekday = WEEKDAY_SHORT[d.getDay()];
  return `${weekday}, ${day} ${MONTH_SHORT_NAMES[month - 1]} ${year}`;
}
