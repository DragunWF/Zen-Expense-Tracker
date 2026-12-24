---
name: prompt-plan-workflow
description: >-
  Structured brainstorm, alignment, and implementation-prompt generation workflow
  before writing code. Use when the user asks to brainstorm ideas, design a
  feature, compare UX options, or generate an implementation prompt.
---

# Brainstorm & Prompt-Generation Workflow

Use this workflow whenever the user wants to **explore ideas or generate a prompt before making code edits**.

## 1. Ground First (No Code Edits)
- Inspect the relevant screens, controllers, models, and docs in parallel so every recommendation reflects the actual codebase (not generic guesses).
- Explicitly call out any subtle bugs, stale comments, missing bounds, or reuse opportunities you spot (e.g., existing helpers in `src/core/` or `src/views/components/ui/`).

## 2. Present Concise Options
Structure the brainstorm so the user can decide quickly:
- **Where things stand today** (brief table or bullets if multiple screens are involved).
- **UX / Architecture options** (Option A / B / C with clear tradeoffs and a recommended default).
- **Impact on existing components, state & persistence** (note legacy SQLite values or shared-component opportunities).
- **End with 3–4 short alignment questions** covering the decisions that actually affect implementation.

## 3. Align Before Generating
- If the user asks for clarification on a question, answer concisely with a concrete example grounded in the codebase and keep all previously confirmed choices locked in.
- Wait until key decisions are confirmed before writing the final prompt.

## 4. Write the Implementation Prompt
Produce a single, copy-paste-ready markdown block containing:
- **Goal** (1–2 crisp sentences).
- **Architecture & Project Constraints** (referencing `AGENTS.md`: MVC separation, modularity under `src/views/components/<feature>/`, NativeWind only, dark-slate/emerald theme, no unapproved external deps).
- **Requirements** broken down by exact file path (Core → Model → Controller → Views).
- **Edge Cases to Verify** (specific to the feature: empty DB, legacy persisted values, date boundaries, leap years, preserved sibling filters, `npx tsc --noEmit`, zero inline `style={{}}`).
- Do **not** edit project files until the user explicitly asks to execute the prompt.
