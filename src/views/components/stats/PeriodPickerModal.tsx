import React, { useMemo, useState } from "react";
import { View, Text, Pressable, Modal, ScrollView } from "react-native";
import { ChevronLeft, ChevronRight, X } from "lucide-react-native";
import { StatsPeriod } from "../../../controllers/useStatsController";

interface PeriodPickerModalProps {
  visible: boolean;
  period: StatsPeriod;
  availableYears: number[];
  currentYear: number;
  currentMonth: number;
  onSelectPeriod: (year: number, month?: number) => void;
  onClose: () => void;
}

const MONTH_ROWS: { label: string; index: number }[][] = [
  [
    { label: "Jan", index: 0 },
    { label: "Feb", index: 1 },
    { label: "Mar", index: 2 },
  ],
  [
    { label: "Apr", index: 3 },
    { label: "May", index: 4 },
    { label: "Jun", index: 5 },
  ],
  [
    { label: "Jul", index: 6 },
    { label: "Aug", index: 7 },
    { label: "Sep", index: 8 },
  ],
  [
    { label: "Oct", index: 9 },
    { label: "Nov", index: 10 },
    { label: "Dec", index: 11 },
  ],
];

interface PeriodPickerSheetProps {
  period: StatsPeriod;
  availableYears: number[];
  currentYear: number;
  currentMonth: number;
  onSelectPeriod: (year: number, month?: number) => void;
  onClose: () => void;
}

function PeriodPickerSheet({
  period,
  availableYears,
  currentYear,
  currentMonth,
  onSelectPeriod,
  onClose,
}: PeriodPickerSheetProps) {
  const [browsingYear, setBrowsingYear] = useState<number>(period.year);

  const minYear = availableYears[availableYears.length - 1] ?? currentYear;
  const canStepPrevYear = browsingYear > minYear;
  const canStepNextYear = browsingYear < currentYear;

  const yearRows = useMemo<number[][]>(() => {
    const rows: number[][] = [];
    for (let i = 0; i < availableYears.length; i += 3) {
      rows.push(availableYears.slice(i, i + 3));
    }
    return rows;
  }, [availableYears]);

  const handlePickMonth = (monthIndex: number) => {
    onSelectPeriod(browsingYear, monthIndex);
    onClose();
  };

  const handlePickYear = (year: number) => {
    onSelectPeriod(year);
    onClose();
  };

  return (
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
            {period.mode === "month" ? "Select Month" : "Select Year"}
          </Text>
          <Text className="text-slate-400 text-xs mt-0.5">
            {period.mode === "month"
              ? "Choose a month and year to inspect"
              : "Choose a year to inspect"}
          </Text>
        </View>
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close period picker"
          className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700/60 items-center justify-center active:bg-slate-700"
        >
          <X size={16} color="#94a3b8" />
        </Pressable>
      </View>

      {period.mode === "month" ? (
        <View>
          {/* Year selector row */}
          <View className="flex-row items-center justify-between bg-slate-800/80 border border-slate-700/50 rounded-xl px-2 py-2 mb-4">
            <Pressable
              onPress={() => {
                if (canStepPrevYear) setBrowsingYear((y) => y - 1);
              }}
              disabled={!canStepPrevYear}
              accessibilityRole="button"
              accessibilityLabel="Previous year"
              className={`w-9 h-9 rounded-lg items-center justify-center ${
                canStepPrevYear
                  ? "bg-slate-700/60 active:bg-slate-700"
                  : "opacity-30"
              }`}
            >
              <ChevronLeft size={18} color="#e2e8f0" />
            </Pressable>

            <Text className="text-slate-100 text-base font-bold">
              {browsingYear}
            </Text>

            <Pressable
              onPress={() => {
                if (canStepNextYear) setBrowsingYear((y) => y + 1);
              }}
              disabled={!canStepNextYear}
              accessibilityRole="button"
              accessibilityLabel="Next year"
              className={`w-9 h-9 rounded-lg items-center justify-center ${
                canStepNextYear
                  ? "bg-slate-700/60 active:bg-slate-700"
                  : "opacity-30"
              }`}
            >
              <ChevronRight size={18} color="#e2e8f0" />
            </Pressable>
          </View>

          {/* 3x4 Month grid */}
          <View className="gap-2.5">
            {MONTH_ROWS.map((row, rowIdx) => (
              <View key={rowIdx} className="flex-row gap-2.5">
                {row.map(({ label, index }) => {
                  const isFuture =
                    browsingYear > currentYear ||
                    (browsingYear === currentYear && index > currentMonth);
                  const isSelected =
                    browsingYear === period.year && index === period.month;

                  return (
                    <Pressable
                      key={index}
                      onPress={() => handlePickMonth(index)}
                      disabled={isFuture}
                      className={`flex-1 py-3 rounded-xl border items-center justify-center ${
                        isSelected
                          ? "bg-emerald-500/20 border-emerald-500/50"
                          : isFuture
                            ? "bg-slate-800/30 border-slate-800 opacity-30"
                            : "bg-slate-800 border-slate-700/50 active:bg-slate-700/70"
                      }`}
                    >
                      <Text
                        className={`text-sm font-semibold ${
                          isSelected
                            ? "text-emerald-400"
                            : isFuture
                              ? "text-slate-500"
                              : "text-slate-200"
                        }`}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="max-h-[300px]"
          contentContainerClassName="gap-2.5 pb-2"
        >
          {yearRows.map((row, rowIdx) => (
            <View key={rowIdx} className="flex-row gap-2.5">
              {row.map((year) => {
                const isSelected = year === period.year;
                return (
                  <Pressable
                    key={year}
                    onPress={() => handlePickYear(year)}
                    className={`flex-1 py-3.5 rounded-xl border items-center justify-center ${
                      isSelected
                        ? "bg-emerald-500/20 border-emerald-500/50"
                        : "bg-slate-800 border-slate-700/50 active:bg-slate-700/70"
                    }`}
                  >
                    <Text
                      className={`text-sm font-bold ${
                        isSelected ? "text-emerald-400" : "text-slate-200"
                      }`}
                    >
                      {year}
                    </Text>
                  </Pressable>
                );
              })}
              {row.length < 3 &&
                Array.from({ length: 3 - row.length }).map((_, fillerIdx) => (
                  <View key={`filler-${fillerIdx}`} className="flex-1" />
                ))}
            </View>
          ))}
        </ScrollView>
      )}
    </Pressable>
  );
}

/**
 * Bottom sheet modal for jumping directly to a specific Month or Year in the Stats screen.
 */
export default function PeriodPickerModal({
  visible,
  period,
  availableYears,
  currentYear,
  currentMonth,
  onSelectPeriod,
  onClose,
}: PeriodPickerModalProps) {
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
        {visible && period.mode !== "all_time" && (
          <PeriodPickerSheet
            period={period}
            availableYears={availableYears}
            currentYear={currentYear}
            currentMonth={currentMonth}
            onSelectPeriod={onSelectPeriod}
            onClose={onClose}
          />
        )}
      </Pressable>
    </Modal>
  );
}
