# SHOBHA platform architecture

Decisions are recorded here with the date they were made. Newer entries override older ones.

## Stack

- Next.js 16 (App Router) with Server Actions, React 19, Tailwind CSS 4.
- Supabase: Postgres, Auth, Storage. Free tier only until the founders raise investment (no paid plans or per-use APIs).
- English and Bangla through a `NEXT_LOCALE` cookie and typed dictionaries in `lib/i18n/dictionaries/`. UI text is never hard-coded.
- Tests: Vitest for unit tests (`npm test`), pgTAP for database rules (`npm run db:test`) and Playwright for end-to-end tests (`npm run test:e2e`) against a local Supabase.

## Local development

Needs Docker Desktop and the Supabase CLI (`brew install supabase/tap/supabase`).

```bash
supabase start        # local Postgres, Auth, Storage and a mail catcher
npm run db:reset      # rebuild the local database from migrations (deletes local data)
npm run db:test       # database security tests
npm run db:types      # regenerate lib/types/database.types.ts after a migration
```

Never push migrations to the hosted project without reviewing a `supabase db push --dry-run` first.

## Decisions

### 8 December 2026: sign-up runs on Supabase, behind a services layer

In October 2026 the plan was a standalone Fastify API on plain Postgres. That code was never built, so sign-up is finished on the existing Next.js + Supabase setup instead.

To keep the option of moving to Fastify later:

- Domain logic (state transitions, permission checks, audit logging) lives in `lib/server/`. Server Actions only parse input, call a service and map the result.
- External services sit behind adapters: `Mailer`, `SmsSender`, `DocumentStore`. Each has a dev implementation that costs nothing.
- Services receive their dependencies (database client, adapters, clock) as arguments so they can be unit-tested.

### 8 December 2026: sign-up scope

- Two starting paths: Secretary-first and MD-first. Other directors are invited after the company goes live (later phase).
- Roles are claims until proved. A claim is confirmed only after the other party (MD or Secretary) confirms it and SHOBHA staff approve the documents.
- Verification is by email code. Phone numbers are collected but stay unverified, and `SmsSender` only logs to the console in development (`SMS_PROVIDER=off`).
- The MD confirms a Secretary through an emailed link (Secretary-first) or on the dashboard (MD-first).
- SHOBHA staff review submissions in an internal `/admin` queue.

The onboarding state for a company is held in `onboarding_applications.state`:

```
draft -> awaiting_md_confirmation -> under_review -> approved (company goes live)
                                         |   ^
                                         v   |
                                   changes_requested
under_review -> rejected
(any state before approved) -> withdrawn
```

Resubmitting after `changes_requested` returns to `under_review`, because the MD has already confirmed the Secretary. A company has at most one open application. After `rejected` or `withdrawn` a new one can be started.

### 8 December 2026: database access model

- Schema changes are migrations in `supabase/migrations/`, created with `supabase migration new`. `supabase/schema.sql` was retired; its content is the `baseline` migration.
- `company_members` holds who has which role in which company (`claimed`, `confirmed`, `revoked`). `users.company_id` is deprecated and is removed when the old dashboards go.
- Signed-in users can only read, and only rows for companies they belong to. There are no insert, update or delete policies: every write goes through a server-side service that checks the caller first.
- Policies use `SECURITY DEFINER` helpers in a `private` schema (not exposed through the Data API) to avoid policies querying their own table.
- `invitations.token_hash` is hidden from signed-in users with column privileges.
- `audit_logs` has no foreign keys, so history outlives deleted records.
- Security rules are tested with pgTAP in `supabase/tests/` (`npm run db:test`).

### 27 December 2026: getting ready to deploy

- `MAIL_PROVIDER=smtp` sends app emails through any SMTP service: `SMTP_HOST`, `SMTP_PORT` (465 or 587), `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`. TLS is always required. SHOBHA has no domain yet, so the private demo uses a dedicated Gmail account; a provider with a verified domain replaces it before launch by changing settings only.
- Supabase Auth sends the sign-up codes itself and needs the same SMTP details in its own dashboard.
- Table access is granted explicitly (`table_grants` migration): the server has full access, signed-in users read only, visitors nothing.
- Every response has headers that stop framing and content sniffing.

### 27 December 2026: old sign-up removed, one place decides where people go

- Removed the first version of sign-up: `/auth/signup`, `/auth/accept-invite`, the actions behind them, and the old dashboard upload and invite forms. Those actions used the service role key without checking the caller. `/onboarding` is the only way to create an account.
- `lib/server/onboarding/home.ts` (`homePath`) decides where a signed-in person belongs: their dashboard only when the company is live, otherwise the onboarding page for where their application stands. `/dashboard` applies it. Sign-in and the proxy both send people there.
- `/md` and `/secretary` open only for a live company, and read it through `company_members`. `users.company_id` is no longer read or written by the app; the column can be dropped in a later migration. So can `invitations.token`, which only the old invitation page used.
- Signing out is POST only and answers with a 303. The proxy used to redirect signed-in people away from `/auth/signout`, so it never ran.
- `/` redirects to `/onboarding`.
- Support links show only when `NEXT_PUBLIC_SUPPORT_EMAIL` is set. The Terms and Privacy Policy are plain text at sign-up until those pages exist; they are needed before real users sign up.

### 11 December 2026: step 5 status, corrections and withdrawing

- Step 5 shows the person's latest application, open or closed, for either role: who is being waited for, a timeline, any note from the MD or SHOBHA, and the next action (resend, correct, fix the pack, start again, go to the dashboard).
- Closing an application (withdrawn, declined by the MD, rejected by SHOBHA) releases its draft company. A trigger, `private.on_application_closed`, sets `companies.released_at` and cancels any links still out. Registration numbers are unique only among companies not released (`companies_registration_number_active`), so a closed company can sign up again, and company search ignores released companies. Live companies are never released.
- Withdrawing: either applicant, any open state, with a second click to confirm. Nothing is deleted. The uploaded files of closed applications stay in storage for now; clean-up is with the Phase 10 storage job.
- While waiting for the MD, the Secretary can correct the MD's details (new permission `change_md`). The old link stops working and the corrected address gets a new one. This shares the resend pace (60 seconds) and limit (5 links per application).
- After SHOBHA asks for changes, the Secretary fixes the pack and submits again (`resubmit`). It goes straight back to review; the MD is not asked again.
- Pages that read the session or the clock call `await connection()` first, as `cacheComponents` requires.
- Step 3's form gets a new React key on each server render, because Next.js keeps a visited page's client state when you return to it. Without this, "Start again" showed the previous search and company details.
- Known gaps: no support contact exists yet (the sidebar's "Contact SHOBHA support" link goes nowhere), and the dashboard pages behind "Go to your dashboard" (`/md`, `/secretary`) are the old ones until Phase 9.

### 10 December 2026: MD confirmation (Secretary-first path)

- The MD's link opens `/onboarding/md/confirm`. As with invitations, the token moves from the URL fragment to an httpOnly cookie (`shobha_md_confirm`, one day) and leaves the address bar. Both link pages also react if only the fragment changes.
- With the link alone, the page shows the company and who asked, but no documents. To see the documents (5-minute signed URLs) and confirm, the MD signs in or signs up with the address the link went to, on an MD account. Sign-up prefills that address; after the email code, step 3 sends the MD back to the request while the link is still usable.
- `public.confirm_md` (service role only), in one transaction: uses up the link, adds the MD as a claimed member, and moves the application to `under_review` with `md_confirmed_at` and `md_confirmed_by`. An MD joins one open application at a time.
- `public.decline_md` (service role only): whoever holds the link may decline, with a reason and without an account, because the link proves access to the MD's mailbox and declining only stops a request. The application becomes `rejected` with the reason as `review_note`; `reviewed_by` is the MD only if they were signed in with the invited address.
- The Secretary is emailed either way: "confirmed, SHOBHA checks next" or "declined", with the MD's reason.
- The Secretary can resend the MD's link (same limits as invitations). Each resend makes a new token, so the earlier link stops working. The button comes with the step 5 page in Phase 7.
- Known gap: if the Secretary typed the MD's email wrongly, there is no way to correct it yet. Phase 7 adds correcting the MD's details while waiting, and withdrawing.

### 10 December 2026: MD-first path (MD step 4 and the invitation)

- The MD names the Secretary (name, email, mobile; not the MD's own). This creates a `secretary_invite` invitation storing only the token's hash and emails the link `/onboarding/invite#token=...`.
- Sending again, or inviting someone else, makes a new token: the earlier link stops working. Resends need 60 seconds between them and stop after 5 sends.
- The invitation page reads the token from the fragment in the browser, hands it to the server (kept in the httpOnly `shobha_invite` cookie for a day) and removes it from the address bar. Sign-up then prefills the invited email, and after the email code the Secretary returns to the invitation to accept.
- Only the invited address, on a Secretary account, can accept. `public.accept_secretary_invitation` (service role only) does it in one transaction: marks the invitation used, adds the Secretary as a claimed member, and copies the MD's details onto the application with `md_confirmed_at` set, because the MD chose this person. A person joins one open application at a time.
- The Secretary then uploads the pack. The MD's details are shown read-only; the Secretary only confirms they match the Form XII. Submitting goes straight to `under_review`, with no MD confirmation email.
- Development email: `MAIL_PROVIDER` defaults to `mailpit` outside production, so invitation and confirmation emails arrive in the same local inbox as the sign-up codes (http://127.0.0.1:54324). The Mailpit mailer refuses non-local addresses, and production must set `MAIL_PROVIDER` explicitly.
- Email links use `NEXT_PUBLIC_APP_URL`; it must match the address the app is served on.

### 10 December 2026: Secretary's authorisation pack (step 4)

- Six items, seven files: the NID takes a front and a back (`nid_front`, `nid_back`). The list lives in `lib/onboarding/pack.ts`, shared by browser and server.
- Uploads: the server picks the storage path and returns a one-time signed upload token; the browser uploads straight to the private bucket; the server then reads the file that arrived, checks its size and its real type from the first bytes, stores its SHA-256, and records it. A file that fails the check is deleted. The browser's file name is shown to people but never used in a path.
- One current file per document type: uploading again replaces the row and deletes the old file.
- The Secretary cannot name themselves as MD (same email or mobile is refused). The MD's email is required: it is where the confirmation link goes.
- Submitting needs every file, the MD's details and the declaration. It moves the application to `awaiting_md_confirmation` only if no one changed it meanwhile, and creates an `md_confirmation` invitation storing only the token's hash.
- The MD's link is `/onboarding/md/confirm#token=...`. The token is in the URL fragment, so it never reaches server logs or Referer headers; the page (Phase 6) reads it in the browser and posts it to the server.
- Emails are sent in English and Bangla together, from the dictionaries. In development they go to the local Mailpit inbox (see the MD-first entry).
- Known gap: a file uploaded but never confirmed (for example, the tab closed mid-upload) stays in the bucket. A clean-up job for unrecorded files is planned for Phase 10.

### 10 December 2026: add company (step 3)

- The company search answers only yes or no, for an exact RJSC number (normalised) or an exact name (case-insensitive). It never lists partial matches, so nobody can browse which companies are signing up. A found company stops the flow: the person is told to ask its Secretary or MD for an invitation.
- `public.start_onboarding` creates the company (`draft`), the starter's membership (`claimed`) and the application (`draft`) in one transaction. Only the service role can execute it.
- A person has one open application at a time (unique index on `started_by`). Coming back to step 3 edits that company instead of adding another, until the application is submitted.
- Listed companies are shown as "later" and refused by the server for now.

### 10 December 2026: account and email code (steps 1-2)

- Step 1 calls `supabase.auth.signUp` with the visitor's cookie-bound client and writes our `users` row (status `pending`). Supabase emails a 6-digit code (`supabase/templates/confirmation.html`, English and Bangla). Step 2 verifies it with `verifyOtp` (type `email`), which signs the person in and sets the row to `active`.
- Between the two steps an httpOnly cookie (`shobha_pending_signup`) holds the email and role only. The password is never stored.
- Supabase returns `otp_expired` for both wrong and expired codes, so the form says "wrong or expired".
- Next.js logs Server Action arguments in development by default. That would print passwords and personal details, so `logging.serverFunctions` is off in `next.config.ts`.
- The proxy keeps signed-out visitors out of steps 3-5, skips steps 1-2 once signed in, and keeps people on their own role's pages. The services still check every action.

**The hosted Supabase project needs the same Auth settings before this goes live** (local values are in `supabase/config.jsonc`): email confirmations on, OTP expiry 600 seconds, minimum password length 10 with letters and digits, 45 seconds between emails, and the confirmation template above. The Site URL must be the production app URL.

Tests: `npm run test:int` runs services against the local stack and reads only `.env.development.local`. `npm run test:e2e` drives the pages in Chromium. Both refuse or fail without the local stack.

### 9 December 2026: server layer

```
lib/validations/          shared by browser and server (no secrets, no server imports)
  onboarding.ts           Zod schemas per step; errors are ValidationCode keys of dict.validation
  password.ts, phone.ts   password rules; Bangladesh mobile numbers stored as +8801XXXXXXXXX
lib/server/               server only (`import 'server-only'` where it touches secrets)
  result.ts               ServiceResult; error codes are keys of dict.errors; runService
  caller.ts               the signed-in user, checked with Supabase Auth
  supabase/admin.ts       service-role client: only for services, after an authorise() check
  onboarding/state.ts     application state machine (pure)
  onboarding/permissions.ts  who may do what, in which state (pure)
  audit.ts, tokens.ts, deps.ts
  adapters/               mailer, sms, document-store
```

- Services never return raw database or provider messages, and log only error type and message (rows may hold personal data).
- Settings: `MAIL_PROVIDER` (`console` in development, `off` for tests; refused in production until an SMTP provider is chosen), `SMS_PROVIDER` (`off`, the only option for now) and `NEXT_PUBLIC_APP_URL` (base for links in emails, required in production).
- The state machine and the database CHECK constraints are tested against each other in `tests/onboarding-state.test.ts`.

### 8 December 2026: security baseline

- The service role key is used only on the server, and only inside services that check the caller's session and membership first. Client-supplied IDs (company, user) are never trusted.
- Statutory documents and NID scans live in a private bucket. They are read through signed URLs that expire after a few minutes and are never made public.
- Invitation and confirmation tokens are stored as SHA-256 hashes, not in plain text, and expire after 7 days.
- Passwords are never stored in the browser (`sessionStorage`, `localStorage`).
- Next.js 16 renamed `middleware.ts` to `proxy.ts`, which runs on Node. Proxy only makes optimistic redirects. Real authorisation happens in services and row-level security.

## Open items

- Supabase region and data residency for NID data of Bangladeshi nationals: needs a deliberate choice and qualified legal advice before real users sign up.
- Production email delivery: Supabase's built-in sender is for testing only. A free-tier SMTP provider is to be chosen closer to launch.
