# Feature 9 Engineering Contract: Program Manager Analytics, Global Directory, Preview & Comment Replies

**Feature ID**: FEATURE-HL-09  
**Target Branch**: `feature/9-manager-analytics-directory`  
**Base Branch**: `app/sprint-02` (or `staging-2`, after Feature 8 merges)  
**Status**: Approved Specification Baseline  
**Version**: 1.0  
**Sprint Alignment**: Sprint 2 (Increment 5 of 5)  
**Parent Specifications**:
- [`docs/sprint-02/specification.md`](../../sprint-02/specification.md) (`SPEC-HL-02`, v1.0)
- [`docs/sprint-02/api-spec.md`](../../sprint-02/api-spec.md) (`API-SPEC-HL-02`, v1.0)
- [`docs/sprint-02/ui-spec.md`](../../sprint-02/ui-spec.md) (`UI-SPEC-HL-02`, v1.0)
- [`docs/sprint-02/tests.md`](../../sprint-02/tests.md) (`TEST-HL-02`, v1.0)
- [`docs/sprint-02/habitless_sprint2_draft.pdf`](../../sprint-02/habitless_sprint2_draft.pdf) (pp. 3–4)
- [`docs/feature-contracts/feature-08/contract.md`](../feature-08/contract.md) (`FEATURE-HL-08`, v1.0)

---

## 1. Purpose, Scope, and Explicit Exclusions

### 1.1. Purpose & Deliverables
Feature 9 completes the Program Manager operational toolset in HabitLess Sprint 2, equipping managers with platform-wide adoption metrics, a cross-manager directory of published programs, a dedicated read-only inspection view with comment reply capabilities, and in-place layout previews to inspect participant invitation cards before publishing.

It delivers five cohesive capabilities:
1. **Program Manager Analytics Dashboard (`client/src/pages/ManagerDashboardPage.tsx` — `FR-S2-15`, `UI-S2-06`, `API-S2-10`)**:
   - Accessible via `/manager/dashboard` for authenticated `PROGRAM_MANAGER` users.
   - **Summary KPI Strip**: Total Published Challenges, Total Active Enrollments, and Total Completed Enrollments across the platform.
   - **Most Popular Challenges Panel**: Ranked table of platform-wide challenges sorted by enrollment count, displaying title, category, manager name, active enrollments, and average star rating, with each card navigating to `/manager/challenges/:id`.
   - **Top Categories Breakdown & Completion Rates**: Ranked breakdown by category displaying challenge count, total enrollments, and completion rate progress bars. Presets (`Health & Fitness`, `Sleep & Recovery`, etc.) are rendered directly, while any non-preset custom categories created via `Custom...` are aggregated under an **`"Other"`** category with an expandable drill-down accordion (`customCategories[]`) to inspect individual custom category metrics.
2. **Global Challenges Directory (`client/src/pages/ManagerDirectoryPage.tsx` — `FR-S2-16`, `UI-S2-07`, `API-S2-11`)**:
   - Accessible via `/manager/challenges` for authenticated `PROGRAM_MANAGER` users.
   - Cross-manager searchable and category-filterable grid of all `PUBLISHED` challenges across all Program Managers on the platform.
   - Clearly distinguishes challenges owned by the viewing manager with a prominent `"Your Program"` badge (`isOwnedByMe: true`), while displaying third-party manager programs in view-only mode.
   - Clicking any challenge card navigates to `/manager/challenges/:id`.
3. **Read-Only Challenge Detail View Page (`client/src/pages/ManagerChallengeDetailPage.tsx` — `FR-S2-16`, `UI-S2-08`, `API-S2-12`)**:
   - Accessible via `/manager/challenges/:id` for authenticated `PROGRAM_MANAGER` users.
   - **Strictly Read-Only Metadata (`BR-S2-10`)**: Displays organizer name, category pill, challenge title, date range, guidelines/description, full activities list with target frequencies, and ratings summary.
   - **No Management Action Buttons**: Edit, Publish, Unpublish, Archive, and Delete buttons are intentionally omitted from this page to preserve clean architectural separation; all challenge lifecycle mutations remain centralized on `/manager` in `ProgramBuilder.tsx`.
   - **Smart Navigation**: Includes a **Back** button that returns the manager to their previous context using `state: { from: 'dashboard' | 'directory' }`.
   - **Participant Feedback & 1-Level Comment Replies**: Displays all participant review comments and provides an inline reply form allowing the manager to post 1-level replies (`parentCommentId`) directly under any top-level comment.
4. **In-Place Challenge Layout Preview (`client/src/components/ProgramBuilder.tsx` & `ChallengeInvitationCard.tsx` — `FR-S2-17`, `UI-S2-09`)**:
   - **Create/Edit Modal `Edit | Preview` Tabs**: Adds a segmented tab bar (`role="tablist"`) inside `ProgramBuilder.tsx`'s challenge authoring modal. Managers can toggle live between editing form inputs and previewing the participant invitation card (`ChallengeInvitationCard previewMode={true}`) without losing any unsaved form state.
   - **Per-Row `Preview` Action**: Adds a **Preview** button to every challenge row (`DRAFT`, `PUBLISHED`, `ARCHIVED`) in the table on `/manager`, opening a modal dialog displaying `ChallengeInvitationCard` with its current status badge.
   - **Preview Mode Invariant**: The card renders full visual typography and activity targets, but replaces the join action with a disabled button stating `"Preview Mode — Join Disabled"`, guaranteeing that previewing never triggers unintended enrollment mutations.
5. **Program Manager Header Navigation Updates (`client/src/components/Header.tsx`)**:
   - Updates `Header.tsx` for `PROGRAM_MANAGER` role to render navigation links: **Programs** (`/manager`), **Dashboard** (`/manager/dashboard`), and **Directory** (`/manager/challenges`).

### 1.2. Explicit Exclusions (Strict Scope Boundary)
All capabilities outside Feature 9 are strictly excluded from `feature/9-manager-analytics-directory`:
* **No Manager Challenge Participation**:
  - Program Managers cannot enroll in challenges, join challenge programs, or track habit checkmarks. The `/api/challenges/:id/join` endpoint remains strictly guarded by `PARTICIPANT_ROLE_REQUIRED`.
* **No Decentralized Lifecycle Mutations**:
  - Do not add edit, delete, publish, or unpublish buttons to `/manager/challenges/:id` or `/manager/challenges`. All CRUD and status transitions remain exclusively centralized in `ProgramBuilder.tsx` on `/manager`.
* **No Multi-Level Nested Comment Threads**:
  - Nested replies to existing manager replies are strictly rejected (`422 NESTED_REPLY_NOT_ALLOWED`). The commenting architecture strictly supports a 1-level hierarchy: Top-Level Comment (Participant) -> Reply (Manager).
* **No Participant UI Modifications**:
  - Participant calendar, habits directory, and challenges hub remain unchanged.
  - Sprint 1 habit palette constraints (`FR-05`, `BR-02`) remain strictly respected.

---

## 2. Requirements & Acceptance Criteria Traceability

| Requirement ID | Type | Description | Feature-9 Implementation Target |
| :--- | :--- | :--- | :--- |
| **FR-S2-15** | Functional | Program Manager Analytics Dashboard | `ManagerDashboardPage.tsx` (`/manager/dashboard`), `GET /api/manager/analytics` (`API-S2-10`), KPI strips, most popular challenges table, and category completion breakdown with `"Other"` rollup. |
| **FR-S2-16** | Functional | Global Challenges Directory & Read-Only Detail View | `ManagerDirectoryPage.tsx` (`/manager/challenges`, `API-S2-11`), `ManagerChallengeDetailPage.tsx` (`/manager/challenges/:id`, `API-S2-12`) with read-only metadata, `"Your Program"` badges, and Back navigation. |
| **FR-S2-17** | Functional | In-Place Challenge Layout Preview | `ProgramBuilder.tsx` Create/Edit modal **Edit \| Preview** tabs preserving form state, per-row **Preview** action button on `/manager`, and `ChallengeInvitationCard.tsx` `previewMode` with join button disabled. |
| **BR-S2-09** | Business Rule | Manager 1-Level Comment Replies | Program Manager can post a reply to a participant's top-level comment (`parentCommentId` required). Replying to a reply is rejected with `422 NESTED_REPLY_NOT_ALLOWED`. |
| **BR-S2-10** | Business Rule | Cross-Manager Read-Only & Ownership Invariants | All `PUBLISHED` challenges are visible across managers in the directory. Challenge detail page is strictly read-only with no edit/delete/publish buttons. |
| **AC-S2-10** | Acceptance | Manager Analytics & Directory Browsing | Program Manager views `/manager/dashboard` analytics (KPIs, popular challenges, category completion rates), navigates to `/manager/challenges`, searches across managers, and identifies owned programs via `"Your Program"`. |
| **AC-S2-11** | Acceptance | Read-Only Inspection, Comment Replies & Preview | Manager inspects challenge details on `/manager/challenges/:id` with zero mutation buttons, posts a reply to a participant comment, and uses **Preview** tabs/buttons in `ProgramBuilder.tsx` to inspect invitation card layouts with join action disabled. |

---

## 3. Data & Analytics Aggregation Design

### 3.1. Analytics Aggregation Logic (`server/src/controllers/manager.controller.ts`)
The `getManagerAnalytics` handler evaluates platform-wide records in PostgreSQL:
1. **Summary KPIs**:
   - `totalPublishedChallenges`: `prisma.challengeProgram.count({ where: { status: 'PUBLISHED' } })`
   - `totalActiveEnrollments`: `prisma.programEnrollment.count({ where: { status: 'ACTIVE' } })`
   - `totalCompletedEnrollments`: `prisma.programEnrollment.count({ where: { status: 'COMPLETED' } })`
2. **Most Popular Challenges**:
   - Queries `PUBLISHED` challenges with count of `enrollments` (`status: 'ACTIVE'`) and aggregate of `ratings` (`avg: rating`).
   - Sorted in descending order by enrollment count; formatted with manager full name and average rating.
3. **Top Categories & Non-Preset Rollup (`BR-S2-02`)**:
   - Presets (`Health & Fitness`, `Sleep & Recovery`, `Mindfulness`, `Productivity`, `Learning`, `Finance`, `Social`, `Home`, `Hobbies`) are calculated as direct entries.
   - All non-preset custom categories (e.g. `"Wellness"`, `"Digital Detox"`, `"Morning Routine"`) are aggregated under a synthetic top-level category:
     ```json
     {
       "category": "Other",
       "isPreset": false,
       "challengesCount": 2,
       "totalEnrollments": 14,
       "completionRate": 68,
       "customCategories": [
         { "category": "Wellness", "challengesCount": 1, "totalEnrollments": 10, "completionRate": 70 },
         { "category": "Digital Detox", "challengesCount": 1, "totalEnrollments": 4, "completionRate": 63 }
       ]
     }
     ```
   - Completion rate is calculated as: `(completedEnrollments / totalEnrollments) * 100` (or habit log completion ratio across active enrolled habits).

---

## 4. API Specifications

All endpoints below require authenticated `PROGRAM_MANAGER` session (`requireAuth`, `requireRole([Role.PROGRAM_MANAGER])`). Unauthenticated requests return `401 UNAUTHORIZED`; `PARTICIPANT` users return `403 FORBIDDEN`.

### 4.1. `GET /api/manager/analytics` (Endpoint ID: `API-S2-10`)
* **Role**: `PROGRAM_MANAGER`.
* **Response `200 OK`**:
  ```json
  {
    "summary": {
      "totalPublishedChallenges": 8,
      "totalActiveEnrollments": 42,
      "totalCompletedEnrollments": 12
    },
    "mostPopularChallenges": [
      {
        "id": 5,
        "title": "30-Day Wellness Challenge",
        "category": "Wellness",
        "managerName": "Dr. Jordan Wells",
        "enrollmentCount": 18,
        "averageRating": 4.6
      }
    ],
    "topCategories": [
      {
        "category": "Health & Fitness",
        "isPreset": true,
        "challengesCount": 3,
        "totalEnrollments": 28,
        "completionRate": 74
      },
      {
        "category": "Other",
        "isPreset": false,
        "challengesCount": 2,
        "totalEnrollments": 14,
        "completionRate": 68,
        "customCategories": [
          {
            "category": "Wellness",
            "challengesCount": 1,
            "totalEnrollments": 10,
            "completionRate": 70
          }
        ]
      }
    ]
  }
  ```

### 4.2. `GET /api/manager/directory` (Endpoint ID: `API-S2-11`)
* **Role**: `PROGRAM_MANAGER`.
* **Query Parameters**:
  * `q` (string, optional): Search string matching title or description.
  * `category` (string, optional): Filter by challenge category.
* **Behavior**: Returns all `PUBLISHED` programs across all managers. Evaluates `isOwnedByMe: program.managerId === req.user.id`.
* **Response `200 OK`**:
  ```json
  [
    {
      "id": 5,
      "title": "30-Day Wellness Challenge",
      "description": "Establish daily routines...",
      "category": "Wellness",
      "startDate": "2026-11-01T00:00:00.000Z",
      "endDate": "2026-11-30T23:59:59.000Z",
      "managerName": "Dr. Jordan Wells",
      "isOwnedByMe": true,
      "activitiesCount": 3,
      "enrollmentsCount": 18,
      "averageRating": 4.6,
      "ratingsCount": 5
    }
  ]
  ```

### 4.3. `GET /api/manager/directory/:id` (Endpoint ID: `API-S2-12`)
* **Role**: `PROGRAM_MANAGER`.
* **Behavior**:
  * Returns full challenge details for any `PUBLISHED` program (or any status if `managerId === req.user.id`).
  * If challenge is `DRAFT` or `ARCHIVED` and not owned by the requesting manager, returns `404 CHALLENGE_NOT_FOUND`.
* **Response `200 OK`**:
  ```json
  {
    "id": 5,
    "title": "30-Day Wellness Challenge",
    "description": "Establish daily routines...",
    "category": "Wellness",
    "startDate": "2026-11-01T00:00:00.000Z",
    "endDate": "2026-11-30T23:59:59.000Z",
    "status": "PUBLISHED",
    "isOwnedByMe": true,
    "manager": { "id": 2, "fullName": "Dr. Jordan Wells" },
    "activities": [
      {
        "id": 12,
        "title": "Morning Meditation",
        "description": "10 minutes mindfulness",
        "frequency": "DAILY",
        "daysOfWeek": [1, 2, 3, 4, 5, 6, 7],
        "targetCount": 25
      }
    ],
    "averageRating": 4.6,
    "ratingsCount": 5,
    "comments": [
      {
        "id": 1,
        "content": "Loved the structure!",
        "createdAt": "2026-11-03T10:00:00.000Z",
        "author": { "id": 10, "fullName": "Jane Doe", "role": "PARTICIPANT" },
        "replies": [
          {
            "id": 2,
            "parentCommentId": 1,
            "content": "Thank you Jane! Keep up the momentum.",
            "createdAt": "2026-11-03T14:00:00.000Z",
            "author": { "id": 2, "fullName": "Dr. Jordan Wells", "role": "PROGRAM_MANAGER" }
          }
        ]
      }
    ]
  }
  ```

### 4.4. `POST /api/challenges/:id/comments` (Endpoint ID: `API-S2-09` — Manager Reply Mode)
* **Role**: `PROGRAM_MANAGER`.
* **Request Body**:
  ```json
  {
    "content": "Thank you for the feedback!",
    "parentCommentId": 1
  }
  ```
* **Validation & Security Invariants**:
  * `parentCommentId` must reference a valid comment on challenge `:id`.
  * The referenced parent comment must have `parentCommentId === null` (cannot reply to a reply; returns `422 NESTED_REPLY_NOT_ALLOWED`).
  * `content` must be `1–500` characters trimmed; otherwise `422 INVALID_COMMENT_CONTENT`.
* **Response `201 Created`**:
  ```json
  {
    "id": 3,
    "programId": 5,
    "parentCommentId": 1,
    "content": "Thank you for the feedback!",
    "author": { "id": 2, "fullName": "Dr. Jordan Wells", "role": "PROGRAM_MANAGER" },
    "createdAt": "2026-11-29T10:30:00.000Z"
  }
  ```

---

## 5. UI Component Architecture

### 5.1. `client/src/pages/ManagerDashboardPage.tsx`
* **Route**: `/manager/dashboard`, guarded by `ProtectedRoute allowedRoles={['PROGRAM_MANAGER']}`.
* **Layout**:
  * Header with title "Manager Analytics Dashboard" and subtitle.
  * Three KPI cards: Total Published Challenges, Total Active Enrollments, Total Completed Enrollments.
  * Two-column analytical grid:
    - **Most Popular Challenges Panel**: Ranked table displaying challenge title, category badge, manager name, enrollments, and star rating, with a `View` action button leading to `/manager/challenges/:id?from=dashboard`.
    - **Category Breakdown & Completion Rates Panel**: Progress bars for each preset category, plus an expandable `"Other"` custom category section with an accordion toggle displaying individual custom category performance.

### 5.2. `client/src/pages/ManagerDirectoryPage.tsx`
* **Route**: `/manager/challenges`, guarded by `ProtectedRoute allowedRoles={['PROGRAM_MANAGER']}`.
* **Layout**:
  * Header title "Global Challenges Directory" and description.
  * Search input (`q`) and category filter dropdown.
  * Grid of challenge cards displaying title, description, category pill, date range, activity count, enrollments count, and average star rating.
  * Badging: Displays `"Your Program"` in Golden Sand if `isOwnedByMe === true`.
  * Card action button: `View Details` navigating to `/manager/challenges/:id?from=directory`.

### 5.3. `client/src/pages/ManagerChallengeDetailPage.tsx`
* **Route**: `/manager/challenges/:id`, guarded by `ProtectedRoute allowedRoles={['PROGRAM_MANAGER']}`.
* **Layout**:
  * **Top Navigation Bar**: **Back** button that routes back to `/manager/dashboard` or `/manager/challenges` based on `location.state.from`.
  * **Header Card**: Category badge, challenge title, manager attribution, duration, and average rating.
  * **Read-Only Activities Section**: Cards detailing each activity's title, frequency, schedule days, and target completion counts.
  * **Comment Threads & Reply Widget**: Displays top-level participant comments and nested manager replies. Features an inline reply form under each comment with a text area and **Post Reply** button.
  * **Deliberate Absence of Mutation Buttons**: No edit, publish, unpublish, archive, or delete buttons are rendered on this page.

### 5.4. `client/src/components/ProgramBuilder.tsx` & Layout Preview
* **Create/Edit Modal `Edit | Preview` Tabs**:
  * Header contains a segmented tab bar: `[Edit Details] | [Preview Invitation Card]`.
  * Switching between tabs toggles the view between the interactive input form and `ChallengeInvitationCard previewMode={true}` without resetting or losing any form fields.
* **Table Row Preview Button**:
  * Added to every row in the challenge table on `/manager` (for `DRAFT`, `PUBLISHED`, and `ARCHIVED` statuses).
  * Clicking **Preview** opens a view-only dialog rendering the `ChallengeInvitationCard` with status badges intact and the join button replaced with a disabled `"Preview Mode — Join Disabled"` state.

---

## 6. Testing & Quality Assurance Verification

| Test Suite | File Path | Focus & Assertions |
| :--- | :--- | :--- |
| **Manager Sprint 2 API** | `server/tests/sprint-02/manager-s2.api.test.ts` | Tests `GET /api/manager/analytics` (KPIs, popular challenges, category completion rates with `"Other"` grouping), `GET /api/manager/directory`, `GET /api/manager/directory/:id` (ownership and 404 guards), and `POST /api/challenges/:id/comments` manager 1-level reply handling. |
| **Manager Sprint 2 UI** | `client/tests/sprint-02/ManagerSprint2.test.tsx` | Tests `ManagerDashboardPage`, `ManagerDirectoryPage`, `ManagerChallengeDetailPage` (read-only verification, Back navigation, reply submission), and `ProgramBuilder` in-place layout preview (**Edit \| Preview** tabs and row Preview button). |
| **Journey E2E** | `e2e/sprint-02/manager-analytics-directory.spec.ts` | End-to-end journey: Manager A previews draft challenge in-place -> Manager B explores global directory, inspects Manager A's challenge on read-only detail page, views dashboard analytics, and replies to participant comment. |

---

## 7. Sign-Off & Approvals

| Role | Name | Status | Timestamp |
| :--- | :--- | :---: | :--- |
| **Lead Maintainer** | Iris | **APPROVED** | 2026-11-28 15:00 (ICT) |
| **Software Engineer** | Maimoona Aziz | **APPROVED** | 2026-11-28 15:30 (ICT) |
