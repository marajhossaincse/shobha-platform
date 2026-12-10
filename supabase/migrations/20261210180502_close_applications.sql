-- Closing an application (withdrawn, or rejected by the MD or SHOBHA).
--
-- A closed application's draft company is "released": it keeps its history
-- for the people involved, but no longer holds the registration number, so
-- the company can sign up again. Any links still out stop working. A trigger
-- does this so every way of closing behaves the same.

ALTER TABLE public.companies ADD COLUMN released_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE public.companies DROP CONSTRAINT companies_registration_number_key;
CREATE UNIQUE INDEX companies_registration_number_active
    ON public.companies (registration_number)
    WHERE released_at IS NULL;

CREATE OR REPLACE FUNCTION private.on_application_closed()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    UPDATE public.companies
    SET released_at = NOW()
    WHERE id = NEW.company_id AND status = 'draft' AND released_at IS NULL;

    UPDATE public.invitations
    SET revoked_at = NOW()
    WHERE application_id = NEW.id AND accepted_at IS NULL AND revoked_at IS NULL;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.on_application_closed() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER application_closed
    AFTER UPDATE OF state ON public.onboarding_applications
    FOR EACH ROW
    WHEN (NEW.state IN ('withdrawn', 'rejected') AND OLD.state IS DISTINCT FROM NEW.state)
    EXECUTE FUNCTION private.on_application_closed();
