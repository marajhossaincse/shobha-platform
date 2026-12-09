-- MD-first path: the Secretary accepts the MD's invitation.
--
-- One transaction: checks the invitation, marks it accepted, adds the
-- Secretary to the company and records that the MD chose them (the MD named
-- this person and they proved they own the email address). Errors are raised
-- with a fixed message the server maps to its own codes:
--   invitation_invalid, invitation_expired, email_mismatch,
--   already_in_application, invalid_state

CREATE OR REPLACE FUNCTION public.accept_secretary_invitation(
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
    v_app public.onboarding_applications%ROWTYPE;
    v_md public.users%ROWTYPE;
BEGIN
    SELECT * INTO v_invite
    FROM public.invitations i
    WHERE i.token_hash = p_token_hash AND i.kind = 'secretary_invite'
    FOR UPDATE;

    IF NOT FOUND OR v_invite.accepted_at IS NOT NULL OR v_invite.revoked_at IS NOT NULL THEN
        RAISE EXCEPTION 'invitation_invalid';
    END IF;
    IF v_invite.expires_at <= NOW() THEN
        RAISE EXCEPTION 'invitation_expired';
    END IF;
    IF lower(v_invite.email) <> lower(trim(p_email)) THEN
        RAISE EXCEPTION 'email_mismatch';
    END IF;

    SELECT * INTO v_app
    FROM public.onboarding_applications a
    WHERE a.id = v_invite.application_id
    FOR UPDATE;
    IF NOT FOUND OR v_app.state <> 'draft' THEN
        RAISE EXCEPTION 'invalid_state';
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

    SELECT * INTO v_md FROM public.users u WHERE u.id = v_invite.invited_by;

    UPDATE public.invitations
    SET accepted_at = NOW(), accepted_by = p_user_id
    WHERE id = v_invite.id;

    INSERT INTO public.company_members (company_id, user_id, role, status, invited_by)
    VALUES (v_invite.company_id, p_user_id, 'secretary', 'claimed', v_invite.invited_by);

    UPDATE public.onboarding_applications
    SET md_full_name = v_md.full_name,
        md_email = v_md.email,
        md_phone = v_md.phone,
        md_confirmed_at = NOW(),
        md_confirmed_by = v_md.id
    WHERE id = v_app.id;

    RETURN QUERY SELECT v_invite.company_id, v_app.id;
END;
$$;

REVOKE ALL ON FUNCTION public.accept_secretary_invitation(TEXT, UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.accept_secretary_invitation(TEXT, UUID, TEXT) TO service_role;
