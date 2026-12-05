export function formatVND(amount: number | null | undefined): string {
  const val = Math.round(amount ?? 0);
  return `${val.toLocaleString('vi-VN')} ₫`;
}

export function formatShortVND(amount: number | null | undefined): string {
  const val = Math.round(amount ?? 0);
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const num = abs / 1_000_000_000;
    return `${sign}${num % 1 === 0 ? num.toFixed(0) : num.toFixed(2).replace(/\.?0+$/, '')} tỷ`;
  }
  if (abs >= 1_000_000) {
    const num = abs / 1_000_000;
    return `${sign}${num % 1 === 0 ? num.toFixed(0) : num.toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}K`;
  }
  return `${val.toLocaleString('vi-VN')} ₫`;
}

export function formatNumberInput(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '';
  const num = typeof value === 'number' ? value : Number(String(value).replace(/[^\d-]/g, ''));
  if (Number.isNaN(num)) return '';
  return num.toLocaleString('vi-VN');
}

export function parseNumberInput(raw: string): number {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return 0;
  return Number(cleaned);
}

export function formatDateVN(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Chưa cập nhật';
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length !== 3) return dateStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export interface MonthDay {
  day: number;
  dateISO: string;
  weekdayIndex: number; // 0 = Mon ... 6 = Sun
  weekdayLabel: string;
  isWeekend: boolean;
}

const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

export function getMonthDays(year: number, month: number): MonthDay[] {
  const total = getDaysInMonth(year, month);
  const days: MonthDay[] = [];
  for (let d = 1; d <= total; d++) {
    const dt = new Date(year, month - 1, d);
    const jsDay = dt.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const weekdayIndex = jsDay === 0 ? 6 : jsDay - 1;
    const dateISO = `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    days.push({
      day: d,
      dateISO,
      weekdayIndex,
      weekdayLabel: WEEKDAY_LABELS[weekdayIndex],
      isWeekend: weekdayIndex === 6,
    });
  }
  return days;
}

export interface MonthWeek {
  weekNumber: number;
  label: string;
  days: MonthDay[];
}

export function getWeeksInMonth(year: number, month: number): MonthWeek[] {
  const allDays = getMonthDays(year, month);
  const weeks: MonthWeek[] = [];
  let currentWeek: MonthDay[] = [];

  for (const day of allDays) {
    currentWeek.push(day);
    if (day.weekdayIndex === 6 || day.day === allDays.length) {
      const start = String(currentWeek[0].day).padStart(2, '0');
      const end = String(currentWeek[currentWeek.length - 1].day).padStart(2, '0');
      weeks.push({
        weekNumber: weeks.length + 1,
        label: `Tuần ${weeks.length + 1} (${start}–${end}/${String(month).padStart(2, '0')})`,
        days: currentWeek,
      });
      currentWeek = [];
    }
  }
  return weeks;
}
