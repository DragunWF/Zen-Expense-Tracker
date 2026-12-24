import { useCallback, useMemo, useRef, useState } from "react";
import { MappedTransaction } from "../models/types";
import {
  PeriodFilterMode,
  PeriodSelection,
  PeriodWindow,
  formatPeriodLabel,
  getAvailableYears,
  getPeriodWindow,
} from "../core/periodUtils";

export interface UsePeriodFilterOptions {
  initialMode?: PeriodFilterMode;
  onPeriodChange?: (next: PeriodSelection) => void;
}

export interface PeriodFilterController {
  period: PeriodSelection;
  periodLabel: string;
  periodWindow: PeriodWindow | null;
  availableYears: number[];
  currentYear: number;
  currentMonth: number;
  minYear: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  setPeriodMode: (mode: PeriodFilterMode) => void;
  setPeriod: (year: number, month?: number) => void;
  goToPreviousPeriod: () => void;
  goToNextPeriod: () => void;
}

export function usePeriodFilter(
  transactions: MappedTransaction[],
  options: UsePeriodFilterOptions = {},
): PeriodFilterController {
  const { initialMode = "month", onPeriodChange } = options;

  const onPeriodChangeRef = useRef(onPeriodChange);
  onPeriodChangeRef.current = onPeriodChange;

  const [period, setPeriodState] = useState<PeriodSelection>(() => {
    const now = new Date();
    return {
      mode: initialMode,
      year: now.getFullYear(),
      month: now.getMonth(),
    };
  });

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

  const periodWindow = useMemo<PeriodWindow | null>(
    () => getPeriodWindow(period),
    [period],
  );

  const setPeriodMode = useCallback((mode: PeriodFilterMode) => {
    const today = new Date();
    const maxYear = today.getFullYear();
    const maxMonth = today.getMonth();

    setPeriodState((prev) => {
      const clampedMonth =
        mode === "month" && prev.year === maxYear && prev.month > maxMonth
          ? maxMonth
          : prev.month;
      const next: PeriodSelection = { ...prev, mode, month: clampedMonth };
      onPeriodChangeRef.current?.(next);
      return next;
    });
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
        const next: PeriodSelection = {
          ...prev,
          year: clampedYear,
          month: clampedMonth,
        };
        onPeriodChangeRef.current?.(next);
        return next;
      });
    },
    [minYear],
  );

  const goToPreviousPeriod = useCallback(() => {
    if (!canGoPrevious) return;
    setPeriodState((prev) => {
      if (prev.mode === "all_time") return prev;
      let next: PeriodSelection;
      if (prev.mode === "year") {
        next = { ...prev, year: Math.max(prev.year - 1, minYear) };
      } else if (prev.month === 0) {
        if (prev.year <= minYear) return prev;
        next = { ...prev, year: prev.year - 1, month: 11 };
      } else {
        next = { ...prev, month: prev.month - 1 };
      }
      onPeriodChangeRef.current?.(next);
      return next;
    });
  }, [canGoPrevious, minYear]);

  const goToNextPeriod = useCallback(() => {
    if (!canGoNext) return;
    const today = new Date();
    const maxYear = today.getFullYear();
    const maxMonth = today.getMonth();

    setPeriodState((prev) => {
      if (prev.mode === "all_time") return prev;
      let next: PeriodSelection;
      if (prev.mode === "year") {
        next = { ...prev, year: Math.min(prev.year + 1, maxYear) };
      } else {
        const nextYear = prev.month === 11 ? prev.year + 1 : prev.year;
        const nextMonth = prev.month === 11 ? 0 : prev.month + 1;
        if (
          nextYear > maxYear ||
          (nextYear === maxYear && nextMonth > maxMonth)
        ) {
          return prev;
        }
        next = { ...prev, year: nextYear, month: nextMonth };
      }
      onPeriodChangeRef.current?.(next);
      return next;
    });
  }, [canGoNext]);

  return {
    period,
    periodLabel,
    periodWindow,
    availableYears,
    currentYear,
    currentMonth,
    minYear,
    canGoPrevious,
    canGoNext,
    setPeriodMode,
    setPeriod,
    goToPreviousPeriod,
    goToNextPeriod,
  };
}
