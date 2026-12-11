# HabitLess Sprint 3 Engineering Specification

**Document ID**: SPEC-HL-03  
**Version**: 1.0  
**Status**: Approved Architecture & Specification Baseline (Sprint 3)  
**Method**: Spec-Driven Development (SDD)  
**Parent Project**: HabitLess - Habit and Activity Tracking System  
**Baseline References**:
- [`docs/sprint-01/specification.md`](../sprint-01/specification.md) (`SPEC-HL-01`, v1.5)
- [`docs/sprint-02/specification.md`](../sprint-02/specification.md) (`SPEC-HL-02`, v1.0)  
**Source Briefs**:
- [`docs/sprint-03/habitless_sprint3_draft.pdf`](habitless_sprint3_draft.pdf) (pp. 1–5)
- [`docs/sprint-01/habitless_sprint1_draft.pdf`](../sprint-01/habitless_sprint1_draft.pdf) (p. 4, deferred backlog)

---

## 1. Sprint Goal

Complete the HabitLess product baseline across **Participant** and **Program Manager** roles by delivering three targeted Sprint 3 features—two promoted from the Sprint 1 deferred backlog and one shared account security enhancement—alongside final non-functional hardening (`habitless_sprint3_draft.pdf`, Sec. 1):

* **Participants** gain:
  * A dedicated **Daily Mood Tracker Page** (`/mood`) featuring a Monday–Sunday monthly emoji mood calendar grid, 7 default quick-select mood presets (`😊 Happy`, `😌 Calm`, `🤩 Excited`, `😐 Neutral`, `😴 Tired`, `😔 Sad`, `😤 Stressed`) paired with a full **face-only emoji library picker** so users can express nuanced emotions, **optional** daily reflection entries (`0–300` characters, trimmed), edit/delete support for past/current dates, and an emoji-based monthly summary strip (**Total Days Logged** and **Most Frequent Mood Emoji**).
  * **One-Click CSV Activity, Progress & Mood Export** accessible from `/calendar`, `/habits`, and `/mood`, allowing scoped (`Current Month` vs. `All-Time / Custom Date Range`) and dataset-filtered (`Habit Progress & Activity Logs`, `Mood Tracker Logs`, or `Combined Report`) UTF-8 RFC-4180 `.csv` downloads with an informational empty-state guard.
* **Both Roles (`PARTICIPANT` & `PROGRAM_MANAGER`)** gain:
  * **Account Password Change with Live Strength Indicator** on a dedicated `/account/security` page accessible from the user-name dropdown menu (`Change Password` and `Log Out`) in `Header.tsx`, providing current-password verification, a real-time 4-tier accessible strength meter (`role="meter"`), live password criteria checklist, confirmation matching, password reuse rejection, secure bcrypt rotation, and mandatory re-login after password update.

---

## 2. Explicit Scope Boundaries & Sprint 1–2 Continuity Policy

### 2.1. Preserved Sprint 1 & Sprint 2 Baseline (Unchanged Unless Noted)
* **Authentication & RBAC Core** (`FR-01`, `FR-02`, `BR-01`, `BR-07`): Existing `AuthForm.tsx`, JWT cookie/Bearer middleware (`server/src/middleware/auth.ts`), `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, and `ProtectedRoute.tsx` remain intact. Sprint 3 adds `PUT /api/auth/password` without altering session token schema or registration/login rules.
* **Fixed 8-Color Habit Palette** (`FR-05`, `BR-02`): `server/src/utils/palette-validator.ts` and `client/src/components/ColorPicker.tsx` remain unchanged.
* **Sprint 2 Participant & Manager Workflows** (`FR-S2-02`–`FR-S2-17`): Habit categories, Quick-View cards, Participant Dashboard (`/dashboard`), Habits Directory (`/habits`), Habit Stats 7×53 contribution grid & streaks (`/habits/:id/stats`), Challenges Hub & Sync (`/challenges`), and Program Manager Analytics / Global Directory / Preview (`/manager*`) remain untouched except for adding the `Mood Tracker` link and shared Account Security trigger in `Header.tsx`, routes in `App.tsx`, and the **Export CSV** controls on `/calendar` and `/habits`.
* **Cloud Readiness & Containers** (`FR-03`): `/api/health`, `/api/ready`, Dockerfiles, and Cloud Run deployment pipelines remain intact (only adding the additive Sprint 3 Prisma migration for `MoodEntry`).

### 2.2. Draft Harmonization, Redundancy Cleanup & Approved Spec Amendments (`habitless_sprint3_draft.pdf`, Sec. 2.1)
* **Unified Summary Metrics (No Numeric 1–5 Scale)**: Reconciles the Sprint 3 draft's duplicate summary bullets cleanly into a single emoji-driven summary model: because mood entries capture qualitative face emojis (the 7 default quick-select emojis plus the full Unicode face-emoji library) rather than a numeric `1–5` scale, the Monthly Mood Summary Strip and CSV Mood Summary output **Total Days Logged** and **Most Frequent Mood Emoji** (omitting any numeric "average mood score").
* **Approved Amendment — Optional Reflection Note (Supersedes Draft Sec. 2.1)**: `habitless_sprint3_draft.pdf` Sec. 2.1 originally described the reflection note as required (`1–300` characters, rejecting empty notes with `422`). By **Product Owner Decision (2026-12-10)**, this requirement is amended so the daily reflection `note` is **optional** (`0–300` characters after trimming). Participants must still select a valid face mood emoji, while omitting or leaving the note blank saves cleanly as `""` so users are not forced to write text on every mood log. (This intentional deviation from the earlier PDF draft is authoritative for implementation, API contracts, and reviews.)

### 2.3. Out-of-Scope / Deferred Beyond Sprint 3
The remaining Sprint 1 backlog items (`habitless_sprint3_draft.pdf`, Sec. 5) stay strictly out of scope:
* Email or SMS reminder notifications.
* Bug report submission form.
* Program Manager active participant roster removal/deactivation.

---

## 3. Functional Requirements (`FR-S3-*`)

| FR ID | Role | Feature Area | Specification | Source Citation |
| :--- | :--- | :--- | :--- | :--- |
| **FR-S3-01** | Participant | Daily Mood Tracker Navigation & Calendar Grid (`/mood`) | Participant `Header.tsx` navigation shall include a `Mood Tracker` (`/mood`) link alongside `Habit Calendar`, `Dashboard`, `Habits`, and `Challenges`, protected for `PARTICIPANT` in `App.tsx`. `/mood` shall render a `< Month YYYY >` navigator over a Monday–Sunday calendar grid where logged past/current dates display the participant's chosen face mood emoji, unlogged past/current dates display an interactive `+` slot, and future dates (`> today`) are disabled from logging. | `habitless_sprint3_draft.pdf`, Sec. 2.1 (Sprint 1 `FR-26`) |
| **FR-S3-02** | Participant | Mood Entry CRUD & Optional Daily Reflection | Clicking any past or current date on `/mood` shall open an entry modal offering the 7 default quick-select mood emojis (`😊 Happy`, `😌 Calm`, `🤩 Excited`, `😐 Neutral`, `😴 Tired`, `😔 Sad`, `😤 Stressed`) alongside an expandable/searchable **face-only emoji library**, requiring a selected face emoji while allowing an **optional** daily reflection entry (`0–300` characters, trimmed; omitted/blank normalized to `""`). Existing logged dates open pre-populated for viewing, editing (`PUT /api/mood/:date`), or deleting (`DELETE /api/mood/:date`), while future dates are rejected (`422`). | `habitless_sprint3_draft.pdf`, Sec. 2.1 *(note made optional by Sec. 2.2 amendment)* |
| **FR-S3-03** | Participant | Monthly Mood Summary Strip | `/mood` shall render a summary strip for the selected month displaying **Total Days Logged** and **Most Frequent Mood Emoji** (with canonical label), updating immediately on create, edit, delete, and month navigation. | `habitless_sprint3_draft.pdf`, Sec. 2.1 |
| **FR-S3-04** | Participant | CSV Export Triggers & Scope Controls | `/calendar`, `/habits`, and `/mood` shall provide an **Export CSV** action allowing the Participant to choose export scope (`Current Month` or `All-Time / Custom Date Range`) and dataset (`Habit Progress & Activity Logs`, `Mood Tracker Logs`, or `Combined Report`). | `habitless_sprint3_draft.pdf`, Sec. 2.2 (Sprint 1 `FR-28`) |
| **FR-S3-05** | Participant | RFC-4180 UTF-8 CSV Generation & Empty-State Guard | `GET /api/export/csv` shall stream an RFC-4180 compliant UTF-8 CSV attachment (`habitless-export-<habitsandactivities\|moodtracker\|combined>-YYYY-MM-DD.csv`) containing only the caller's Habit Progress Summary rows, Daily Habit Activity Log rows, and Daily Mood Tracker Log + Summary rows for the chosen scope/dataset. When zero habit and mood records exist in the selected scope, no empty file is downloaded and a clear non-error informational notice/toast is shown. | `habitless_sprint3_draft.pdf`, Sec. 2.2 |
| **FR-S3-06** | Participant & Program Manager | Account Security Entry Point | Both `PARTICIPANT` and `PROGRAM_MANAGER` users shall have a user-name dropdown menu in `Header.tsx` containing **`Change Password`** (navigating to `/account/security`) and **`Log Out`** (plus mobile drawer access). | `habitless_sprint3_draft.pdf`, Sec. 3.1 |
| **FR-S3-07** | Participant & Program Manager | Password Change Form, Live Strength Meter & Rotation | The `/account/security` page shall provide `Current Password`, `New Password`, and `Confirm New Password` inputs with show/hide visibility toggles, an accessible live 4-tier strength meter (`role="meter"` showing `Weak`, `Fair`, `Good`, `Strong`), a live criteria checklist (8+ chars, uppercase, lowercase, digit, special character), confirmation match status, secure server-side verification & bcrypt rotation via `PUT /api/auth/password`, and session clearing requiring re-login on `/login`. | `habitless_sprint3_draft.pdf`, Sec. 3.1 (`BR-07`, `NFR-02`) |

---

## 4. Business Rules (`BR-S3-*`)

| BR ID | Rule Name | Specification Details |
| :--- | :--- | :--- |
| **BR-S3-01** | Mood Entry Uniqueness, Face-Emoji Allowlist & Date Guards | 1. **Uniqueness & Ownership**: At most one `MoodEntry` exists per `(userId, entryDate)` where `entryDate` is normalized to UTC `YYYY-MM-DD` (`@db.Date`). All mood endpoints strictly scope to `req.user.id` and require `PARTICIPANT` role (`403 PARTICIPANT_ROLE_REQUIRED` for Manager).<br>2. **Default 7 Presets + Expanded Face-Only Static Catalog**: The 7 default quick-select emojis are `'😊'` (`Happy`), `'😌'` (`Calm`), `'🤩'` (`Excited`), `'😐'` (`Neutral`), `'😴'` (`Tired`), `'😔'` (`Sad`), and `'😤'` (`Stressed`). In addition, `moodEmoji` accepts any single face emoji from the static face-only catalog (`FACE_EMOJI_CATALOG` in `server/src/utils/mood.ts`): all **human/smiley face expressions** (Emoticons faces, supplemental face expressions, `☺`/`☹`, and standard face ZWJ sequences such as `😮‍💨`, `😵‍💫`, `😶‍🌫️`), **animal face emojis** (cat faces `😺`–`😾`, `🐶`, `🐱`, `🐭`, `🐹`, `🐰`, `🦊`, `🐻`, `🐼`, `🐨`, `🐯`, `🦁`, `🐮`, `🐷`, `🐸`, `🐵`, etc.), and **skull face emojis (`💀`, `☠️`)**. Hand/body gestures (`🤙`, `🤦`, `🙏`), non-face objects/food (`🍕`, `🚀`), hearts, flags, multi-emoji strings, and non-emoji text return HTTP `422 INVALID_MOOD_EMOJI`.<br>3. **Optional Note**: `note` is optional (`string | null | undefined`); omitted, `null`, or whitespace-only inputs trim and normalize to `""`. When provided as a non-null value, `note` must be a string whose trimmed length is `<= 300` characters (`422 INVALID_MOOD_NOTE` when non-string or `trimmed.length > 300`). *(Supersedes draft Sec. 2.1 mandatory-note rule per Sec. 2.2 amendment.)*<br>4. **Future Date Prohibition**: `entryDate` cannot exceed `anchorToday` (`422 FUTURE_DATE_NOT_ALLOWED`), where `anchorToday` resolves from optional `?date=YYYY-MM-DD` capped at `UTC today + 1 day` (or defaults to `UTC today` when omitted).<br>5. **Summary Tie-Breaking**: When multiple face emojis share the highest count in a month, tie-break deterministically by the **most recent logged `entryDate`** in that month (or `null` when `totalDaysLogged === 0`), matched identically across API and CSV summary rows. |
| **BR-S3-02** | CSV Export Scoping, RFC-4180 Escaping & Calculation Parity | 1. **Privacy Scope**: Exports strictly read `Habit`, `HabitLog`, and `MoodEntry` records owned by `req.user.id` (`PARTICIPANT` only).<br>2. **Habit Metrics Parity**: Habit Progress Summary metrics (**Total Completed Days**, **Scheduled Days in Range**, **Completion Rate %**, **Current Streak**, **Highest Streak**) reuse `isHabitScheduledForDate` (`frequency.ts`) and `computeHabitStreaks` (`habit-stats.ts`) bounded by `<= anchorToday` and the requested `[rangeStart, rangeEnd]` window.<br>3. **Daily Habit Activity Rows**: Evaluates each active habit across scheduled dates within `[rangeStart, min(rangeEnd, anchorToday)]`, outputting `Completed` when a `completed: true` `HabitLog` exists or `Missed` otherwise, plus `Challenge Link` (`Challenge` / `Personal`).<br>4. **RFC-4180 Escaping & Safety**: Any field containing `,`, `"`, `\r`, or `\n` is wrapped in double quotes with internal `"` escaped as `""`. Spreadsheet formula prefixes (`=`, `+`, `-`, `@` when at index 0 of user free-text like `note` or `title`) are safely handled/escaped without altering plain mood emojis or normal text.<br>5. **Empty Scope Guard**: If zero habits and zero mood entries apply to the requested scope/dataset, `GET /api/export/csv` returns `204 No Content` (`X-Export-Empty: true`) so no blank file is downloaded. |
| **BR-S3-03** | Password Strength Tiers & Rotation Security | 1. **Character Classes**: Evaluates 4 classes on `newPassword`: uppercase (`[A-Z]`), lowercase (`[a-z]`), digit (`[0-9]`), special symbol (`[^A-Za-z0-9]`).<br>2. **4-Tier Classification (`Weak`..`Strong`)**:<br>   - **Weak** (`score: 1`): `length < 8` OR fewer than 2 character classes.<br>   - **Fair** (`score: 2`): `length >= 8` AND exactly 2 character classes.<br>   - **Good** (`score: 3`): `length >= 8` AND exactly 3 character classes (or `length` `8–11` with 4 classes).<br>   - **Strong** (`score: 4`): `length >= 12` AND all 4 character classes.<br>3. **Server Enforcement (`PUT /api/auth/password`)**:<br>   - Verifies `currentPassword` against `user.passwordHash` with `bcrypt.compare` -> `401 INVALID_CURRENT_PASSWORD` on mismatch.<br>   - Rejects `newPassword` reuse against `user.passwordHash` (`bcrypt.compare(newPassword, user.passwordHash)`) -> `422 PASSWORD_REUSE_NOT_ALLOWED`.<br>   - Requires minimum **Fair** strength (`length >= 8 && length <= 128 && classCount >= 2`) -> `422 WEAK_PASSWORD`.<br>   - Requires `newPassword === confirmPassword` -> `422 PASSWORD_MISMATCH`.<br>   - Hashes with `bcrypt.hash(newPassword, 10)` and never returns or logs plaintext passwords or `passwordHash`. |

---

## 5. Data Changes & Database Design (`server/prisma/schema.prisma`)

Feature 10 requires **one additive Prisma migration** introducing `MoodEntry`; Features 11 and 12 require **zero schema changes**.

* **`User` model extension**:
  * Add relation `moodEntries MoodEntry[]`
* **New `MoodEntry` model (`@@map("mood_entries")`)**:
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

---

## 6. Acceptance Criteria (`AC-S3-*`)

* **AC-S3-01 (Mood Calendar & Future-Date Guard)**: Given an authenticated Participant navigating to `/mood` via the `Mood Tracker` link, when the monthly Mon–Sun calendar renders, then logged past/current dates display the stored mood emoji, unlogged past/current dates display an interactive `+` button, and future dates (`> today`) are disabled in UI and rejected with HTTP `422 FUTURE_DATE_NOT_ALLOWED` on API calls.
* **AC-S3-02 (Mood CRUD & Optional Reflection Validation)**: Given a Participant clicking a past/current date on `/mood`, when they attempt to save without selecting a face mood emoji or with a reflection note exceeding `300` chars after trim, then submission is blocked inline and via HTTP `422`; when a non-face emoji or invalid string is submitted to the API, HTTP `422 INVALID_MOOD_EMOJI` is returned; when either a default quick-select emoji or any face emoji from the full face library is submitted with an optional `0–300` char note (including omitted/empty note saved as `""`), `MoodEntry` persists in PostgreSQL and supports subsequent `PUT` updates and `DELETE` removal while isolating other users' entries.
* **AC-S3-03 (Monthly Mood Summary Strip)**: Given a month with logged `MoodEntry` rows on `/mood`, when entries are fetched, created, updated, or deleted, then the Monthly Mood Summary Strip displays accurate **Total Days Logged** and **Most Frequent Mood Emoji** for that month (with zero numeric average score).
* **AC-S3-04 (Scoped CSV Export Download)**: Given an authenticated Participant on `/calendar`, `/habits`, or `/mood`, when they click **Export CSV**, pick scope (`Current Month` or `All-Time / Custom Date Range`) and dataset (`Habit Progress & Activity Logs`, `Mood Tracker Logs`, or `Combined Report`), then an RFC-4180 UTF-8 `.csv` file (`habitless-export-<habitsandactivities|moodtracker|combined>-YYYY-MM-DD.csv`) downloads containing only their own records with escaped commas/quotes/newlines and matching habit completion rates, streaks, activity statuses, and mood entries/summary.
* **AC-S3-05 (CSV Empty-State Guard)**: Given a Participant with zero habits and zero mood entries in the selected export scope/dataset, when they trigger **Export CSV**, then the server responds `204 No Content` and the UI displays an informational non-error notice instead of downloading an empty file.
* **AC-S3-06 (Account Security Live Strength Meter & Checklist)**: Given a Participant or Program Manager opening the user-name dropdown in `Header.tsx` and clicking `Change Password` to navigate to `/account/security`, when they type into `New Password`, then the `role="meter"` bar/label updates live across `Weak`, `Fair`, `Good`, and `Strong`, each criterion (`8+ chars`, uppercase, lowercase, number, special symbol) and `Confirm New Password` match indicator updates in real time, and show/hide visibility toggles reveal/mask each field.
* **AC-S3-07 (Password Verification, Reuse Guard, Bcrypt Rotation & Re-Login)**: Given an authenticated Participant or Program Manager submitting `PUT /api/auth/password`, when `currentPassword` is wrong then `401 INVALID_CURRENT_PASSWORD` is returned; when `newPassword` matches the current password then `422 PASSWORD_REUSE_NOT_ALLOWED` is returned; when strength is `Weak` then `422 WEAK_PASSWORD` is returned; when valid, `User.passwordHash` rotates via bcrypt, the auth session is cleared and the user is redirected to `/login` to re-authenticate with the new password (while the old password fails), and no credentials leak in responses or logs.

---

## 7. Work Breakdown, Dependencies, and Branch Flow

Sprint 3 is partitioned into **three modular feature increments** plus final NFR hardening (`R-01`), branching from `app/sprint-03` / `staging-3` (after Sprint 2 release on `main`):

```mermaid
graph TD
    A[main: Sprint 2] --> B[app/sprint-03 / staging-3]
    B --> C["Feature 10: feature/10-mood-tracker"]
    C -->|PR & Merge| B
    B --> D["Feature 11: feature/11-csv-export"]
    D -->|PR & Merge| B
    B --> E["Feature 12: feature/12-account-security-password"]
    E -->|PR & Merge| B
    B --> F["Hardening: R-01 Perf / WCAG 2.2 AA / Viewports"]
    F -->|Release PR| G["Sprint 3 Release to main"]
```

### Feature Decomposition & Merge Order

#### Feature 10: Daily Mood Tracker Page (`/mood`)
* **Branch**: `feature/10-mood-tracker`
* **Role Scope**: `PARTICIPANT`
* **Requirements & Tests**: `FR-S3-01`, `FR-S3-02`, `FR-S3-03`, `BR-S3-01`, `AC-S3-01`, `AC-S3-02`, `AC-S3-03`; `UT-S3-01`, `API-S3-01`, `UI-S3-01`, `E2E-S3-01`.
* **Scope**:
  * Additive Prisma migration for `MoodEntry`.
  * Default 7 mood presets + full face-only emoji library catalog, validation, and monthly summary utility (`server/src/utils/mood.ts`).
  * `GET /api/mood`, `PUT /api/mood/:date` (and `POST /api/mood`), `DELETE /api/mood/:date`.
  * Add `Mood Tracker` (`/mood`) to Participant `Header.tsx` & `App.tsx`, build `MoodTrackerPage.tsx` and entry modal.

#### Feature 11: One-Click CSV Activity, Progress & Mood Export
* **Branch**: `feature/11-csv-export`
* **Dependencies**: Feature 10 merged (includes `MoodEntry` export rows alongside Sprint 2's `habit-stats.ts` calculations).
* **Role Scope**: `PARTICIPANT`
* **Requirements & Tests**: `FR-S3-04`, `FR-S3-05`, `BR-S3-02`, `AC-S3-04`, `AC-S3-05`; `UT-S3-02`, `API-S3-02`, `UI-S3-02`, `E2E-S3-01`.
* **Scope**:
  * Pure RFC-4180 CSV builder (`server/src/utils/csv-export.ts`) reusing `habit-stats.ts` & `mood.ts`.
  * `GET /api/export/csv` endpoint (`server/src/routes/export.routes.ts`).
  * Reusable `CsvExportModal` / **Export CSV** control wired into `HabitCalendarPage.tsx`, `HabitsDirectoryPage.tsx`, and `MoodTrackerPage.tsx`.

#### Feature 12: Account Password Change with Live Strength Indicator
* **Branch**: `feature/12-account-security-password`
* **Dependencies**: Independent of Features 10–11 (extends Sprint 1 auth controller & `Header.tsx`).
* **Role Scope**: `PARTICIPANT` & `PROGRAM_MANAGER`
* **Requirements & Tests**: `FR-S3-06`, `FR-S3-07`, `BR-S3-03`, `BR-07`, `AC-S3-06`, `AC-S3-07`; `UT-S3-03`, `API-S3-03`, `UI-S3-03`, `E2E-S3-02`.
* **Scope**:
  * Shared password strength evaluation utility (`server/src/utils/password-strength.ts` & client parity helper).
  * `PUT /api/auth/password` in `auth.controller.ts` & `auth.routes.ts`.
  * User-name dropdown (`Change Password` + `Log Out`) in `Header.tsx` + dedicated `/account/security` page (`AccountSecurityPage.tsx`) with live `role="meter"` strength indicator, criteria checklist, visibility toggles, and post-rotation re-login redirect.
