# Feature 8 Engineering Contract: Challenges Hub, Snapshot Sync, Ratings & Comments

**Feature ID**: FEATURE-HL-08  
**Target Branch**: `feature/8-challenges-hub-sync`  
**Base Branch**: `app/sprint-02` (or `staging-2`, after Features 5, 6, and 7 merge)  
**Status**: Approved Specification Baseline  
**Version**: 1.0  
**Sprint Alignment**: Sprint 2 (Increment 4 of 5)  
**Parent Specifications**:
- [`docs/sprint-02/specification.md`](../../sprint-02/specification.md) (`SPEC-HL-02`, v1.0)
- [`docs/sprint-02/api-spec.md`](../../sprint-02/api-spec.md) (`API-SPEC-HL-02`, v1.0)
- [`docs/sprint-02/ui-spec.md`](../../sprint-02/ui-spec.md) (`UI-SPEC-HL-02`, v1.0)
- [`docs/sprint-02/tests.md`](../../sprint-02/tests.md) (`TEST-HL-02`, v1.0)
- [`docs/sprint-02/habitless_sprint2_draft.pdf`](../../sprint-02/habitless_sprint2_draft.pdf) (pp. 2–3)
- [`docs/feature-contracts/feature-05/contract.md`](../feature-05/contract.md) (`FEATURE-HL-05`, v1.3)
- [`docs/feature-contracts/feature-07/contract.md`](../feature-07/contract.md) (`FEATURE-HL-07`, v1.2)

---

## 1. Purpose, Scope, and Explicit Exclusions

### 1.1. Purpose & Deliverables
Feature 8 delivers the end-to-end participant challenge discovery, lifecycle synchronization, and community feedback loop in HabitLess Sprint 2, building directly on the foundation of Feature 5 (`Habit.category`), Feature 6 (Participant `Header.tsx` links), and Feature 7 (`HabitsDirectoryPage.tsx`).

It delivers six cohesive capabilities:
1. **Interactive Challenges Hub (`client/src/pages/ChallengesHubPage.tsx` — `FR-S2-10`, `UI-S2-05`)**:
   - Accessible via the `/challenges` route (registered in `App.tsx` and linked in `Header.tsx`).
   - Discovery toolbar featuring text search (case-insensitive substring match against `title` and `description`), Category dropdown filter (Presets + Custom labels), and Enrollment Status tabs (`ALL`, `AVAILABLE`, `ENROLLED`, `ENDED`).
   - Responsive card grid displaying challenge category pill, title, manager name, date range (`startDate` to `endDate`), activity count, total enrollments count, average star rating (`★ 4.6 (5)`), and contextual action buttons (`Join Challenge`, `Enrolled`, `Re-Join`, `View Details`).
2. **Challenge Program Enrollment & Habit Snapshot Clones (`FR-S2-11`, `BR-S2-06`, `API-S2-05`)**:
   - Accepting/joining a challenge (`POST /api/challenges/:id/join`) creates a `ProgramEnrollment` record and clones each `ProgramActivity` into an independent participant `Habit` record.
   - Cloned habits set `programId: challenge.id`, `sourceActivityId: act.id`, `challengeStatus: 'ACTIVE'`, `syncedVersion: challenge.version`, `category: challenge.category`, and match the activity's frequency schedule and monthly target count.
   - Supports re-enrollment when a participant previously left a challenge (`status === 'LEFT'`), updating enrollment to `ACTIVE` and cloning a fresh set of habits.
3. **In-Calendar & In-Directory Challenge Badges (`FR-S2-12`, `UI-S2-05`)**:
   - Cloned challenge habits displayed on `CalendarMatrix.tsx` (`/calendar`) and `HabitsDirectoryPage.tsx` (`/habits`) render a clickable badge:
     - **`Challenge`** badge (Golden Sand `#ffd54f` background, Walnut `#724319` text) when `challengeStatus === 'ACTIVE'`.
     - **`Challenge (Ended)`** badge (Light Coral `#d88180` background, White `#ffffff` text) when `challengeStatus === 'ENDED'`.
   - Clicking either badge opens the `ChallengeInfoModal.tsx` popup for that challenge.
4. **Leave Challenge Workflow & Ended Program Resolution (`FR-S2-12`, `BR-S2-06`, `API-S2-06`)**:
   - Inside `ChallengeInfoModal.tsx`, enrolled participants can click **Leave Challenge**, which prompts a confirmation dialog with two options:
     - **Keep as Personal Habits**: Decouples the habits (`programId: null`, `sourceActivityId: null`, `challengeStatus: null`, `syncedVersion: null`) while preserving all historical completion logs and reflection notes.
     - **Remove Habits**: Soft-archives the challenge habits (`isActive: false`), removing them from active views while preserving historical logs in the database.
   - When a program is unpublished by a manager (`challengeStatus === 'ENDED'`), opening `ChallengeInfoModal.tsx` displays an auto-highlighted banner prompting the participant to choose **Keep as Personal Habits** or **Remove Habits**.
5. **Template Update Notification & Non-Destructive Habit Sync (`FR-S2-13`, `BR-S2-08`, `API-S2-07`)**:
   - When a manager edits a published challenge template, its `version` increments and `hasTemplateEditsSincePublish` is set to `true`.
   - If an enrolled participant's habits have `syncedVersion < challenge.version`, `ChallengeInfoModal.tsx` displays an **"Update Available"** banner with a **"Sync Changes"** button.
   - Clicking **Sync Changes** invokes `POST /api/challenges/:id/sync`, updating titles, descriptions, schedules, and targets to match the latest template without resetting, deleting, or altering any existing `HabitLog` records. Added activities are cloned as new habits; removed activities retain existing logs.
6. **Challenge Ratings & Community Comments (`FR-S2-14`, `BR-S2-09`, `API-S2-08`, `API-S2-09`)**:
   - Enrolled participants (`ACTIVE` or `COMPLETED`) can submit or update a `1–5` star rating via `PUT /api/challenges/:id/rating`, immediately recalculating the program's `averageRating` and `ratingsCount`.
   - Enrolled participants can post top-level comments (`1–500` characters) via `POST /api/challenges/:id/comments`. Comments display author name, timestamp, and any manager replies.

### 1.2. Explicit Exclusions (Strict Scope Boundary)
All capabilities outside Feature 8 are strictly excluded from `feature/8-challenges-hub-sync`:
* **Excluded Feature 9 (`feature/9-manager-analytics-directory`)**:
  - Program Manager Analytics Dashboard (`/manager/dashboard`), `GET /api/manager/analytics` (`API-S2-10`).
  - Global Cross-Manager Challenges Directory (`/manager/challenges`), `GET /api/manager/directory` (`API-S2-11`).
  - Read-Only Challenge Detail View Page (`/manager/challenges/:id`), `GET /api/manager/directory/:id` (`API-S2-12`).
  - In-Place Challenge Layout Preview tabs/buttons (`FR-S2-17`, `UI-S2-09`) in `ProgramBuilder.tsx`.
  - Posting Program Manager comment replies (`parentCommentId` handling for `PROGRAM_MANAGER` role is stubbed or deferred to Feature 9 integration).
* **No Feature 5 / Feature 6 / Feature 7 Re-work & Preserved Sprint 1 Palette (`FR-05`, `BR-02`)**:
  - Do not alter `server/src/utils/palette-validator.ts` or `client/src/components/ColorPicker.tsx`. Cloned challenge habits default to valid palette colors (`#448aff`).
  - Do not alter Feature 6 dashboard calculations (`dashboard-calc.ts`) except allowing challenge habits with `programId` to aggregate into the Program Completion Bar.
  - Do not alter Feature 7 streak calculation rules (`habit-stats.ts`).
* **Excluded Sprint 1 MVP Baseline Items**:
  - No changes to authentication endpoints (`/api/auth/*`), password hashing, JWT cookies, or `DailyNote` CRUD (`/api/tracking/notes`).

---

## 2. Requirements & Acceptance Criteria Traceability

| Requirement ID | Type | Description | Feature-8 Implementation Target |
| :--- | :--- | :--- | :--- |
| **FR-S2-10** | Functional | Interactive Challenges Hub Page | `client/src/pages/ChallengesHubPage.tsx` (`/challenges`) with search input (`q`), category dropdown, status filter tabs (`ALL`, `AVAILABLE`, `ENROLLED`, `ENDED`), and responsive cards with ratings and enrollment counters. |
| **FR-S2-11** | Functional | Challenge Enrollment & Habit Snapshot Clones | `POST /api/challenges/:id/join` cloning `ProgramActivity` rows into independent `Habit` rows with `sourceActivityId`, `challengeStatus: 'ACTIVE'`, `syncedVersion`, and `category`. |
| **FR-S2-12** | Functional | Challenge Badges & Leave Workflow | Clickable `"Challenge"` and `"Challenge (Ended)"` badges on `CalendarMatrix.tsx` and `HabitsDirectoryPage.tsx`; `ChallengeInfoModal.tsx` modal with Keep vs. Remove prompt invoking `POST /api/challenges/:id/leave`. |
| **FR-S2-13** | Functional | Template Update Sync | `"Update Available"` banner in `ChallengeInfoModal.tsx` and `POST /api/challenges/:id/sync` endpoint non-destructively updating participant habit snapshots without losing logs. |
| **FR-S2-14** | Functional | Challenge Ratings & Comments | 5-star interactive rating widget (`PUT /api/challenges/:id/rating`) and comment thread (`POST /api/challenges/:id/comments`) rendered in `ChallengeInfoModal.tsx`. |
| **BR-S2-06** | Business Rule | Enrollment Lifecycle & Leave Actions | `ACTIVE` enrollment clones habits; leaving with `KEEP` nullifies `programId` and challenge links; leaving with `REMOVE` sets `isActive: false`. Unenrolling sets `EnrollmentStatus` to `LEFT`. |
| **BR-S2-07** | Business Rule | Program Versioning & Unpublish Invariants | Editing a published challenge increments `version` and sets `hasTemplateEditsSincePublish = true`. Unpublishing transitions participant habits to `ENDED`. Republishing without template edits restores participant habits to `ACTIVE`. |
| **BR-S2-08** | Business Rule | Non-Destructive Sync Invariants | `syncChallenge` updates metadata (`title`, `description`, `frequency`, `targetCount`, `endDate`) but preserves existing `HabitLog` records. Added activities create new habits; deleted activities preserve historical logs. |
| **BR-S2-09** | Business Rule | Rating & Comment Constraints | Ratings strictly integer `1..5`, one per participant per challenge (`@@unique([programId, userId])`). Comments `1..500` characters, allowed only for enrolled participants (`ACTIVE` or `COMPLETED`). |
| **AC-S2-06** | Acceptance | Challenges Hub Discovery & Joining | Participant searches/filters `/challenges`, views card with `★ 4.6 (5)` rating, clicks `Join Challenge`, and verifies cloned habits appear on `/calendar` with Golden Sand `"Challenge"` badge. |
| **AC-S2-07** | Acceptance | Unpublish & Ended Resolution | Manager unpublishes program -> badge turns to Light Coral `"Challenge (Ended)"`. Participant clicks badge, selects `Keep as Personal Habits`, and verifies habits convert to personal habits with logs intact. |
| **AC-S2-08** | Acceptance | Template Edit & Sync | Manager updates published challenge activities -> participant sees `"Update Available"` banner, clicks `"Sync Changes"`, and verifies updated frequencies/targets with zero historical log deletion. |
| **AC-S2-09** | Acceptance | Ratings & Comments Submission | Participant submits 5-star rating -> challenge card reflects updated average and count; participant posts a comment -> comment appears in thread with author name and timestamp. |

---

## 3. Data Design & Migration Requirements

### 3.1. Prisma Schema Changes (`server/prisma/schema.prisma`)
Feature 8 adds two new enums (`ChallengeHabitStatus`, `EnrollmentStatus`), two new models (`ChallengeRating`, `ChallengeComment`), and extends `Habit`, `ChallengeProgram`, and `ProgramEnrollment`.

```prisma
enum ChallengeHabitStatus {
  ACTIVE
  ENDED
}

enum EnrollmentStatus {
  ACTIVE
  LEFT
  COMPLETED
}

model Habit {
  id               Int                   @id @default(autoincrement())
  userId           Int
  user             User                  @relation(fields: [userId], references: [id], onDelete: Cascade)
  title            String
  description      String?
  category         String?               @db.VarChar(50)
  colorHex         String                @default("#448aff")
  frequency        FrequencyType         @default(DAILY)
  daysOfWeek       Int[]                 @default([1, 2, 3, 4, 5, 6, 7])
  startDate        DateTime              @default(now())
  endDate          DateTime?
  targetCount      Int                   @default(20)
  isActive         Boolean               @default(true)
  programId        Int?
  program          ChallengeProgram?     @relation(fields: [programId], references: [id], onDelete: SetNull)
  sourceActivityId Int?
  challengeStatus  ChallengeHabitStatus?
  syncedVersion    Int?
  createdAt        DateTime              @default(now())
  updatedAt        DateTime              @updatedAt

  logs             HabitLog[]
  notes            DailyNote[]

  @@index([userId, isActive])
  @@index([programId])
  @@index([sourceActivityId])
  @@map("habits")
}

model ChallengeProgram {
  id                           Int                 @id @default(autoincrement())
  managerId                    Int
  manager                      User                @relation(fields: [managerId], references: [id], onDelete: Cascade)
  title                        String
  description                  String?
  category                     String
  startDate                    DateTime
  endDate                      DateTime
  status                       ProgramStatus       @default(DRAFT)
  previouslyPublished          Boolean             @default(false)
  version                      Int                 @default(1)
  hasTemplateEditsSincePublish Boolean             @default(false)
  createdAt                    DateTime            @default(now())
  updatedAt                    DateTime            @updatedAt

  activities                   ProgramActivity[]
  enrollments                  ProgramEnrollment[]
  habits                       Habit[]
  ratings                      ChallengeRating[]
  comments                     ChallengeComment[]

  @@index([managerId, status])
  @@index([status, category])
  @@map("challenge_programs")
}

model ProgramEnrollment {
  id         Int              @id @default(autoincrement())
  programId  Int
  program    ChallengeProgram @relation(fields: [programId], references: [id], onDelete: Cascade)
  userId     Int
  user       User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  enrolledAt DateTime         @default(now())
  isActive   Boolean          @default(true)
  status     EnrollmentStatus @default(ACTIVE)
  leftAt     DateTime?

  @@unique([programId, userId])
  @@index([userId, isActive])
  @@index([programId, status])
  @@map("program_enrollments")
}

model ChallengeRating {
  id        Int              @id @default(autoincrement())
  programId Int
  program   ChallengeProgram @relation(fields: [programId], references: [id], onDelete: Cascade)
  userId    Int
  user      User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  rating    Int              // Range: 1..5
  createdAt DateTime         @default(now())
  updatedAt DateTime         @updatedAt

  @@unique([programId, userId])
  @@index([programId])
  @@map("challenge_ratings")
}

model ChallengeComment {
  id              Int                @id @default(autoincrement())
  programId       Int
  program         ChallengeProgram   @relation(fields: [programId], references: [id], onDelete: Cascade)
  userId          Int
  user            User               @relation(fields: [userId], references: [id], onDelete: Cascade)
  parentCommentId Int?
  parentComment   ChallengeComment?  @relation("CommentReplies", fields: [parentCommentId], references: [id], onDelete: Cascade)
  replies         ChallengeComment[] @relation("CommentReplies")
  content         String             @db.VarChar(500)
  createdAt       DateTime           @default(now())
  updatedAt       DateTime           @updatedAt

  @@index([programId, parentCommentId])
  @@index([userId])
  @@map("challenge_comments")
}
```

### 3.2. Migration & Backward Compatibility
* **Additive Migration**: Applied via `npx prisma migrate dev --name feature_8_challenges_hub_sync`.
* **Sprint 1 Compatibility**: Existing personal habits have `sourceActivityId: null`, `challengeStatus: null`, `syncedVersion: null`. They render as standard personal habits without challenge badges.
* **Enrollment Preservation**: Historical `program_enrollments` default to `status: 'ACTIVE'`.

---

## 4. API Specifications

All endpoints below require authentication. Role guards enforce `PARTICIPANT` access for enrollment, leave, sync, and rating mutations.

### 4.1. `GET /api/challenges` (Endpoint ID: `API-S2-03`)
* **Role**: `PARTICIPANT` (`requireAuth`, `requireRole([Role.PARTICIPANT])`).
* **Query Parameters**:
  * `q` (string, optional): Case-insensitive match on title or description.
  * `category` (string, optional): Filter by challenge category.
  * `status` (string, optional): Filter by enrollment state (`ALL` [default], `AVAILABLE`, `ENROLLED`, `ENDED`).
* **Response `200 OK`**:
  ```json
  [
    {
      "id": 5,
      "title": "30-Day Wellness Challenge",
      "description": "Establish foundational daily routines...",
      "category": "Health & Fitness",
      "startDate": "2026-11-01T00:00:00.000Z",
      "endDate": "2026-11-30T23:59:59.000Z",
      "status": "PUBLISHED",
      "version": 1,
      "manager": { "fullName": "Dr. Jordan Wells" },
      "activitiesCount": 3,
      "enrollmentsCount": 14,
      "averageRating": 4.6,
      "ratingsCount": 5,
      "myEnrollment": {
        "status": "ACTIVE",
        "enrolledAt": "2026-11-02T09:00:00.000Z"
      }
    }
  ]
  ```

### 4.2. `GET /api/challenges/:id` (Extended Endpoint ID: `API-S2-04`)
* **Role**: Optional auth (`optionalAuth`).
* **Visibility Rule**: Returns `PUBLISHED` programs to anyone; returns `DRAFT` programs (`previouslyPublished: true`) to enrolled participants so the ended modal can render program details. Returns `404 CHALLENGE_NOT_FOUND` otherwise.
* **Response `200 OK`**:
  ```json
  {
    "id": 5,
    "title": "30-Day Wellness Challenge",
    "description": "Establish foundational daily routines...",
    "category": "Health & Fitness",
    "startDate": "2026-11-01T00:00:00.000Z",
    "endDate": "2026-11-30T23:59:59.000Z",
    "status": "PUBLISHED",
    "version": 2,
    "manager": { "fullName": "Dr. Jordan Wells" },
    "activities": [
      {
        "id": 12,
        "title": "Morning Meditation",
        "frequency": "DAILY",
        "daysOfWeek": [1, 2, 3, 4, 5, 6, 7],
        "targetCount": 25
      }
    ],
    "averageRating": 4.8,
    "ratingsCount": 6,
    "myRating": 5,
    "myEnrollment": {
      "status": "ACTIVE",
      "enrolledAt": "2026-11-02T09:00:00.000Z",
      "hasUnresolvedEndedHabits": false,
      "updateAvailable": true
    },
    "comments": [
      {
        "id": 1,
        "content": "Incredible structure, really helped my routine!",
        "createdAt": "2026-11-03T10:00:00.000Z",
        "author": { "id": 10, "fullName": "Jane Doe", "role": "PARTICIPANT" },
        "replies": []
      }
    ]
  }
  ```

### 4.3. `POST /api/challenges/:id/join` (Endpoint ID: `API-S2-05`)
* **Role**: `PARTICIPANT`.
* **Behavior**:
  * Validates challenge exists and is `PUBLISHED`.
  * If active enrollment exists (`status === 'ACTIVE'`): returns `409 ALREADY_ENROLLED`.
  * If previously left (`status === 'LEFT'`): updates enrollment to `status: 'ACTIVE'`, `isActive: true`, `leftAt: null`, `enrolledAt: now()`.
  * Clones each `ProgramActivity` into a `Habit` record with:
    - `programId: challenge.id`
    - `sourceActivityId: activity.id`
    - `challengeStatus: 'ACTIVE'`
    - `syncedVersion: challenge.version`
    - `category: challenge.category`
* **Response `201 Created`**:
  ```json
  {
    "enrollment": {
      "id": 3,
      "programId": 5,
      "status": "ACTIVE",
      "enrolledAt": "2026-11-29T10:00:00.000Z"
    },
    "clonedHabitsCount": 3,
    "message": "Enrolled successfully in challenge."
  }
  ```

### 4.4. `POST /api/challenges/:id/leave` (Endpoint ID: `API-S2-06`)
* **Role**: `PARTICIPANT`.
* **Request Body**:
  ```json
  { "action": "KEEP" }
  ```
  (`action` must be `"KEEP"` or `"REMOVE"`; otherwise HTTP `422 VALIDATION_ERROR`).
* **Behavior**:
  * Validates participant has an active enrollment or unresolved ended habits for program `:id`; otherwise `404 ENROLLMENT_NOT_FOUND`.
  * Updates `ProgramEnrollment` to `status: 'LEFT'`, `isActive: false`, `leftAt: now()`.
  * If `action === 'KEEP'`: updates matching habits to `{ programId: null, sourceActivityId: null, challengeStatus: null, syncedVersion: null }`.
  * If `action === 'REMOVE'`: updates matching habits to `{ isActive: false }`.
* **Response `200 OK`**:
  ```json
  {
    "programId": 5,
    "action": "KEEP",
    "affectedHabitsCount": 3,
    "message": "Challenge habits converted to personal habits."
  }
  ```

### 4.5. `POST /api/challenges/:id/sync` (Endpoint ID: `API-S2-07`)
* **Role**: `PARTICIPANT` with `ACTIVE` enrollment.
* **Behavior**:
  * Validates `PUBLISHED` challenge exists and participant is actively enrolled.
  * For each `ProgramActivity` in latest template:
    - If participant habit exists with `sourceActivityId === act.id`: updates `title`, `description`, `frequency`, `daysOfWeek`, `targetCount`, `endDate: challenge.endDate`, and `syncedVersion: challenge.version`. Never modifies historical `HabitLog` records.
    - If no habit exists: clones new `Habit` with `syncedVersion: challenge.version`.
  * Existing habits whose activity was removed from template retain existing logs and have `syncedVersion` updated to `challenge.version`.
* **Response `200 OK`**:
  ```json
  {
    "programId": 5,
    "syncedVersion": 2,
    "updatedCount": 2,
    "addedCount": 1,
    "message": "Challenge habits synchronized with latest template."
  }
  ```

### 4.6. `PUT /api/challenges/:id/rating` (Endpoint ID: `API-S2-08`)
* **Role**: `PARTICIPANT` with `ACTIVE` or `COMPLETED` enrollment (otherwise `403 ENROLLMENT_REQUIRED`).
* **Request Body**: `{ "rating": 5 }` (integer `1..5`; otherwise `422 INVALID_RATING`).
* **Response `200 OK`**:
  ```json
  {
    "programId": 5,
    "rating": 5,
    "averageRating": 4.8,
    "ratingsCount": 6
  }
  ```

### 4.7. `POST /api/challenges/:id/comments` (Endpoint ID: `API-S2-09`)
* **Role**: Authenticated.
* **Permissions**:
  * Top-level comment (`parentCommentId` omitted/`null`): `PARTICIPANT` with `ACTIVE` or `COMPLETED` enrollment (`403 ENROLLMENT_REQUIRED` otherwise; `PROGRAM_MANAGER` rejected with `403`).
  * 1-level Reply (`parentCommentId` integer): `PROGRAM_MANAGER` only (`403` for `PARTICIPANT`). Replying to an existing reply is rejected with `422 NESTED_REPLY_NOT_ALLOWED`.
* **Request Body**:
  ```json
  {
    "content": "This program helped me build my daily routine!",
    "parentCommentId": null
  }
  ```
  (`content` required, `1–500` characters trimmed; otherwise `422 INVALID_COMMENT_CONTENT`).
* **Response `201 Created`**:
  ```json
  {
    "id": 1,
    "programId": 5,
    "parentCommentId": null,
    "content": "This program helped me build my daily routine!",
    "author": { "id": 10, "fullName": "Jane Doe", "role": "PARTICIPANT" },
    "createdAt": "2026-11-29T10:15:00.000Z"
  }
  ```

---

## 5. UI Component Architecture

### 5.1. `client/src/pages/ChallengesHubPage.tsx`
* **Route**: `/challenges`, guarded by `ProtectedRoute allowedRoles={['PARTICIPANT']}`.
* **Elements**:
  * Header title & subtitle ("Challenges Hub", "Explore structured programs created by wellness managers").
  * Filter controls: text search input, Category dropdown, and status tab group (`All`, `Available`, `Enrolled`, `Ended`).
  * Challenge grid rendering `ChallengeCard` items.
  * Empty state with clear filters button if no matches found.

### 5.2. `client/src/components/ChallengeInfoModal.tsx`
* **Trigger**: Clicked from challenge card in hub, or clicked from `"Challenge"` / `"Challenge (Ended)"` badge on `/calendar` or `/habits`.
* **Dynamic Sections**:
  * **Header**: Category pill, challenge title, manager name, date range.
  * **"Update Available" Banner**: Visible when `updateAvailable === true`. Contains description of updates and **"Sync Changes"** button with loading spinner.
  * **"Challenge Ended" Banner**: Highlighted in Light Coral when `challengeStatus === 'ENDED'`. Prompts participant with **Keep as Personal Habits** or **Remove Habits**.
  * **Activities List**: Full list of activities with frequencies and targets.
  * **Ratings & Reviews Widget**: Interactive 5-star selector for enrolled participants with real-time optimistic update.
  * **Comment Thread**: Chronological list of comments and manager replies, plus comment submission textarea.
  * **Footer Actions**: **Leave Challenge** button (if active) and **Close** button.

---

## 6. Testing & Quality Assurance Verification

| Test Suite | File Path | Focus & Assertions |
| :--- | :--- | :--- |
| **Challenges Hub API** | `server/tests/sprint-02/challenges-hub.api.test.ts` | Tests `GET /api/challenges` filtering by search query `q`, category, and enrollment status tabs. |
| **Lifecycle & Sync API** | `server/tests/sprint-02/challenges-lifecycle.api.test.ts` | Tests enrollment cloning, re-enrollment, unpublish habit status transition (`ENDED`), republish restoration, leave actions (`KEEP` vs `REMOVE`), and template synchronization without log loss. |
| **Social API** | `server/tests/sprint-02/challenges-social.api.test.ts` | Tests 1–5 star rating submission, rating aggregation, enrolled-only comment guards, and manager 1-level reply nesting restrictions. |
| **Challenges Hub UI** | `client/tests/sprint-02/ChallengesHub.test.tsx` | Tests rendering, search/category filtering, badge clicks, `"Update Available"` banner, `"Sync Changes"` action, and Keep/Remove dialog prompt. |
| **Journey E2E** | `e2e/sprint-02/challenge-sync-lifecycle.spec.ts` | End-to-end journey: Manager publishes -> Participant joins on `/challenges` -> Manager unpublishes and edits template -> Participant sees badge transition, syncs changes, verifies logs intact, and leaves with Keep option. |

---

## 7. Sign-Off & Approvals

| Role | Name | Status | Timestamp |
| :--- | :--- | :---: | :--- |
| **Lead Maintainer** | Iris | **APPROVED** | 2026-11-28 14:00 (ICT) |
| **Software Engineer** | Maimoona Aziz | **APPROVED** | 2026-11-28 14:30 (ICT) |
