# HabitLess Sprint 3 UI Design Specification

**Document ID**: UI-SPEC-HL-03  
**Version**: 1.0  
**Status**: Approved Design Baseline (Sprint 3)  
**Parent Project**: HabitLess - Habit and Activity Tracking System  
**Baseline References**:
- [`docs/sprint-01/ui-spec.md`](../sprint-01/ui-spec.md) (`UI-SPEC-HL-01`, v1.5)
- [`docs/sprint-02/ui-spec.md`](../sprint-02/ui-spec.md) (`UI-SPEC-HL-02`, v1.0)  
**Engineering Spec**: [`docs/sprint-03/specification.md`](specification.md)

---

## 1. Visual Design Tokens & Continuity

All Sprint 3 pages, modals, and form controls preserve the Sprint 1–2 Warm Natural Shell palette in [`client/src/styles/theme.css`](../../client/src/styles/theme.css) (`habitless_sprint3_draft.pdf`, Sec. 1):

* **Website Theme Tokens**:
  * `--walnut: #724319` (Primary headings, active navigation links, primary submit buttons, focus borders)
  * `--light-coral: #d88180` (Secondary/destructive delete actions, Weak strength accent)
  * `--powder-blush: #f7b1b0` (Main app background canvas)
  * `--papaya-whip: #feeac7` (Card borders, calendar headers, subtle pill surfaces)
  * `--golden-sand: #cad182` (Good/Strong positive badges, logged mood summary accents)
  * Semantic tokens (`--color-surface: #ffffff`, `--color-text-main: #2d1c0b`, `--color-text-muted: #6b5e51`, `--color-error: #b3261e`, `--color-error-bg: #fdf2f2`).
* **Touch Targets & Accessibility (`NFR-06`, `NFR-07`)**:
  * Interactive buttons, calendar day cells, modal triggers, and password toggles maintain `minHeight: 44px` (`minWidth: 44px` for icon controls).
  * Modals use `role="dialog"`, `aria-modal="true"`, Escape close handling, and inline `role="alert"` validation messaging.

---

## 2. Navigation Shell Updates (`Header.tsx` & `App.tsx`)

### 2.1. Participant Navigation Links (`Header.tsx`, `FR-S3-01`)
Desktop navigation and mobile drawer display:
* `Habit Calendar` (`/calendar`)
* `Dashboard` (`/dashboard`)
* `Habits` (`/habits`)
* `Challenges` (`/challenges`)
* `Mood Tracker` (`/mood`) — *Added in Sprint 3*

### 2.2. Program Manager Navigation Links (Preserved from Sprint 2)
* `Programs` (`/manager`)
* `Dashboard` (`/manager/dashboard`)
* `Directory` (`/manager/challenges`)

### 2.3. Shared User Account Dropdown Menu (`Header.tsx`, `FR-S3-06`)
* In `.desktop-user-actions`, convert the `{user.fullName}` + role badge area into an accessible dropdown menu button (`aria-haspopup="menu"`, `aria-expanded`, `aria-label="Account menu for {user.fullName}"`) whose dropdown menu contains **`Change Password`** (navigates to `/account/security`) and **`Log Out`** for both `PARTICIPANT` and `PROGRAM_MANAGER`. In the mobile drawer, include **`Change Password`** (`/account/security`) and **`Log Out`**.
* Register in `client/src/App.tsx`:
  * `<Route path="/mood" element={<ProtectedRoute allowedRoles={['PARTICIPANT']}><MoodTrackerPage /></ProtectedRoute>} />`
  * `<Route path="/account/security" element={<ProtectedRoute allowedRoles={['PARTICIPANT', 'PROGRAM_MANAGER']}><AccountSecurityPage /></ProtectedRoute>} />`

---

## 3. Sprint 3 Screens & Components (`UI-S3-*`)

### `UI-S3-01`: Daily Mood Tracker Page (`/mood`, `MoodTrackerPage.tsx`, `FR-S3-01`–`FR-S3-03`)
* **Header & Summary Strip**:
  * Page heading `"Daily Mood Tracker"` with subtitle and month/year navigator (`< Month YYYY >` with `Previous month` / `Next month` controls).
  * **Monthly Mood Summary Strip** (`aria-label="Monthly mood summary"`):
    * **Total Days Logged**: numeric count of logged `MoodEntry` dates in the selected month (`e.g., 14 days logged`).
    * **Most Frequent Mood Emoji**: renders the leading mood emoji + canonical label (`e.g., 😊 Happy`), or `"No mood entries yet"` when `totalDaysLogged === 0`. *(Numeric average mood scores are omitted because entries use qualitative emojis.)*
* **Monday–Sunday Emoji Calendar Grid**:
  * 7-column Mon–Sun grid (`Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`) with leading weekday offset spacers before day `1` and highlighted current date (`aria-current="date"`).
  * **Past & Current Unlogged Days**: Display day number and an interactive `+` slot (`aria-label="Log mood for YYYY-MM-DD"`).
  * **Logged Days**: Display day number, chosen face mood emoji (default preset or any face-library emoji), and mood label pill/tooltip (`aria-label="YYYY-MM-DD: 😊 Happy"`).
  * **Future Dates (`> today`)**: Rendered in muted disabled styling (`disabled`, `aria-disabled="true"`) preventing modal creation.
* **Mood Entry View Card & Modal (`MoodEntryModal.tsx`)**:
  * **Read-Only View Card (logged dates)**: Clicking a logged date opens a read-only View Card displaying stored `moodEmoji`, `moodLabel`, and `Daily Reflection` (or `"No reflection note recorded."` when empty), with **Edit** (transitions to edit form), **Delete Entry** (`DELETE /api/mood/:date` with confirmation), and top-right `×` close button.
  * **Emoji Picker (`role="radiogroup"`, `aria-label="Select mood emoji"`)**:
    * **Default 7 Quick-Select Presets**: Immediately renders the 7 core quick-select buttons with emoji + label (`😊 Happy`, `😌 Calm`, `🤩 Excited`, `😐 Neutral`, `😴 Tired`, `😔 Sad`, `😤 Stressed`).
    * **Full Face-Only Emoji Library**: Includes an expandable **"More Face Emojis"** toggle (with optional keyword filter, e.g., `"anxious"`, `"fox"`, `"skull"`, `"tear"`) revealing a scrollable grid of all allowed face-only emojis (human/smiley faces, animal faces such as cat faces `😺`–`😾`, `🐶`, `🦊`, `🐻`, and skull faces `💀`/`☠️`, at `44px × 44px` accessible targets; strictly excluding hand/body gestures, objects, food, or symbols). Selecting any face emoji highlights it in the active preview badge alongside its label.
  * **Emotion Name (Optional)**: Optional `<input type="text">` (`0–60` characters trimmed) defaulting to the selected emoji's canonical name when omitted/left blank.
  * **Daily Reflection Entry**: Optional `<textarea>` labeled `"Daily Reflection (Optional)"` (`0–300` characters trimmed; empty/omitted saved as `""`) with live character counter (`{note.length} / 300`). *(Spec Amendment 2026-12-10: made optional vs. earlier draft so users can log an emoji without forced text.)*
  * **Validation**: Blocks submit client-side if no emoji is selected or if `note.trim().length > 300`, showing inline `role="alert"` errors. Submitting with a selected emoji and an empty note is valid.
  * **Actions**: **Save Entry** (`PUT /api/mood/:date`), **Cancel**, and **Delete Entry** (`DELETE /api/mood/:date` with confirmation when editing an existing entry).

### `UI-S3-02`: One-Click CSV Export Control (`CsvExportModal.tsx`, `FR-S3-04`–`FR-S3-05`)
* **Triggers**: Places an **Export CSV** button (outlined Walnut button matching directory/header actions) on:
  * `/calendar` (`HabitCalendarPage.tsx`)
  * `/habits` (`HabitsDirectoryPage.tsx`)
  * `/mood` (`MoodTrackerPage.tsx`)
* **Export Options Modal / Popover**:
  * **Scope Selector**: `Current Month` (defaults to the active calendar/mood month/year) vs. `All-Time` vs. `Custom Date Range` (`Start Date` & `End Date` date inputs with `endDate >= startDate` check).
  * **Dataset Selector**: Ordered `Habit Progress & Activity Logs`, `Mood Tracker Logs`, `Combined Report (Habit Activity logs + Mood Tracker)`, auto-selected by active page (`habits` on `/calendar` and `/habits`; `mood` on `/mood`) unless overridden by the user.
  * **Download & Empty-State Feedback**:
    * Calls `GET /api/export/csv?...`; on `200 OK`, triggers browser blob download named `habitless-export-<habitsandactivities|moodtracker|combined>-YYYY-MM-DD.csv` (from `Content-Disposition` or dataset-specific fallback date).
    * On `204 No Content` (`X-Export-Empty: true`), skips download and renders a clear non-error informational notice (`role="status"`, e.g., `"No habit or mood data found to export for the selected range."`).

### `UI-S3-03`: Account Security & Password Change Page (`/account/security`, `AccountSecurityPage.tsx`, `FR-S3-06`–`FR-S3-07`)
* **Role-Agnostic Standalone Layout**: Opens cleanly for both `PARTICIPANT` and `PROGRAM_MANAGER` as a centered auth-style card (no top `<Header />` navbar, matching `/login`), with a Back link to the caller's home route.
* **Form Controls**:
  * `Current Password`, `New Password`, and `Confirm New Password` inputs, each paired with an accessible show/hide visibility toggle button (`aria-label="Show current password"` / `"Hide current password"`, etc.).
* **Real-Time 4-Tier Password Strength Indicator (`BR-S3-03`)**:
  * Accessible meter element (`role="meter"`, `aria-valuemin={1}`, `aria-valuemax={4}`, `aria-valuenow={score}`, `aria-valuetext={tierLabel}`, `aria-label="Password strength"`) with 4 visual segments and tier label:
    * `Weak` (`score = 1`, Light Coral / Red `#b3261e`)
    * `Fair` (`score = 2`, Amber Gold `#d97706`)
    * `Good` (`score = 3`, Verdigris `#009688`)
    * `Strong` (`score = 4`, Golden Sand / Forest `#2e7d32`)
* **Live Criteria Checklist & Confirmation Match**:
  * Real-time pass/fail checklist items:
    * At least 8 characters (`>= 12` recommended for Strong)
    * Uppercase letter (`A–Z`)
    * Lowercase letter (`a–z`)
    * Number (`0–9`)
    * Special character (`!@#$...`)
  * Live confirmation status (`"Passwords match"` vs. `"Passwords do not match"`) once `Confirm New Password` is non-empty.
* **Submission Feedback**:
  * Displays inline `role="alert"` error if server returns `401 INVALID_CURRENT_PASSWORD`, `422 PASSWORD_REUSE_NOT_ALLOWED`, `422 WEAK_PASSWORD`, or `422 PASSWORD_MISMATCH`.
  * On `200 OK`, clears the auth session (`token` cookie + client auth state) and redirects to `/login` displaying `"Password updated successfully. Please log in again with your new password."` so the user must sign in again.

---

## 4. Responsive Breakpoints (`NFR-07`)

* **Desktop (`>= 992px`)**: `/mood` renders full 7-column Mon–Sun grid with generous day cells (`minHeight >= 84px`) and side-by-side summary strip cards; modals center at `maxWidth: 520px`.
* **Tablet (`768px – 991px`)**: `/mood` 7-column grid and summary strip stay aligned inside `maxWidth: 100%` without horizontal overflow; Export CSV modal and Account Security form remain comfortably legible.
* **Mobile (`360px – 767px`)**: `Header.tsx` mobile drawer shows `Mood Tracker`, `Change Password`, and `Log Out`; `/mood` calendar cells compact cleanly (`minHeight >= 56px`, scrollable/compact emoji badges) with single-column summary cards; modal/page forms stack inputs cleanly with `>= 44px` tap targets and zero horizontal page overflow.
