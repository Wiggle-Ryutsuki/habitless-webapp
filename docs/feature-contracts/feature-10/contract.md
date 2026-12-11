# Feature 10 Engineering Contract: Daily Mood Tracker Page (`/mood`)

**Feature ID**: FEATURE-HL-10  
**Target Branch**: `feature/10-mood-tracker`  
**Status**: Approved for Implementation  
**Version**: 1.1  
**Parent Specifications**:
- [`docs/sprint-03/specification.md`](../../sprint-03/specification.md) (`SPEC-HL-03`, v1.0)
- [`docs/sprint-03/api-spec.md`](../../sprint-03/api-spec.md) (`API-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/ui-spec.md`](../../sprint-03/ui-spec.md) (`UI-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/tests.md`](../../sprint-03/tests.md) (`TEST-HL-03`, v1.0)
- [`docs/sprint-03/habitless_sprint3_draft.pdf`](../../sprint-03/habitless_sprint3_draft.pdf) (pp. 1–2, 4–5)

---

## 1. Purpose, Scope, and Explicit Exclusions

### 1.1. Purpose & Deliverables
Feature 10 delivers the participant-only **Daily Mood Tracker Page** (`/mood`), enabling participants to log daily emotional states with face emojis (human/smiley faces, animal faces, and skull faces) and optional reflection notes on a Monday–Sunday monthly calendar grid, review their monthly mood summary strip, and edit or delete past/current-day logs. It integrates directly with existing repository modules (`server/prisma/schema.prisma`, `requireAuth`/`requireRole`, `errorHandler.ts`, `dashboard-calc.ts`, `Header.tsx`, `App.tsx`, and `theme.css`).

It delivers five cohesive workstreams:
1. **Navigation Shell & Protected Routing (`client/src/components/Header.tsx`, `client/src/App.tsx` — `FR-S3-01`)**:
   - Adds the **`Mood Tracker`** (`/mood`) navigation link to the `PARTICIPANT` desktop navigation bar and mobile drawer alongside `Habit Calendar`, `Dashboard`, `Habits`, and `Challenges` (preserving all existing navigation links and role separation for `PROGRAM_MANAGER`).
   - Registers `<Route path="/mood" element={<ProtectedRoute allowedRoles={['PARTICIPANT']}><MoodTrackerPage /></ProtectedRoute>} />` in `client/src/App.tsx`.
2. **Additive Database Schema & Prisma Migration (`server/prisma/schema.prisma`)**:
   - Adds `MoodEntry` (`@@map("mood_entries")`) with `@@unique([userId, entryDate])`, `@@index([userId, entryDate])`, `entryDate @db.Date`, `moodEmoji @db.VarChar(32)`, optional `moodLabel String? @db.VarChar(60)`, and `note @default("") @db.VarChar(300)`, plus `moodEntries MoodEntry[]` on `User` (`onDelete: Cascade`).
3. **Mood Domain Utility (`server/src/utils/mood.ts` — `BR-S3-01`, `UT-S3-01`)**:
   - Defines the 7 default quick-select mood presets (`😊 Happy`, `😌 Calm`, `🤩 Excited`, `😐 Neutral`, `😴 Tired`, `😔 Sad`, `😤 Stressed`) alongside the complete **face-only static emoji catalog** (`FACE_EMOJI_CATALOG`: human/smiley face expressions, animal face emojis, and skull faces `💀`/`☠️`, with no hand/body gestures) and human-readable `moodLabel` values.
   - Implements optional reflection note normalization (`0–300` trimmed chars, normalizing omitted/`null`/whitespace-only input to `""`), strict ISO date and future-date guards (`entryDate <= anchorToday`), and deterministic monthly summary calculation (`totalDaysLogged`, `mostFrequentMoodEmoji`, `mostFrequentMoodLabel`, tie-broken by most recent `entryDate`).
4. **Mood REST API (`server/src/controllers/mood.controller.ts`, `server/src/routes/mood.routes.ts`, `server/src/app.ts` — `API-S3-01`–`API-S3-03`)**:
   - Mounts `/api/mood` in `server/src/app.ts` protected by `requireAuth` and `requireRole([Role.PARTICIPANT], 'PARTICIPANT_ROLE_REQUIRED')`.
   - Implements `GET /api/mood`, `PUT /api/mood/:date`, `POST /api/mood` (upsert alias), and `DELETE /api/mood/:date` strictly scoped to `req.user.id`.
5. **Mood Tracker UI & Client Service (`client/src/pages/MoodTrackerPage.tsx`, `client/src/components/MoodEntryModal.tsx`, `client/src/services/mood.service.ts`, `client/src/types/mood.ts` — `UI-S3-01`)**:
   - Renders the `< Month YYYY >` navigator, **Monthly Mood Summary Strip** (**Total Days Logged** and **Most Frequent Mood Emoji**, omitting numeric averages), and 7-column Mon–Sun calendar grid (`+` unlogged past/current triggers, logged emoji + label cells, `aria-current="date"` on today, disabled future dates).
   - Provides `MoodEntryModal.tsx` with the 7 default quick-select buttons, an expandable/searchable **face-only emoji library**, optional `0–300` char reflection `<textarea>` with live counter, inline `role="alert"` validation, Save/Cancel, and Delete with confirmation.

### 1.2. Approved Spec Amendments vs. Draft (`SPEC-HL-03` Sec. 2.2)
Feature 10 strictly enforces the harmonized Sprint 3 decisions approved in `docs/sprint-03/specification.md` (Sec. 2.2), which supersede conflicting/draft wording in `habitless_sprint3_draft.pdf` (Sec. 2.1):
* **Optional Daily Reflection Note (`2026-12-10` PO Decision)**: `habitless_sprint3_draft.pdf` Sec. 2.1 originally described `note` as mandatory (`1–300` chars, rejecting empty notes with `422`). By approved amendment (`SPEC-HL-03` Sec. 2.2), `note` is **optional** (`0–300` chars after `.trim()`). Omitted, `null`, or whitespace-only notes save cleanly as `""` so users are not forced to write text on every mood log; non-string values or trimmed lengths `> 300` return `422 INVALID_MOOD_NOTE`.
* **Default 7 Presets + Expanded Face-Only Emoji Library**: The 7 curated presets (`😊`, `😌`, `🤩`, `😐`, `😴`, `😔`, `😤`) serve as the default quick-select buttons, while both UI and API accept any single emoji from the full **face-only static emoji catalog** (human/smiley face expressions, animal face emojis, and skull face emojis `💀`/`☠️`, while rejecting hand/body gestures, non-face objects, food, hearts, flags, multi-emoji strings, and text with `422 INVALID_MOOD_EMOJI`).
* **Qualitative Summary Only (No Numeric Average Score)**: Reconciling duplicate bullets in `habitless_sprint3_draft.pdf` Sec. 2.1, the Monthly Mood Summary Strip and `GET /api/mood` summary output **Total Days Logged** and **Most Frequent Mood Emoji** (+ label), intentionally omitting any numeric `1–5` average mood score.

### 1.3. Explicit Exclusions (Strict Scope Boundary)
All capabilities outside Feature 10 are strictly excluded from `feature/10-mood-tracker`:
* **Excluded Feature 11 (`feature/11-csv-export`)**:
  - Do **not** implement `server/src/utils/csv-export.ts`, `server/src/routes/export.routes.ts`, `GET /api/export/csv`, `CsvExportModal.tsx`, or **Export CSV** buttons on `/calendar`, `/habits`, or `/mood`.
* **Excluded Feature 12 (`feature/12-account-security-password`)**:
  - Do **not** implement `server/src/utils/password-strength.ts`, `PUT /api/auth/password`, `AccountSecurityModal.tsx` / `/account/security`, or the **Account / Security** trigger in `Header.tsx`.
* **Excluded Existing & Unchanged Modules**:
  - No email/SMS reminders, no bug report submission form, no Program Manager active participant roster removal/deactivation.
  - No modifications to existing habit/challenge/manager models (`Habit`, `HabitLog`, `DailyNote`, `ChallengeProgram`, `ProgramActivity`, `ProgramEnrollment`, `ChallengeRating`, `ChallengeComment`), `AuthForm.tsx`, `/api/auth/*`, `/api/habits/*`, `/api/tracking/*`, `/api/challenges/*`, `/api/manager/*`, `/api/health`, `/api/ready`, `palette-validator.ts`, or `ColorPicker.tsx`.

---

## 2. Requirements & Acceptance Criteria Traceability

| ID | Category | Description | Feature-10 Implementation Target |
| :--- | :--- | :--- | :--- |
| **FR-S3-01** | Functional | Navigation & Monthly Mood Calendar Grid (`/mood`) | Participant `Header.tsx` `Mood Tracker` link (`/mood`) in desktop nav + mobile drawer; `App.tsx` `PARTICIPANT` route; `MoodTrackerPage.tsx` `< Month YYYY >` navigator + Mon–Sun grid with `+` unlogged triggers, logged face emojis, `aria-current="date"` on today, and disabled future dates. |
| **FR-S3-02** | Functional | Mood Entry CRUD & Optional Reflection | `MoodEntryModal.tsx` + `mood.controller.ts` (`PUT /api/mood/:date`, `POST /api/mood`, `DELETE /api/mood/:date`) offering 7 default presets + searchable face-only emoji library and optional `0–300` char trimmed reflection note (`""` when blank), rejecting future dates (`422 FUTURE_DATE_NOT_ALLOWED`). |
| **FR-S3-03** | Functional | Monthly Mood Summary Strip | `mood.ts` summary aggregator + `GET /api/mood` `summary` + `MoodTrackerPage.tsx` summary strip showing **Total Days Logged** and **Most Frequent Mood Emoji** (+ label), updating immediately on create, edit, delete, and month navigation. |
| **BR-S3-01** | Business Rule | Uniqueness, Face-Emoji Allowlist, Optional Note, Date Guards & Tie-Breaking | One `MoodEntry` per `(userId, entryDate)` (`@db.Date`), `PARTICIPANT` ownership isolation, face-only emoji allowlist (`422 INVALID_MOOD_EMOJI`), optional `0–300` char trimmed note (`422 INVALID_MOOD_NOTE`), `entryDate <= anchorToday` (`422 FUTURE_DATE_NOT_ALLOWED`), and tie-break by most recent `entryDate`. |
| **API-S3-01** | API Contract | `GET /api/mood` | Monthly entries + `summary` (`totalDaysLogged`, `mostFrequentMoodEmoji`, `mostFrequentMoodLabel`) scoped to `req.user.id`. |
| **API-S3-02** | API Contract | `PUT /api/mood/:date` *(and `POST /api/mood`)* | Creates (`201 Created`) or updates (`200 OK`) `(req.user.id, entryDate)` mood entry with face emoji and optional `note`. |
| **API-S3-03** | API Contract | `DELETE /api/mood/:date` | Deletes caller's mood entry for `:date` (`204 No Content`, or `404 MOOD_ENTRY_NOT_FOUND`). |
| **UI-S3-01** | UI Specification | `MoodTrackerPage` & `MoodEntryModal` | `MoodTrackerPage.tsx`, `MoodEntryModal.tsx`, `mood.service.ts`, `client/src/types/mood.ts`. |
| **AC-S3-01** | Acceptance | Mood Calendar & Future-Date Guard | Authenticated Participant navigates via `Mood Tracker` to `/mood`; logged dates show stored face emoji, unlogged past/current dates show `+`, and future dates (`> today`) are disabled in UI and return `422 FUTURE_DATE_NOT_ALLOWED` on API. |
| **AC-S3-02** | Acceptance | Mood CRUD & Optional Reflection Validation | Saving without a face emoji is blocked inline (`role="alert"`) and via `422 INVALID_MOOD_EMOJI`; non-face emojis/text return `422`; trimmed `note > 300` chars is blocked inline and via `422 INVALID_MOOD_NOTE`; valid default or extended face emoji + optional `0–300` char note (including omitted/blank -> `""`) persists and supports `PUT` edits and `DELETE` removal with strict user isolation. |
| **AC-S3-03** | Acceptance | Monthly Mood Summary Strip | Monthly Mood Summary Strip renders accurate **Total Days Logged** and **Most Frequent Mood Emoji** across fetches, creates, edits, deletes, and month switches (zero numeric average score). |
| **UT-S3-01, API-S3-01, UI-S3-01, E2E-S3-01** *(Mood slice)* | Verification | Unit, API, UI & E2E Tests | `server/tests/sprint-03/mood.test.ts`, `server/tests/sprint-03/mood.api.test.ts`, `client/tests/sprint-03/MoodTracker.test.tsx`, `e2e/sprint-03/mood-export.spec.ts` (mood tracker journey scoped to Feature 10). |

---

## 3. Data Design, Migration & Domain Invariants (`BR-S3-01`)

### 3.1. Prisma Schema & Additive Migration (`server/prisma/schema.prisma`)
Feature 10 requires **one additive Prisma migration** (no destructive alterations to existing tables or columns):

1. **`User` model extension** (inside existing `model User` in `server/prisma/schema.prisma`):
   ```prisma
   moodEntries     MoodEntry[]
   ```
2. **New `MoodEntry` model (`@@map("mood_entries")`)**:
   ```prisma
   model MoodEntry {
     id        Int      @id @default(autoincrement())
     userId    Int
     user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
     entryDate DateTime @db.Date
     moodEmoji String   @db.VarChar(32)
     moodLabel String?  @db.VarChar(60)
     note      String   @default("") @db.VarChar(300)
     createdAt DateTime @default(now())
     updatedAt DateTime @updatedAt

     @@unique([userId, entryDate])
     @@index([userId, entryDate])
     @@map("mood_entries")
   }
   ```
3. **Database & Ownership Invariants**:
   - `@@unique([userId, entryDate])` enforces at most one mood record per participant per UTC calendar date (`@db.Date`).
   - `moodEmoji` uses `@db.VarChar(32)` to safely store multi-codepoint Unicode ZWJ face sequences (e.g., `😮‍💨`, `😵‍💫`, `😶‍🌫️`) without truncation.
   - `note` uses `@default("") @db.VarChar(300)` to enforce non-null empty-string normalization for omitted/blank notes and DB-level length protection.
   - `onDelete: Cascade` removes participant mood entries cleanly if a user record is deleted; all queries and mutations filter explicitly by `userId: req.user.id`.

### 3.2. Mood Domain Utility (`server/src/utils/mood.ts`)

#### A. Default 7 Quick-Select Presets + Full Face-Only Emoji Library
* **Default Quick-Select Presets** (ordered first in client quick-select bar and exported for reuse):
  1. `😊` — `Happy`
  2. `😌` — `Calm`
  3. `🤩` — `Excited`
  4. `😐` — `Neutral`
  5. `😴` — `Tired`
  6. `😔` — `Sad`
  7. `😤` — `Stressed`
* **Extended Face-Only Emoji Catalog (`FACE_EMOJI_CATALOG`)**:
  - Implemented as an **explicit static lookup table** (`FACE_EMOJI_CATALOG: ReadonlyArray<{ emoji: string; label: string; keywords: string[]; isDefault?: boolean }>`) shared/mirrored between `server/src/utils/mood.ts` and `client/src/constants/moodEmojis.ts`, covering:
    1. **All human/smiley face expressions**: Unicode Emoticons face expressions (`😀`–`🙄`, `😐`–`😶`, etc.), supplemental face expressions (`🤐`–`🤗`, `🤠`–`🤯`, `🥰`–`🥺`, `🫠`–`🫨`, `☺`/`☺️`, `☹`/`☹️`), and standard face ZWJ sequences (`😮‍💨`, `😵‍💫`, `😶‍🌫️`).
    2. **All animal face emojis**: Cat-face expressions (`😺`, `😸`, `😹`, `😻`, `😼`, `😽`, `🙀`, `😿`, `😾`) and standard animal face emojis (`🐶`, `🐱`, `🐭`, `🐹`, `🐰`, `🦊`, `🐻`, `🐼`, `🐻‍❄️`, `🐨`, `🐯`, `🦁`, `🐮`, `🐷`, `🐸`, `🐵`, `🙈`, `🙉`, `🙊`, `🐺`, `🦝`, `🦄`, `🐴`, `🐔`, `🐧`, etc.).
    3. **Skull face emojis**: `💀` (`Skull`) and `☠️` (`Skull and Crossbones`).
  - **Variation-Selector (`U+FE0F`) Normalization**: Lookup normalizes optional trailing/internal `U+FE0F` selectors (for example `☠` / `☠️`, `☺` / `☺️`, `☹` / `☹️`, `😶‍🌫` / `😶‍🌫️`) so either valid presentation resolves cleanly to the canonical `emoji` + `moodLabel` stored in `MoodEntry`.
  - Strictly **excludes** hand gestures (`🤙`, `🤞`, `👍`, `🙏`, `👋`), body/person gestures (`🤦`, `🤷`, `🙅`, `🙆`), non-face objects (`🚀`), food (`🍕`), hearts (`❤️`), flags, multi-emoji strings, and plain ASCII text—returning HTTP `422 INVALID_MOOD_EMOJI`.
  - Every catalog entry deterministically resolves to a non-empty human-readable `moodLabel` (e.g., `Happy`, `Calm`, `Pleading`, `Cat Smirk`, `Fox Face`, `Skull`) without relying on runtime locale dependencies, and the client face picker searches/filters cleanly across all catalog labels and keywords so every selectable UI emoji passes server validation 1:1.

#### B. Optional Note Normalization (`BR-S3-01`)
* Input `note` may be `undefined`, `null`, or `string`:
  - If `note === undefined || note === null`: normalize to `""`.
  - If `typeof note !== 'string'`: throw/reject `422 INVALID_MOOD_NOTE` (`"Reflection note must be a string."`).
  - Trim leading and trailing whitespace: `const trimmed = note.trim()`.
  - If `trimmed.length > 300`: reject `422 INVALID_MOOD_NOTE` (`"Reflection note must not exceed 300 characters."`).
  - If `trimmed.length === 0`: normalize and store `""`.
  - Otherwise store `trimmed`.

#### C. Date Validation & Future-Date Guard (`BR-S3-01`)
* Reuses `isValidIsoDateString` and `toUtcMidnight` from `server/src/utils/dashboard-calc.ts` (avoiding duplicate date-validation logic).
* Rejects malformed or rollover dates (e.g., `2026-02-31`, `2026-13-01`) with `422 INVALID_DATE_FORMAT`.
* **Anchor Today Comparison (`anchorToday`)**:
  - Resolves `anchorToday` from the optional `?date=YYYY-MM-DD` query parameter (sent by the client via `new Date().toLocaleDateString('en-CA')`, matching `HabitStatsPage.tsx`), **capped at `UTC today + 1 day`** (`min(parsedDate, utcTodayPlusOneDay)`) to safely support eastern timezones (e.g., `UTC+7`), or defaulting to **`UTC today`** when `?date` is omitted.
  - Evaluates `entryDate > anchorToday` and throws `AppError(422, 'FUTURE_DATE_NOT_ALLOWED', 'Cannot log mood for a future date.')` whenever `entryDate` exceeds `anchorToday`. (This keeps tests deterministic when passing valid local/anchor dates within the `+1 day` tolerance while preventing spoofing arbitrary future calendar dates.)

#### D. Monthly Summary Computation (`computeMonthlyMoodSummary`)
* Input: array of month `MoodEntry` records (`{ entryDate, moodEmoji }`).
* Outputs `{ totalDaysLogged, mostFrequentMoodEmoji, mostFrequentMoodLabel }`:
  - `totalDaysLogged`: `entries.length`.
  - If `entries.length === 0`: `{ totalDaysLogged: 0, mostFrequentMoodEmoji: null, mostFrequentMoodLabel: null }`.
  - Otherwise counts occurrences per `moodEmoji` and tracks each emoji's latest `entryDate` (`YYYY-MM-DD`). Selects the emoji with the highest count; if tied, breaks ties deterministically by the **most recent logged `entryDate`** in that month. Resolves `mostFrequentMoodLabel` from the face emoji catalog.

---

## 4. API Contract (`API-S3-01`, `API-S3-02`, `API-S3-03`)

All endpoints mount under `/api/mood` in `server/src/app.ts` via `server/src/routes/mood.routes.ts`, applying:
* `router.use(requireAuth)` -> `401 UNAUTHORIZED` when unauthenticated (`server/src/middleware/auth.ts`).
* `router.use(requireRole([Role.PARTICIPANT], 'PARTICIPANT_ROLE_REQUIRED'))` -> `403 PARTICIPANT_ROLE_REQUIRED` when called by `PROGRAM_MANAGER`.
* Error responses use the existing `AppError` + `errorHandler.ts` JSON envelope:
  ```json
  {
    "error": {
      "code": "ERROR_CODE",
      "message": "Human-readable description",
      "fieldErrors": [{ "field": "fieldName", "message": "Validation detail" }],
      "correlationId": "hl-req-..."
    }
  }
  ```

### 4.1. `API-S3-01`: `GET /api/mood`
* **Purpose**: Return all `MoodEntry` items for the caller in the requested calendar month/year plus the monthly emoji summary (`FR-S3-01`, `FR-S3-03`).
* **Query Parameters**:
  * `month` (optional integer `1–12`; defaults to month of resolved `today`, or current UTC month).
  * `year` (optional integer `1900–2100`; defaults to year of resolved `today`, or current UTC year).
  * `date` (optional `YYYY-MM-DD` anchor for `today` from client local date `en-CA`, capped at `UTC today + 1 day`; defaults to current UTC `YYYY-MM-DD`).
* **Validation Errors (`422`)**:
  * `INVALID_MONTH` — non-integer or outside `1..12`.
  * `INVALID_YEAR` — non-integer or outside `1900..2100`.
  * `INVALID_DATE_FORMAT` — invalid `date` format or calendar rollover.
* **Query Range**: Fetches `MoodEntry` where `userId = req.user.id` and `entryDate >= UTC(year, month - 1, 1)` and `entryDate <= UTC(year, month, 0)`, ordered by `entryDate: 'asc'`.
* **Response `200 OK`**:
  ```json
  {
    "month": 12,
    "year": 2026,
    "today": "2026-12-10",
    "entries": [
      {
        "id": 14,
        "entryDate": "2026-12-09",
        "moodEmoji": "😊",
        "moodLabel": "Happy",
        "note": "Finished my weekly cardio target and felt energized.",
        "createdAt": "2026-12-09T13:10:00.000Z",
        "updatedAt": "2026-12-09T13:10:00.000Z"
      },
      {
        "id": 15,
        "entryDate": "2026-12-10",
        "moodEmoji": "🥺",
        "moodLabel": "Pleading",
        "note": "",
        "createdAt": "2026-12-10T08:00:00.000Z",
        "updatedAt": "2026-12-10T08:00:00.000Z"
      }
    ],
    "summary": {
      "totalDaysLogged": 2,
      "mostFrequentMoodEmoji": "🥺",
      "mostFrequentMoodLabel": "Pleading"
    }
  }
  ```
  *(When `totalDaysLogged === 0`, `entries` is `[]` and `mostFrequentMoodEmoji` & `mostFrequentMoodLabel` are `null`. Numeric average mood scores are omitted.)*

### 4.2. `API-S3-02`: `PUT /api/mood/:date` *(and `POST /api/mood` Upsert Alias)*
* **Purpose**: Create or update the participant's mood entry for a past/current calendar date (`FR-S3-02`, `BR-S3-01`).
* **Request Formats**:
  * `PUT /api/mood/:date` *(optional `?date=YYYY-MM-DD` client local-date anchor, capped at `UTC today + 1 day`)*:
    ```json
    {
      "moodEmoji": "😌",
      "note": "Quiet evening reading."
    }
    ```
  * `POST /api/mood` *(upsert alias; optional `?date=YYYY-MM-DD` client local-date anchor, capped at `UTC today + 1 day`)*:
    ```json
    {
      "entryDate": "2026-12-10",
      "moodEmoji": "😌",
      "note": ""
    }
    ```
  * `note` is optional in both endpoints (`undefined`, `null`, or blank whitespace normalizes to `""`).
* **Validation Errors (`422`)**:
  * Invalid/missing/rollover `:date` param, `entryDate`, or `?date` query anchor -> `422 INVALID_DATE_FORMAT`
  * `entryDate > anchorToday` (where `anchorToday = min(queryDate, UTC today + 1 day)` or `UTC today` if `?date` omitted) -> `422 FUTURE_DATE_NOT_ALLOWED`
  * `moodEmoji` missing, non-string, multi-emoji, or outside allowed face-only catalog -> `422 INVALID_MOOD_EMOJI`
  * `note` provided as non-null non-string, or `note.trim().length > 300` -> `422 INVALID_MOOD_NOTE`
* **Status & Response DTO**:
  * Checks if `(userId: req.user.id, entryDate)` already exists; performs `prisma.moodEntry.upsert(...)`.
  * Returns **`201 Created`** when creating a new row, or **`200 OK`** when updating an existing row:
  ```json
  {
    "id": 14,
    "entryDate": "2026-12-09",
    "moodEmoji": "😌",
    "moodLabel": "Calm",
    "note": "Quiet evening reading.",
    "createdAt": "2026-12-09T13:10:00.000Z",
    "updatedAt": "2026-12-10T08:05:00.000Z"
  }
  ```

### 4.3. `API-S3-03`: `DELETE /api/mood/:date`
* **Purpose**: Delete the caller's mood entry for `:date` (`FR-S3-02`).
* **Validation & Ownership**:
  * Invalid or rollover `:date` -> `422 INVALID_DATE_FORMAT`.
  * Deletes where `{ userId: req.user.id, entryDate }`.
  * If no matching row exists for `(req.user.id, entryDate)` (including dates belonging only to another participant) -> **`404 MOOD_ENTRY_NOT_FOUND`**.
* **Response**: **`204 No Content`** (empty body).

### 4.4. Client Service & Types (`client/`)
* **`client/src/types/mood.ts`**:
  * `MoodEmojiOption`: `{ emoji: string; label: string; keywords: string[]; isDefault?: boolean }`
  * `MoodEntry`: `{ id: number; entryDate: string; moodEmoji: string; moodLabel: string; note: string; createdAt: string; updatedAt: string }`
  * `MonthlyMoodSummary`: `{ totalDaysLogged: number; mostFrequentMoodEmoji: string | null; mostFrequentMoodLabel: string | null }`
  * `MoodMonthResponse`: `{ month: number; year: number; today: string; entries: MoodEntry[]; summary: MonthlyMoodSummary }`
  * `UpsertMoodPayload`: `{ moodEmoji: string; moodLabel?: string | null; note?: string }`
* **`client/src/services/mood.service.ts`**:
  * Uses `credentials: 'include'` and a dedicated `MoodApiError` (or normalized helper) compatible with `server/src/middleware/errorHandler.ts`: parses `error.fieldErrors` cleanly whether delivered as `Array<{ field: string; message: string }>` (canonical server envelope) or `Record<string, string>` (normalizing array entries into field-keyed lookup/display without relying on `habits.service.ts`'s `Record<string, string>` assumption).
  * `fetchMoodMonth(month: number, year: number, date?: string): Promise<MoodMonthResponse>` -> `GET /api/mood`
  * `upsertMoodEntry(entryDate: string, payload: UpsertMoodPayload, anchorDate?: string): Promise<MoodEntry>` -> `PUT /api/mood/:date`
  * `deleteMoodEntry(entryDate: string): Promise<void>` -> `DELETE /api/mood/:date` *(handles `204 No Content` cleanly without calling `res.json()`)*

---

## 5. UI Specification & Component States (`UI-S3-01`, `Header.tsx`, `App.tsx`)

### 5.1. Visual Design Tokens (`client/src/styles/theme.css`)
All Feature 10 UI retains the Warm Natural Shell tokens (`UI-SPEC-HL-03` Sec. 1):
* `--walnut: #724319` — Page title, active `Mood Tracker` link in `Header.tsx`, month arrows, primary Save button, selected emoji ring/border, focus rings.
* `--light-coral: #d88180` — Destructive **Delete Entry** secondary/confirm styling and warning accents.
* `--powder-blush: #f7b1b0` — Main page background canvas.
* `--papaya-whip: #feeac7` — Card borders, Mon–Sun calendar header strip, subtle pill backgrounds.
* `--golden-sand: #cad182` — Logged mood indicator accents and summary strip badge highlights.
* `--color-surface: #ffffff`, `--color-text-main: #2d1c0b`, `--color-text-muted: #6b5e51`, `--color-error: #b3261e`, `--color-error-bg: #fdf2f2`.
* **Touch Targets & A11y**: Interactive day buttons, `<` / `>` month arrows, emoji picker tiles, and modal action buttons maintain `minHeight: 44px` (`minWidth: 44px` on square icon/emoji targets). Modals use `role="dialog"`, `aria-modal="true"`, Escape close handling, and inline `role="alert"` errors.

### 5.2. Navigation & Routing (`Header.tsx` & `App.tsx`)
* **`client/src/components/Header.tsx`**:
  * Inside `isParticipant` desktop `<nav className="desktop-nav">` and mobile drawer `<nav>`, insert `<Link to="/mood">Mood Tracker</Link>` after `Challenges` with active highlight (`location.pathname === '/mood'`) matching the existing link styles (`Habit Calendar`, `Dashboard`, `Habits`, `Challenges`).
  * Program Manager links (`Programs`, `Dashboard`, `Directory`) remain untouched.
* **`client/src/App.tsx`**:
  * Register `<Route path="/mood" element={<ProtectedRoute allowedRoles={['PARTICIPANT']}><MoodTrackerPage /></ProtectedRoute>} />`.

### 5.3. `MoodTrackerPage.tsx` (`/mood`) Layout
1. **Header & Month Navigator**:
   - Heading `<h1>Daily Mood Tracker</h1>` and subtitle (e.g., `"Reflect on your emotional wellbeing alongside your daily habits."`).
   - Month/year bar (`< Month YYYY >`) with accessible `Previous month` (`aria-label="Previous month"`) and `Next month` (`aria-label="Next month"`) buttons and formatted `Month YYYY` label (`November 2026`).
   - *(Note: **Export CSV** button is omitted here and added in Feature 11.)*
2. **Monthly Mood Summary Strip (`aria-label="Monthly mood summary"`)**:
   - Two side-by-side (or stacked on mobile) summary cards for the active month:
     - **Total Days Logged**: `{summary.totalDaysLogged} {summary.totalDaysLogged === 1 ? 'day logged' : 'days logged'}`
     - **Most Frequent Mood Emoji**: When `summary.mostFrequentMoodEmoji` is present, renders `{summary.mostFrequentMoodEmoji} {summary.mostFrequentMoodLabel}`; when `summary.totalDaysLogged === 0`, renders `"No mood entries yet"`.
   - Zero numeric average score is displayed.
3. **Monday–Sunday Emoji Calendar Grid**:
   - 7-column Mon–Sun header row (`Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`) with leading blank offset cells before day `1` matching `HabitStatsPage` Mon–Sun math (`(getUTCDay() === 0 ? 7 : getUTCDay()) - 1`).
   - Each date cell `1..daysInMonth` renders:
     - **Today**: Highlighted border + `aria-current="date"`.
     - **Logged Past/Current Date**: Displays day number, stored `moodEmoji`, and `moodLabel` badge/pill (`aria-label="YYYY-MM-DD: 😊 Happy"`). Clicking opens `MoodEntryModal` pre-populated for edit/delete.
     - **Unlogged Past/Current Date**: Displays day number and interactive `+` slot (`aria-label="Log mood for YYYY-MM-DD"`). Clicking opens `MoodEntryModal` in create mode.
     - **Future Date (`dateStr > today`)**: Rendered with muted opacity and `disabled` / `aria-disabled="true"` (cannot open modal).

### 5.4. `MoodEntryModal.tsx`
* **Header**: Formatted date title (e.g. `"Mood for December 10, 2026"`) and Close (`×`) button.
* **Read-Only View Card (`mode === 'view'`, when clicking a logged date)**:
  * Displays the stored `moodEmoji` + `moodLabel` and saved `note` (or `"No reflection note recorded."` fallback when empty) without exposing form inputs immediately.
  * Footer actions: **Delete Entry** (transitions to inline `"Delete this mood entry?"` -> **Confirm Delete** / **Keep Entry**) and **Edit** (transitions modal to editable `edit` mode pre-populated with `moodEmoji`, custom `moodLabel` if customized, and `note`), alongside the top-right `×` close button (`aria-label="Close modal"`).
* **Create / Edit Form (`mode === 'create' | 'edit'`)**:
  * **Emoji Picker (`role="radiogroup"`, `aria-label="Select mood emoji"`)**:
  * **Default 7 Quick-Select Presets**: Always visible at top as 7 labeled buttons (`😊 Happy`, `😌 Calm`, `🤩 Excited`, `😐 Neutral`, `😴 Tired`, `😔 Sad`, `😤 Stressed`) with `role="radio"` / `aria-checked`.
  * **Full Face-Only Emoji Library**: Toggle button (`"More Face Emojis"` / `"Hide Extra Faces"`) expands an optional keyword filter input (`aria-label="Search face emojis"`, e.g. `"anxious"`, `"fox"`, `"skull"`, `"grateful"`) and a scrollable grid of all allowed face-only emojis (human/smiley faces, animal faces such as cat faces `😺`–`😾`, `🐶`, `🦊`, `🐻`, and `💀`/`☠️`, with `44px × 44px` buttons carrying `aria-label` + `title`; zero hand/body gestures or non-face objects/food). When editing an existing entry that used a non-default face emoji, show the selected emoji prominently in the active selection preview badge.
* **Optional Custom Emotion Name** *(directly below the selected mood indicator)*:
  * `<label htmlFor="mood-label-input">Emotion Name (Optional)</label>`
  * `<input id="mood-label-input" type="text" maxLength={60} placeholder="{selectedLabel}" ... />` with live counter `{customLabel.length} / 60`. Leaving blank/omitted defaults to the selected emoji's canonical catalog name.
* **Daily Reflection Entry (Optional)**:
  * `<label htmlFor="mood-note-input">Daily Reflection (Optional)</label>`
  * `<textarea id="mood-note-input" maxLength={300} placeholder="How did today feel? (optional)" ... />`
  * Live character counter `{note.length} / 300`.
* **Client Validation & Actions**:
  * **Save Entry**: Disabled while submitting. If `!selectedEmoji`, blocks submit and renders inline `role="alert"` (`"Please select a mood emoji."`). Empty/blank `note` is valid and submits `""`. If `note.trim().length > 300`, shows inline `role="alert"`. Calls `upsertMoodEntry` (`PUT /api/mood/:date`) and refreshes/updates page state + monthly summary immediately.
  * **Delete Entry** *(edit mode only)*: Clicking `"Delete Entry"` transitions to inline confirmation (`"Delete this mood entry?"` -> **Confirm Delete** / **Keep Entry**), then calls `deleteMoodEntry` (`DELETE /api/mood/:date`) and refreshes/updates page state + monthly summary immediately.
  * **Cancel**: Closes modal without saving (also supports Escape key and backdrop click when not submitting).

### 5.5. Component UI State Matrix

| Screen / State | Visual & Interactive Behavior |
| :--- | :--- |
| **`MoodTrackerPage` Initial / Month Switch Loading** | Shows accessible `role="status"` loading indicator (`"Loading mood calendar..."`) while `GET /api/mood` is in flight. |
| **`MoodTrackerPage` Empty Month** | Summary Strip displays `0 days logged` and `"No mood entries yet"`; past/current dates display interactive `+` buttons; future dates are `disabled`. |
| **`MoodTrackerPage` Populated Month** | Summary Strip displays accurate **Total Days Logged** and **Most Frequent Mood Emoji** + label; logged dates display chosen face emojis + labels; unlogged past/current dates show `+`. |
| **`MoodTrackerPage` API Error** | Displays `role="alert"` error banner with **Retry** button (`minHeight: 44px`) that re-fetches `GET /api/mood`. |
| **`MoodEntryModal` Create vs. View Card vs. Edit** | Unlogged dates open in Create mode (no emoji selected, empty optional name/`note`). Logged dates open in a read-only **View Card** showing emoji, emotion label, reflection note (or `"No reflection note recorded."`), top-right `×` close button, **Edit**, and **Delete Entry** buttons; clicking **Edit** opens the pre-populated edit form (**Cancel** returns to the View Card; **Save Changes** persists updates). |
| **`MoodEntryModal` Delete Confirmation** | Requires explicit **Confirm Delete** click before issuing `DELETE /api/mood/:date`; shows inline `role="alert"` if deletion fails. |
| **`MoodEntryModal` Validation / Server Error** | Missing emoji, `note > 300`, `401`, or `422` (`FUTURE_DATE_NOT_ALLOWED`, `INVALID_MOOD_EMOJI`, `INVALID_MOOD_NOTE`) renders inline `role="alert"` inside modal without losing user input. |

---

## 6. Software Test Specification

### 6.1. Preserved Regression Suites
* All existing regression suites (`UT-01..04`, `API-01..25`, `UI-01..07`, `E2E-01..03`, `UT-S2-02..03`, `API-S2-01..08`, `UI-S2-01..06`, `E2E-S2-01`) must remain passing.
* Specifically, adding `<Link to="/mood">Mood Tracker</Link>` in `Header.tsx` preserves all existing role-scoped link assertions in `UI-S2-03` ([`client/tests/sprint-02/ParticipantDashboard.test.tsx`](../../../client/tests/sprint-02/ParticipantDashboard.test.tsx) lines 113–117: `Habit Calendar`, `Dashboard`, `Habits`, `Challenges`).

### 6.2. New Feature-10 Tests (`docs/sprint-03/tests.md`)

| Test ID | Tier | File Path | Key Assertions & Status Codes |
| :--- | :--- | :--- | :--- |
| **UT-S3-01** | Server Unit | `server/tests/sprint-03/mood.test.ts` | - Accepts all 7 default presets (`😊`, `😌`, `🤩`, `😐`, `😴`, `😔`, `😤`), extended human face expressions (`🥳`, `🥺`, `😮‍💨`), animal face emojis (`😺`, `😿`, `🐶`, `🦊`, `🐻`, `🐼`, `🐸`), and skull face emojis (`💀`, `☠️`), mapping each to its `moodLabel` and normalizing optional `U+FE0F` variation selectors (e.g., `☠` -> `☠️`, `☺` -> `☺️`).<br>- Rejects hand/body gestures (`🤙`, `🤦`, `🙏`), non-face objects/food/hearts/flags (`🍕`, `🚀`, `❤️`), multi-emoji strings (`😊😌`), empty string, and plain ASCII text.<br>- Treats `note` as optional (`undefined`, `null`, `""`, `"   "` -> `""`; trims surrounding spaces; rejects non-string or `trimmed.length > 300`).<br>- Validates `isValidIsoDateString`, enforces `?date` anchor capping at `UTC today + 1 day` (defaulting to `UTC today` when omitted), and rejects `entryDate > anchorToday`.<br>- Computes `totalDaysLogged` and deterministic `mostFrequentMoodEmoji` + `mostFrequentMoodLabel` (`null` on `0` entries; tie-broken by most recent `entryDate`; zero numeric average score). |
| **API-S3-01** | Server API | `server/tests/sprint-03/mood.api.test.ts` | - RBAC: `GET /api/mood`, `PUT /api/mood/:date`, `POST /api/mood`, `DELETE /api/mood/:date` return `401 UNAUTHORIZED` unauthenticated and `403 PARTICIPANT_ROLE_REQUIRED` for `PROGRAM_MANAGER`.<br>- `PUT /api/mood/:date` & `POST /api/mood`: returns `201 Created` on initial insert with default preset, extended human face emoji, animal face emoji (e.g., `🐶`, `😸`, `🦊`), or `💀`, alongside optional `note` (omitted/blank saved as `""`); returns `200 OK` on update of same `(userId, entryDate)`.<br>- Supports optional `?date=YYYY-MM-DD` anchor capped at `UTC today + 1 day` (e.g., eastern timezone `UTC+7` tolerance) and defaults to `UTC today` when omitted.<br>- Validation (`422`): rejects hand/person gestures (`🤙`, `🤦`, `🙏`) and non-face objects/food (`🍕`, `🚀`) with `INVALID_MOOD_EMOJI`; rejects non-string or `> 300` char note (`INVALID_MOOD_NOTE`), rollover date (`INVALID_DATE_FORMAT`), and `entryDate > anchorToday` (`FUTURE_DATE_NOT_ALLOWED`).<br>- `GET /api/mood?month=12&year=2026&date=2026-12-10`: filters strictly to caller's rows, sorts by `entryDate`, returns accurate `summary` (`totalDaysLogged`, `mostFrequentMoodEmoji`, `mostFrequentMoodLabel`); rejects invalid `month`/`year`/`date` (`422`).<br>- `DELETE /api/mood/:date`: deletes caller's entry (`204 No Content`), returns `404 MOOD_ENTRY_NOT_FOUND` for missing dates or dates owned by another participant (cross-user isolation). |
| **UI-S3-01** | Client UI | `client/tests/sprint-03/MoodTracker.test.tsx` | - Verifies `Header` renders `Mood Tracker` link (`/mood`) for `PARTICIPANT` (and omits for `PROGRAM_MANAGER`).<br>- Renders `< Month YYYY >` navigator, Mon–Sun grid, `+` buttons on unlogged past/current dates, logged face emojis + labels, `aria-current="date"` on today, disabled future dates, and **Monthly Mood Summary Strip** (`Total Days Logged`, `Most Frequent Mood Emoji`, `"No mood entries yet"` empty state).<br>- `MoodEntryModal`: opens logged dates as a read-only View Card (top-right `×` close, **Edit**, and **Delete Entry** — no **Exit** button); transitions on **Edit** to editable form with 7 default presets, searchable **More Face Emojis** grid, optional **Emotion Name (Optional)** (`0–60` chars, defaulting to selected emoji name), and optional `note`; blocks save with `role="alert"` if no emoji selected; confirms delete directly from the View Card, and handles `401` / `422` / network Retry states cleanly. |
| **E2E-S3-01** *(Feature 10 scope)* | End-to-End | `e2e/sprint-03/mood-export.spec.ts` | - Participant logs in -> clicks `Mood Tracker` in `Header` -> reaches `/mood` -> logs a mood emoji (tests both default preset and/or extended face emoji, with optional note) -> reloads page to confirm PostgreSQL persistence & Monthly Mood Summary Strip update -> edits mood/note and verifies update -> deletes entry with confirmation and verifies `+` slot & empty summary state restore. *(CSV export steps in `e2e/sprint-03/mood-export.spec.ts` are added in Feature 11.)* |

### 6.3. Responsive & Viewport Verifications (`NFR-07`)
* **Desktop (`1280px` / `>= 992px`)**: `MoodTrackerPage` renders full 7-column Mon–Sun grid (`minHeight >= 84px` cells), side-by-side summary strip cards, and centered `MoodEntryModal` (`maxWidth: 520px`).
* **Tablet (`768px`)**: 7-column Mon–Sun grid, summary strip, and expandable face-emoji grid fit within `maxWidth: 100%` without horizontal overflow.
* **Mobile (`360px`)**: `Header.tsx` mobile drawer shows `Mood Tracker`; summary cards stack cleanly; calendar day cells compact cleanly (`minHeight >= 56px`) with `>= 44px` tap targets, stacked modal buttons, and zero horizontal page overflow.
