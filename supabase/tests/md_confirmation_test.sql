-- confirm_md and decline_md (migration md_confirmation). Run with: supabase test db
BEGIN;
SELECT plan(15);

-- A Secretary (f1) who submitted two packs; the MD (f2); someone else (f3).
INSERT INTO auth.users (id, email) VALUES
    ('00000000-0000-0000-0000-0000000000f1', 'sec-f1@example.test'),
    ('00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test'),
    ('00000000-0000-0000-0000-0000000000f3', 'other-f3@example.test'),
    ('00000000-0000-0000-0000-0000000000f4', 'sec-f4@example.test');
INSERT INTO public.users (id, email, full_name, role) VALUES
    ('00000000-0000-0000-0000-0000000000f1', 'sec-f1@example.test', 'Sec F1', 'secretary'),
    ('00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test', 'MD F2', 'md'),
    ('00000000-0000-0000-0000-0000000000f3', 'other-f3@example.test', 'Other F3', 'md'),
    ('00000000-0000-0000-0000-0000000000f4', 'sec-f4@example.test', 'Sec F4', 'secretary');

SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000f1', 'secretary',
    'Confirm Test Ltd', 'C-CONFIRM-1/2020', '2020-01-01', 'private', 'Dhaka');
SELECT * FROM public.start_onboarding('00000000-0000-0000-0000-0000000000f4', 'secretary',
    'Decline Test Ltd', 'C-CONFIRM-2/2020', '2020-01-01', 'private', 'Dhaka');
UPDATE public.onboarding_applications
SET state = 'awaiting_md_confirmation', submitted_at = NOW()
WHERE started_by IN ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f4');

INSERT INTO public.invitations (kind, role, company_id, application_id, invited_by, email, token_hash, expires_at)
SELECT 'md_confirmation', 'md', a.company_id, a.id, a.started_by, 'MD-F2@example.test',
       CASE WHEN a.started_by = '00000000-0000-0000-0000-0000000000f1' THEN repeat('d', 64) ELSE repeat('e', 64) END,
       NOW() + INTERVAL '7 days'
FROM public.onboarding_applications a
WHERE a.started_by IN ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f4');

-- Who may call them ---------------------------------------------------------
SELECT ok(NOT has_function_privilege('authenticated', 'public.confirm_md(text, uuid, text)', 'EXECUTE'),
    'signed-in users cannot call confirm_md directly');
SELECT ok(NOT has_function_privilege('anon', 'public.decline_md(text, uuid, text)', 'EXECUTE'),
    'anonymous visitors cannot call decline_md directly');
SELECT ok(NOT has_function_privilege('authenticated', 'private.lock_md_confirmation(text)', 'EXECUTE'),
    'signed-in users cannot call the shared lock helper');
SELECT ok(has_function_privilege('service_role', 'public.confirm_md(text, uuid, text)', 'EXECUTE'),
    'the server can call confirm_md');

-- Confirming ---------------------------------------------------------------
SELECT throws_ok(
    $$SELECT * FROM public.confirm_md(repeat('d', 64), '00000000-0000-0000-0000-0000000000f3', 'other-f3@example.test')$$,
    'P0001', 'email_mismatch', 'only the address the link went to can confirm');
SELECT throws_ok(
    $$SELECT * FROM public.confirm_md(repeat('0', 64), '00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test')$$,
    'P0001', 'invitation_invalid', 'an unknown token is refused');
UPDATE public.invitations SET expires_at = NOW() - INTERVAL '1 second' WHERE token_hash = repeat('d', 64);
SELECT throws_ok(
    $$SELECT * FROM public.confirm_md(repeat('d', 64), '00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test')$$,
    'P0001', 'invitation_expired', 'an expired link is refused');
UPDATE public.invitations SET expires_at = NOW() + INTERVAL '7 days' WHERE token_hash = repeat('d', 64);

SELECT lives_ok(
    $$SELECT * FROM public.confirm_md(repeat('d', 64), '00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test')$$,
    'the MD confirms');
SELECT results_eq(
    $$SELECT a.state::TEXT, a.md_confirmed_by, m.role::TEXT, m.status::TEXT, i.accepted_by
      FROM public.onboarding_applications a
      JOIN public.company_members m ON m.company_id = a.company_id AND m.user_id = '00000000-0000-0000-0000-0000000000f2'
      JOIN public.invitations i ON i.application_id = a.id AND i.kind = 'md_confirmation'
      WHERE a.started_by = '00000000-0000-0000-0000-0000000000f1'$$,
    $$VALUES ('under_review', '00000000-0000-0000-0000-0000000000f2'::UUID, 'md', 'claimed',
              '00000000-0000-0000-0000-0000000000f2'::UUID)$$,
    'the application goes to SHOBHA review and the MD joins the company');
SELECT throws_ok(
    $$SELECT * FROM public.confirm_md(repeat('d', 64), '00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test')$$,
    'P0001', 'invitation_invalid', 'a link works only once');

-- The same MD cannot confirm a second company while the first is open.
SELECT throws_ok(
    $$SELECT * FROM public.confirm_md(repeat('e', 64), '00000000-0000-0000-0000-0000000000f2', 'md-f2@example.test')$$,
    'P0001', 'already_in_application', 'an MD joins one open application at a time');

-- Declining ----------------------------------------------------------------
SELECT throws_ok(
    $$SELECT * FROM public.decline_md(repeat('e', 64), NULL, '   ')$$,
    'P0001', 'invalid_state', 'a decline needs a reason');
SELECT lives_ok(
    $$SELECT * FROM public.decline_md(repeat('e', 64), NULL, ' Not our Secretary ')$$,
    'the link holder declines without an account');
SELECT results_eq(
    $$SELECT a.state::TEXT, a.review_note, a.reviewed_by, a.reviewed_at IS NOT NULL, i.revoked_at IS NOT NULL
      FROM public.onboarding_applications a
      JOIN public.invitations i ON i.application_id = a.id AND i.kind = 'md_confirmation'
      WHERE a.started_by = '00000000-0000-0000-0000-0000000000f4'$$,
    $$VALUES ('rejected', 'Not our Secretary', NULL::UUID, true, true)$$,
    'the application stops with the reason, and the link is used up');
SELECT throws_ok(
    $$SELECT * FROM public.decline_md(repeat('e', 64), NULL, 'again')$$,
    'P0001', 'invitation_invalid', 'a declined request cannot be answered again');

SELECT * FROM finish();
ROLLBACK;
