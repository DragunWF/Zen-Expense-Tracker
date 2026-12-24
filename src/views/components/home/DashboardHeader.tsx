import React from "react";
import { View, Text } from "react-native";
import PeriodFilterBar, {
  PeriodFilterBarProps,
} from "../ui/PeriodFilterBar";

type DashboardHeaderProps = PeriodFilterBarProps;

export default function DashboardHeader(props: DashboardHeaderProps) {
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

      <PeriodFilterBar {...props} />
    </View>
  );
}
