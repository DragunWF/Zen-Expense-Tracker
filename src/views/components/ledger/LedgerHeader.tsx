import React from "react";
import { View, Text, TextInput, Pressable } from "react-native";
import { Search, X } from "lucide-react-native";
import PeriodFilterBar, {
  PeriodFilterBarProps,
} from "../ui/PeriodFilterBar";

interface LedgerHeaderProps extends PeriodFilterBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function LedgerHeader({
  searchQuery,
  onSearchChange,
  ...periodProps
}: LedgerHeaderProps) {
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

  return (
    <View className="px-5 pt-4 pb-2">
      {/* Title row */}
      <View className="mb-3">
        <Text className="text-slate-400 text-xs font-semibold uppercase tracking-widest">
          {today}
        </Text>
        <Text className="text-slate-100 text-2xl font-bold mt-0.5">
          Ledger
        </Text>
      </View>

      {/* Shared Month | Year | All Time filter + stepper */}
      <PeriodFilterBar {...periodProps} />

      {/* Search bar */}
      <View className="flex-row items-center bg-slate-800 border border-slate-700/60 rounded-2xl px-3.5 py-2.5 mt-2.5">
        <Search size={15} color="#94a3b8" />
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search by category..."
          placeholderTextColor="#475569"
          className="flex-1 text-slate-100 text-sm font-medium ml-2.5"
          returnKeyType="search"
          autoCorrect={false}
        />
        {searchQuery.length > 0 && (
          <Pressable
            onPress={() => onSearchChange("")}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <X size={16} color="#64748b" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
