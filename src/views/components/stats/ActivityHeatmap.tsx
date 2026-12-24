import React, { useState, useMemo, useCallback } from "react";
import { View, Text, Pressable, FlatList } from "react-native";
import { HeatmapDay } from "../../../controllers/useStatsController";
import { APP_CONFIG } from "../../../core/constants";
import { formatAmount } from "../../../core/helpers";

interface ActivityHeatmapProps {
  days: HeatmapDay[];
  subtitle: string;
}

// Map level (0–4) → NativeWind background class
const LEVEL_BG: Record<number, string> = {
  0: "bg-slate-800",
  1: "bg-emerald-500/20",
  2: "bg-emerald-500/40",
  3: "bg-emerald-500/70",
  4: "bg-emerald-500",
};

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];
const WEEK_COLUMN_STRIDE = 13; // 11px cell + 2px column gap

export default function ActivityHeatmap({
  days,
  subtitle,
}: ActivityHeatmapProps) {
  const [selection, setSelection] = useState<{
    scope: string;
    dateKey: string;
  } | null>(null);

  const selectedDay = useMemo<HeatmapDay | null>(() => {
    if (!selection || selection.scope !== subtitle) return null;
    return days.find((d) => d.dateKey === selection.dateKey) ?? null;
  }, [days, selection, subtitle]);

  // Pad the days array so the first day aligns to the correct day-of-week column
  const weeks = useMemo<(HeatmapDay | null)[][]>(() => {
    if (days.length === 0) return [];
    const firstDow = days[0].date.getDay(); // 0=Sun
    // Build a flat array with nulls prepended for alignment
    const flat: (HeatmapDay | null)[] = [
      ...Array(firstDow).fill(null),
      ...days,
    ];
    // Pad end to complete the last week
    while (flat.length % 7 !== 0) flat.push(null);
    // Chunk into columns (each column = one week, 7 rows)
    const cols: (HeatmapDay | null)[][] = [];
    for (let i = 0; i < flat.length; i += 7) {
      cols.push(flat.slice(i, i + 7));
    }
    return cols;
  }, [days]);

  const handleToggleDay = useCallback(
    (dateKey: string) => {
      setSelection((prev) =>
        prev?.scope === subtitle && prev.dateKey === dateKey
          ? null
          : { scope: subtitle, dateKey },
      );
    },
    [subtitle],
  );

  const selectedDateKey = selectedDay?.dateKey ?? null;

  const renderWeekColumn = useCallback(
    ({ item: week, index: wi }: { item: (HeatmapDay | null)[]; index: number }) => (
      <View className="flex-col gap-0.5 mr-0.5">
        {week.map((day, di) => {
          if (!day) {
            return (
              <View
                key={`empty-${wi}-${di}`}
                className="rounded-sm bg-transparent w-[11px] h-[11px]"
              />
            );
          }
          const isSelected = selectedDateKey === day.dateKey;
          const bgClass = LEVEL_BG[day.level];
          return (
            <Pressable
              key={day.dateKey}
              onPress={() => handleToggleDay(day.dateKey)}
              className={`rounded-sm w-[11px] h-[11px] ${bgClass} ${
                isSelected
                  ? "opacity-100 border border-emerald-300"
                  : "opacity-90"
              }`}
            />
          );
        })}
      </View>
    ),
    [selectedDateKey, handleToggleDay],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<(HeatmapDay | null)[]> | null | undefined, index: number) => ({
      length: WEEK_COLUMN_STRIDE,
      offset: WEEK_COLUMN_STRIDE * index,
      index,
    }),
    [],
  );

  const formatTooltipDate = (date: Date): string =>
    date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  if (days.length === 0) {
    return (
      <View className="mx-5 mb-4 bg-slate-800/40 border border-slate-700/40 rounded-2xl px-4 pt-4 pb-4">
        <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-3">
          Activity · {subtitle}
        </Text>
        <Text className="text-slate-500 text-sm text-center py-2">
          No activity recorded yet.
        </Text>
      </View>
    );
  }

  return (
    <View className="mx-5 mb-4 bg-slate-800/40 border border-slate-700/40 rounded-2xl px-4 pt-4 pb-3">
      {/* Section label */}
      <Text className="text-slate-400 text-[10px] font-bold uppercase tracking-widest mb-3">
        Activity · {subtitle}
      </Text>

      {/* Day-of-week labels + virtualized heatmap grid */}
      <View className="flex-row mb-1.5">
        {/* Spacer to align labels with grid columns */}
        <View className="flex-col justify-between mr-1 w-2.5">
          {DAY_LABELS.map((d, i) => (
            <Text key={i} className="text-slate-600 text-[8px] h-3 leading-3">
              {i % 2 === 0 ? d : ""}
            </Text>
          ))}
        </View>

        {/* Virtualized horizontal week columns for multi-year performance */}
        <FlatList
          horizontal
          data={weeks}
          keyExtractor={(_, idx) => `week-${idx}`}
          renderItem={renderWeekColumn}
          getItemLayout={getItemLayout}
          extraData={selectedDateKey}
          showsHorizontalScrollIndicator={false}
          initialNumToRender={30}
          maxToRenderPerBatch={24}
          windowSize={5}
          removeClippedSubviews
        />
      </View>

      {/* Legend */}
      <View className="flex-row items-center mt-2">
        <Text className="text-slate-500 text-[9px] mr-2">Less</Text>
        {[0, 1, 2, 3, 4].map((l) => (
          <View
            key={l}
            className={`rounded-sm mr-0.5 w-2.5 h-2.5 ${LEVEL_BG[l]}`}
          />
        ))}
        <Text className="text-slate-500 text-[9px] ml-2">More</Text>
      </View>

      {/* Selected day tooltip */}
      {selectedDay && (
        <View className="mt-3 bg-slate-900 border border-slate-700/60 rounded-xl px-3 py-2">
          <Text className="text-slate-300 text-xs font-semibold mb-0.5">
            {formatTooltipDate(selectedDay.date)}
          </Text>
          {selectedDay.count === 0 ? (
            <Text className="text-slate-500 text-xs">
              No transactions logged
            </Text>
          ) : (
            <View className="flex-row items-center gap-3">
              <Text className="text-slate-400 text-xs">
                <Text className="text-slate-200 font-bold">
                  {selectedDay.count}
                </Text>{" "}
                {selectedDay.count === 1 ? "transaction" : "transactions"}
              </Text>
              {selectedDay.total > 0 && (
                <Text className="text-rose-400 text-xs font-bold">
                  {APP_CONFIG.currencySymbol}
                  {formatAmount(selectedDay.total)} spent
                </Text>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  );
}
