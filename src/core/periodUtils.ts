import { MappedTransaction } from "../models/types";

export type PeriodFilterMode = "month" | "year" | "all_time";
export type HomeDateFilterPreference = "today" | PeriodFilterMode;

export interface PeriodSelection {
  mode: PeriodFilterMode;
  year: number;
  month: number; // 0–11, used when mode === "month"
}

export interface PeriodWindow {
  start: Date;
  end: Date;
}

export function normalizePeriodMode(raw: string | null | undefined): PeriodFilterMode {
  if (raw === "month" || raw === "year" || raw === "all_time") {
    return raw;
  }
  return "month";
}

export function normalizeHomeDateFilter(
  raw: string | null | undefined,
): HomeDateFilterPreference {
  if (raw === "today" || raw === "month" || raw === "year" || raw === "all_time") {
    return raw;
  }
  return "month";
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function getActiveDaysInMonth(
  transactions: MappedTransaction[],
  year: number,
  month: number,
): Set<number> {
  const days = new Set<number>();
  for (const tx of transactions) {
    const d = tx.date;
    if (!d || isNaN(d.getTime())) continue;
    if (d.getFullYear() === year && d.getMonth() === month) {
      days.add(d.getDate());
    }
  }
  return days;
}

export function getPeriodWindow(period: PeriodSelection): PeriodWindow | null {
  if (period.mode === "all_time") {
    return null;
  }
  if (period.mode === "month") {
    return {
      start: new Date(period.year, period.month, 1, 0, 0, 0, 0),
      end: new Date(period.year, period.month + 1, 0, 23, 59, 59, 999),
    };
  }
  return {
    start: new Date(period.year, 0, 1, 0, 0, 0, 0),
    end: new Date(period.year, 11, 31, 23, 59, 59, 999),
  };
}

export function formatPeriodLabel(period: PeriodSelection): string {
  if (period.mode === "all_time") {
    return "All Time";
  }
  if (period.mode === "month") {
    return new Date(period.year, period.month, 1).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }
  return String(period.year);
}

export function getAvailableYears(
  transactions: MappedTransaction[],
  now: Date = new Date(),
): number[] {
  const currentYear = now.getFullYear();
  let minYear = currentYear;
  for (const tx of transactions) {
    const txYear = tx.date.getFullYear();
    if (txYear < minYear) {
      minYear = txYear;
    }
  }
  const years: number[] = [];
  for (let y = currentYear; y >= minYear; y -= 1) {
    years.push(y);
  }
  return years;
}
