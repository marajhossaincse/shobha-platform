-- Security rules for the sign-up flow (migration signup_flow).
-- Run with: supabase test db
BEGIN;
SELECT plan(23);

-- ---------------------------------------------------------------------------
-- Fixtures (as the table owner, bypassing RLS)
-- ---------------------------------------------------------------------------
-- Fixed IDs so the checks below read clearly.
--   a1 = Secretary of company A      a2 = MD of company A
--   b1 = Secretary of company B      zz = signed in, no company
--   st = SHOBHA staff
INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-0000000000a1', 'sec-a@example.test'),
    ('00000000-0000-0000-0000-0000000000a2', 'md-a@example.test'),
    ('00000000-0000-0000-0000-0000000000b1', 'sec-b@example.test'),
    ('00000000-0000-0000-0000-0000000000ff', 'nobody@example.test'),
    ('00000000-0000-0000-0000-00000000005f', 'staff@example.test');

INSERT INTO public.users (id, email, full_name, role, is_staff) VALUES
    ('00000000-0000-0000-0000-0000000000a1', 'sec-a@example.test', 'Secretary A', 'secretary', false),
    ('00000000-0000-0000-0000-0000000000a2', 'md-a@example.test', 'MD A', 'md', false),
    ('00000000-0000-0000-0000-0000000000b1', 'sec-b@example.test', 'Secretary B', 'secretary', false),
    ('00000000-0000-0000-0000-0000000000ff', 'nobody@example.test', 'No Company', 'secretary', false),
    ('00000000-0000-0000-0000-00000000005f', 'staff@example.test', 'Staff', 'secretary', true);

INSERT INTO public.companies (id, name, registration_number, registered_address, company_type, incorporation_date, created_by) VALUES
    ('00000000-0000-0000-0000-00000000c0a0', 'Company A Ltd', 'C-TEST-A', 'Dhaka', 'private', '2020-01-01', '00000000-0000-0000-0000-0000000000a1'),
    ('00000000-0000-0000-0000-00000000c0b0', 'Company B Ltd', 'C-TEST-B', 'Dhaka', 'private', '2020-01-01', '00000000-0000-0000-0000-0000000000b1');

INSERT INTO public.company_members (company_id, user_id, role) VALUES
    ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a1', 'secretary'),
    ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a2', 'md'),
    ('00000000-0000-0000-0000-00000000c0b0', '00000000-0000-0000-0000-0000000000b1', 'secretary');

INSERT INTO public.onboarding_applications (id, company_id, started_by, started_by_role) VALUES
    ('00000000-0000-0000-0000-0000000a0a0a', '00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a1', 'secretary');

INSERT INTO public.invitations (email, role, company_id, invited_by, expires_at, kind, application_id, token_hash) VALUES
    ('md-a@example.test', 'md', '00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a1',
     NOW() + INTERVAL '7 days', 'md_confirmation', '00000000-0000-0000-0000-0000000a0a0a', repeat('ab', 32));

-- ---------------------------------------------------------------------------
-- Structure
-- ---------------------------------------------------------------------------
SELECT is(
    (SELECT public FROM storage.buckets WHERE id = 'documents'),
    false,
    'documents bucket is private'
);

SELECT ok(
    (SELECT count(*) = 1 FROM public.audit_logs
     WHERE table_name = 'company_members'
       AND company_id = '00000000-0000-0000-0000-00000000c0b0'),
    'audit trigger records the company of a new member'
);

SELECT throws_ok(
    $$INSERT INTO public.onboarding_applications (company_id, started_by, started_by_role)
      VALUES ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000a2', 'md')$$,
    '23505', NULL,
    'a company cannot have two open applications'
);

SELECT throws_ok(
    $$INSERT INTO public.company_members (company_id, user_id, role)
      VALUES ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-0000000000ff', 'secretary')$$,
    '23505', NULL,
    'a company cannot have two active Secretaries'
);

SELECT throws_ok(
    $$UPDATE public.onboarding_applications SET state = 'under_review', submitted_at = NOW()
      WHERE id = '00000000-0000-0000-0000-0000000a0a0a'$$,
    '23514', NULL,
    'an application cannot reach review without MD confirmation'
);

SELECT lives_ok(
    $$UPDATE public.onboarding_applications SET state = 'withdrawn', withdrawn_at = NOW()
      WHERE id = '00000000-0000-0000-0000-0000000a0a0a';
      UPDATE public.onboarding_applications SET state = 'draft', withdrawn_at = NULL
      WHERE id = '00000000-0000-0000-0000-0000000a0a0a'$$,
    'a draft can be withdrawn before it was ever submitted'
);

-- ---------------------------------------------------------------------------
-- Secretary of company A
-- ---------------------------------------------------------------------------
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}', true);

SELECT results_eq(
    'SELECT name FROM public.companies',
    $$VALUES ('Company A Ltd')$$,
    'Secretary sees only their own company'
);

SELECT results_eq(
    'SELECT full_name FROM public.users ORDER BY full_name',
    $$VALUES ('MD A'), ('Secretary A')$$,
    'Secretary sees themselves and co-members, not other companies or staff'
);

SELECT is(
    (SELECT count(*)::INT FROM public.onboarding_applications),
    1,
    'Secretary sees their company''s application'
);

SELECT is(
    (SELECT count(*)::INT FROM public.invitations),
    1,
    'Secretary sees their company''s invitations'
);

SELECT throws_ok(
    'SELECT token_hash FROM public.invitations',
    '42501', NULL,
    'token hashes cannot be read from the browser'
);

SELECT throws_ok(
    $$INSERT INTO public.companies (name, registration_number, registered_address, company_type, incorporation_date, created_by)
      VALUES ('Sneaky Ltd', 'C-SNEAKY', 'x', 'private', '2020-01-01', '00000000-0000-0000-0000-0000000000a1')$$,
    '42501', NULL,
    'browser cannot create companies directly'
);

-- Signed-in users have no write privilege at all (table_grants migration).
SELECT throws_ok(
    $$UPDATE public.users SET is_staff = true WHERE id = '00000000-0000-0000-0000-0000000000a1'$$,
    '42501', NULL, 'browser cannot update users'
);
SELECT throws_ok(
    $$UPDATE public.onboarding_applications SET state = 'withdrawn', withdrawn_at = NOW()$$,
    '42501', NULL, 'browser cannot update applications'
);
SELECT throws_ok(
    'DELETE FROM public.company_members',
    '42501', NULL, 'browser cannot delete memberships'
);

-- ---------------------------------------------------------------------------
-- Signed in, no company
-- ---------------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ff","role":"authenticated"}', true);

SELECT is((SELECT count(*)::INT FROM public.companies), 0, 'user with no company sees no companies');
SELECT is((SELECT count(*)::INT FROM public.documents), 0, 'user with no company sees no documents');
SELECT results_eq(
    'SELECT full_name FROM public.users',
    $$VALUES ('No Company')$$,
    'user with no company sees only themselves'
);

-- ---------------------------------------------------------------------------
-- Staff
-- ---------------------------------------------------------------------------
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000005f","role":"authenticated"}', true);

-- Counts are limited to this file's fixtures: other tests may have left rows.
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id IN ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-00000000c0b0')), 2, 'staff see every company');
SELECT is((SELECT count(*)::INT FROM public.onboarding_applications WHERE company_id IN ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-00000000c0b0')), 1, 'staff see every application');

-- ---------------------------------------------------------------------------
-- Anonymous visitor
-- ---------------------------------------------------------------------------
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);

SELECT throws_ok('SELECT count(*) FROM public.companies', '42501', NULL, 'anonymous visitors cannot read companies');

-- ---------------------------------------------------------------------------
-- The browser writes above changed nothing
-- ---------------------------------------------------------------------------
RESET ROLE;

SELECT is(
    (SELECT is_staff FROM public.users WHERE id = '00000000-0000-0000-0000-0000000000a1'),
    false,
    'a user cannot make themselves staff'
);

SELECT ok(
    (SELECT count(*) = 3 FROM public.company_members WHERE company_id IN ('00000000-0000-0000-0000-00000000c0a0', '00000000-0000-0000-0000-00000000c0b0'))
    AND (SELECT state = 'draft' FROM public.onboarding_applications WHERE id = '00000000-0000-0000-0000-0000000a0a0a'),
    'browser cannot change memberships or application state'
);

SELECT * FROM finish();
ROLLBACK;
