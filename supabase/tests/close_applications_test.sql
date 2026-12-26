-- Closing an application releases its company (migration close_applications).
BEGIN;
SELECT plan(7);

INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-0000000000a7', 'close-a7@example.test'),
    ('00000000-0000-0000-0000-0000000000a8', 'close-a8@example.test');
INSERT INTO public.users (id, email, full_name, role) VALUES
    ('00000000-0000-0000-0000-0000000000a7', 'close-a7@example.test', 'Close A7', 'secretary'),
    ('00000000-0000-0000-0000-0000000000a8', 'close-a8@example.test', 'Close A8', 'md');

SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000a7', 'secretary',
    'Close Test Ltd', 'C-CLOSE-1/2020', '2020-01-01', 'private', 'Dhaka');
INSERT INTO public.invitations (kind, role, company_id, application_id, invited_by, email, token_hash, expires_at)
SELECT 'md_confirmation', 'md', a.company_id, a.id, a.started_by, 'md@example.test', repeat('f', 64), NOW() + INTERVAL '7 days'
FROM public.onboarding_applications a WHERE a.started_by = '00000000-0000-0000-0000-0000000000a7';

SELECT throws_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000a8', 'md',
        'Close Test Again Ltd', 'C-CLOSE-1/2020', '2020-01-01', 'private', 'Dhaka')$$,
    '23505', NULL, 'an open application holds the registration number');

UPDATE public.onboarding_applications SET state = 'withdrawn', withdrawn_at = NOW()
WHERE started_by = '00000000-0000-0000-0000-0000000000a7';

SELECT ok((SELECT released_at IS NOT NULL FROM public.companies WHERE registration_number = 'C-CLOSE-1/2020'),
    'withdrawing releases the draft company');
SELECT ok((SELECT revoked_at IS NOT NULL FROM public.invitations WHERE token_hash = repeat('f', 64)),
    'links still out stop working');
SELECT lives_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000a8', 'md',
        'Close Test Again Ltd', 'C-CLOSE-1/2020', '2020-01-01', 'private', 'Dhaka')$$,
    'the company can sign up again');
SELECT lives_ok(
    $$SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000a7', 'secretary',
        'Close Test Other Ltd', 'C-CLOSE-2/2020', '2020-01-01', 'private', 'Dhaka')$$,
    'the person who withdrew can start a new application');

-- A live company is never released, even if an application were closed.
UPDATE public.companies SET status = 'live' WHERE registration_number = 'C-CLOSE-2/2020';
UPDATE public.onboarding_applications SET state = 'withdrawn', withdrawn_at = NOW()
WHERE company_id = (SELECT id FROM public.companies WHERE registration_number = 'C-CLOSE-2/2020');
SELECT ok((SELECT released_at IS NULL FROM public.companies WHERE registration_number = 'C-CLOSE-2/2020'),
    'a live company keeps its registration number');
SELECT ok(NOT has_function_privilege('authenticated', 'private.on_application_closed()', 'EXECUTE'),
    'signed-in users cannot call the trigger function');

SELECT * FROM finish();
ROLLBACK;
