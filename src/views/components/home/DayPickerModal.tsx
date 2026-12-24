import React, { useMemo } from "react";
import { View, Text, Pressable, Modal } from "react-native";
import { X } from "lucide-react-native";

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export interface DayPickerModalProps {
  visible: boolean;
  year: number;
  month: number; // 0–11
  monthLabel: string;
  selectedDay: number | null;
  daysInMonth: number;
  activeDays: Set<number>;
  currentDay: number;
  isCurrentMonth: boolean;
  onSelectDay: (day: number | null) => void;
  onSelectToday: () => void;
  onClose: () => void;
}

/**
 * Bottom sheet calendar modal for picking a specific day of the month,
 * viewing all days in the month, or jumping directly to Today on Home.
 */
export default function DayPickerModal({
  visible,
  year,
  month,
  monthLabel,
  selectedDay,
  daysInMonth,
  activeDays,
  currentDay,
  isCurrentMonth,
  onSelectDay,
  onSelectToday,
  onClose,
}: DayPickerModalProps) {
  const calendarRows = useMemo<(number | null)[][]>(() => {
    const firstDow = new Date(year, month, 1).getDay(); // 0=Sun
    const cells: (number | null)[] = Array(firstDow).fill(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(d);
    }
    while (cells.length % 7 !== 0) {
      cells.push(null);
    }
    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [year, month, daysInMonth]);

  const isAllActive = selectedDay === null;
  const isTodayActive = isCurrentMonth && selectedDay === currentDay;

  const handlePickAll = () => {
    onSelectDay(null);
    onClose();
  };

  const handlePickToday = () => {
    onSelectToday();
    onClose();
  };

  const handlePickDay = (day: number) => {
    onSelectDay(day);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable
        className="flex-1 bg-black/60 justify-end"
        onPress={onClose}
      >
        <Pressable
          className="bg-slate-900 rounded-t-3xl px-5 pt-3 pb-10 border-t border-slate-700/50"
          onPress={() => {
            /* swallows backdrop tap */
          }}
        >
          {/* Drag handle */}
          <View className="w-10 h-1 rounded-full bg-slate-700 self-center mb-4" />

          {/* Header */}
          <View className="flex-row items-center justify-between mb-4">
            <View className="flex-1 pr-2">
              <Text className="text-slate-100 text-lg font-bold">
                Filter by Day
              </Text>
              <Text className="text-slate-400 text-xs mt-0.5">
                {monthLabel}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close day picker"
              className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/60 items-center justify-center active:bg-slate-700"
            >
              <X size={16} color="#94a3b8" />
            </Pressable>
          </View>

          {/* Quick actions: All Days | Today */}
          <View className="flex-row gap-2.5 mb-4">
            <Pressable
              onPress={handlePickAll}
              className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                isAllActive
                  ? "bg-emerald-500/20 border-emerald-500/50"
                  : "bg-slate-800 border-slate-700/50 active:bg-slate-700/70"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isAllActive ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                All Days
              </Text>
            </Pressable>

            <Pressable
              onPress={handlePickToday}
              className={`flex-1 py-2.5 rounded-xl border items-center justify-center ${
                isTodayActive
                  ? "bg-emerald-500/20 border-emerald-500/50"
                  : "bg-slate-800 border-slate-700/50 active:bg-slate-700/70"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  isTodayActive ? "text-emerald-400" : "text-slate-200"
                }`}
              >
                Today
              </Text>
            </Pressable>
          </View>

          {/* Weekday headers */}
          <View className="flex-row mb-2">
            {WEEKDAY_LABELS.map((label, idx) => (
              <View key={idx} className="flex-1 items-center">
                <Text className="text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                  {label}
                </Text>
              </View>
            ))}
          </View>

          {/* 7-column calendar grid */}
          <View className="gap-1.5">
            {calendarRows.map((row, rowIdx) => (
              <View key={rowIdx} className="flex-row gap-1.5">
                {row.map((day, colIdx) => {
                  if (day === null) {
                    return (
                      <View
                        key={`empty-${rowIdx}-${colIdx}`}
                        className="flex-1 h-11"
                      />
                    );
                  }

                  const isFuture = isCurrentMonth && day > currentDay;
                  const isSelected = selectedDay === day;
                  const isTodayNumber = isCurrentMonth && day === currentDay;
                  const hasActivity = activeDays.has(day);

                  return (
                    <Pressable
                      key={day}
                      onPress={() => handlePickDay(day)}
                      disabled={isFuture}
                      accessibilityRole="button"
                      accessibilityLabel={`Day ${day}${isTodayNumber ? ", today" : ""}`}
                      className={`flex-1 h-11 rounded-xl border items-center justify-center ${
                        isSelected
                          ? "bg-emerald-500/20 border-emerald-500/50"
                          : isFuture
                            ? "bg-slate-800/30 border-slate-800 opacity-30"
                            : isTodayNumber
                              ? "bg-slate-800 border-emerald-500/40 active:bg-slate-700/70"
                              : "bg-slate-800/80 border-slate-700/40 active:bg-slate-700/70"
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
                                : "text-slate-200 font-medium"
                        }`}
                      >
                        {day}
                      </Text>
                      <View
                        className={`w-1 h-1 rounded-full mt-0.5 ${
                          hasActivity ? "bg-emerald-400" : "bg-transparent"
                        }`}
                      />
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

