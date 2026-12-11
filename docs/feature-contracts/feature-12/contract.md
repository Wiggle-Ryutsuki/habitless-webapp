# Feature 12 Engineering Contract: Account Password Change with Live Strength Indicator

**Feature ID**: FEATURE-HL-12  
**Target Branch**: `feature/12-account-security-password`  
**Status**: Approved for Implementation  
**Version**: 1.2  
**Parent Specifications**:
- [`docs/sprint-03/specification.md`](../../sprint-03/specification.md) (`SPEC-HL-03`, v1.0)
- [`docs/sprint-03/api-spec.md`](../../sprint-03/api-spec.md) (`API-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/ui-spec.md`](../../sprint-03/ui-spec.md) (`UI-SPEC-HL-03`, v1.0)
- [`docs/sprint-03/tests.md`](../../sprint-03/tests.md) (`TEST-HL-03`, v1.0)
- [`docs/sprint-03/habitless_sprint3_draft.pdf`](../../sprint-03/habitless_sprint3_draft.pdf) (pp. 3–5)

---

## 1. Purpose, Scope, and Explicit Exclusions

### 1.1. Purpose & Deliverables
Feature 12 delivers the shared **Account Password Change with Live Strength Indicator** capability across both `PARTICIPANT` and `PROGRAM_MANAGER` roles, allowing any authenticated user to navigate from a user-name dropdown menu in `Header.tsx` to a dedicated `/account/security` page with immediate client-side password strength feedback, strict server-side verification and bcrypt rotation, and mandatory re-authentication after updating their password. It integrates cleanly with existing authentication and UI shell modules (`server/prisma/schema.prisma`, `server/src/controllers/auth.controller.ts`, `server/src/routes/auth.routes.ts`, `server/src/middleware/auth.ts`, `server/src/middleware/errorHandler.ts`, `client/src/components/Header.tsx`, `client/src/App.tsx`, `client/src/pages/LoginPage.tsx`, `client/src/types/auth.ts`, and `client/src/styles/theme.css`).

It delivers four cohesive workstreams:
1. **Shared Password Complexity & 4-Tier Strength Utility (`server/src/utils/password-strength.ts` and `client/src/utils/passwordStrength.ts` — `BR-S3-03`, `UT-S3-03`)**:
   - Evaluates the 4 character classes (`uppercase`, `lowercase`, `digit`, `specialSymbol`), length rules (`>= 8` required, `<= 128` max, `>= 12` for `Strong`), 4-tier classification (`Weak`, `Fair`, `Good`, `Strong`), numeric meter score (`1`–`4`), individual criteria booleans, and minimum-acceptability flag (`score >= 2` / `Fair` or higher).
   - Provides identical strength evaluation logic across backend validation and live frontend UI metering.
2. **Password Rotation & Session Clearing Endpoint (`PUT /api/auth/password` — `API-S3-05`)**:
   - Extends `server/src/controllers/auth.controller.ts` (`changePassword`) and `server/src/routes/auth.routes.ts` (`router.put('/password', requireAuth, changePassword)`).
   - Accessible to authenticated `PARTICIPANT` and `PROGRAM_MANAGER` users; validates input shapes, verifies `currentPassword` via `bcrypt.compare`, verifies `newPassword === confirmPassword`, enforces minimum `Fair` strength (`>= 8` chars and `>= 2` classes, max `128`), blocks password reuse via `bcrypt.compare`, rotates `User.passwordHash` via `bcrypt.hash(newPassword, 10)`, clears the active `token` cookie (`res.clearCookie('token', ...)`), and redacts all password and hash fields from logs and responses.
3. **Client Auth Service, User Dropdown & Protected Route (`client/src/services/auth.service.ts`, `client/src/components/Header.tsx`, `client/src/App.tsx` — `FR-S3-06`)**:
   - Introduces `client/src/services/auth.service.ts` exporting `changePassword` and typed `AuthApiError` using `credentials: 'include'` (keeping existing `AuthContext.tsx` login/register/logout/me behavior intact).
   - Converts the desktop user-name area (`{user.fullName}` + role badge) in `Header.tsx` into an accessible dropdown menu containing **`Change Password`** (navigates to `/account/security`) and **`Log Out`**, and includes matching **`Change Password`** and **`Log Out`** buttons inside the `<= 991px` `.mobile-drawer` for both roles.
   - Registers `<Route path="/account/security" element={<ProtectedRoute allowedRoles={['PARTICIPANT', 'PROGRAM_MANAGER']}><AccountSecurityPage /></ProtectedRoute>} />` in `client/src/App.tsx`.
4. **Dedicated Account Security Page & Re-Login Notice (`client/src/pages/AccountSecurityPage.tsx`, `client/src/pages/LoginPage.tsx` — `UI-S3-03`, `FR-S3-07`)**:
   - Styled with Warm Natural Shell tokens from `client/src/styles/theme.css`.
   - Renders `Current Password`, `New Password`, and `Confirm New Password` inputs with accessible show/hide visibility toggles, an accessible 4-segment `role="meter"` strength indicator (`Weak`, `Fair`, `Good`, `Strong`), a live 5-item criteria checklist, live password confirmation match status, and inline server `role="alert"` error feedback.
   - On `200 OK`, clears the client auth session (`logout()`) and redirects to `/login` with a `role="status"` confirmation banner requiring the user to sign in again with their new password.

### 1.2. Approved Spec Decisions & Clarifications (`SPEC-HL-03`)
* **4-Tier Strength Classification Bounds (`BR-S3-03`)**: `habitless_sprint3_draft.pdf` Sec. 3.1 wrote `"Good: At least 8–10 characters meeting 3 character classes"` and `"Strong: 12+ characters with uppercase, lowercase, numeric, and special symbol characters"`, leaving `11`-character strings and `>= 12`-character strings with 3 classes underspecified. Approved decision: adopt `docs/sprint-03/specification.md` (`BR-S3-03`) verbatim—**`Good`** (`score: 3`) requires `length >= 8` with 3 character classes (or `8–11` chars with all 4 classes), and **`Strong`** (`score: 4`) requires `length >= 12` with all 4 character classes.
* **Dedicated `/account/security` Page Architecture (`App.tsx` -> `AccountSecurityPage.tsx`)**: Approved decision: implement password change as a standalone protected page at `/account/security` (`AccountSecurityPage.tsx`) for both `PARTICIPANT` and `PROGRAM_MANAGER`, rather than a modal overlay.
* **Mandatory Re-Login After Password Rotation**: Approved decision: upon `PUT /api/auth/password` success (`200 OK`), clear the server HttpOnly `token` cookie (`res.clearCookie('token', ...)`), clear frontend auth state, and redirect to `/login` with a confirmation notice so the user must sign in again with their new password.
* **User-Name Dropdown in `Header.tsx`**: Approved decision: turn the `{user.fullName}` + role badge area in `.desktop-user-actions` into an accessible dropdown menu containing **`Change Password`** (`/account/security`) and **`Log Out`**, with matching actions in `.mobile-drawer`.

### 1.3. Explicit Exclusions (Strict Scope Boundary)
All capabilities outside Feature 12 are strictly excluded from `feature/12-account-security-password`:
* **Excluded Feature 11 (`feature/11-csv-export`)**:
  - Do **not** add, modify, or duplicate `GET /api/export/csv`, `server/src/utils/csv-export.ts`, `server/src/routes/export.routes.ts`, `CsvExportModal.tsx`, or **Export CSV** controls on `/calendar`, `/habits`, or `/mood`.
* **Excluded Feature 10 (`feature/10-mood-tracker`) Re-Work**:
  - Do **not** modify `MoodEntry`, `server/src/utils/mood.ts`, `mood.controller.ts`, `mood.routes.ts`, `MoodTrackerPage.tsx`, `MoodEntryModal.tsx`, or the `Mood Tracker` link in `Header.tsx`.
* **Excluded Backlog & Untouched Modules**:
  - No email/SMS reminders, no "Forgot Password" email reset flow, no bug report submission form, and no Program Manager active participant roster removal/deactivation.
  - No modifications to existing habit/challenge/manager models, existing routes in `client/src/App.tsx` (adding only `/account/security`), `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/manager-only-check`, `/api/habits/*`, `/api/tracking/*`, `/api/challenges/*`, `/api/manager/*`, `/api/health`, `/api/ready`, `AuthContext.tsx`, `AuthForm.tsx`, `palette-validator.ts`, or `ColorPicker.tsx`.

---

## 2. Requirements & Acceptance Criteria Traceability

| ID | Category | Description | Feature-12 Implementation Target |
| :--- | :--- | :--- | :--- |
| **FR-S3-06** | Functional | Shared User Dropdown Entry Point (`PARTICIPANT` & `PROGRAM_MANAGER`) | `Header.tsx` desktop `.desktop-user-actions` dropdown (on user-name button) containing **`Change Password`** (`/account/security`) and **`Log Out`**, plus `.mobile-drawer` links/actions; `/account/security` route in `App.tsx`. |
| **FR-S3-07** | Functional | Password Change Page, Live Strength Meter, Rotation & Re-Login | `AccountSecurityPage.tsx` (`Current Password`, `New Password`, `Confirm New Password` with visibility toggles, `role="meter"` 4-tier bar, 5-item criteria checklist, live match indicator) + `changePassword` in `auth.service.ts` + `PUT /api/auth/password` clearing `token` cookie + `/login` re-authentication redirect. |
| **BR-S3-03** | Business Rule | 4 Character Classes, 4-Tier Strength Rules, Reuse Guard & Redaction | `server/src/utils/password-strength.ts` & `client/src/utils/passwordStrength.ts` + server-side validation order (`422 VALIDATION_ERROR`, `401 INVALID_CURRENT_PASSWORD`, `422 PASSWORD_MISMATCH`, `422 WEAK_PASSWORD`, `422 PASSWORD_REUSE_NOT_ALLOWED`) + `bcrypt.hash(newPassword, 10)`. |
| **BR-07** | Baseline Rule | Password Length & Bcrypt Persistence Baseline | Preserves minimum 8-character policy, bcrypt hashing prior to persistence, and strict exclusion of plaintext passwords from logs and API responses. |
| **NFR-02** | Non-Functional | Credential & Hash Confidentiality | Referenced alongside `BR-07` in `SPEC-HL-03`: never log or serialize `currentPassword`, `newPassword`, `confirmPassword`, or `passwordHash`. |
| **API-S3-05** | API | `PUT /api/auth/password` | Protected by `requireAuth` (`PARTICIPANT` or `PROGRAM_MANAGER`), returning `200 OK` (`{ message, strengthTier }`), `401` (`UNAUTHORIZED` / `INVALID_CURRENT_PASSWORD`), or `422` (`VALIDATION_ERROR` / `PASSWORD_MISMATCH` / `WEAK_PASSWORD` / `PASSWORD_REUSE_NOT_ALLOWED`). |
| **UI-S3-03** | UI | Account Security Page & Live `role="meter"` Component | `AccountSecurityPage.tsx` (`/account/security`) + `Header.tsx` user dropdown across `360px` mobile, `768px` tablet, and `1280px` desktop viewports using `theme.css` tokens. |
| **AC-S3-06** | Acceptance | Live Strength Meter, Criteria Checklist & Visibility Toggles | Verified by `UI-S3-03` (`client/tests/sprint-03/AccountSecurity.test.tsx`) and `E2E-S3-02`. |
| **AC-S3-07** | Acceptance | Current Password Check, Reuse Guard, Bcrypt Rotation & Mandatory Re-Login | Verified by `API-S3-03` (`server/tests/sprint-03/auth-password.api.test.ts`) and `E2E-S3-02` (`e2e/sprint-03/account-security.spec.ts`). |
| **UT-S3-03** | Unit Test | Password complexity & 4-tier strength classifier | `server/tests/sprint-03/password-strength.test.ts` |
| **API-S3-03** | API Test | `PUT /api/auth/password` auth, validation, rotation, cookie clear & security | `server/tests/sprint-03/auth-password.api.test.ts` |
| **UI-S3-03** *(Test)* | UI Test | `Header.tsx` user dropdown (`Change Password` / `Log Out`) & `AccountSecurityPage` live meter, checklist, re-login redirect | `client/tests/sprint-03/AccountSecurity.test.tsx` |
| **E2E-S3-02** | E2E Test | End-to-end user dropdown -> `/account/security` -> password change -> forced re-login on `/login` | `e2e/sprint-03/account-security.spec.ts` |

---

## 3. Data Design & Password Strength Rules (`BR-S3-03`, `BR-07`, `NFR-02`)

### 3.1. Database Schema Impact (`server/prisma/schema.prisma`)
Feature 12 requires **zero Prisma schema modifications and zero database migrations**.

It operates solely on the existing `User` model (`@@map("users")`):
* Reads `id`, `passwordHash`, and `isActive` for `userId = req.user.id`.
* Updates `passwordHash` via `prisma.user.update({ where: { id: userId }, data: { passwordHash: newHash } })`, which also refreshes `updatedAt` (`@updatedAt`).

### 3.2. Character Class Definitions & 4-Tier Classification (`server/src/utils/password-strength.ts`)
Both `server/src/utils/password-strength.ts` and `client/src/utils/passwordStrength.ts` implement an identical pure evaluator `evaluatePasswordStrength(password: string): PasswordStrengthResult`:

#### Evaluated Criteria Flags
1. `hasMinLength`: `password.length >= 8`
2. `hasRecommendedLength`: `password.length >= 12` *(advisory target for `Strong`; not a blocking requirement)*
3. `hasUppercase`: `/[A-Z]/.test(password)`
4. `hasLowercase`: `/[a-z]/.test(password)`
5. `hasDigit`: `/[0-9]/.test(password)`
6. `hasSpecialSymbol`: `/[^A-Za-z0-9]/.test(password)`

Let `classCount = Number(hasUppercase) + Number(hasLowercase) + Number(hasDigit) + Number(hasSpecialSymbol)` (`0`..`4`).

#### Deterministic 4-Tier Classification (`BR-S3-03`)
| Tier | Numeric Score (`score`) | Exact Condition | Acceptable for Save (`isAcceptable`) |
| :--- | :--- | :--- | :--- |
| **`Weak`** | `1` | `password.length < 8` OR `classCount < 2` | `false` (`422 WEAK_PASSWORD`) |
| **`Fair`** | `2` | `password.length >= 8` AND `classCount === 2` | `true` (when `length <= 128`) |
| **`Good`** | `3` | (`password.length >= 8` AND `classCount === 3`) OR (`password.length >= 8 && password.length <= 11` AND `classCount === 4`) | `true` (when `length <= 128`) |
| **`Strong`** | `4` | `password.length >= 12` AND `classCount === 4` | `true` (when `length <= 128`) |

Returned `PasswordStrengthResult` shape:
```ts
export type PasswordStrengthTier = 'Weak' | 'Fair' | 'Good' | 'Strong';

export interface PasswordStrengthCriteria {
  hasMinLength: boolean;
  hasRecommendedLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasDigit: boolean;
  hasSpecialSymbol: boolean;
}

export interface PasswordStrengthResult {
  tier: PasswordStrengthTier;
  score: 1 | 2 | 3 | 4;
  classCount: number;
  isAcceptable: boolean;
  criteria: PasswordStrengthCriteria;
}
```
*Note: Upper length bound `password.length <= 128` is enforced server-side (matching `max 128` in `BR-S3-03` / `API-S3-05`) so arbitrarily large payloads cannot abuse bcrypt hashing.*

### 3.3. Server Validation Precedence & Bcrypt Rotation (`auth.controller.ts`)
In `changePassword(req, res, next)` (preserving whitespace inside password values—never calling `.trim()` on password strings):
1. **Input Presence & Type Guard (`422 VALIDATION_ERROR`)**:
   - Require `currentPassword`, `newPassword`, and `confirmPassword` to each be a non-empty `string`.
   - Collect missing/non-string fields into `fieldErrors: Array<{ field, message }>` and throw `new AppError(422, 'VALIDATION_ERROR', 'Current password, new password, and confirmation are required.', fieldErrors)`.
2. **Current User Lookup (`401 UNAUTHORIZED`)**:
   - Look up `prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, passwordHash: true, isActive: true } })`; if missing or `!user.isActive`, throw `new AppError(401, 'UNAUTHORIZED', 'Authentication required.')`.
3. **Current Password Verification (`401 INVALID_CURRENT_PASSWORD`)**:
   - Execute `await bcrypt.compare(currentPassword, user.passwordHash)`.
   - If `false`, throw `new AppError(401, 'INVALID_CURRENT_PASSWORD', 'Current password is incorrect.')`.
4. **Confirmation Match Guard (`422 PASSWORD_MISMATCH`)**:
   - If `newPassword !== confirmPassword`, throw `new AppError(422, 'PASSWORD_MISMATCH', 'New password and confirmation do not match.')`.
5. **Length & Minimum Strength Guard (`422 WEAK_PASSWORD`)**:
   - Evaluate `const strength = evaluatePasswordStrength(newPassword)`.
   - If `newPassword.length < 8 || newPassword.length > 128 || !strength.isAcceptable`, throw `new AppError(422, 'WEAK_PASSWORD', 'Password must be at least 8 characters and meet Fair strength (at least 2 character classes).')`.
6. **Password Reuse Guard (`422 PASSWORD_REUSE_NOT_ALLOWED`)**:
   - Execute `await bcrypt.compare(newPassword, user.passwordHash)`.
   - If `true`, throw `new AppError(422, 'PASSWORD_REUSE_NOT_ALLOWED', 'New password cannot be the same as your current password.')`.
7. **Bcrypt Rotation & Session Clearing (`BR-07`, `BR-S3-03`)**:
   - Compute `const passwordHash = await bcrypt.hash(newPassword, 10)` (matching existing salt rounds `10` in `server/src/controllers/auth.controller.ts`).
   - Persist via `prisma.user.update({ where: { id: user.id }, data: { passwordHash } })`.
   - Clear the caller's HttpOnly `token` cookie (`res.clearCookie('token', { path: '/', httpOnly: true, sameSite: 'lax' })`) so the user must authenticate again with the new password.
   - Return HTTP `200 OK` with `{ message: 'Password updated successfully. Please log in again with your new password.', strengthTier: strength.tier }`.

### 3.4. Credential Redaction Invariants (`BR-07`, `NFR-02`)
* Neither `auth.controller.ts`, `auth.routes.ts`, `errorHandler.ts`, nor `auth.service.ts` may log (`console.log`, `console.warn`, `console.error`) any request body field (`currentPassword`, `newPassword`, `confirmPassword`) or `user.passwordHash`.
* `AppError` details and `200 OK` JSON responses must never echo submitted passwords or `passwordHash`.
* Existing `server/src/controllers/auth.controller.ts` error logging (`console.error('Auth controller error:', err)`) inside `changePassword` must log only non-secret failure metadata (error code/message, never `req.body`).

---

## 4. API Contract (`API-S3-05`) & Client Service

### 4.1. `API-S3-05`: `PUT /api/auth/password`
* **Route Registration (`server/src/routes/auth.routes.ts`)**:
  ```ts
  router.put('/password', requireAuth, changePassword);
  ```
  Mounted under `/api/auth` in `server/src/app.ts` (`app.use('/api/auth', authRoutes)`).
* **Authorization & Role Access**:
  - Protected strictly by `requireAuth` (`401 UNAUTHORIZED` when JWT cookie/Bearer token is missing, invalid, expired, or belongs to an inactive user).
  - Explicitly role-agnostic across authenticated roles: **both `Role.PARTICIPANT` and `Role.PROGRAM_MANAGER`** are permitted (do not attach `requireRole`).
* **Request Headers**: `Content-Type: application/json` (with HttpOnly `token` cookie or `Authorization: Bearer <jwt>`).
* **Request Body**:
  ```json
  {
    "currentPassword": "OldPassword123!",
    "newPassword": "NewStrongPassword!2026",
    "confirmPassword": "NewStrongPassword!2026"
  }
  ```
* **Response `200 OK`** *(also clears HttpOnly `token` cookie via `Set-Cookie: token=; ...`)*:
  ```json
  {
    "message": "Password updated successfully. Please log in again with your new password.",
    "strengthTier": "Strong"
  }
  ```
  Where `strengthTier` is `"Fair" | "Good" | "Strong"`.
* **Error Responses (`StandardErrorEnvelope` via `AppError`)**:

| HTTP Status | `error.code` | Condition | Example `error.message` |
| :--- | :--- | :--- | :--- |
| `401` | `UNAUTHORIZED` | Unauthenticated request or inactive user (`requireAuth`) | `"Authentication required."` |
| `401` | `INVALID_CURRENT_PASSWORD` | `currentPassword` fails `bcrypt.compare` | `"Current password is incorrect."` |
| `422` | `VALIDATION_ERROR` | Missing or non-string `currentPassword`, `newPassword`, or `confirmPassword` (includes `fieldErrors`) | `"Current password, new password, and confirmation are required."` |
| `422` | `PASSWORD_MISMATCH` | `newPassword !== confirmPassword` | `"New password and confirmation do not match."` |
| `422` | `WEAK_PASSWORD` | `newPassword` `< 8` or `> 128` chars or `Weak` tier (`< 2` classes) | `"Password must be at least 8 characters and meet Fair strength (at least 2 character classes)."` |
| `422` | `PASSWORD_REUSE_NOT_ALLOWED` | `newPassword` matches existing `user.passwordHash` | `"New password cannot be the same as your current password."` |

### 4.2. Client Service & Types (`client/src/services/auth.service.ts`)
Currently `client/src/context/AuthContext.tsx` invokes `/api/auth/{me,login,register,logout}` inline and `client/src/services/auth.service.ts` does not exist. Feature 12 creates `client/src/services/auth.service.ts` cleanly without refactoring `AuthContext.tsx`:

```ts
export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ChangePasswordResponse {
  message: string;
  strengthTier: 'Fair' | 'Good' | 'Strong';
}

export class AuthApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Array<{ field: string; message: string }>;
  // mirrors StandardErrorEnvelope handling used in other services
}

export async function changePassword(
  payload: ChangePasswordPayload
): Promise<ChangePasswordResponse>
```
* Calls `fetch('/api/auth/password', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload) })`.
* Parses `{ error: { code, message, fieldErrors } }` on non-2xx responses and throws `AuthApiError(res.status, code, message, fieldErrors)`.

---

## 5. UI Specification & Component States (`UI-S3-03`, `Header.tsx`)

### 5.1. Theme & Design Tokens (`client/src/styles/theme.css`)
All Feature-12 UI elements use HabitLess Warm Natural Shell tokens:
* Surface & borders: `--color-surface` (`#ffffff`), `--papaya-whip` (`#feeac7`), `--powder-blush` (`#f7b1b0`).
* Primary action & focus: `--walnut` (`#724319`), `--color-focus-ring` (`rgba(114, 67, 25, 0.35)`).
* Text hierarchy: `--color-text-main` (`#2d1c0b`), `--color-text-muted` (`#6b5e51`).
* Errors & warnings: `--color-error` (`#b3261e`), `--color-error-bg` (`#fdf2f2`).
* 4-Tier Strength Meter Fill Tokens (`UI-SPEC-HL-03` Sec. 3 `UI-S3-03`):
  - `Weak` (`score = 1`): `#b3261e` (`1` of `4` segments filled)
  - `Fair` (`score = 2`): `#d97706` (`2` of `4` segments filled)
  - `Good` (`score = 3`): `#009688` (`3` of `4` segments filled)
  - `Strong` (`score = 4`): `#2e7d32` (`4` of `4` segments filled)

### 5.2. Shared User-Name Dropdown Menu (`client/src/components/Header.tsx`) & Route (`client/src/App.tsx`)
Feature 12 updates `Header.tsx` and `App.tsx` for both `PARTICIPANT` and `PROGRAM_MANAGER`:
1. **Desktop User Dropdown (`.desktop-user-actions`, `>= 992px`)**: Convert the `{user.fullName}` + role badge (`Participant` / `Manager`) area into an interactive dropdown trigger (`type="button"`, `aria-haspopup="menu"`, `aria-expanded={userMenuOpen}`, `aria-label="Account menu for {user.fullName}"`) showing `{user.fullName}`, role badge, and `▾`. Opening it displays a dropdown menu (`role="menu"`) containing:
   - **`Change Password`** (`role="menuitem"`): closes menu and navigates to `/account/security`.
   - **`Log Out`** (`role="menuitem"`): closes menu, logs out, and navigates to `/login`.
   Closes cleanly on Escape or clicking outside the dropdown container.
2. **Mobile Drawer (`<= 991px`, `.mobile-drawer`)**: Displays **`Change Password`** (navigating to `/account/security` and closing drawer) and **`Log Out`** for both roles.
3. **Protected Page Route (`client/src/App.tsx`)**: Registers `<Route path="/account/security" element={<ProtectedRoute allowedRoles={['PARTICIPANT', 'PROGRAM_MANAGER']}><AccountSecurityPage /></ProtectedRoute>} />`.

### 5.3. Account Security Page Controls (`client/src/pages/AccountSecurityPage.tsx`, `client/src/pages/LoginPage.tsx`)
* **Page Layout & Navigation**:
  - Styled identically to the Login / Register screen (`minHeight: 100vh` centered Warm Natural Shell card at `maxWidth: 480px`, `width: 100%`) with **no `<Header />` navbar** (`0` horizontal overflow at `360px`, `768px`, and `1280px`).
  - Header inside the card displays a Back link to the user's home workspace (`/calendar` for `PARTICIPANT`, `/manager` for `PROGRAM_MANAGER`), `"Change Password"` (`<h1>`), and authenticated user context (`{user.email} • {roleLabel}`).
* **Password Inputs & Visibility Toggles**:
  1. **Current Password** (`id="current-password"`, `autoComplete="current-password"`, required): wrapped with show/hide toggle button (`type="button"`, `aria-label={showCurrent ? 'Hide current password' : 'Show current password'}`).
  2. **New Password** (`id="new-password"`, `autoComplete="new-password"`, required): wrapped with show/hide toggle button (`type="button"`, `aria-label={showNew ? 'Hide new password' : 'Show new password'}`).
  3. **Confirm New Password** (`id="confirm-password"`, `autoComplete="new-password"`, required): wrapped with show/hide toggle button (`type="button"`, `aria-label={showConfirm ? 'Hide confirm new password' : 'Show confirm new password'}`).
* **Real-Time 4-Tier Password Strength Meter (`role="meter"`)**:
  - Rendered below `New Password` with accessible `role="meter"`, `aria-valuemin={1}`, `aria-valuemax={4}`, `aria-valuenow={strength.score}`, `aria-valuetext={strength.tier}`, `aria-label="Password strength"` once `newPassword.length > 0` (and an unfilled 4-segment visual guide when `New Password` is empty).
  - Visual 4-segment bar + text label displaying **`Weak`**, **`Fair`**, **`Good`**, or **`Strong`** using the exact hex fills above.
* **Live 5-Item Criteria Checklist**:
  - Renders a `<ul>` checklist tied to `evaluatePasswordStrength(newPassword).criteria` with live visual + screen-reader pass/fail state:
    1. `At least 8 characters (12+ recommended for Strong)` (`criteria.hasMinLength`)
    2. `Uppercase letter (A–Z)` (`criteria.hasUppercase`)
    3. `Lowercase letter (a–z)` (`criteria.hasLowercase`)
    4. `Number (0–9)` (`criteria.hasDigit`)
    5. `Special character (!@#$...)` (`criteria.hasSpecialSymbol`)
* **Live Confirmation Match Status**:
  - When `confirmPassword.length > 0`:
    - If `newPassword === confirmPassword`: renders positive status (`"Passwords match"`).
    - If `newPassword !== confirmPassword`: renders mismatch indicator (`"Passwords do not match"`).
* **Actions**:
  - **Cancel** (`type="button"`) and **Update Password** (`type="submit"`, Walnut `#724319` primary button).

### 5.4. Component & Interaction States Table

| Component State | Trigger / Condition | Expected Visual & Accessible Behavior |
| :--- | :--- | :--- |
| **Initial Load** | User opens `/account/security` | All 3 inputs empty and masked (`type="password"`); toggles say `"Show ..."`; criteria checklist all unmet; meter shows neutral guide; no error or status banners. |
| **Typing `New Password`** | Each `onChange` on `New Password` | `role="meter"` updates `aria-valuenow` (`1`–`4`), `aria-valuetext` (`Weak`–`Strong`), colored segment count, and tier label immediately; 5 criteria items toggle met/unmet live; confirmation match status updates if `Confirm New Password` is non-empty. |
| **Visibility Toggle** | User clicks eye/toggle button on any field | That specific field flips between `type="password"` and `type="text"`, updating its `aria-label` between `"Show ..."` and `"Hide ..."` without affecting the other two fields. |
| **Client Validation Guard** | Submit clicked with empty fields, `Weak` strength (`score < 2`), `length > 128`, or `newPassword !== confirmPassword` | Prevents unnecessary API request and displays accessible inline `role="alert"` message (e.g., `"New password and confirmation do not match."` or `"Password must be at least 8 characters and meet Fair strength (at least 2 character classes)."`). |
| **Submitting** | Valid form submitted to `PUT /api/auth/password` | Submit button disabled and labeled `"Updating..."`; inputs disabled/locked during inflight request; any previous error banner cleared. |
| **Server Error (`401` / `422`)** | API returns `INVALID_CURRENT_PASSWORD`, `PASSWORD_REUSE_NOT_ALLOWED`, `WEAK_PASSWORD`, `PASSWORD_MISMATCH`, or `VALIDATION_ERROR` | Displays inline `role="alert"` banner with server `error.message`; keeps user on `/account/security` to correct input without leaking secrets. |
| **Success & Forced Re-Login (`200 OK`)** | API returns `200 OK` and clears `token` cookie | Clears password inputs, invokes `logout()` to clear client auth session, and redirects (`navigate('/login', { replace: true })`) displaying `role="status"` banner above `AuthForm`: `"Password updated successfully. Please log in again with your new password."`. |

---

## 6. Software Test Specification

### 6.1. Existing Regression Preservation
The following existing automated test files must remain completely untouched and continue passing (`0` regressions):
* `server/tests/sprint-01/auth.api.test.ts` (`API-02`..`API-04`: register, login, logout, `/me`, RBAC, credential non-leakage)
* `client/tests/sprint-01/AuthForm.test.tsx` (`UI-01`, `UI-02`)
* `client/tests/sprint-01/DashboardPlaceholder.test.tsx`
* `client/tests/sprint-02/ParticipantDashboard.test.tsx` (`UI-S2-03`: verifies Participant header links and `Log Out`; adding `Account / Security` button in `Header.tsx` must not alter existing navigation link labels, `href` values, or `Log Out` button matching)
* `e2e/sprint-01/auth.spec.ts` (`E2E-01`..`E2E-03`)

### 6.2. Feature-12 New Automated Test Suites

| Test ID | Automated File Path | Required Assertions & Coverage |
| :--- | :--- | :--- |
| **`UT-S3-03`** | `server/tests/sprint-03/password-strength.test.ts` | Tests `evaluatePasswordStrength`: <br>- Empty / `< 8` chars (`"Ab1!"`, `"abc123"`) -> `Weak` (`score: 1`, `isAcceptable: false`)<br>- `>= 8` chars with 1 class (`"abcdefgh"`, `"12345678"`) -> `Weak` (`score: 1`, `isAcceptable: false`)<br>- `>= 8` chars with 2 classes (`"abcd1234"`, `"Abcdefgh"`) -> `Fair` (`score: 2`, `isAcceptable: true`)<br>- `>= 8` chars with 3 classes (`"Abcd1234"`, `"Abcd12345678"` 12 chars 3 classes) -> `Good` (`score: 3`, `isAcceptable: true`)<br>- `8–11` chars with all 4 classes (`"Ab1!efgh"`, `"Ab1!efghijk"`) -> `Good` (`score: 3`, `isAcceptable: true`)<br>- `>= 12` chars with all 4 classes (`"NewStrongPass!26"`) -> `Strong` (`score: 4`, `isAcceptable: true`)<br>- Exact individual boolean flags (`hasMinLength`, `hasRecommendedLength`, `hasUppercase`, `hasLowercase`, `hasDigit`, `hasSpecialSymbol`) including punctuation/space special characters and non-trimmed whitespace preservation. |
| **`API-S3-03`** | `server/tests/sprint-03/auth-password.api.test.ts` | Integration tests against Express + PostgreSQL (cleaning up synthetic users):<br>- Rejects unauthenticated `PUT /api/auth/password` (`401 UNAUTHORIZED`)<br>- Rejects missing/non-string fields (`422 VALIDATION_ERROR` with `fieldErrors`)<br>- Rejects incorrect `currentPassword` (`401 INVALID_CURRENT_PASSWORD`)<br>- Rejects `newPassword !== confirmPassword` (`422 PASSWORD_MISMATCH`)<br>- Rejects `Weak` password (`< 8` chars, `1` class, or `> 128` chars -> `422 WEAK_PASSWORD`)<br>- Rejects reusing current password (`422 PASSWORD_REUSE_NOT_ALLOWED`)<br>- Succeeds (`200 OK`, `{ message, strengthTier }`) for **both** `PARTICIPANT` and `PROGRAM_MANAGER` accounts<br>- Verifies `Set-Cookie` clears `token` so an agent session receives `401 UNAUTHORIZED` on subsequent `GET /api/auth/me` until logging back in<br>- Verifies neither response body nor serialized response strings expose `password`, `currentPassword`, `newPassword`, `confirmPassword`, or `passwordHash`<br>- Verifies `User.passwordHash` rotated in DB (`bcrypt.compare` passes for new password, fails for old)<br>- Verifies `POST /api/auth/login` fails (`401`) with old password and succeeds (`200`) with new password. |
| **`UI-S3-03`** | `client/tests/sprint-03/AccountSecurity.test.tsx` | React Testing Library component & `Header.tsx` tests:<br>- Renders user-name dropdown trigger in `Header.tsx` containing `Change Password` (`/account/security`) and `Log Out` for both `PARTICIPANT` and `PROGRAM_MANAGER` (desktop dropdown & mobile drawer)<br>- Verifies show/hide visibility toggles independently switch each field on `/account/security` between `password` and `text`<br>- Verifies `role="meter"` updates `aria-valuenow` (`1`–`4`) and `aria-valuetext` live across `Weak`, `Fair`, `Good`, and `Strong` while all 5 checklist items and `"Passwords match"` / `"Passwords do not match"` indicators update in real time<br>- Blocks weak/mismatched submit or renders inline `role="alert"` for mocked `401 INVALID_CURRENT_PASSWORD`, `422 PASSWORD_REUSE_NOT_ALLOWED`, and `422 WEAK_PASSWORD`<br>- On `200 OK`, invokes `logout()` and redirects to `/login` displaying `"Password updated successfully. Please log in again with your new password."`. |
| **`E2E-S3-02`** | `e2e/sprint-03/account-security.spec.ts` | Playwright end-to-end tests:<br>- Registers/logs in a test user (and verifies `PROGRAM_MANAGER` access via user-name dropdown)<br>- Opens user-name dropdown in `Header.tsx` and clicks `Change Password` -> lands on `/account/security`<br>- Tests visibility toggles and verifies live `role="meter"` transitions (`Weak` -> `Fair` -> `Good` -> `Strong`) + checklist updates<br>- Submits wrong current password -> sees inline alert; submits reuse -> sees inline alert; submits valid `Strong` password -> automatically cleared session & redirected to `/login` with status banner<br>- Verifies navigating to `/calendar` without re-logging in redirects back to `/login`, old password fails at `/login`, and new password logs in successfully (never mutating seeded accounts!)<br>- Checks `/account/security` & `Header.tsx` dropdown layout with zero horizontal overflow at `360×800` (Mobile), `768×1024` (Tablet), and `1280×800` (Desktop). |

### 6.3. Verification Gates
Before Feature 12 implementation is marked complete, all of the following must exit `0` with `0` failures or skipped/weakened assertions:
1. Server & Client TypeScript typechecks (`npx tsc --noEmit`).
2. Full server Vitest unit + API suite (`server/tests/**`).
3. Full client Vitest UI suite (`client/tests/**`).
4. Full Playwright E2E suite (`e2e/**`, including `e2e/sprint-03/account-security.spec.ts` across `360px`, `768px`, and `1280px` viewports).
