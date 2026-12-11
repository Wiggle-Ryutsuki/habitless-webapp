# HabitLess Sprint 3 Software Test Specification

**Document ID**: TEST-HL-03  
**Version**: 1.0  
**Status**: Approved Test Specification Baseline (Sprint 3)  
**Parent Project**: HabitLess - Habit and Activity Tracking System  
**Baseline References**:
- [`docs/sprint-01/tests.md`](../sprint-01/tests.md) (`TEST-HL-01`, v1.5)
- [`docs/sprint-02/tests.md`](../sprint-02/tests.md) (`TEST-HL-02`, v1.0)  
**Platform Compliance**: Node.js, Express, Vitest, Supertest, React Testing Library, Playwright

---

## 1. Sprint 1 & Sprint 2 Test Continuity

All Sprint 1 (`UT-01..04`, `API-01..25`, `UI-01..07`, `E2E-01..03`) and Sprint 2 (`UT-S2-02..03`, `API-S2-01..08`, `UI-S2-01..06`, `E2E-S2-01`) test suites remain green on Sprint 3 integration. Existing `Header.tsx` tests (`UI-S2-03` in `client/tests/sprint-02/ParticipantDashboard.test.tsx`) retain their existing link assertions while Sprint 3 tests add assertions for the new `Mood Tracker` navigation link and shared `Account Security` trigger.

---

## 2. Sprint 3 Test Plan (`UT-S3-*`, `API-S3-*`, `UI-S3-*`, `E2E-S3-*`)

### 2.1. Server Unit Tests (`server/tests/sprint-03/`)

| Test ID | Requirement / BR | What It Tests | Expected Result | Automated Test File |
| :--- | :--- | :--- | :--- | :--- |
| **UT-S3-01** | FR-S3-02, FR-S3-03, BR-S3-01 | Default 7 presets + expanded face-only emoji allowlist, optional mood note validation & monthly summary calculation | Accepts the 7 default quick-select presets (`😊`, `😌`, `🤩`, `😐`, `😴`, `😔`, `😤`), extended human face expressions (`🥳`, `🥺`, `😮‍💨`), animal face emojis (`😺`, `😿`, `🐶`, `🦊`, `🐻`), and skull faces (`💀`, `☠️`), normalizing optional `U+FE0F` variation selectors (`☠` -> `☠️`, `☺` -> `☺️`); rejects hand/body gestures (`🤙`, `🤦`, `🙏`), non-face objects/food (`🍕`, `🚀`), multi-emoji strings, and text; validates `?date` anchor capped at `UTC today + 1 day` (default `UTC today`); treats `note` as optional (`0–300` chars after `.trim()`, normalizing omitted/`null`/whitespace to `""` and rejecting `> 300` chars or non-strings); computes `totalDaysLogged` and deterministic `mostFrequentMoodEmoji` (tie-broken by most recent `entryDate`, `null` on 0 entries, zero numeric average score). *(Includes 2026-12-10 spec amendment making `note` optional vs. draft.)* | `server/tests/sprint-03/mood.test.ts` |
| **UT-S3-02** | FR-S3-05, BR-S3-02 | RFC-4180 CSV formatter & habit/mood aggregation parity | Escapes commas, quotes, newlines, and formula-prefixed text per RFC-4180; formats UTF-8 Habit Progress Summary rows (reusing `habit-stats.ts` streaks/rates), Daily Habit Activity Log rows (`Completed`/`Missed`, `Challenge`/`Personal`), Daily Mood Tracker Log + Summary rows; detects empty scopes accurately. | `server/tests/sprint-03/csv-export.test.ts` |
| **UT-S3-03** | FR-S3-07, BR-S3-03 | Password complexity & 4-tier strength classifier | Classifies `< 8` chars or 1 class as `Weak`, `>= 8` chars + 2 classes as `Fair`, `>= 8` chars + 3 classes (or `8–11` + 4 classes) as `Good`, and `>= 12` chars + all 4 classes as `Strong`; validates length `8–128` and character-class flags. | `server/tests/sprint-03/password-strength.test.ts` |

### 2.2. Server API Integration Tests (`server/tests/sprint-03/`)

| Test ID | Requirement / AC | What It Tests | Expected Result | Automated Test File |
| :--- | :--- | :--- | :--- | :--- |
| **API-S3-01** | FR-S3-01–03, BR-S3-01, AC-S3-01–03 | `GET /api/mood`, `PUT /api/mood/:date` (and `POST /api/mood`), `DELETE /api/mood/:date` | Enforces `PARTICIPANT` role (`401`/`403`); upserts `(userId, entryDate)` with default preset, extended human face emoji, animal face emoji (`🐶`, `😸`, `🦊`), or `💀` + optional `0–300` char `note` (omitted/blank normalized to `""`; `201` create, `200` update); supports optional `?date=YYYY-MM-DD` anchor capped at `UTC today + 1 day`; rejects hand/body gestures (`🤙`, `🤦`, `🙏`) and non-face objects/food (`🍕`, `🚀`) with `422 INVALID_MOOD_EMOJI`, non-string or `> 300` char `note` (`422 INVALID_MOOD_NOTE`), rollover date (`422 INVALID_DATE_FORMAT`), and future dates (`422 FUTURE_DATE_NOT_ALLOWED`); deletes entry (`204` or `404 MOOD_ENTRY_NOT_FOUND`); enforces cross-participant isolation; returns monthly `summary` (`totalDaysLogged`, `mostFrequentMoodEmoji`). | `server/tests/sprint-03/mood.api.test.ts` |
| **API-S3-02** | FR-S3-04–05, BR-S3-02, AC-S3-04–05 | `GET /api/export/csv` | Enforces `PARTICIPANT` role (`401`/`403`); returns `text/csv; charset=utf-8` + `attachment; filename="habitless-export-..."` across `scope=month\|all\|custom` and `dataset=habits\|mood\|combined`; verifies RFC-4180 escaping of notes/titles with commas/quotes/newlines; isolates data strictly to `req.user.id`; returns `422` for invalid scope/dataset/date range; returns `204 No Content` (`X-Export-Empty: true`) when scope has zero habit and mood records. | `server/tests/sprint-03/export.api.test.ts` |
| **API-S3-03** | FR-S3-06–07, BR-S3-03, AC-S3-06–07 | `PUT /api/auth/password` | Works for both `PARTICIPANT` and `PROGRAM_MANAGER` (`401` unauthenticated); rejects wrong `currentPassword` (`401 INVALID_CURRENT_PASSWORD`), mismatched confirmation (`422 PASSWORD_MISMATCH`), `Weak` password (`422 WEAK_PASSWORD`), and reusing current password (`422 PASSWORD_REUSE_NOT_ALLOWED`); rotates bcrypt `passwordHash`, clears `token` cookie so re-authentication is required, keeps credentials/hashes out of response, verifies subsequent `POST /api/auth/login` succeeds with new password and fails with old password. | `server/tests/sprint-03/auth-password.api.test.ts` |

### 2.3. Client UI Component Tests (`client/tests/sprint-03/`)

| Test ID | Requirement / AC | What It Tests | Expected Result | Automated Test File |
| :--- | :--- | :--- | :--- | :--- |
| **UI-S3-01** | FR-S3-01–03, AC-S3-01–03 | `MoodTrackerPage` & `MoodEntryModal` | Renders Mon–Sun grid with `< Month YYYY >` navigation, logged mood emojis, `+` unlogged triggers, disabled future dates, and Monthly Mood Summary Strip (`Total Days Logged`, `Most Frequent Mood Emoji`); renders 7 default quick-select emojis plus expandable/searchable face-only emoji library; allows saving with a selected emoji even when reflection `note` is left empty, blocking save only when no emoji is selected or `note` exceeds `300` chars; supports editing and deleting entries with `401`/`422`/retry handling. | `client/tests/sprint-03/MoodTracker.test.tsx` |
| **UI-S3-02** | FR-S3-04–05, AC-S3-04–05 | `CsvExportModal` & triggers on `/calendar`, `/habits`, `/mood` | Renders **Export CSV** button on `/calendar`, `/habits`, and `/mood`; allows switching `Current Month` / `All-Time` / `Custom Date Range` and dataset (`Combined Report`, `Habit Progress & Activity Logs`, `Mood Tracker Logs`); initiates download on `200 OK` CSV response; displays informational `role="status"` notice on `204 No Content` empty export. | `client/tests/sprint-03/CsvExport.test.tsx` |
| **UI-S3-03** | FR-S3-06–07, AC-S3-06–07 | `AccountSecurityPage` (`/account/security`) & `Header` user dropdown | Opens user-name dropdown in `Header.tsx` containing `Change Password` (`/account/security`) and `Log Out` for both `PARTICIPANT` and `PROGRAM_MANAGER`; toggles password visibility; updates `role="meter"` live across `Weak` / `Fair` / `Good` / `Strong` alongside criteria checklist and confirmation match indicators; renders server error alerts (`401` / `422`); clears session & redirects to `/login` on `200 OK`. | `client/tests/sprint-03/AccountSecurity.test.tsx` |

### 2.4. End-to-End & Non-Functional Hardening Tests (`e2e/sprint-03/`)

| Test ID | Requirement / AC / NFR | Journey / Audit Covered | Automated Test File |
| :--- | :--- | :--- | :--- |
| **E2E-S3-01** | AC-S3-01–05 | Participant navigates via `Mood Tracker` link to `/mood` -> logs mood emoji (with optional reflection note) for today -> reloads page to verify persistence and summary strip -> edits/deletes entry -> opens **Export CSV** modal on `/mood` and `/calendar`, triggers Combined CSV download, and verifies filename & content. | `e2e/sprint-03/mood-export.spec.ts` |
| **E2E-S3-02** | AC-S3-06–07 | User opens user-name dropdown in `Header.tsx` -> selects `Change Password` (`/account/security`) -> enters weak/reused password checks -> enters Strong password verifying live meter & checklist -> saves change (`PUT /api/auth/password`) -> automatically logged out & redirected to `/login` requiring re-login -> verifies old password fails and new password logs back in. | `e2e/sprint-03/account-security.spec.ts` |
| **NFR-S3-01 (`R-01`)** | NFR-05, NFR-06, NFR-07 | Automated Playwright viewport sweep (`360px` mobile, `768px` tablet, `1280px` desktop) across `/calendar`, `/dashboard`, `/habits`, `/habits/:id/stats`, `/challenges`, `/mood`, `/manager*`; accessibility audit (`axe-core` / WCAG 2.2 AA check); p95 API latency benchmark for calendar/export endpoints. | `e2e/sprint-03/nfr-hardening.spec.ts` |
