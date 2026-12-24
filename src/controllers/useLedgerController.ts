import {
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { ExpenseRepository } from "../models/ExpenseRepository";
import { MappedTransaction } from "../models/types";
import { PeriodFilterMode } from "../core/periodUtils";
import { useExpense } from "./useExpenseController";
import { usePeriodFilter } from "./usePeriodFilter";

// ── Filter & List Types ───────────────────────────────────────────────────────

export type LedgerDateFilter = PeriodFilterMode;

export type LedgerTypeFilter = "all" | "spent" | "income";

export interface LedgerDateHeaderItem {
  type: "header";
  key: string;
  label: string;
  totalIncome: number;
  totalExpenses: number;
}

export interface LedgerTransactionRowItem {
  type: "row";
  transaction: MappedTransaction;
}

export type LedgerListItem = LedgerDateHeaderItem | LedgerTransactionRowItem;

const PAGE_SIZE = 15;

// ── Date & Grouping Helpers ───────────────────────────────────────────────────

function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDateLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today.getTime() - 86400000);
  const txDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (txDay.getTime() === today.getTime()) return "TODAY";
  if (txDay.getTime() === yesterday.getTime()) return "YESTERDAY";
  return date
    .toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    })
    .toUpperCase();
}

export function buildDailyTotalsMap(
  transactions: MappedTransaction[],
): Record<string, { totalIncome: number; totalExpenses: number }> {
  const totals: Record<string, { totalIncome: number; totalExpenses: number }> =
    {};

  for (const tx of transactions) {
    const key = toDateKey(tx.date);
    if (!totals[key]) {
      totals[key] = { totalIncome: 0, totalExpenses: 0 };
    }
    if (tx.type === "income") {
      totals[key].totalIncome += tx.amount;
    } else {
      totals[key].totalExpenses += tx.amount;
    }
  }

  return totals;
}

export function buildLedgerListItems(
  visibleTransactions: MappedTransaction[],
  dailyTotalsByDate: Record<
    string,
    { totalIncome: number; totalExpenses: number }
  >,
): LedgerListItem[] {
  const items: LedgerListItem[] = [];
  let lastDateKey = "";

  for (const tx of visibleTransactions) {
    const dateKey = toDateKey(tx.date);
    if (dateKey !== lastDateKey) {
      const dayTotals = dailyTotalsByDate[dateKey] ?? {
        totalIncome: 0,
        totalExpenses: 0,
      };
      items.push({
        type: "header",
        key: `header-${dateKey}-${items.length}`,
        label: getDateLabel(tx.date),
        totalIncome: dayTotals.totalIncome,
        totalExpenses: dayTotals.totalExpenses,
      });
      lastDateKey = dateKey;
    }
    items.push({ type: "row", transaction: tx });
  }

  return items;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useLedgerController() {
  // Consume unified data from ExpenseContext
  const {
    categories: allCategories,
    transactions: allTransactions,
    loading,
    error,
    refreshData,
    editTransaction,
  } = useExpense();

  // ── Filter states ────────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<LedgerTypeFilter>("all");
  const [activeCategoryIds, setActiveCategoryIds] = useState<Set<number>>(new Set());

  // ── Pagination ───────────────────────────────────────────────────────────────
  const [pageLimit, setPageLimit] = useState<number>(PAGE_SIZE);

  // Independent period filter for Ledger
  const {
    period,
    periodLabel,
    periodWindow,
    availableYears,
    currentYear,
    currentMonth,
    canGoPrevious,
    canGoNext,
    setPeriodMode,
    setPeriod,
    goToPreviousPeriod,
    goToNextPeriod,
  } = usePeriodFilter(allTransactions, { initialMode: "month" });

  // Reset page limit whenever filters or selected period change
  useEffect(() => {
    setPageLimit(PAGE_SIZE);
  }, [searchQuery, period, typeFilter, activeCategoryIds]);

  // ── Derived: filtered full list ───────────────────────────────────────────────
  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return allTransactions.filter((tx) => {
      // 1. Date range (bounded by selected period; null = all_time)
      if (periodWindow) {
        if (tx.date < periodWindow.start || tx.date > periodWindow.end) {
          return false;
        }
      }

      // 2. Type filter
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;

      // 3. Category filter (empty set = show all)
      if (activeCategoryIds.size > 0) {
        const matchingCat = allCategories.find(
          (c) => c.name === tx.category && c.icon === tx.emoji,
        );
        if (!matchingCat || !activeCategoryIds.has(matchingCat.id)) return false;
      }

      // 4. Search (category name)
      if (query) {
        const matchesCategory = tx.category.toLowerCase().includes(query);
        if (!matchesCategory) return false;
      }

      return true;
    });
  }, [allTransactions, allCategories, searchQuery, periodWindow, typeFilter, activeCategoryIds]);

  // ── Totals for stats card ─────────────────────────────────────────────────────
  const totalIncome = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions],
  );

  const totalExpenses = useMemo(
    () =>
      filteredTransactions
        .filter((t) => t.type === "spent")
        .reduce((sum, t) => sum + t.amount, 0),
    [filteredTransactions],
  );

  // ── Paginated slice ───────────────────────────────────────────────────────────
  const visibleTransactions = useMemo(
    () => filteredTransactions.slice(0, pageLimit),
    [filteredTransactions, pageLimit],
  );

  // Compute daily totals from the full filtered set so pagination boundaries
  // never produce partial daily totals on visible headers.
  const dailyTotalsByDate = useMemo(
    () => buildDailyTotalsMap(filteredTransactions),
    [filteredTransactions],
  );

  const ledgerListItems = useMemo<LedgerListItem[]>(
    () => buildLedgerListItems(visibleTransactions, dailyTotalsByDate),
    [visibleTransactions, dailyTotalsByDate],
  );

  const totalCount = filteredTransactions.length;
  const visibleCount = visibleTransactions.length;
  const hasMore = visibleCount < totalCount;

  const loadMore = useCallback(() => {
    setPageLimit((prev) => prev + PAGE_SIZE);
  }, []);

  // ── Category filter helpers ───────────────────────────────────────────────────
  const toggleCategoryFilter = useCallback((categoryId: number) => {
    setActiveCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }
      return next;
    });
  }, []);

  const clearCategoryFilters = useCallback(() => {
    setActiveCategoryIds(new Set());
  }, []);

  // ── Transaction deletion ──────────────────────────────────────────────────────
  const deleteTransaction = useCallback(
    async (transactionId: string) => {
      try {
        await ExpenseRepository.deleteTransaction(Number(transactionId));
        await refreshData();
      } catch (err: unknown) {
        // Log locally
      }
    },
    [refreshData],
  );

  // ── Expose ────────────────────────────────────────────────────────────────────
  return {
    // Data
    allCategories,
    visibleTransactions,
    ledgerListItems,
    loading,
    error,

    // Filters
    searchQuery,
    setSearchQuery,
    period,
    periodLabel,
    availableYears,
    currentYear,
    currentMonth,
    canGoPrevious,
    canGoNext,
    setPeriodMode,
    setPeriod,
    goToPreviousPeriod,
    goToNextPeriod,
    typeFilter,
    setTypeFilter,
    activeCategoryIds,
    toggleCategoryFilter,
    clearCategoryFilters,

    // Pagination
    visibleCount,
    totalCount,
    hasMore,
    loadMore,

    // Summaries
    totalIncome,
    totalExpenses,

    // Actions
    deleteTransaction,
    editTransaction,
    refreshData,
  };
}
