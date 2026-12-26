-- accept_secretary_invitation (migration accept_secretary_invitation). Run with: supabase test db
BEGIN;
SELECT plan(14);

-- An MD (d1) who started a company and invited s1. s2 is someone else.
INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-0000000000d1', 'md-d1@example.test'),
    ('00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test'),
    ('00000000-0000-0000-0000-0000000000e2', 'sec-e2@example.test');
INSERT INTO public.users (id, email, full_name, role, phone) VALUES
    ('00000000-0000-0000-0000-0000000000d1', 'md-d1@example.test', 'MD D1', 'md', '+8801711111111'),
    ('00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test', 'Sec E1', 'secretary', NULL),
    ('00000000-0000-0000-0000-0000000000e2', 'sec-e2@example.test', 'Sec E2', 'secretary', NULL);

SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000d1', 'md',
    'Invite Test Ltd', 'C-INVITE-1/2020', '2020-01-01', 'private', 'Dhaka');

INSERT INTO public.invitations (kind, role, company_id, application_id, invited_by, email, token_hash, expires_at)
SELECT 'secretary_invite', 'secretary', a.company_id, a.id, '00000000-0000-0000-0000-0000000000d1',
       'Sec-E1@Example.test', repeat('a', 64), NOW() + INTERVAL '7 days'
FROM public.onboarding_applications a WHERE a.started_by = '00000000-0000-0000-0000-0000000000d1';

-- Who may call it ----------------------------------------------------------
SELECT ok(NOT has_function_privilege('anon', 'public.accept_secretary_invitation(text, uuid, text)', 'EXECUTE'),
    'anonymous visitors cannot call it');
SELECT ok(NOT has_function_privilege('authenticated', 'public.accept_secretary_invitation(text, uuid, text)', 'EXECUTE'),
    'signed-in users cannot call it directly');
SELECT ok(has_function_privilege('service_role', 'public.accept_secretary_invitation(text, uuid, text)', 'EXECUTE'),
    'the server can call it');

-- Refusals -----------------------------------------------------------------
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('b', 64), '00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test')$$,
    'P0001', 'invitation_invalid', 'an unknown token is refused');
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('a', 64), '00000000-0000-0000-0000-0000000000e2', 'sec-e2@example.test')$$,
    'P0001', 'email_mismatch', 'only the invited address can accept');

UPDATE public.invitations SET expires_at = NOW() - INTERVAL '1 minute' WHERE token_hash = repeat('a', 64);
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('a', 64), '00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test')$$,
    'P0001', 'invitation_expired', 'an expired invitation is refused');
UPDATE public.invitations SET expires_at = NOW() + INTERVAL '7 days' WHERE token_hash = repeat('a', 64);

-- Accepting ----------------------------------------------------------------
SELECT lives_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('a', 64), '00000000-0000-0000-0000-0000000000e1', ' SEC-E1@example.test ')$$,
    'the invited person accepts (email compared without case or spaces)');
SELECT results_eq(
    $$SELECT m.role::TEXT, m.status::TEXT, m.invited_by FROM public.company_members m
      WHERE m.user_id = '00000000-0000-0000-0000-0000000000e1'$$,
    $$VALUES ('secretary', 'claimed', '00000000-0000-0000-0000-0000000000d1'::UUID)$$,
    'the Secretary joins the company as a claimed member');
SELECT results_eq(
    $$SELECT a.md_full_name, a.md_email, a.md_phone, a.md_confirmed_by, a.md_confirmed_at IS NOT NULL, a.state::TEXT
      FROM public.onboarding_applications a WHERE a.started_by = '00000000-0000-0000-0000-0000000000d1'$$,
    $$VALUES ('MD D1', 'md-d1@example.test', '+8801711111111', '00000000-0000-0000-0000-0000000000d1'::UUID, true, 'draft')$$,
    'the application records that the MD chose this Secretary, and stays a draft');
SELECT results_eq(
    $$SELECT accepted_by, accepted_at IS NOT NULL FROM public.invitations WHERE token_hash = repeat('a', 64)$$,
    $$VALUES ('00000000-0000-0000-0000-0000000000e1'::UUID, true)$$,
    'the invitation is marked accepted');
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('a', 64), '00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test')$$,
    'P0001', 'invitation_invalid', 'an invitation works only once');

-- Someone already in an open application cannot accept another invitation.
INSERT INTO public.invitations (kind, role, company_id, application_id, invited_by, email, token_hash, expires_at)
SELECT 'secretary_invite', 'secretary', a.company_id, a.id, '00000000-0000-0000-0000-0000000000d1',
       'sec-e1@example.test', repeat('c', 64), NOW() + INTERVAL '7 days'
FROM public.onboarding_applications a WHERE a.started_by = '00000000-0000-0000-0000-0000000000d1';
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('c', 64), '00000000-0000-0000-0000-0000000000e1', 'sec-e1@example.test')$$,
    'P0001', 'already_in_application', 'a person joins one open application at a time');

-- A withdrawn application no longer takes a Secretary.
UPDATE public.invitations SET email = 'sec-e2@example.test' WHERE token_hash = repeat('c', 64);
UPDATE public.onboarding_applications SET state = 'withdrawn', withdrawn_at = NOW()
WHERE started_by = '00000000-0000-0000-0000-0000000000d1';
SELECT throws_ok(
    $$SELECT * FROM public.accept_secretary_invitation(repeat('c', 64), '00000000-0000-0000-0000-0000000000e2', 'sec-e2@example.test')$$,
    'P0001', 'invitation_invalid', 'withdrawing cancels the invitation, so a closed application cannot be joined');
SELECT is((SELECT count(*)::INT FROM public.company_members WHERE user_id = '00000000-0000-0000-0000-0000000000e2'), 0,
    'a refused call adds no member');

SELECT * FROM finish();
ROLLBACK;
