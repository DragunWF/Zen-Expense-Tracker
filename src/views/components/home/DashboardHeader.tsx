import React from "react";
import { View, Text } from "react-native";
import PeriodFilterBar, {
  PeriodFilterBarProps,
} from "../ui/PeriodFilterBar";
import DayOfMonthStrip from "./DayOfMonthStrip";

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
  ...periodProps
}: DashboardHeaderProps) {
  const currentDateString = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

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

      <PeriodFilterBar {...periodProps} />

      {periodProps.period.mode === "month" && (
        <DayOfMonthStrip
          selectedDay={selectedDay}
          daysInMonth={daysInSelectedMonth}
          activeDays={activeDaysInMonth}
          currentDay={currentDay}
          isCurrentMonth={isCurrentMonth}
          onSelectDay={onSelectDay}
          onSelectToday={onSelectToday}
        />
      )}
    </View>
  );
}
