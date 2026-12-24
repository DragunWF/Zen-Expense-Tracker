---
name: sqlite-drizzle-changes
description: >-
  Safe offline-first SQLite, Drizzle ORM, and user preference workflow for
  Zen-Expense-Tracker. Use when editing src/models/schema.ts,
  src/models/ExpenseRepository.ts, src/models/types.ts, userPreferences keys,
  or backup/export/import logic.
---

# SQLite & Drizzle Changes

Complements `AGENTS.md` with repo-specific rules for keeping offline storage,
persisted preferences, and backup/import/export safe across upgrades.

## 1. Current Schema (`src/models/schema.ts`)
- `categories`: `id`, `name`, `icon`, `type` (`"income" | "expense"`)
- `transactions`: `id`, `amount`, `type` (`"income" | "expense"`), `notes`, `categoryId` (FK → `categories.id`), `createdAt` (`DEFAULT CURRENT_TIMESTAMP`)
- `userPreferences`: `key` (PK), `value` (text)

Note the UI/DB type mapping performed in `useExpenseController.ts`:
- DB stores `"expense" | "income"`
- UI (`MappedTransaction`) uses `"spent" | "income"`

## 2. Timestamps & Date Parsing
SQLite `CURRENT_TIMESTAMP` emits `YYYY-MM-DD HH:MM:SS` (UTC without `T` or `Z`).
Hermes/JSC require ISO 8601 to parse reliably:
- Reading: replace `" "` with `"T"` and append `"Z"` when `"T"` is absent.
- Writing: convert `Date` via `date.toISOString().replace("T", " ").slice(0, 19)`.

## 3. Persisted Preference Changes (`userPreferences`)
- Define the strict union/interface in `src/models/types.ts` (e.g., `HomePreferences`).
- **Always add a backward-compatible normalizer** in `src/core/` (like `normalizeHomeDateFilter` / `normalizePeriodMode` in `src/core/periodUtils.ts`) so existing SQLite rows with removed/legacy values fall back cleanly instead of breaking runtime state.
- Hydrate preferences once on initial load (guard with a `useRef` flag) so subsequent `refreshData()` calls after inserts/edits don't clobber active UI selections.
- Keep preference reads/writes inside `ExpenseRepository.getHomePreferences` / `setHomePreference` (never write raw Drizzle queries in Views or Controllers).

## 4. Schema & Backup Safety Checklist
When adding/modifying a table or column in `schema.ts`:
1. Update the corresponding interface in `src/models/types.ts`.
2. Update `ExpenseRepository.ts` queries and CRUD methods.
3. Update `exportData()`, `importData()`, and `resetDatabase()` in `ExpenseRepository.ts` (preserving dependency order: wipe `transactions` before `categories`, insert `categories` before `transactions`).
4. Ensure category deletions continue reassigning orphaned transactions to the matching `"Other"` fallback category inside `db.transaction(...)`.
5. Run `npx tsc --noEmit` and verify legacy-value normalization with `npx tsx -e`.
