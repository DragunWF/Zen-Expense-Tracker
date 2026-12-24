import React, { useMemo } from "react";
import { View, ScrollView } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useExpense } from "../../controllers/useExpenseController";
import DashboardHeader from "../components/home/DashboardHeader";
import BalanceCard from "../components/home/BalanceCard";
import SummaryCard from "../components/ui/SummaryCard";
import RecentActivityList from "../components/home/RecentActivityList";

export default function HomeScreen() {
  const {
    filteredTransactions: transactions,
    totalIncome,
    totalExpenses,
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
  } = useExpense();

  // Compute net profit
  const netProfit = useMemo(
    () => totalIncome - totalExpenses,
    [totalIncome, totalExpenses],
  );

  return (
    <SafeAreaView className="flex-1 bg-slate-900">
      <StatusBar style="light" />

      {/* Main scroll area */}
      <View className="flex-1">
        <ScrollView
          className="flex-1 px-5"
          contentContainerClassName="pb-28 pt-4"
          showsVerticalScrollIndicator={false}
        >
          {/* ── Header ── */}
          <DashboardHeader
            period={period}
            periodLabel={periodLabel}
            availableYears={availableYears}
            currentYear={currentYear}
            currentMonth={currentMonth}
            currentDay={currentDay}
            isCurrentMonth={isCurrentMonth}
            canGoPrevious={canGoPrevious}
            canGoNext={canGoNext}
            onSelectMode={setPeriodMode}
            onSelectPeriod={setPeriod}
            onPreviousPeriod={goToPreviousPeriod}
            onNextPeriod={goToNextPeriod}
            selectedDay={selectedDay}
            daysInSelectedMonth={daysInSelectedMonth}
            activeDaysInMonth={activeDaysInMonth}
            onSelectDay={selectDay}
            onSelectToday={selectToday}
          />

          {/* ── Top Section: Dashboard ── */}
          <View className="mb-6">
            {/* Net Profit Card */}
            <BalanceCard
              netProfit={netProfit}
              isProfitHidden={isProfitHidden}
              onToggleVisibility={toggleProfitVisibility}
            />

            {/* Summary Cards */}
            <View className="flex-row justify-between">
              <SummaryCard
                title="Total Income"
                amount={totalIncome}
                isHidden={isIncomeHidden}
                onToggleVisibility={toggleIncomeVisibility}
                type="income"
              />
              <SummaryCard
                title="Total Expenses"
                amount={totalExpenses}
                isHidden={isExpensesHidden}
                onToggleVisibility={toggleExpensesVisibility}
                type="expense"
              />
            </View>
          </View>

          {/* ── Middle Section: Recent Activity ── */}
          <RecentActivityList transactions={transactions} />
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
