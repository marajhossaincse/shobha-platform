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
