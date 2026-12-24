import React from "react";
import { View, Text } from "react-native";
import PeriodFilterBar, {
  PeriodFilterBarProps,
} from "../ui/PeriodFilterBar";

type StatsHeaderProps = PeriodFilterBarProps;

export default function StatsHeader(props: StatsHeaderProps) {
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

      <PeriodFilterBar {...props} />
    </View>
  );
}
