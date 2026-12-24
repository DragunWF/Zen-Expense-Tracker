---
name: mvc-feature-workflow
description: >-
  End-to-end procedure for building or refactoring features, screens, controllers,
  and NativeWind UI components in Zen-Expense-Tracker. Use when adding or updating
  UI, period filters, charts, modals, or controller hooks.
---

# MVC Feature Workflow

Complements `AGENTS.md` with the concrete step-by-step workflow, UI patterns,
and verification loop used in this repository.

## 1. Pre-Flight Context Check
- Read `docs/architecture.md` and `docs/screens.md` before building a new feature.
- Check existing reusable primitives before creating duplicates:
  - Period types/helpers: `src/core/periodUtils.ts`
  - Period state hook: `src/controllers/usePeriodFilter.ts`
  - Shared UI: `src/views/components/ui/` (`PeriodFilterBar`, `PeriodPickerModal`, `SummaryCard`, `TransactionItem`, `CustomDatePicker`)
- If a change requires a new external package, stop and follow the **Suggest First** protocol in `AGENTS.md`.

## 2. Layer Placement Checklist
1. **`src/core/`** — Pure, React-free utilities (date math, formatting, constants, normalization).
2. **`src/models/`** — Drizzle schema, TypeScript domain interfaces (`types.ts`), and repository queries (`ExpenseRepository.ts`). Only touch when persistence changes (also consult `sqlite-drizzle-changes`).
3. **`src/controllers/`** — Custom hooks holding state, `useMemo`/`useCallback` derivations, and handlers.
   - Always bound date windows on **both** ends (`tx.date >= start && tx.date <= end`) when supporting historical periods.
   - Guard against invalid dates (`isNaN(d.getTime())`) and empty transaction lists.
4. **`src/views/components/<feature>/`** — Small, presentational components under `home/`, `ledger/`, `stats/`, `settings/`, `transactionModal/`, or `ui/`.
   - Parent screens (`src/views/screens/*Screen.tsx`) act purely as layout orchestrators.

## 3. NativeWind & Visual Patterns
- **Palette:**
  - Screen background: `bg-slate-900`
  - Cards / containers: `bg-slate-800/40` to `bg-slate-800/80` with `border-slate-700/40` to `border-slate-700/50`
  - Income / active accent: `emerald-400` / `emerald-500` (hex `#34d399` for icons)
  - Expense accent: `rose-400` / `rose-500`
  - Muted text / icons: `text-slate-400`, `text-slate-500`, icon hex `#94a3b8`
- **Icons:** Prefer `lucide-react-native` over emoji icons in new or refactored chrome.
- **No inline styles:** Use `contentContainerClassName` on `ScrollView`/`FlatList` and arbitrary Tailwind classes (e.g., `w-[11px] h-[11px]`) instead of `style={{...}}`.
- **Bottom-sheet modal template** (matches `DonutExcludeModal`, `PeriodPickerModal`, `DayPickerModal`):
  - `<Modal transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>`
  - Backdrop `<Pressable className="flex-1 bg-black/60 justify-end" onPress={onClose}>`
  - Inner sheet `<Pressable className="bg-slate-900 rounded-t-3xl px-5 pt-3 pb-10 border-t border-slate-700/50" onPress={() => {}}>`
  - Drag handle: `<View className="w-10 h-1 rounded-full bg-slate-700 self-center mb-4" />`
- **Lists:** Use `FlatList` with memoized `renderItem`, `keyExtractor`, and `getItemLayout` (when item size is fixed) for multi-year or large scrollable data.

## 4. Verification Loop
Run these checks before finishing any feature or refactor:

1. **Type check:**
   ```bash
   npx tsc --noEmit
   ```
2. **Constraint check on modified/new UI files:**
   ```bash
   grep -rn "style={{" <modified-ui-files> || true
   grep -rn "StyleSheet.create" <modified-ui-files> || true
   ```
3. **Pure helper assertions (no Jest required):**
   ```bash
   npx tsx -e 'import assert from "node:assert/strict"; /* test helpers */'
   ```
   - If importing a controller file that imports `./useExpenseController` (which pulls in `react-native`), stub `./useExpenseController` via `Module._load` before `require(...)`.
   - Always cover: empty DB, leap-year Feb 29, 28/30/31-day months, upper-bounded windows excluding future dates, and mode switches preserving sibling filters.
