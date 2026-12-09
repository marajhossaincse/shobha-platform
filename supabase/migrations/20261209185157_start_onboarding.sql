-- Step 3: create a company, the starter's membership and a draft application
-- in one transaction, so a failure part-way leaves nothing behind.
--
-- Called only by the server (service role) after it has checked the caller;
-- signed-in users and anonymous visitors cannot execute it.

-- One open application per starter at a time. Also makes two quick
-- submissions from the same person safe: the second one fails cleanly.
CREATE UNIQUE INDEX onboarding_applications_one_open_per_starter
    ON onboarding_applications (started_by)
    WHERE state NOT IN ('approved', 'rejected', 'withdrawn');

CREATE OR REPLACE FUNCTION public.start_onboarding(
    p_user_id UUID,
    p_role public.user_role,
    p_name TEXT,
    p_registration_number TEXT,
    p_incorporation_date DATE,
    p_company_type TEXT,
    p_registered_address TEXT
)
RETURNS TABLE (company_id UUID, application_id UUID)
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_company_id UUID;
    v_application_id UUID;
BEGIN
    IF p_role NOT IN ('md', 'secretary') THEN
        RAISE EXCEPTION 'start_onboarding: role must be md or secretary'
            USING ERRCODE = '22023';
    END IF;

    INSERT INTO public.companies (
        name, registration_number, incorporation_date, company_type,
        registered_address, status, created_by
    ) VALUES (
        p_name, p_registration_number, p_incorporation_date, p_company_type,
        p_registered_address, 'draft', p_user_id
    )
    RETURNING id INTO v_company_id;

    INSERT INTO public.company_members (company_id, user_id, role, status)
    VALUES (v_company_id, p_user_id, p_role, 'claimed');

    INSERT INTO public.onboarding_applications (company_id, started_by, started_by_role)
    VALUES (v_company_id, p_user_id, p_role)
    RETURNING id INTO v_application_id;

    RETURN QUERY SELECT v_company_id, v_application_id;
END;
$$;

REVOKE ALL ON FUNCTION public.start_onboarding(UUID, public.user_role, TEXT, TEXT, DATE, TEXT, TEXT)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_onboarding(UUID, public.user_role, TEXT, TEXT, DATE, TEXT, TEXT)
    TO service_role;
