import { useCallback, useMemo, useState } from "react";
import { useExpense } from "./useExpenseController";
import { MappedTransaction } from "../models/types";

// ── Types ─────────────────────────────────────────────────────────────────────

export type StatsFilterMode = "month" | "year" | "all_time";

export interface StatsPeriod {
  mode: StatsFilterMode;
  year: number;
  month: number; // 0–11, used when mode === "month"
}

export type DonutCategoryLimit = 3 | 5 | "all";
export type DonutTransactionType = "spent" | "income";

export interface HeatmapDay {
  date: Date;
  dateKey: string; // "YYYY-MM-DD"
  count: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4; // 0=empty, 4=highest activity
}

export interface DonutSubCategory {
  category: string;
  emoji: string;
  amount: number;
  percentage: number;
}

export interface DonutFilterCategoryOption {
  category: string;
  emoji: string;
  amount: number;
}

export interface DonutSegment {
  category: string;
  emoji: string;
  amount: number;
  percentage: number;
  // Angular bounds in degrees [0, 360) clockwise from 12 o'clock
  startAngle: number;
  endAngle: number;
  // Precomputed SVG annular sector paths
  arcPath: string;
  selectedArcPath: string;
  hitArcPath: string;
  isFullCircle: boolean;
  color: string;
  isOthers?: boolean;
  subCategories?: DonutSubCategory[];
}

export interface TrendPoint {
  label: string; // "Week 1", "Jan", etc.
  income: number;
  expenses: number;
  // Normalized SVG coords (0–1 space; caller scales to chart dims)
  xNorm: number;
  yIncomeNorm: number;
  yExpensesNorm: number;
}

// ── Segment color palettes ────────────────────────────────────────────────────
// Emerald excluded from expense palette (reserved for income)
const SEGMENT_COLORS = [
  "#f43f5e", // rose-500
  "#a855f7", // purple-500
  "#f59e0b", // amber-500
  "#3b82f6", // blue-500
  "#ec4899", // pink-500
  "#14b8a6", // teal-500
  "#f97316", // orange-500
  "#6366f1", // indigo-500
];

const INCOME_SEGMENT_COLORS = [
  "#10b981", // emerald-500
  "#14b8a6", // teal-500
  "#06b6d4", // cyan-500
  "#3b82f6", // blue-500
  "#84cc16", // lime-500
  "#a855f7", // purple-500
  "#f59e0b", // amber-500
  "#6366f1", // indigo-500
];

const OTHERS_SEGMENT_COLOR = "#64748b"; // slate-500
const OTHERS_EMOJI = "📦";

// ── Donut geometry ─────────────────────────────────────────────────────────────

export const DONUT_SIZE = 148;
export const DONUT_CENTER = DONUT_SIZE / 2;
export const DONUT_RADIUS = 54;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;
const DONUT_INNER_RADIUS = 44;
const DONUT_OUTER_RADIUS = 64;
const DONUT_SELECTED_INNER_RADIUS = 41;
const DONUT_SELECTED_OUTER_RADIUS = 67;
const DONUT_HIT_INNER_RADIUS = 36;
const DONUT_HIT_OUTER_RADIUS = 72;

function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleInDegrees: number,
): { x: number; y: number } {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians),
  };
}

function buildAnnularSectorPath(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const sweep = endAngle - startAngle;
  if (sweep <= 0) return "";
  // Clamp near-360° arcs so SVG arc endpoints remain distinct
  const clampedEnd = sweep >= 359.999 ? startAngle + 359.99 : endAngle;
  const largeArcFlag = clampedEnd - startAngle > 180 ? 1 : 0;

  const outerStart = polarToCartesian(cx, cy, outerRadius, startAngle);
  const outerEnd = polarToCartesian(cx, cy, outerRadius, clampedEnd);
  const innerEnd = polarToCartesian(cx, cy, innerRadius, clampedEnd);
  const innerStart = polarToCartesian(cx, cy, innerRadius, startAngle);

  return [
    `M ${outerStart.x.toFixed(3)} ${outerStart.y.toFixed(3)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${outerEnd.x.toFixed(3)} ${outerEnd.y.toFixed(3)}`,
    `L ${innerEnd.x.toFixed(3)} ${innerEnd.y.toFixed(3)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${innerStart.x.toFixed(3)} ${innerStart.y.toFixed(3)}`,
    "Z",
  ].join(" ");
}

export function findDonutSegmentIndexAtPoint(
  segments: DonutSegment[],
  x: number,
  y: number,
  center: number = DONUT_CENTER,
  innerRadius: number = DONUT_HIT_INNER_RADIUS,
  outerRadius: number = DONUT_HIT_OUTER_RADIUS,
): number {
  if (segments.length === 0) return -1;

  const dx = x - center;
  const dy = y - center;
  const distance = Math.hypot(dx, dy);
  if (distance < innerRadius || distance > outerRadius) return -1;

  const angleFromRight = (Math.atan2(dy, dx) * 180) / Math.PI;
  const angleClockwiseFromTop = (angleFromRight + 90 + 360) % 360;

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const isLast = i === segments.length - 1;
    if (
      angleClockwiseFromTop >= seg.startAngle &&
      (isLast
        ? angleClockwiseFromTop <= seg.endAngle
        : angleClockwiseFromTop < seg.endAngle)
    ) {
      return i;
    }
  }
  return -1;
}

// ── Date helpers ──────────────────────────────────────────────────────────────

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function endOfDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    23,
    59,
    59,
    999,
  );
}

export function getPeriodWindow(period: StatsPeriod): {
  start: Date;
  end: Date;
} | null {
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

export function formatPeriodLabel(period: StatsPeriod): string {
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

export function buildHeatmapDays(
  transactions: MappedTransaction[],
  period: StatsPeriod,
  now: Date = new Date(),
): HeatmapDay[] {
  const today = startOfDay(now);
  let start: Date;
  let end: Date;

  if (period.mode === "all_time") {
    if (transactions.length === 0) return [];
    let earliest = startOfDay(transactions[0].date);
    let latest = startOfDay(transactions[0].date);
    for (const tx of transactions) {
      const d = startOfDay(tx.date);
      if (d < earliest) earliest = d;
      if (d > latest) latest = d;
    }
    start = earliest;
    end = latest > today ? latest : today;
  } else if (period.mode === "month") {
    start = new Date(period.year, period.month, 1);
    end = new Date(period.year, period.month + 1, 0);
  } else {
    start = new Date(period.year, 0, 1);
    end =
      period.year === now.getFullYear()
        ? today
        : new Date(period.year, 11, 31);
  }

  const endBound = endOfDay(end);

  // Build lookup map of dateKey → { count, total } within the selected period
  const map: Record<string, { count: number; total: number }> = {};
  for (const tx of transactions) {
    if (tx.date < start || tx.date > endBound) continue;
    const key = toDateKey(tx.date);
    if (!map[key]) map[key] = { count: 0, total: 0 };
    map[key].count += 1;
    if (tx.type === "spent") map[key].total += tx.amount;
  }

  // Determine max count for level scaling
  const counts = Object.values(map).map((v) => v.count);
  const maxCount = counts.length > 0 ? Math.max(...counts) : 1;

  const days: HeatmapDay[] = [];
  const cursor = new Date(start);
  while (cursor <= end) {
    const key = toDateKey(cursor);
    const data = map[key] ?? { count: 0, total: 0 };
    const ratio = maxCount > 0 ? data.count / maxCount : 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (ratio > 0) {
      level = ratio <= 0.25 ? 1 : ratio <= 0.5 ? 2 : ratio <= 0.75 ? 3 : 4;
    }

    days.push({
      date: new Date(cursor),
      dateKey: key,
      count: data.count,
      total: data.total,
      level,
    });
    cursor.setDate(cursor.getDate() + 1);
  }

  return days;
}

export function buildTrendPoints(
  transactions: MappedTransaction[],
  period: StatsPeriod,
  now: Date = new Date(),
): TrendPoint[] {
  type Interval = { label: string; start: Date; end: Date };
  const intervals: Interval[] = [];

  if (period.mode === "all_time") {
    if (transactions.length === 0) return [];

    let minTxYear = transactions[0].date.getFullYear();
    let maxTxYear = minTxYear;
    for (const tx of transactions) {
      const y = tx.date.getFullYear();
      if (y < minTxYear) minTxYear = y;
      if (y > maxTxYear) maxTxYear = y;
    }

    const currentYear = now.getFullYear();
    if (minTxYear < maxTxYear) {
      // Multi-year history: aggregate by year from earliest year through current/max year
      const endYear = Math.max(currentYear, maxTxYear);
      for (let y = minTxYear; y <= endYear; y += 1) {
        intervals.push({
          label: String(y),
          start: new Date(y, 0, 1, 0, 0, 0, 0),
          end: new Date(y, 11, 31, 23, 59, 59, 999),
        });
      }
    } else {
      // Single-year history: fall back to monthly intervals for a meaningful trend line
      const singleYear = minTxYear;
      const lastMonth =
        singleYear === currentYear ? now.getMonth() : 11;
      for (let m = 0; m <= lastMonth; m += 1) {
        const start = new Date(singleYear, m, 1, 0, 0, 0, 0);
        const end = new Date(singleYear, m + 1, 0, 23, 59, 59, 999);
        const label = start.toLocaleString("en-US", { month: "short" });
        intervals.push({ label, start, end });
      }
    }
  } else if (period.mode === "month") {
    const daysInMonth = new Date(period.year, period.month + 1, 0).getDate();
    let weekNum = 1;
    for (let dayStart = 1; dayStart <= daysInMonth; dayStart += 7) {
      const dayEnd = Math.min(dayStart + 6, daysInMonth);
      intervals.push({
        label: `Wk ${weekNum}`,
        start: new Date(period.year, period.month, dayStart, 0, 0, 0, 0),
        end: new Date(period.year, period.month, dayEnd, 23, 59, 59, 999),
      });
      weekNum += 1;
    }
  } else {
    const lastMonth =
      period.year === now.getFullYear() ? now.getMonth() : 11;
    for (let m = 0; m <= lastMonth; m += 1) {
      const start = new Date(period.year, m, 1, 0, 0, 0, 0);
      const end = new Date(period.year, m + 1, 0, 23, 59, 59, 999);
      const label = start.toLocaleString("en-US", { month: "short" });
      intervals.push({ label, start, end });
    }
  }

  // Aggregate per interval
  const raw = intervals.map(({ label, start, end }) => {
    const txs = transactions.filter(
      (tx) => tx.date >= start && tx.date <= end,
    );
    const income = txs
      .filter((t) => t.type === "income")
      .reduce((s, t) => s + t.amount, 0);
    const expenses = txs
      .filter((t) => t.type === "spent")
      .reduce((s, t) => s + t.amount, 0);
    return { label, income, expenses };
  });

  // Normalize Y values to 0–1 space for SVG
  const maxVal = Math.max(...raw.flatMap((r) => [r.income, r.expenses]), 1);
  return raw.map((r, i) => ({
    label: r.label,
    income: r.income,
    expenses: r.expenses,
    xNorm: raw.length > 1 ? i / (raw.length - 1) : 0.5,
    yIncomeNorm: r.income / maxVal,
    yExpensesNorm: r.expenses / maxVal,
  }));
}

// ── Donut aggregation helpers ─────────────────────────────────────────────────

export function groupTransactionsByCategory(
  txs: MappedTransaction[],
): DonutFilterCategoryOption[] {
  const grouped: Record<string, { amount: number; emoji: string }> = {};
  for (const tx of txs) {
    if (!grouped[tx.category]) {
      grouped[tx.category] = { amount: 0, emoji: tx.emoji };
    }
    grouped[tx.category].amount += tx.amount;
  }

  return Object.entries(grouped)
    .sort((a, b) => b[1].amount - a[1].amount)
    .map(([category, { amount, emoji }]) => ({
      category,
      emoji,
      amount,
    }));
}

export function buildDonutSegments(
  txs: MappedTransaction[],
  donutLimit: DonutCategoryLimit,
  donutType: DonutTransactionType,
): DonutSegment[] {
  const sorted = groupTransactionsByCategory(txs);
  const total = sorted.reduce((sum, item) => sum + item.amount, 0);
  if (total === 0) return [];

  // Roll remaining categories into "Others" only when 2+ categories remain beyond the limit
  const shouldGroupOthers =
    donutLimit !== "all" &&
    sorted.length > donutLimit &&
    sorted.length - donutLimit >= 2;

  type RawSlice = {
    category: string;
    emoji: string;
    amount: number;
    isOthers?: boolean;
    subCategories?: DonutSubCategory[];
  };

  const slices: RawSlice[] = [];
  if (shouldGroupOthers) {
    const topEntries = sorted.slice(0, donutLimit);
    const otherEntries = sorted.slice(donutLimit);

    for (const item of topEntries) {
      slices.push(item);
    }

    const othersAmount = otherEntries.reduce(
      (sum, item) => sum + item.amount,
      0,
    );
    const subCategories: DonutSubCategory[] = otherEntries.map((item) => ({
      category: item.category,
      emoji: item.emoji,
      amount: item.amount,
      percentage: (item.amount / total) * 100,
    }));

    slices.push({
      category: "Others",
      emoji: OTHERS_EMOJI,
      amount: othersAmount,
      isOthers: true,
      subCategories,
    });
  } else {
    slices.push(...sorted);
  }

  const palette =
    donutType === "income" ? INCOME_SEGMENT_COLORS : SEGMENT_COLORS;

  // Build bounded SVG annular-sector paths and angular ranges starting at 12 o'clock (0°)
  let cumulativeAngle = 0;
  return slices.map((slice, i) => {
    const percentage = (slice.amount / total) * 100;
    const sweep = (percentage / 100) * 360;
    const startAngle = cumulativeAngle;
    const isLast = i === slices.length - 1;
    const endAngle = isLast ? 360 : cumulativeAngle + sweep;
    cumulativeAngle = endAngle;

    const isFullCircle = slices.length === 1 || endAngle - startAngle >= 359.999;

    return {
      category: slice.category,
      emoji: slice.emoji,
      amount: slice.amount,
      percentage,
      startAngle,
      endAngle,
      arcPath: isFullCircle
        ? ""
        : buildAnnularSectorPath(
            DONUT_CENTER,
            DONUT_CENTER,
            DONUT_INNER_RADIUS,
            DONUT_OUTER_RADIUS,
            startAngle,
            endAngle,
          ),
      selectedArcPath: isFullCircle
        ? ""
        : buildAnnularSectorPath(
            DONUT_CENTER,
            DONUT_CENTER,
            DONUT_SELECTED_INNER_RADIUS,
            DONUT_SELECTED_OUTER_RADIUS,
            startAngle,
            endAngle,
          ),
      hitArcPath: isFullCircle
        ? ""
        : buildAnnularSectorPath(
            DONUT_CENTER,
            DONUT_CENTER,
            DONUT_HIT_INNER_RADIUS,
            DONUT_HIT_OUTER_RADIUS,
            startAngle,
            endAngle,
          ),
      isFullCircle,
      color: slice.isOthers
        ? OTHERS_SEGMENT_COLOR
        : palette[i % palette.length],
      isOthers: slice.isOthers,
      subCategories: slice.subCategories,
    };
  });
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useStatsController() {
  const { transactions } = useExpense();

  const [period, setPeriodState] = useState<StatsPeriod>(() => {
    const now = new Date();
    return {
      mode: "month",
      year: now.getFullYear(),
      month: now.getMonth(),
    };
  });
  const [donutLimit, setDonutLimitState] = useState<DonutCategoryLimit>(5);
  const [donutType, setDonutTypeState] =
    useState<DonutTransactionType>("spent");
  const [excludedCategories, setExcludedCategories] = useState<string[]>([]);
  const [selectedDonutIndex, setSelectedDonutIndex] = useState<number>(0);
  const [selectedTrendIndex, setSelectedTrendIndex] = useState<number | null>(
    null,
  );

  // ── Available years & navigation bounds ────────────────────────────────────
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  const availableYears = useMemo<number[]>(
    () => getAvailableYears(transactions),
    [transactions],
  );

  const minYear = availableYears[availableYears.length - 1] ?? currentYear;

  const canGoPrevious = useMemo<boolean>(() => {
    if (period.mode === "all_time") return false;
    if (period.mode === "year") {
      return period.year > minYear;
    }
    return period.year > minYear || period.month > 0;
  }, [period, minYear]);

  const canGoNext = useMemo<boolean>(() => {
    if (period.mode === "all_time") return false;
    if (period.mode === "year") {
      return period.year < currentYear;
    }
    return (
      period.year < currentYear ||
      (period.year === currentYear && period.month < currentMonth)
    );
  }, [period, currentYear, currentMonth]);

  const periodLabel = useMemo<string>(
    () => formatPeriodLabel(period),
    [period],
  );

  const heatmapSubtitle = useMemo<string>(() => {
    if (period.mode === "all_time") {
      return availableYears.length > 1
        ? `${minYear} – ${currentYear}`
        : "All Time";
    }
    return periodLabel;
  }, [period.mode, availableYears.length, minYear, currentYear, periodLabel]);

  // ── Bounded period window (null in all_time mode) ──────────────────────────
  const periodWindow = useMemo(() => getPeriodWindow(period), [period]);

  // ── Transactions within the selected period ────────────────────────────────
  const windowTransactions = useMemo<MappedTransaction[]>(() => {
    if (!periodWindow) return transactions;
    return transactions.filter(
      (tx) => tx.date >= periodWindow.start && tx.date <= periodWindow.end,
    );
  }, [transactions, periodWindow]);

  // ── Heatmap: dynamically reflects the selected month or year ───────────────
  const heatmapDays = useMemo<HeatmapDay[]>(
    () => buildHeatmapDays(windowTransactions, period),
    [windowTransactions, period],
  );

  // ── Donut source transactions & category options (before exclusions) ───────
  const windowTypeTransactions = useMemo<MappedTransaction[]>(
    () => windowTransactions.filter((tx) => tx.type === donutType),
    [windowTransactions, donutType],
  );

  const donutUnfilteredTotal = useMemo<number>(
    () => windowTypeTransactions.reduce((s, tx) => s + tx.amount, 0),
    [windowTypeTransactions],
  );

  const availableDonutCategories = useMemo<DonutFilterCategoryOption[]>(
    () => groupTransactionsByCategory(windowTypeTransactions),
    [windowTypeTransactions],
  );

  const activeExcludedCategories = useMemo<string[]>(() => {
    const availableSet = new Set(
      availableDonutCategories.map((c) => c.category),
    );
    return excludedCategories.filter((c) => availableSet.has(c));
  }, [availableDonutCategories, excludedCategories]);

  // ── Donut filtered total & segments (Top-N grouping + "Others") ────────────
  const filteredDonutTransactions = useMemo<MappedTransaction[]>(() => {
    if (activeExcludedCategories.length === 0) return windowTypeTransactions;
    const excludedSet = new Set(activeExcludedCategories);
    return windowTypeTransactions.filter((tx) => !excludedSet.has(tx.category));
  }, [windowTypeTransactions, activeExcludedCategories]);

  const donutFilteredTotal = useMemo<number>(
    () => filteredDonutTransactions.reduce((s, tx) => s + tx.amount, 0),
    [filteredDonutTransactions],
  );

  const donutSegments = useMemo<DonutSegment[]>(
    () => buildDonutSegments(filteredDonutTransactions, donutLimit, donutType),
    [filteredDonutTransactions, donutLimit, donutType],
  );

  // ── Period navigation & filter handlers ────────────────────────────────────
  const setPeriodMode = useCallback((mode: StatsFilterMode) => {
    const today = new Date();
    const maxYear = today.getFullYear();
    const maxMonth = today.getMonth();

    setPeriodState((prev) => {
      const clampedMonth =
        mode === "month" && prev.year === maxYear && prev.month > maxMonth
          ? maxMonth
          : prev.month;
      return { ...prev, mode, month: clampedMonth };
    });
    setSelectedDonutIndex(0);
    setSelectedTrendIndex(null);
  }, []);

  const setPeriod = useCallback(
    (year: number, month?: number) => {
      const today = new Date();
      const maxYear = today.getFullYear();
      const maxMonth = today.getMonth();

      setPeriodState((prev) => {
        const clampedYear = Math.min(Math.max(year, minYear), maxYear);
        const maxAllowedMonth = clampedYear === maxYear ? maxMonth : 11;
        const targetMonth = month ?? prev.month;
        const clampedMonth = Math.min(Math.max(targetMonth, 0), maxAllowedMonth);
        return { ...prev, year: clampedYear, month: clampedMonth };
      });
      setSelectedDonutIndex(0);
      setSelectedTrendIndex(null);
    },
    [minYear],
  );

  const goToPreviousPeriod = useCallback(() => {
    if (!canGoPrevious) return;
    setPeriodState((prev) => {
      if (prev.mode === "all_time") return prev;
      if (prev.mode === "year") {
        return { ...prev, year: Math.max(prev.year - 1, minYear) };
      }
      if (prev.month === 0) {
        if (prev.year <= minYear) return prev;
        return { ...prev, year: prev.year - 1, month: 11 };
      }
      return { ...prev, month: prev.month - 1 };
    });
    setSelectedDonutIndex(0);
    setSelectedTrendIndex(null);
  }, [canGoPrevious, minYear]);

  const goToNextPeriod = useCallback(() => {
    if (!canGoNext) return;
    const today = new Date();
    const maxYear = today.getFullYear();
    const maxMonth = today.getMonth();

    setPeriodState((prev) => {
      if (prev.mode === "all_time") return prev;
      if (prev.mode === "year") {
        return { ...prev, year: Math.min(prev.year + 1, maxYear) };
      }
      const nextYear = prev.month === 11 ? prev.year + 1 : prev.year;
      const nextMonth = prev.month === 11 ? 0 : prev.month + 1;
      if (
        nextYear > maxYear ||
        (nextYear === maxYear && nextMonth > maxMonth)
      ) {
        return prev;
      }
      return { ...prev, year: nextYear, month: nextMonth };
    });
    setSelectedDonutIndex(0);
    setSelectedTrendIndex(null);
  }, [canGoNext]);

  const setDonutLimit = useCallback((nextLimit: DonutCategoryLimit) => {
    setDonutLimitState(nextLimit);
    setSelectedDonutIndex(0);
  }, []);

  const setDonutType = useCallback((nextType: DonutTransactionType) => {
    setDonutTypeState(nextType);
    setExcludedCategories([]);
    setSelectedDonutIndex(0);
  }, []);

  const toggleExcludeCategory = useCallback((category: string) => {
    setExcludedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((c) => c !== category)
        : [...prev, category],
    );
    setSelectedDonutIndex(0);
  }, []);

  const clearExcludedCategories = useCallback(() => {
    setExcludedCategories([]);
    setSelectedDonutIndex(0);
  }, []);

  const resetDonutFilters = useCallback(() => {
    setDonutLimitState(5);
    setExcludedCategories([]);
    setSelectedDonutIndex(0);
  }, []);

  // Clamp selection so index never points out-of-bounds after filter/data changes
  const safeSelectedDonutIndex = useMemo<number>(() => {
    if (donutSegments.length === 0) return -1;
    if (selectedDonutIndex === -1) return -1;
    if (selectedDonutIndex < 0 || selectedDonutIndex >= donutSegments.length)
      return 0;
    return selectedDonutIndex;
  }, [donutSegments.length, selectedDonutIndex]);

  const handleSelectDonutSegment = useCallback(
    (index: number) => {
      if (index < 0 || index >= donutSegments.length) return;
      setSelectedDonutIndex((prev) => {
        const currentSafe =
          prev === -1
            ? -1
            : prev < 0 || prev >= donutSegments.length
              ? 0
              : prev;
        return currentSafe === index ? -1 : index;
      });
    },
    [donutSegments.length],
  );

  // ── Cash flow trend intervals ──────────────────────────────────────────────
  const trendPoints = useMemo<TrendPoint[]>(
    () => buildTrendPoints(windowTransactions, period),
    [windowTransactions, period],
  );

  // ── Summary totals for selected window ────────────────────────────────────
  const windowTotalIncome = useMemo(
    () =>
      windowTransactions
        .filter((t) => t.type === "income")
        .reduce((s, t) => s + t.amount, 0),
    [windowTransactions],
  );

  const windowTotalExpenses = useMemo(
    () =>
      windowTransactions
        .filter((t) => t.type === "spent")
        .reduce((s, t) => s + t.amount, 0),
    [windowTransactions],
  );

  const windowNet = windowTotalIncome - windowTotalExpenses;

  // ── Derived donut center text ──────────────────────────────────────────────
  const selectedSegment =
    safeSelectedDonutIndex >= 0
      ? (donutSegments[safeSelectedDonutIndex] ?? null)
      : null;

  // ── Expose ────────────────────────────────────────────────────────────────
  return {
    period,
    periodLabel,
    availableYears,
    currentYear,
    currentMonth,
    setPeriodMode,
    setPeriod,
    goToPreviousPeriod,
    goToNextPeriod,
    canGoPrevious,
    canGoNext,
    heatmapDays,
    heatmapSubtitle,
    donutSegments,
    selectedDonutIndex: safeSelectedDonutIndex,
    setSelectedDonutIndex: handleSelectDonutSegment,
    selectedSegment,
    donutLimit,
    setDonutLimit,
    donutType,
    setDonutType,
    availableDonutCategories,
    excludedCategories: activeExcludedCategories,
    toggleExcludeCategory,
    clearExcludedCategories,
    resetDonutFilters,
    donutFilteredTotal,
    donutUnfilteredTotal,
    donutHasTransactionsForType: donutUnfilteredTotal > 0,
    trendPoints,
    selectedTrendIndex,
    setSelectedTrendIndex,
    windowTotalIncome,
    windowTotalExpenses,
    windowNet,
    // constants reused in charts
    DONUT_RADIUS,
    DONUT_CIRCUMFERENCE,
  };
}
