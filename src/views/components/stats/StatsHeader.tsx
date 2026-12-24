import React, { useState } from "react";
import { View, Text, Pressable } from "react-native";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react-native";
import {
  StatsFilterMode,
  StatsPeriod,
} from "../../../controllers/useStatsController";
import PeriodPickerModal from "./PeriodPickerModal";

interface StatsHeaderProps {
  period: StatsPeriod;
  periodLabel: string;
  availableYears: number[];
  currentYear: number;
  currentMonth: number;
  canGoPrevious: boolean;
  canGoNext: boolean;
  onSelectMode: (mode: StatsFilterMode) => void;
  onSelectPeriod: (year: number, month?: number) => void;
  onPreviousPeriod: () => void;
  onNextPeriod: () => void;
}

const MODE_TABS: { value: StatsFilterMode; label: string }[] = [
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
  { value: "all_time", label: "All Time" },
];

export default function StatsHeader({
  period,
  periodLabel,
  availableYears,
  currentYear,
  currentMonth,
  canGoPrevious,
  canGoNext,
  onSelectMode,
  onSelectPeriod,
  onPreviousPeriod,
  onNextPeriod,
}: StatsHeaderProps) {
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <View className="px-5 pt-4 pb-3">
      {/* Title row */}
      <View className="mb-4">
        <Text className="text-slate-400 text-xs font-semibold uppercase tracking-widest">
          {today}
        </Text>
        <Text className="text-slate-100 text-2xl font-bold mt-0.5">
          Analytics
        </Text>
      </View>

      {/* Mode segmented toggle: Month | Year | All Time */}
      <View className="flex-row bg-slate-800 p-1 rounded-xl border border-slate-700/50">
        {MODE_TABS.map((tab) => {
          const isActive = period.mode === tab.value;
          return (
            <Pressable
              key={tab.value}
              onPress={() => {
                if (tab.value === "all_time") setIsPickerOpen(false);
                onSelectMode(tab.value);
              }}
              className={`flex-1 py-2 rounded-lg items-center ${
                isActive
                  ? "bg-emerald-500/20 border border-emerald-500/40"
                  : "bg-transparent active:bg-slate-700/40"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isActive ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Period stepper bar (hidden in All Time mode) */}
      {period.mode !== "all_time" && (
        <View className="flex-row items-center justify-between bg-slate-800/70 border border-slate-700/50 rounded-xl px-1.5 py-1.5 mt-2.5">
          <Pressable
            onPress={onPreviousPeriod}
            disabled={!canGoPrevious}
            accessibilityRole="button"
            accessibilityLabel={
              period.mode === "month" ? "Previous month" : "Previous year"
            }
            className={`w-9 h-9 rounded-lg items-center justify-center ${
              canGoPrevious
                ? "bg-slate-800 active:bg-slate-700"
                : "opacity-30"
            }`}
          >
            <ChevronLeft size={18} color="#e2e8f0" />
          </Pressable>

          <Pressable
            onPress={() => setIsPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Select ${period.mode}, currently ${periodLabel}`}
            className="flex-1 flex-row items-center justify-center gap-1.5 py-2 mx-1.5 rounded-lg active:bg-slate-700/50"
          >
            <Calendar size={14} color="#34d399" />
            <Text className="text-slate-100 text-sm font-bold">
              {periodLabel}
            </Text>
            <ChevronDown size={14} color="#94a3b8" />
          </Pressable>

          <Pressable
            onPress={onNextPeriod}
            disabled={!canGoNext}
            accessibilityRole="button"
            accessibilityLabel={
              period.mode === "month" ? "Next month" : "Next year"
            }
            className={`w-9 h-9 rounded-lg items-center justify-center ${
              canGoNext ? "bg-slate-800 active:bg-slate-700" : "opacity-30"
            }`}
          >
            <ChevronRight size={18} color="#e2e8f0" />
          </Pressable>
        </View>
      )}

      <PeriodPickerModal
        visible={isPickerOpen && period.mode !== "all_time"}
        period={period}
        availableYears={availableYears}
        currentYear={currentYear}
        currentMonth={currentMonth}
        onSelectPeriod={onSelectPeriod}
        onClose={() => setIsPickerOpen(false)}
      />
    </View>
  );
}
