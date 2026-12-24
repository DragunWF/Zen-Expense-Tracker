import React, { useMemo, useState } from "react";
import { View, Text, Pressable } from "react-native";
import { CalendarDays, ChevronDown, X } from "lucide-react-native";
import { PeriodFilterMode } from "../../../core/periodUtils";
import PeriodFilterBar, {
  PeriodFilterBarProps,
} from "../ui/PeriodFilterBar";
import DayPickerModal from "./DayPickerModal";

interface DashboardHeaderProps extends PeriodFilterBarProps {
  selectedDay: number | null;
  daysInSelectedMonth: number;
  activeDaysInMonth: Set<number>;
  currentDay: number;
  isCurrentMonth: boolean;
  onSelectDay: (day: number | null) => void;
  onSelectToday: () => void;
}

export default function DashboardHeader({
  selectedDay,
  daysInSelectedMonth,
  activeDaysInMonth,
  currentDay,
  isCurrentMonth,
  onSelectDay,
  onSelectToday,
  onSelectMode,
  ...periodProps
}: DashboardHeaderProps) {
  const [isDayPickerOpen, setIsDayPickerOpen] = useState(false);

  const currentDateString = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  const isViewingToday = isCurrentMonth && selectedDay === currentDay;
  const isDayFiltered = selectedDay !== null;

  const dayTriggerLabel = useMemo<string>(() => {
    if (selectedDay === null) return "All Days";
    const date = new Date(
      periodProps.period.year,
      periodProps.period.month,
      selectedDay,
    );
    const shortMonth = date.toLocaleDateString("en-US", { month: "short" });
    if (isViewingToday) {
      return `Today · ${shortMonth} ${selectedDay}`;
    }
    return `${shortMonth} ${selectedDay}, ${periodProps.period.year}`;
  }, [
    selectedDay,
    periodProps.period.year,
    periodProps.period.month,
    isViewingToday,
  ]);

  const handleSelectMode = (mode: PeriodFilterMode) => {
    if (mode !== "month") {
      setIsDayPickerOpen(false);
    }
    onSelectMode(mode);
  };

  return (
    <View className="mb-5">
      <View className="mb-4">
        <Text className="text-slate-400 text-xs font-semibold uppercase tracking-widest">
          {currentDateString}
        </Text>
        <Text className="text-slate-100 text-2xl font-bold mt-0.5">
          Dashboard
        </Text>
      </View>

      <PeriodFilterBar {...periodProps} onSelectMode={handleSelectMode} />

      {periodProps.period.mode === "month" && (
        <View className="flex-row items-center gap-2 mt-2.5">
          {/* Day picker modal trigger */}
          <Pressable
            onPress={() => setIsDayPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Filter by day, currently ${dayTriggerLabel}`}
            className={`flex-1 flex-row items-center justify-between px-3.5 py-2.5 rounded-xl border ${
              isDayFiltered
                ? "bg-emerald-500/15 border-emerald-500/40 active:bg-emerald-500/20"
                : "bg-slate-800/70 border-slate-700/50 active:bg-slate-700/60"
            }`}
          >
            <View className="flex-row items-center gap-2">
              <CalendarDays
                size={14}
                color={isDayFiltered ? "#34d399" : "#94a3b8"}
              />
              <Text
                className={`text-xs font-semibold ${
                  isDayFiltered ? "text-emerald-400" : "text-slate-300"
                }`}
              >
                {dayTriggerLabel}
              </Text>
            </View>

            <View className="flex-row items-center gap-2">
              {isDayFiltered && (
                <Pressable
                  onPress={() => onSelectDay(null)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel="Clear day filter"
                  className="p-0.5 rounded-full active:bg-emerald-500/20"
                >
                  <X size={13} color="#34d399" />
                </Pressable>
              )}
              <ChevronDown
                size={14}
                color={isDayFiltered ? "#34d399" : "#94a3b8"}
              />
            </View>
          </Pressable>

          {/* One-tap Today quick-jump chip */}
          {!isViewingToday && (
            <Pressable
              onPress={onSelectToday}
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              className="px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 active:bg-emerald-500/25"
            >
              <Text className="text-emerald-400 text-xs font-semibold">
                Today
              </Text>
            </Pressable>
          )}
        </View>
      )}

      <DayPickerModal
        visible={isDayPickerOpen && periodProps.period.mode === "month"}
        year={periodProps.period.year}
        month={periodProps.period.month}
        monthLabel={periodProps.periodLabel}
        selectedDay={selectedDay}
        daysInMonth={daysInSelectedMonth}
        activeDays={activeDaysInMonth}
        currentDay={currentDay}
        isCurrentMonth={isCurrentMonth}
        onSelectDay={onSelectDay}
        onSelectToday={onSelectToday}
        onClose={() => setIsDayPickerOpen(false)}
      />
    </View>
  );
}
