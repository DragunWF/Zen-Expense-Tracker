import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  createContext,
  useContext,
} from "react";
import { ExpenseRepository } from "../models/ExpenseRepository";
import { Category, MappedTransaction } from "../models/types";
import {
  PeriodFilterMode,
  getActiveDaysInMonth,
  getDaysInMonth,
  normalizeHomeDateFilter,
} from "../core/periodUtils";
import { usePeriodFilter } from "./usePeriodFilter";

export type DateFilterType = PeriodFilterMode;

export function useExpenseController() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [transactions, setTransactions] = useState<MappedTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // States for hiding balance cards
  const [isProfitHidden, setIsProfitHidden] = useState<boolean>(false);
  const [isIncomeHidden, setIsIncomeHidden] = useState<boolean>(false);
  const [isExpensesHidden, setIsExpensesHidden] = useState<boolean>(false);

  // Selected day of month (1–31) when Home is in Month mode; null = full month ("All")
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const hasHydratedPreferencesRef = useRef<boolean>(false);

  // Independent period filter for Home
  const {
    period,
    periodLabel,
    periodWindow,
    availableYears,
    currentYear,
    currentMonth,
    canGoPrevious,
    canGoNext,
    setPeriodMode: setRawPeriodMode,
    setPeriod: setRawPeriod,
    goToPreviousPeriod: goToRawPreviousPeriod,
    goToNextPeriod: goToRawNextPeriod,
  } = usePeriodFilter(transactions, { initialMode: "month" });

  const currentDay = new Date().getDate();
  const isCurrentMonth =
    period.year === currentYear && period.month === currentMonth;

  const daysInSelectedMonth = useMemo<number>(
    () => getDaysInMonth(period.year, period.month),
    [period.year, period.month],
  );

  const activeDaysInMonth = useMemo<Set<number>>(
    () => getActiveDaysInMonth(transactions, period.year, period.month),
    [transactions, period.year, period.month],
  );

  const toggleProfitVisibility = useCallback(() => {
    setIsProfitHidden((prev) => {
      const next = !prev;
      ExpenseRepository.setHomePreference("isProfitHidden", String(next)).catch(console.error);
      return next;
    });
  }, []);

  const toggleIncomeVisibility = useCallback(() => {
    setIsIncomeHidden((prev) => {
      const next = !prev;
      ExpenseRepository.setHomePreference("isIncomeHidden", String(next)).catch(console.error);
      return next;
    });
  }, []);

  const toggleExpensesVisibility = useCallback(() => {
    setIsExpensesHidden((prev) => {
      const next = !prev;
      ExpenseRepository.setHomePreference("isExpensesHidden", String(next)).catch(console.error);
      return next;
    });
  }, []);

  const setPeriodMode = useCallback(
    (mode: PeriodFilterMode) => {
      setRawPeriodMode(mode);
      setSelectedDay(null);
      ExpenseRepository.setHomePreference("activeDateFilter", mode).catch(
        console.error,
      );
    },
    [setRawPeriodMode],
  );

  const setPeriod = useCallback(
    (year: number, month?: number) => {
      setRawPeriod(year, month);
      setSelectedDay(null);
      if (period.mode === "month") {
        ExpenseRepository.setHomePreference("activeDateFilter", "month").catch(
          console.error,
        );
      }
    },
    [setRawPeriod, period.mode],
  );

  const goToPreviousPeriod = useCallback(() => {
    if (!canGoPrevious) return;
    goToRawPreviousPeriod();
    setSelectedDay(null);
    if (period.mode === "month") {
      ExpenseRepository.setHomePreference("activeDateFilter", "month").catch(
        console.error,
      );
    }
  }, [canGoPrevious, goToRawPreviousPeriod, period.mode]);

  const goToNextPeriod = useCallback(() => {
    if (!canGoNext) return;
    goToRawNextPeriod();
    setSelectedDay(null);
    if (period.mode === "month") {
      ExpenseRepository.setHomePreference("activeDateFilter", "month").catch(
        console.error,
      );
    }
  }, [canGoNext, goToRawNextPeriod, period.mode]);

  const selectDay = useCallback(
    (day: number | null) => {
      if (day === null) {
        setSelectedDay(null);
        ExpenseRepository.setHomePreference("activeDateFilter", "month").catch(
          console.error,
        );
        return;
      }

      const today = new Date();
      const viewingCurrentMonth =
        period.year === today.getFullYear() &&
        period.month === today.getMonth();
      const maxDay = viewingCurrentMonth
        ? today.getDate()
        : getDaysInMonth(period.year, period.month);
      const clampedDay = Math.min(Math.max(day, 1), maxDay);

      setSelectedDay(clampedDay);

      const prefValue =
        viewingCurrentMonth && clampedDay === today.getDate()
          ? "today"
          : "month";
      ExpenseRepository.setHomePreference("activeDateFilter", prefValue).catch(
        console.error,
      );
    },
    [period.year, period.month],
  );

  const selectToday = useCallback(() => {
    const today = new Date();
    setRawPeriodMode("month");
    setRawPeriod(today.getFullYear(), today.getMonth());
    setSelectedDay(today.getDate());
    ExpenseRepository.setHomePreference("activeDateFilter", "today").catch(
      console.error,
    );
  }, [setRawPeriodMode, setRawPeriod]);

  // Load all categories and transactions, mapping database items to presentation items
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cats, txs, prefs] = await Promise.all([
        ExpenseRepository.getCategories(),
        ExpenseRepository.getTransactions(),
        ExpenseRepository.getHomePreferences(),
      ]);

      setCategories(cats);

      if (!hasHydratedPreferencesRef.current) {
        hasHydratedPreferencesRef.current = true;
        const normalizedPref = normalizeHomeDateFilter(prefs.activeDateFilter);
        if (normalizedPref === "today") {
          const today = new Date();
          setRawPeriodMode("month");
          setRawPeriod(today.getFullYear(), today.getMonth());
          setSelectedDay(today.getDate());
        } else {
          setRawPeriodMode(normalizedPref);
          setSelectedDay(null);
        }
      }
      setIsProfitHidden(prefs.isProfitHidden);
      setIsIncomeHidden(prefs.isIncomeHidden);
      setIsExpensesHidden(prefs.isExpensesHidden);

      // Map raw Transaction objects (integer IDs, expense/income types)
      // to UI-ready MappedTransaction objects (string IDs, spent/income types, categories, emojis)
      const mapped: MappedTransaction[] = txs.map((t) => {
        const cat = cats.find((c) => c.id === t.categoryId);

        // SQLite CURRENT_TIMESTAMP format is: YYYY-MM-DD HH:MM:SS
        // Hermes/JSC require standard ISO 8601 format: YYYY-MM-DDTHH:MM:SSZ
        // So we replace the space with 'T' and append 'Z' to treat it as UTC.
        let txDate: Date;
        if (
          t.createdAt &&
          t.createdAt.includes(" ") &&
          !t.createdAt.includes("T")
        ) {
          txDate = new Date(t.createdAt.replace(" ", "T") + "Z");
        } else {
          txDate = new Date(t.createdAt);
        }

        return {
          id: String(t.id),
          emoji: cat ? cat.icon : "📌",
          category: cat ? cat.name : "Unknown",
          categoryId: t.categoryId,
          type: t.type === "expense" ? "spent" : "income",
          amount: t.amount,
          date: txDate,
          notes: t.notes,
        };
      });

      setTransactions(mapped);
    } catch (err: any) {
      setError(err.message || "Failed to load expense tracker data.");
    } finally {
      setLoading(false);
    }
  }, [setRawPeriodMode, setRawPeriod]);

  // Filter categories by type (spent/income) formatted for the UI
  const spentCategories = useMemo(() => {
    return categories.filter((c) => c.type === "expense");
  }, [categories]);

  const incomeCategories = useMemo(() => {
    return categories.filter((c) => c.type === "income");
  }, [categories]);

  // Filtered transactions selector (bounded by selected Home period + optional day)
  const filteredTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const txDate = tx.date;
      if (!txDate || isNaN(txDate.getTime())) {
        return false;
      }
      if (!periodWindow) {
        return true;
      }
      if (txDate < periodWindow.start || txDate > periodWindow.end) {
        return false;
      }
      if (period.mode === "month" && selectedDay !== null) {
        return txDate.getDate() === selectedDay;
      }
      return true;
    });
  }, [transactions, periodWindow, period.mode, selectedDay]);

  // Compute income and expenses summary aggregates
  const totalIncome = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === "income")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  const totalExpenses = useMemo(() => {
    return filteredTransactions
      .filter((t) => t.type === "spent")
      .reduce((sum, t) => sum + t.amount, 0);
  }, [filteredTransactions]);

  // Log a new transaction, mapping UI transaction types to schema categories
  const logTransaction = useCallback(
    async (amount: number, type: "spent" | "income", categoryId: number, notes: string | null = null) => {
      const dbType = type === "spent" ? "expense" : "income";
      try {
        await ExpenseRepository.insertTransaction({
          amount,
          type: dbType,
          notes,
          categoryId,
        });
        await loadData();
      } catch (err: any) {
        setError(err.message || "Failed to log transaction.");
      }
    },
    [loadData],
  );

  // Edit an existing transaction
  const editTransaction = useCallback(
    async (id: string, amount: number, categoryId: number, date: Date, notes: string | null = null) => {
      try {
        const isoString = date.toISOString();
        const createdAt = isoString.replace("T", " ").slice(0, 19);
        await ExpenseRepository.updateTransaction(Number(id), {
          amount,
          categoryId,
          createdAt,
          notes,
        });
        await loadData();
      } catch (err: any) {
        setError(err.message || "Failed to edit transaction.");
      }
    },
    [loadData],
  );

  // Add a new custom category
  const addCategory = useCallback(
    async (name: string, icon: string, type: "spent" | "income") => {
      const dbType = type === "spent" ? "expense" : "income";
      try {
        await ExpenseRepository.insertCategory({
          name,
          icon, // Use the dynamically passed icon
          type: dbType,
        });
        await loadData();
      } catch (err: any) {
        setError(err.message || "Failed to add category.");
      }
    },
    [loadData],
  );

  // Update an existing category
  const updateCategory = useCallback(
    async (id: number, name: string, icon: string) => {
      try {
        await ExpenseRepository.updateCategory(id, name, icon);
        await loadData();
      } catch (err: any) {
        setError(err.message || "Failed to update category.");
      }
    },
    [loadData],
  );

  // Delete an existing category
  const deleteCategory = useCallback(
    async (categoryId: number) => {
      try {
        await ExpenseRepository.deleteCategory(categoryId);
        await loadData();
      } catch (err: any) {
        setError(err.message || "Failed to delete category.");
      }
    },
    [loadData],
  );

  // Initial load on mount
  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    categories,
    spentCategories,
    incomeCategories,
    transactions,
    totalIncome,
    totalExpenses,
    loading,
    error,
    logTransaction,
    editTransaction,
    addCategory,
    updateCategory,
    deleteCategory,
    refreshData: loadData,
    isProfitHidden,
    isIncomeHidden,
    isExpensesHidden,
    toggleProfitVisibility,
    toggleIncomeVisibility,
    toggleExpensesVisibility,
    period,
    periodLabel,
    availableYears,
    currentYear,
    currentMonth,
    currentDay,
    isCurrentMonth,
    canGoPrevious,
    canGoNext,
    setPeriodMode,
    setPeriod,
    goToPreviousPeriod,
    goToNextPeriod,
    selectedDay,
    daysInSelectedMonth,
    activeDaysInMonth,
    selectDay,
    selectToday,
    filteredTransactions,
  };
}
export type ExpenseController = ReturnType<typeof useExpenseController>;

export const ExpenseContext = createContext<ExpenseController | null>(null);

export const useExpense = () => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error("useExpense must be used within an ExpenseProvider");
  }
  return context;
};
