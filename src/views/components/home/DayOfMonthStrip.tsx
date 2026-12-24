import React, { useMemo } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";

export interface DayOfMonthStripProps {
  selectedDay: number | null;
  daysInMonth: number;
  activeDays: Set<number>;
  currentDay: number;
  isCurrentMonth: boolean;
  onSelectDay: (day: number | null) => void;
  onSelectToday: () => void;
}

/**
 * Compact horizontal day-of-month selector strip for the Home Dashboard (Month mode only).
 */
export default function DayOfMonthStrip({
  selectedDay,
  daysInMonth,
  activeDays,
  currentDay,
  isCurrentMonth,
  onSelectDay,
  onSelectToday,
}: DayOfMonthStripProps) {
  const days = useMemo<number[]>(
    () => Array.from({ length: daysInMonth }, (_, i) => i + 1),
    [daysInMonth],
  );

  const isAllActive = selectedDay === null;
  const isTodayActive = isCurrentMonth && selectedDay === currentDay;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      className="mt-2.5"
      contentContainerClassName="flex-row items-center gap-1.5 pr-1"
    >
      {/* All days in month */}
      <Pressable
        onPress={() => onSelectDay(null)}
        accessibilityRole="button"
        accessibilityLabel="All days in month"
        className={`px-3 py-2 rounded-xl border items-center justify-center ${
          isAllActive
            ? "bg-emerald-500/20 border-emerald-500/50"
            : "bg-slate-800/80 border-slate-700/50 active:bg-slate-700/70"
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            isAllActive ? "text-emerald-400" : "text-slate-300"
          }`}
        >
          All
        </Text>
        <View className="w-1 h-1 rounded-full bg-transparent mt-1" />
      </Pressable>

      {/* Today shortcut */}
      <Pressable
        onPress={onSelectToday}
        accessibilityRole="button"
        accessibilityLabel="Jump to today"
        className={`px-3 py-2 rounded-xl border items-center justify-center ${
          isTodayActive
            ? "bg-emerald-500/20 border-emerald-500/50"
            : "bg-slate-800/80 border-slate-700/50 active:bg-slate-700/70"
        }`}
      >
        <Text
          className={`text-xs font-semibold ${
            isTodayActive ? "text-emerald-400" : "text-slate-300"
          }`}
        >
          Today
        </Text>
        <View className="w-1 h-1 rounded-full bg-transparent mt-1" />
      </Pressable>

      {/* Day 1..daysInMonth pills */}
      {days.map((day) => {
        const isFuture = isCurrentMonth && day > currentDay;
        const isSelected = selectedDay === day;
        const isTodayNumber = isCurrentMonth && day === currentDay;
        const hasActivity = activeDays.has(day);

        return (
          <Pressable
            key={day}
            onPress={() => onSelectDay(day)}
            disabled={isFuture}
            accessibilityRole="button"
            accessibilityLabel={`Day ${day}${isTodayNumber ? ", today" : ""}`}
            className={`min-w-[36px] px-2 py-2 rounded-xl border items-center justify-center ${
              isSelected
                ? "bg-emerald-500/20 border-emerald-500/50"
                : isFuture
                  ? "bg-slate-800/30 border-slate-800 opacity-30"
                  : isTodayNumber
                    ? "bg-slate-800 border-emerald-500/40 active:bg-slate-700/70"
                    : "bg-slate-800/80 border-slate-700/50 active:bg-slate-700/70"
            }`}
          >
            <Text
              className={`text-xs ${
                isSelected
                  ? "text-emerald-400 font-bold"
                  : isFuture
                    ? "text-slate-500 font-medium"
                    : isTodayNumber
                      ? "text-slate-100 font-semibold"
                      : "text-slate-300 font-medium"
              }`}
            >
              {day}
            </Text>
            <View
              className={`w-1 h-1 rounded-full mt-1 ${
                hasActivity ? "bg-emerald-400" : "bg-transparent"
              }`}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
