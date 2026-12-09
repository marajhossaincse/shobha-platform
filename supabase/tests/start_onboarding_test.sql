-- start_onboarding (migration start_onboarding). Run with: supabase test db
BEGIN;
SELECT plan(9);

INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-0000000000c1', 'starter-1@example.test'),
    ('00000000-0000-0000-0000-0000000000c2', 'starter-2@example.test');
INSERT INTO public.users (id, email, full_name, role) VALUES
    ('00000000-0000-0000-0000-0000000000c1', 'starter-1@example.test', 'Starter One', 'secretary'),
    ('00000000-0000-0000-0000-0000000000c2', 'starter-2@example.test', 'Starter Two', 'md');

-- Who may call it ----------------------------------------------------------
SELECT ok(
    NOT has_function_privilege('anon', 'public.start_onboarding(uuid, public.user_role, text, text, date, text, text)', 'EXECUTE'),
    'anonymous visitors cannot call start_onboarding'
);
SELECT ok(
    NOT has_function_privilege('authenticated', 'public.start_onboarding(uuid, public.user_role, text, text, date, text, text)', 'EXECUTE'),
    'signed-in users cannot call start_onboarding directly'
);
SELECT ok(
    has_function_privilege('service_role', 'public.start_onboarding(uuid, public.user_role, text, text, date, text, text)', 'EXECUTE'),
    'the server (service role) can call start_onboarding'
);

-- What it does -------------------------------------------------------------
SELECT lives_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000c1', 'secretary',
        'Test Company Ltd', 'C-TEST-1/2020', '2020-01-01', 'private', 'Dhaka')$$,
    'creates a company for a Secretary'
);
SELECT results_eq(
    $$SELECT c.status::TEXT, m.role::TEXT, m.status::TEXT, a.state::TEXT, a.started_by_role::TEXT
      FROM public.companies c
      JOIN public.company_members m ON m.company_id = c.id
      JOIN public.onboarding_applications a ON a.company_id = c.id
      WHERE c.registration_number = 'C-TEST-1/2020'$$,
    $$VALUES ('draft', 'secretary', 'claimed', 'draft', 'secretary')$$,
    'company is a draft, the starter a claimed member, the application a draft'
);

SELECT throws_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000c2', 'md',
        'Other Name Ltd', 'C-TEST-1/2020', '2020-01-01', 'private', 'Dhaka')$$,
    '23505', NULL,
    'a registration number can only be added once'
);
SELECT throws_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000c1', 'secretary',
        'Second Company Ltd', 'C-TEST-2/2020', '2020-01-01', 'private', 'Dhaka')$$,
    '23505', NULL,
    'a person can have only one open application at a time'
);
SELECT is(
    (SELECT count(*)::INT FROM public.companies WHERE registration_number = 'C-TEST-2/2020'),
    0,
    'a failed call leaves no company behind'
);
SELECT throws_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000c2', 'director',
        'Third Ltd', 'C-TEST-3/2020', '2020-01-01', 'private', 'Dhaka')$$,
    '22023', NULL,
    'only an MD or a Secretary can start onboarding'
);

SELECT * FROM finish();
ROLLBACK;
