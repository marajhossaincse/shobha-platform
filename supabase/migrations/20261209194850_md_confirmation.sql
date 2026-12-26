-- Secretary-first path: the MD confirms or declines the Secretary through the
-- emailed link. Both run in one transaction and raise fixed messages the
-- server maps to its own codes:
--   invitation_invalid, invitation_expired, email_mismatch,
--   already_in_application, invalid_state

-- The open md_confirmation invitation for a token, locked, with its application.
CREATE OR REPLACE FUNCTION private.lock_md_confirmation(p_token_hash TEXT)
RETURNS public.invitations
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
    v_invite public.invitations%ROWTYPE;
    v_state public.application_state;
BEGIN
    SELECT * INTO v_invite
    FROM public.invitations i
    WHERE i.token_hash = p_token_hash AND i.kind = 'md_confirmation'
    FOR UPDATE;
    IF NOT FOUND OR v_invite.accepted_at IS NOT NULL OR v_invite.revoked_at IS NOT NULL THEN
        RAISE EXCEPTION 'invitation_invalid';
    END IF;
    IF v_invite.expires_at <= NOW() THEN
        RAISE EXCEPTION 'invitation_expired';
    END IF;

    SELECT a.state INTO v_state
    FROM public.onboarding_applications a
    WHERE a.id = v_invite.application_id
    FOR UPDATE;
    IF v_state IS DISTINCT FROM 'awaiting_md_confirmation' THEN
        RAISE EXCEPTION 'invalid_state';
    END IF;
    RETURN v_invite;
END;
$$;

-- The MD, signed in with the address the link went to, confirms.
CREATE OR REPLACE FUNCTION public.confirm_md(
    p_token_hash TEXT,
    p_user_id UUID,
    p_email TEXT
)
RETURNS TABLE (company_id UUID, application_id UUID)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_invite public.invitations%ROWTYPE;
BEGIN
    v_invite := private.lock_md_confirmation(p_token_hash);
    IF lower(v_invite.email) <> lower(trim(p_email)) THEN
        RAISE EXCEPTION 'email_mismatch';
    END IF;

    -- One open application at a time, as starter or member.
    IF EXISTS (
        SELECT 1
        FROM public.company_members m
        JOIN public.onboarding_applications a ON a.company_id = m.company_id
        WHERE m.user_id = p_user_id
          AND m.status <> 'revoked'
          AND a.state IN ('draft', 'awaiting_md_confirmation', 'under_review', 'changes_requested')
    ) OR EXISTS (
        SELECT 1 FROM public.onboarding_applications a
        WHERE a.started_by = p_user_id
          AND a.state IN ('draft', 'awaiting_md_confirmation', 'under_review', 'changes_requested')
    ) THEN
        RAISE EXCEPTION 'already_in_application';
    END IF;

    UPDATE public.invitations
    SET accepted_at = NOW(), accepted_by = p_user_id
    WHERE id = v_invite.id;

    INSERT INTO public.company_members (company_id, user_id, role, status, invited_by)
    VALUES (v_invite.company_id, p_user_id, 'md', 'claimed', v_invite.invited_by);

    UPDATE public.onboarding_applications
    SET state = 'under_review', md_confirmed_at = NOW(), md_confirmed_by = p_user_id
    WHERE id = v_invite.application_id;

    RETURN QUERY SELECT v_invite.company_id, v_invite.application_id;
END;
$$;

-- Whoever holds the link may decline, with a reason, without an account: the
-- link proves access to the MD's mailbox, and declining only stops a request.
CREATE OR REPLACE FUNCTION public.decline_md(
    p_token_hash TEXT,
    p_user_id UUID,
    p_note TEXT
)
RETURNS TABLE (company_id UUID, application_id UUID)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_invite public.invitations%ROWTYPE;
BEGIN
    IF p_note IS NULL OR length(trim(p_note)) = 0 THEN
        RAISE EXCEPTION 'invalid_state';
    END IF;
    v_invite := private.lock_md_confirmation(p_token_hash);

    UPDATE public.invitations SET revoked_at = NOW() WHERE id = v_invite.id;

    UPDATE public.onboarding_applications
    SET state = 'rejected', reviewed_at = NOW(), reviewed_by = p_user_id, review_note = trim(p_note)
    WHERE id = v_invite.application_id;

    RETURN QUERY SELECT v_invite.company_id, v_invite.application_id;
END;
$$;

REVOKE ALL ON FUNCTION private.lock_md_confirmation(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.confirm_md(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.decline_md(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_md(TEXT, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.decline_md(TEXT, UUID, TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION private.lock_md_confirmation(TEXT) TO service_role;
