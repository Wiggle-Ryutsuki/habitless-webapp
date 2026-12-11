# Feature 11 Engineering Contract: One-Click CSV Activity, Progress & Mood Export

**Feature ID**: FEATURE-HL-11  
**Target Branch**: `feature/11-csv-export`  
**Base Branch**: `app/sprint-03` (after Feature 10 merge)  
**Status**: Approved for Implementation  
**Version**: 1.0  
**Parent Specifications**:
- [`docs/sprint-03/specification.md`](../../sprint-03/specification.md) (`SPEC-HL-03`, v1.0)
- [`docs/sprint-03/api-spec.md`](../../sprint-03/api-spec.md) (`API-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/ui-spec.md`](../../sprint-03/ui-spec.md) (`UI-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/tests.md`](../../sprint-03/tests.md) (`TEST-HL-03`, v1.0)
- [`docs/sprint-03/habitless_sprint3_draft.pdf`](../../sprint-03/habitless_sprint3_draft.pdf) (pp. 2–4)
- [`docs/feature-contracts/feature-10/contract.md`](../feature-10/contract.md) (`FEATURE-HL-10`, v1.1)

---

## 1. Purpose, Scope, and Explicit Exclusions

### 1.1. Purpose & Deliverables
Feature 11 delivers participant data portability via **One-Click CSV Export of Habit Activities, Progress Metrics, and Daily Mood Logs** (`FR-S3-04`, `FR-S3-05`, `BR-S3-02`, `AC-S3-04`, `AC-S3-05`). Participants can export scoped (`Current Month`, `All-Time`, or `Custom Date Range`) and dataset-filtered (`Combined Report`, `Habit Progress & Activity Logs`, or `Mood Tracker Logs`) RFC-4180 UTF-8 `.csv` reports directly from `/calendar`, `/habits`, and `/mood`.

It delivers four cohesive workstreams:
1. **Pure RFC-4180 CSV Builder & Domain Export Engine (`server/src/utils/csv-export.ts` — `BR-S3-02`, `UT-S3-02`)**:
   - Reuses Sprint 1–3 domain helpers (`isHabitScheduledForDate` from `frequency.ts`, `computeHabitStreaks` from `habit-stats.ts`, `isValidIsoDateString`/`toUtcDateKey`/`toUtcMidnight`/`addUtcDays` from `dashboard-calc.ts`, and `resolveAnchorToday`/`parseMoodMonthYear`/`computeMonthlyMoodSummary`/`getMoodEmojiLabel` from `mood.ts`).
   - Escapes commas, double quotes (`""`), `\r`, and `\n` strictly per RFC-4180 and neutralizes spreadsheet formula injection prefixes (`=`, `+`, `-`, `@` at index 0 of free-text values) without modifying normal text or mood emojis.
   - Emits up to three structured sections depending on `dataset`: **Habit Progress Summary**, **Daily Habit Activity Log**, and **Daily Mood Tracker Log & Mood Summary**.
2. **CSV Export REST Endpoint (`server/src/controllers/export.controller.ts`, `server/src/routes/export.routes.ts`, `server/src/app.ts` — `API-S3-04`)**:
   - Mounts `GET /api/export/csv` under `/api/export` protected by `requireAuth` and `requireRole([Role.PARTICIPANT], 'PARTICIPANT_ROLE_REQUIRED')`.
   - Reads only active habits, habit logs, and mood entries owned by `req.user.id`.
   - Returns `204 No Content` with `X-Export-Empty: true` when no matching habit or mood data applies to the requested scope/dataset, or `200 OK` (`Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment; filename="habitless-export-<habitsandactivities|moodtracker|combined>-YYYY-MM-DD.csv"`).
3. **Reusable Export UI & Client Service (`client/src/components/CsvExportModal.tsx`, `client/src/services/export.service.ts` — `UI-S3-02`)**:
   - Accessible native `<dialog>` export modal allowing selection of scope (`Current Month`, `All-Time`, `Custom Date Range`) and dataset (`Combined Report`, `Habit Progress & Activity Logs`, `Mood Tracker Logs`).
   - Triggers browser file download on `200 OK`, shows an informational `role="status"` notice on `204 No Content`, and shows inline `role="alert"` validation/error alerts on invalid custom date ranges or server/auth errors.
4. **Page Integration (`HabitCalendarPage.tsx`, `CalendarMatrix.tsx`, `HabitsDirectoryPage.tsx`, `MoodTrackerPage.tsx` — `FR-S3-04`, `E2E-S3-01`)**:
   - Wires an **Export CSV** outlined Walnut button cleanly into `/calendar`, `/habits`, and `/mood`, passing the active month/year context from `/calendar` and `/mood`.

### 1.2. Explicit Exclusions (Strict Scope Boundary)
All capabilities outside Feature 11 are excluded from `feature/11-csv-export`:
* **Zero Database Schema Changes**: Reads existing `Habit`, `HabitLog`, and `MoodEntry` tables only; no Prisma migrations are added.
* **No Program Manager CSV Export**: Exporting participant data or analytics is restricted to `PARTICIPANT`; `PROGRAM_MANAGER` requests to `GET /api/export/csv` receive `403 PARTICIPANT_ROLE_REQUIRED`.
* **Feature 12 Deferred**: Account Security / Password Change (`PUT /api/auth/password`, `AccountSecurityModal`) belongs to `feature/12-account-security-password`.
* **Deferred Backlog Items**: Email/SMS reminders and bug-report forms remain out of scope for Sprint 3.

---

## 2. Requirements & Acceptance Criteria Traceability

| ID | Type | Description | Feature-11 Target |
| :--- | :--- | :--- | :--- |
| **FR-S3-04** | Functional | Export CSV triggers on `/calendar`, `/habits`, and `/mood` with scope (`Current Month` / `All-Time` / `Custom Date Range`) and dataset (`Combined Report` / `Habit Progress & Activity Logs` / `Mood Tracker Logs`) controls. | `CsvExportModal.tsx`, `HabitCalendarPage.tsx`, `HabitsDirectoryPage.tsx`, `MoodTrackerPage.tsx` |
| **FR-S3-05** | Functional | `GET /api/export/csv` returns RFC-4180 UTF-8 `.csv` (`habitless-export-<habitsandactivities\|moodtracker\|combined>-YYYY-MM-DD.csv`) or `204 No Content` empty guard. | `csv-export.ts`, `export.controller.ts`, `export.routes.ts` |
| **BR-S3-02** | Business Rule | Strict `req.user.id` privacy scoping, `habit-stats.ts` & `frequency.ts` calculation parity, RFC-4180 escaping, formula-prefix safety, and `204` empty guard. | `csv-export.ts`, `export.controller.ts` |
| **AC-S3-04** | Acceptance | Participant downloads valid scoped RFC-4180 `.csv` containing only own records with matching completion rates, streaks, daily logs, and mood entries/summary. | `API-S3-02`, `UI-S3-02`, `E2E-S3-01` |
| **AC-S3-05** | Acceptance | Empty scope returns `204 No Content` (`X-Export-Empty: true`) and UI displays an informational non-error `role="status"` notice without downloading a blank file. | `API-S3-02`, `UI-S3-02` |
| **NFR-05/06/07** | Non-Functional | Query execution bounded per user without N+1 queries; WCAG 2.2 AA native `<dialog>` & `>= 44px` controls; zero horizontal overflow across `360px` / `768px` / `1280px`. | `export.controller.ts`, `CsvExportModal.tsx`, `E2E-S3-01` |

---

## 3. Data & CSV Generation Design (`server/src/utils/csv-export.ts`)

### 3.1. Scope, Dataset & Window Resolution
* **Datasets (`ExportDataset`)**: `'habits' | 'mood' | 'combined'` (default `'combined'`). Any other string -> `422 INVALID_EXPORT_DATASET`.
* **Scopes (`ExportScope`)**: `'month' | 'all' | 'custom'` (default `'month'`). Any other string -> `422 INVALID_EXPORT_SCOPE`.
* **Anchor Today**: Resolved via `resolveAnchorToday(req.query.date)` (capped at `UTC today + 1 day`, defaulting to `UTC today`).
* **Date Range `[rangeStart, rangeEnd]`**:
  * `scope === 'month'`: Parses `month` (`1–12`) and `year` (`1900–2100`) via `parseMoodMonthYear`; `rangeStart = UTC(year, month - 1, 1)`, `rangeEnd = UTC(year, month, 0)`.
  * `scope === 'custom'`: Requires valid `startDate` & `endDate` (`YYYY-MM-DD`, validated via `isValidIsoDateString` -> `422 INVALID_DATE_FORMAT`); rejects `endDate < startDate` with `422 INVALID_DATE_RANGE`.
  * `scope === 'all'`: Sets `rangeEnd = anchorToday` and `rangeStart` to the earliest `Habit.startDate` or `MoodEntry.entryDate` (capped `<= anchorToday`).
* **Upper Bound for Habit Evaluation**: `effectiveEnd = min(rangeEnd, anchorToday)`. Dates after `anchorToday` are never marked `'Missed'`.

### 3.2. Habit Metrics Parity & Activity Rows
* Filters to active habits (`isActive: true`, `userId: req.user.id`) whose active lifespan overlaps `[rangeStart, effectiveEnd]` (`habitStart <= effectiveEnd && (!habitEnd || habitEnd >= rangeStart)`).
* For each overlapping active habit:
  * **Streaks**: `computeHabitStreaks(habit, completedSet, anchorToday)` across full completed history (`habit-stats.ts` parity).
  * **Scheduled & Completed Days in Range**: Iterates dates `cursor` in `[max(rangeStart, habitStart), min(effectiveEnd, habitEnd ?? effectiveEnd)]`:
    - Checks `isHabitScheduledForDate(habit, cursor)` (`frequency.ts`).
    - Increments `scheduledDaysInRange`; if `completedSet.has(dateKey)`, increments `totalCompletedDays` and emits `'Completed'`, else emits `'Missed'`.
    - `completionRate = scheduledDaysInRange === 0 ? 0 : Math.min(100, Math.round((totalCompletedDays / scheduledDaysInRange) * 100))`.
  * **Daily Habit Activity Rows**: Sorted chronologically by `logDate` ascending, then habit title/id, with `Challenge Link` set to `'Challenge'` when `habit.programId !== null`, else `'Personal'`.

### 3.3. Mood Log & Qualitative Summary Parity
* Queries `MoodEntry` where `userId = req.user.id` and `entryDate` is within `[rangeStart, min(rangeEnd, anchorToday)]`, ordered by `entryDate` ascending.
* Calls `computeMonthlyMoodSummary(moodEntries)` from `mood.ts`:
  * `totalDaysLogged`: entry count in range.
  * `mostFrequentMood`: `${mostFrequentMoodEmoji} ${mostFrequentMoodLabel}` when `totalDaysLogged > 0`, or `'None'` when `0`.

### 3.4. RFC-4180 Escaping & Formula Neutralization
* `escapeCsvField(rawValue, options)`:
  * Converts `null` / `undefined` to `""`.
  * For string inputs, if index 0 matches `=`, `+`, `-`, or `@` (`SAFE_TEXT`), prefixes `'` (single quote) so spreadsheet clients do not interpret user text as executable formulas (`=SUM(...)`, `@cmd`, etc.), while leaving mood emojis, dates, and numbers untouched.
  * Wraps the value in `"..."` and doubles any embedded `"` (`""`) whenever the value contains `,`, `"`, `\r`, or `\n`.
* Rows are joined with `\r\n` (RFC-4180 standard CRLF) and prefixed with a **UTF-8 BOM (`\uFEFF`)** so Windows/macOS spreadsheet viewers (Excel, Calc) automatically decode multi-byte Unicode emojis cleanly without ANSI/CP-1252 mojibake.

### 3.5. Empty-State Detection
* `hasHabitData = overlappingActiveHabits.length > 0`
* `hasMoodData = moodEntriesInRange.length > 0`
* Returns empty (`null` CSV body -> HTTP `204 No Content`, header `X-Export-Empty: true`) when:
  * `dataset === 'habits' && !hasHabitData`
  * `dataset === 'mood' && !hasMoodData`
  * `dataset === 'combined' && !hasHabitData && !hasMoodData`

### 3.6. Exact CSV Layout
* **Habit Progress Summary** *(when `dataset` is `'habits'` or `'combined'`)*:
  `Section,Habit Title,Category,Frequency,Start Date,End Date,Target Count,Total Completed Days,Scheduled Days in Range,Completion Rate (%),Current Streak,Highest Streak`
* **Daily Habit Activity Log** *(when `dataset` is `'habits'` or `'combined'`)*:
  `Section,Log Date,Habit Title,Category,Completion Status,Challenge Link`
* **Daily Mood Tracker Log & Summary** *(when `dataset` is `'mood'` or `'combined'`)*:
  `Section,Entry Date,Mood Emoji,Mood Label,Daily Reflection Entry`  
  `Mood Summary,Total Days Logged,<count>,Most Frequent Mood,<emoji + label | None>`

---

## 4. API Contract (`API-S3-04`: `GET /api/export/csv`)

* **Mount Path**: `app.use('/api/export', exportRoutes)` in `server/src/app.ts`.
* **Middleware**: `requireAuth` (`401 UNAUTHORIZED`), `requireRole([Role.PARTICIPANT], 'PARTICIPANT_ROLE_REQUIRED')` (`403 PARTICIPANT_ROLE_REQUIRED`).
* **Query Parameters**:
  * `scope`: `'month' | 'all' | 'custom'` (default `'month'`)
  * `dataset`: `'habits' | 'mood' | 'combined'` (default `'combined'`)
  * `month`: integer `1–12` (for `scope=month`)
  * `year`: integer `1900–2100` (for `scope=month`)
  * `startDate`, `endDate`: `YYYY-MM-DD` (required for `scope=custom`)
  * `date`: optional `YYYY-MM-DD` local-date anchor (capped at `UTC today + 1 day`)
* **Validation Errors (`422`)**:
  * `INVALID_EXPORT_SCOPE`
  * `INVALID_EXPORT_DATASET`
  * `INVALID_MONTH` / `INVALID_YEAR`
  * `INVALID_DATE_FORMAT` / `INVALID_DATE_RANGE`
* **Success (`200 OK`)**:
  * `Content-Type: text/csv; charset=utf-8`
  * `Content-Disposition: attachment; filename="habitless-export-<habitsandactivities|moodtracker|combined>-YYYY-MM-DD.csv"`
* **Empty Scope (`204 No Content`)**:
  * `X-Export-Empty: true` with empty body.

---

## 5. Client Architecture & UI Integration (`UI-S3-02`)

### 5.1. `client/src/services/export.service.ts`
* `downloadCsvExport(options: CsvExportRequestOptions): Promise<CsvExportResult>`
  * Issues `GET /api/export/csv?...` with `credentials: 'include'`.
  * Handles `204 No Content` (`res.status === 204`) cleanly without reading JSON or triggering download -> returns `{ empty: true, filename: null }`.
  * On `200 OK`: reads `text()` / `blob()`, parses filename from `Content-Disposition` (fallback `habitless-export-<habitsandactivities|moodtracker|combined>-${anchorDate}.csv`), and triggers browser download via `Blob` + `<a download>`, returning `{ empty: false, filename }`.
  * On `!res.ok`: parses server error JSON and throws typed `ExportApiError`.

### 5.2. `client/src/components/CsvExportModal.tsx`
* Built using native `<dialog>` opened via `showModal()` (with open-attribute fallback for jsdom test environments), `<h1>` title (`aria-labelledby`), close `×` button (`>= 44px`), Escape/Cancel handling, and `overscroll-behavior: contain` styling.
* Controls:
  * **Scope radio group / selector**: `Current Month`, `All-Time`, `Custom Date Range` (conditionally revealing `Start Date` and `End Date` `<input type="date">`).
  * **Dataset radio group / selector**: Ordered `Habit Progress & Activity Logs` -> `Mood Tracker Logs` -> `Combined Report (Habit Activity logs + Mood Tracker)`, auto-selected to match the active page (`Habit Progress & Activity Logs` on `/calendar` and `/habits`; `Mood Tracker Logs` on `/mood`), while allowing manual selection override.
  * Inline `role="alert"` validation if custom range is incomplete or `endDate < startDate`, or if API returns an error.
  * Informational `role="status"` notice on `204 No Content` (`"No habit or mood data found to export for the selected range."`) and confirmation notice on download.

### 5.3. Trigger Wiring
* **`HabitCalendarPage.tsx`** & **`CalendarMatrix.tsx`**: Tracks active calendar month/year via `onMonthChange` callback and places **Export CSV** in the page toolbar above/alongside `CalendarMatrix`.
* **`HabitsDirectoryPage.tsx`**: Places **Export CSV** alongside **Back to Calendar** in the header action bar.
* **`MoodTrackerPage.tsx`**: Places **Export CSV** alongside the month navigator controls in the header card, defaulting `Current Month` to the viewed mood month/year.

---

## 6. Testing & Verification Matrix

| Test ID | Scope | Target File | Required Verification Coverage |
| :--- | :--- | :--- | :--- |
| **UT-S3-02** | Server Unit | `server/tests/sprint-03/csv-export.test.ts` | RFC-4180 quoting (`"`, `,`, `\r\n`), formula-prefix sanitization (`=`, `+`, `-`, `@`) while keeping emojis intact, Habit Progress Summary parity (`frequency.ts` + `habit-stats.ts` streaks/rates), Daily Activity rows (`Completed`/`Missed`, `Challenge`/`Personal`), Mood Log + Summary rows (`Total Days Logged`, `Most Frequent Mood`), empty-state checks across `habits`/`mood`/`combined`. |
| **API-S3-02** | Server API | `server/tests/sprint-03/export.api.test.ts` | `401` unauthenticated, `403 PARTICIPANT_ROLE_REQUIRED` for Manager, `200 OK` CSV headers & body across `scope=month|all|custom` and `dataset=habits|mood|combined`, cross-participant data isolation, `422` validation (`INVALID_EXPORT_SCOPE`, `INVALID_EXPORT_DATASET`, `INVALID_DATE_FORMAT`, `INVALID_DATE_RANGE`), and `204 No Content` (`X-Export-Empty: true`) on empty ranges. |
| **UI-S3-02** | Client UI | `client/tests/sprint-03/CsvExport.test.tsx` | **Export CSV** triggers on `/calendar`, `/habits`, and `/mood`; scope/dataset switching (`Current Month`, `All-Time`, `Custom Date Range`); custom date range client validation alert; `200 OK` blob download trigger; `204 No Content` `role="status"` empty notice; API error `role="alert"`. |
| **E2E-S3-01** | End-to-End | `e2e/sprint-03/mood-export.spec.ts` | Extends existing Mood Tracker E2E journey with Export CSV steps on `/mood` and `/calendar`, triggering Combined `.csv` download and verifying filename pattern & persisted habit/mood content, plus viewport overflow checks (`360px`, `768px`, `1280px`). |

---

## 7. Sign-Off & Approvals

| Role | Name | Status | Timestamp |
| :--- | :--- | :---: | :--- |
| **Feature Author** | Iris | **APPROVED** | 2026-12-11 11:15 (ICT) |
| **Teammate Reviewer** | Maimoona Aziz | **PENDING PR REVIEW** | — |
