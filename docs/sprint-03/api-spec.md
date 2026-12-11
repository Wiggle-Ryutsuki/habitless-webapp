# HabitLess Sprint 3 REST API Specification

**Document ID**: API-SPEC-HL-03  
**Version**: 1.0  
**Status**: Approved API Contract Baseline (Sprint 3)  
**Parent Project**: HabitLess - Habit and Activity Tracking System  
**Baseline References**:
- [`docs/sprint-01/api-spec.md`](../sprint-01/api-spec.md) (`API-SPEC-HL-01`, v1.5)
- [`docs/sprint-02/api-spec.md`](../sprint-02/api-spec.md) (`API-SPEC-HL-02`, v1.0)  
**Engineering Spec**: [`docs/sprint-03/specification.md`](specification.md)

---

## 1. Global API Conventions

All Sprint 1 and Sprint 2 conventions remain active (`api-spec.md`, Sec. 1):
* **Base URL**: `/api`
* **Format**: JSON (`application/json`, `camelCase` keys, ISO 8601 UTC timestamps, `YYYY-MM-DD` calendar date keys) for CRUD/auth endpoints; `text/csv; charset=utf-8` for CSV export (`API-S3-04`).
* **Authentication**: HTTP-only cookie `token` or `Authorization: Bearer <token>`.
* **Standard Error Envelope**:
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

---

## 2. Daily Mood Tracker Endpoints (`/api/mood`) — Feature 10

### Mood Emoji Policy: 7 Default Quick-Selects + Full Face-Only Library (`BR-S3-01`)
* **Default 7 Quick-Select Presets** (surfaced first in the UI with canonical labels):

| Emoji | Canonical `moodLabel` |
| :--- | :--- |
| `😊` | `Happy` |
| `😌` | `Calm` |
| `🤩` | `Excited` |
| `😐` | `Neutral` |
| `😴` | `Tired` |
| `😔` | `Sad` |
| `😤` | `Stressed` |

* **Extended Face-Only Static Emoji Library**: In addition to the 7 defaults, the API accepts any single face emoji from the static face-only catalog (`FACE_EMOJI_CATALOG`): **all human/smiley face expressions** (including `☺`/`☹` and face ZWJ sequences such as `😮‍💨`, `😵‍💨`, `😶‍🌫️`), **all animal face emojis** (cat faces `😺`–`😾`, `🐶`, `🐱`, `🐭`, `🐹`, `🐰`, `🦊`, `🐻`, `🐼`, `🐨`, `🐯`, `🦁`, `🐮`, `🐷`, `🐸`, `🐵`, etc.), and **skull face emojis (`💀`, `☠️`)**, normalizing optional `U+FE0F` variation selectors (e.g., `☠` / `☠️`, `☺` / `☺️`, `☹` / `☹️`) to canonical form and mapping each to its human-readable `moodLabel` (e.g., `🥺` -> `Pleading`, `🥳` -> `Partying`, `🦊` -> `Fox Face`, `💀` -> `Skull`). Hand/body gestures (`🤙`, `🤦`, `🙏`), non-face objects/food (`🍕`, `🚀`), hearts, flags, multi-emoji strings, and plain text are rejected with `422 INVALID_MOOD_EMOJI`.

#### `API-S3-01`: `GET /api/mood`
* **Purpose**: Fetch all `MoodEntry` records and the monthly emoji summary for `/mood` (`FR-S3-01`, `FR-S3-03`).
* **Access**: Authenticated (`PARTICIPANT` only; `401` unauthenticated, `403 PARTICIPANT_ROLE_REQUIRED` for Manager).
* **Query Parameters**:
  * `month` (optional integer `1–12`, defaults to current UTC month or month of `date`).
  * `year` (optional integer `1900–2100`, defaults to current UTC year or year of `date`).
  * `date` (optional `YYYY-MM-DD` anchor for "today"; validated via strict `isValidIsoDateString`).
* **Validation Errors (`422`)**: `INVALID_MONTH`, `INVALID_YEAR`, `INVALID_DATE_FORMAT`.
* **Response `200 OK`**:
  ```json
  {
    "month": 11,
    "year": 2026,
    "today": "2026-11-29",
    "entries": [
      {
        "id": 14,
        "entryDate": "2026-11-28",
        "moodEmoji": "😊",
        "moodLabel": "Happy",
        "note": "Finished my weekly cardio target and felt energized.",
        "createdAt": "2026-11-28T13:10:00.000Z",
        "updatedAt": "2026-11-28T13:10:00.000Z"
      }
    ],
    "summary": {
      "totalDaysLogged": 1,
      "mostFrequentMoodEmoji": "😊",
      "mostFrequentMoodLabel": "Happy"
    }
  }
  ```
  *(When `totalDaysLogged === 0`, `mostFrequentMoodEmoji` and `mostFrequentMoodLabel` return `null`. Numeric average mood scores are intentionally omitted.)*

#### `API-S3-02`: `PUT /api/mood/:date` *(and `POST /api/mood`)*
* **Purpose**: Create or update the participant's mood entry and optional reflection note for a past/current date (`FR-S3-02`, `BR-S3-01`). *(Spec Amendment 2026-12-10: `note` is intentionally optional, superseding the original `habitless_sprint3_draft.pdf` Sec. 2.1 mandatory-note wording.)*
* **Access**: Authenticated (`PARTICIPANT` only; strictly writes for `req.user.id`).
* **Route / Body**:
  * `PUT /api/mood/:date` *(optional `?date=YYYY-MM-DD` client local-date anchor, capped at `UTC today + 1 day`)*: `:date` param (`YYYY-MM-DD`); body `{ "moodEmoji": "😌", "moodLabel": "Peaceful", "note": "Quiet evening reading." }` (`moodLabel` and `note` optional; omitted/blank `moodLabel` defaults to the selected emoji's catalog name).
  * `POST /api/mood` *(optional upsert alias; optional `?date=YYYY-MM-DD` anchor capped at `UTC today + 1 day`)*: body `{ "entryDate": "2026-11-28", "moodEmoji": "😌", "moodLabel": "Peaceful", "note": "Quiet evening reading." }` (`moodLabel` and `note` optional).
* **Validation Rules (`422`)**:
  * Invalid or rollover date (in `:date`, `entryDate`, or `?date`) -> `422 INVALID_DATE_FORMAT`.
  * `entryDate > anchorToday` (where `anchorToday` resolves from optional `?date=YYYY-MM-DD` capped at `UTC today + 1 day` for eastern timezones like `UTC+7`, or defaults to `UTC today` when omitted) -> `422 FUTURE_DATE_NOT_ALLOWED`. *(Note: unlike `POST /api/tracking/log` which allows tomorrow UTC directly, mood logging bounds `entryDate` strictly by `anchorToday`.)*
  * `moodEmoji` missing, non-string, multi-emoji, or not in the allowed face-only emoji library -> `422 INVALID_MOOD_EMOJI`.
  * `moodLabel` is optional (`string | null | undefined`): omitted, `null`, or blank/whitespace falls back to the selected emoji's default catalog label. Non-null non-string or `trimmed.length > 60` -> `422 INVALID_MOOD_LABEL`.
  * `note` is optional (`string | null | undefined`): omitted, `null`, or blank/whitespace normalizes to `""`. If provided as a non-null non-string, or `trimmed.length > 300` -> `422 INVALID_MOOD_NOTE`.
* **Response `200 OK` (update) / `201 Created` (create)**:
  ```json
  {
    "id": 14,
    "entryDate": "2026-11-28",
    "moodEmoji": "😌",
    "moodLabel": "Calm",
    "note": "Quiet evening reading.",
    "createdAt": "2026-11-28T13:10:00.000Z",
    "updatedAt": "2026-11-29T08:05:00.000Z"
  }
  ```

#### `API-S3-03`: `DELETE /api/mood/:date`
* **Purpose**: Delete the participant's mood entry for `:date` (`FR-S3-02`).
* **Access**: Authenticated (`PARTICIPANT` owner only).
* **Behavior**:
  * Validates `:date` (`422 INVALID_DATE_FORMAT`).
  * Deletes row matching `(userId: req.user.id, entryDate)`.
  * If no entry exists for `(req.user.id, entryDate)`: returns `404 MOOD_ENTRY_NOT_FOUND`.
* **Response `204 No Content`** (empty body).

---

## 3. One-Click CSV Export Endpoint (`/api/export`) — Feature 11

#### `API-S3-04`: `GET /api/export/csv`
* **Purpose**: Export RFC-4180 UTF-8 CSV report of personal habit progress, daily activity logs, and mood entries/summary (`FR-S3-04`, `FR-S3-05`, `BR-S3-02`).
* **Access**: Authenticated (`PARTICIPANT` only; `401` unauthenticated, `403 PARTICIPANT_ROLE_REQUIRED` for Manager).
* **Query Parameters**:
  * `scope` (optional `'month' | 'all' | 'custom'`, default `'month'`).
  * `dataset` (optional `'habits' | 'mood' | 'combined'`, default `'combined'`).
  * `month` (integer `1–12`, used when `scope=month`, defaults to month of `date`).
  * `year` (integer `1900–2100`, used when `scope=month`, defaults to year of `date`).
  * `startDate`, `endDate` (`YYYY-MM-DD`, required when `scope=custom`, must satisfy `endDate >= startDate`).
  * `date` (optional `YYYY-MM-DD` anchor for "today", defaults to current UTC date).
* **Validation Errors (`422`)**:
  * Invalid `scope` -> `422 INVALID_EXPORT_SCOPE`
  * Invalid `dataset` -> `422 INVALID_EXPORT_DATASET`
  * Invalid `month` / `year` / `date` / `startDate` / `endDate` or `endDate < startDate` -> `422 INVALID_DATE_FORMAT` / `INVALID_DATE_RANGE` / `INVALID_MONTH` / `INVALID_YEAR`.
* **Empty-State Response (`204 No Content`)**:
  * If `dataset === 'habits'` and the caller has zero matching habits/logs in range, or `dataset === 'mood'` and zero mood entries exist in range, or `dataset === 'combined'` and neither habit nor mood data exists in range: returns **`204 No Content`** with header `X-Export-Empty: true` so the UI displays a non-error notice without triggering a blank file download.
* **Success Response `200 OK`**:
  * **Headers**:
    * `Content-Type: text/csv; charset=utf-8`
    * `Content-Disposition: attachment; filename="habitless-export-<habitsandactivities|moodtracker|combined>-YYYY-MM-DD.csv"`
  * **CSV Structure** (RFC-4180 compliant, CRLF/LF line endings, quotes/commas/newlines properly escaped):
    1. **Habit Progress Summary Section** *(when `dataset` is `habits` or `combined`)*:
       - Columns: `Section,Habit Title,Category,Frequency,Start Date,End Date,Target Count,Total Completed Days,Scheduled Days in Range,Completion Rate (%),Current Streak,Highest Streak`
       - Uses `"Uncategorized"` when `Habit.category` is `null`; reuses Sprint 2's `habit-stats.ts` streak and schedule evaluators.
    2. **Daily Habit Activity Log Section** *(when `dataset` is `habits` or `combined`)*:
       - Columns: `Section,Log Date,Habit Title,Category,Completion Status,Challenge Link`
       - `Completion Status` is `"Completed"` or `"Missed"`; `Challenge Link` is `"Challenge"` or `"Personal"`.
    3. **Daily Mood Tracker Log & Summary Section** *(when `dataset` is `mood` or `combined`)*:
       - Log Columns: `Section,Entry Date,Mood Emoji,Mood Label,Daily Reflection Entry`
       - Summary Row(s): `Mood Summary,Total Days Logged,<count>,Most Frequent Mood,<emoji + label>`

---

## 4. Account Security Endpoints (`/api/auth/password`) — Feature 12

#### `API-S3-05`: `PUT /api/auth/password`
* **Purpose**: Verify current password, enforce complexity & non-reuse rules, and rotate `User.passwordHash` (`FR-S3-06`, `FR-S3-07`, `BR-S3-03`).
* **Access**: Authenticated (`PARTICIPANT` or `PROGRAM_MANAGER`; `401 UNAUTHORIZED` if unauthenticated).
* **Request Body**:
  ```json
  {
    "currentPassword": "OldPassword123!",
    "newPassword": "NewStrongPassword!2026",
    "confirmPassword": "NewStrongPassword!2026"
  }
  ```
* **Validation & Security Rules**:
  1. Missing/non-string required fields -> `422 VALIDATION_ERROR` (with `fieldErrors`).
  2. `currentPassword` fails `bcrypt.compare(currentPassword, user.passwordHash)` -> **`401 INVALID_CURRENT_PASSWORD`** (`"Current password is incorrect."`).
  3. `newPassword !== confirmPassword` -> **`422 PASSWORD_MISMATCH`** (`"New password and confirmation do not match."`).
  4. `newPassword.length < 8 || newPassword.length > 128` or strength tier is `Weak` (`< 2` character classes among uppercase, lowercase, digit, special symbol) -> **`422 WEAK_PASSWORD`** (`"Password must be at least 8 characters and meet Fair strength (at least 2 character classes)."`).
  5. Reusing current password (`await bcrypt.compare(newPassword, user.passwordHash)`) -> **`422 PASSWORD_REUSE_NOT_ALLOWED`** (`"New password cannot be the same as your current password."`).
  6. Never logs or returns `currentPassword`, `newPassword`, `confirmPassword`, or `passwordHash`.
* **Response `200 OK`**:
  Clears the active `token` cookie (`Set-Cookie: token=; ...`) to enforce re-authentication with the rotated password.
  ```json
  {
    "message": "Password updated successfully. Please log in again with your new password.",
    "strengthTier": "Strong"
  }
  ```
