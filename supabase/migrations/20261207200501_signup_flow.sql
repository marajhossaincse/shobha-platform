-- Sign-up flow for the Secretary-first and MD-first paths.
--
-- Access model:
--   * Signed-in users (role `authenticated`) can only READ, and only rows for
--     companies they belong to. There are no insert, update or delete policies.
--   * Every write goes through server-side services (lib/server/) that check the
--     caller's session and membership first, then write with the service role.
--   * SHOBHA staff (users.is_staff) can read everything for the review queue.
--   * The `documents` storage bucket is private and has no client policies:
--     files go up and come down only through signed URLs made on the server.

-- ============================================================================
-- HELPER SCHEMA (not exposed through the Data API)
-- ============================================================================
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- ============================================================================
-- TYPES
-- ============================================================================
CREATE TYPE membership_status AS ENUM ('claimed', 'confirmed', 'revoked');

-- draft                     -> the starter is still filling in steps
-- awaiting_md_confirmation  -> pack submitted; the MD must confirm the Secretary
-- under_review              -> MD confirmed; SHOBHA staff are checking the papers
-- changes_requested         -> staff asked for fixes; resubmitting returns to under_review
-- approved                  -> company is live (terminal)
-- rejected | withdrawn      -> closed (terminal); a new application can be started
CREATE TYPE application_state AS ENUM (
    'draft',
    'awaiting_md_confirmation',
    'under_review',
    'changes_requested',
    'approved',
    'rejected',
    'withdrawn'
);

CREATE TYPE invitation_kind AS ENUM ('secretary_invite', 'md_confirmation');

-- New document types for the authorisation pack. The old values stay for the
-- existing rows; they are not used by the new flow.
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'board_resolution';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'certificate_of_incorporation';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'moa_aoa';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'nid_front';
ALTER TYPE document_type ADD VALUE IF NOT EXISTS 'nid_back';

-- ============================================================================
-- USERS: profile fields for sign-up
-- ============================================================================
ALTER TABLE users
    ADD COLUMN phone TEXT,
    ADD COLUMN phone_verified_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN is_staff BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN preferred_locale TEXT NOT NULL DEFAULT 'en'
        CHECK (preferred_locale IN ('en', 'bn'));

COMMENT ON COLUMN users.role IS
    'Role chosen at sign-up. Company roles live in company_members.';
COMMENT ON COLUMN users.company_id IS
    'Deprecated: replaced by company_members. Removed when the old dashboards are retired.';
COMMENT ON COLUMN users.phone IS
    'Bangladesh mobile number in E.164 form (+8801XXXXXXXXX). Unverified until SMS exists.';

-- ============================================================================
-- COMPANY MEMBERS: who holds which role in which company
-- ============================================================================
CREATE TABLE company_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role user_role NOT NULL,
    status membership_status NOT NULL DEFAULT 'claimed',
    invited_by UUID REFERENCES users(id),
    confirmed_at TIMESTAMP WITH TIME ZONE,
    revoked_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    CHECK ((status = 'confirmed') = (confirmed_at IS NOT NULL) OR status = 'revoked'),
    CHECK ((status = 'revoked') = (revoked_at IS NOT NULL))
);

-- A person holds at most one active role per company.
CREATE UNIQUE INDEX company_members_one_active_per_user
    ON company_members (company_id, user_id) WHERE status <> 'revoked';
-- A company has at most one active MD and one active Secretary.
CREATE UNIQUE INDEX company_members_one_active_md_or_secretary
    ON company_members (company_id, role)
    WHERE status <> 'revoked' AND role IN ('md', 'secretary');
CREATE INDEX idx_company_members_user_id ON company_members (user_id);

-- ============================================================================
-- ONBOARDING APPLICATIONS: one per attempt to bring a company onto SHOBHA
-- ============================================================================
CREATE TABLE onboarding_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    started_by UUID NOT NULL REFERENCES users(id),
    started_by_role user_role NOT NULL CHECK (started_by_role IN ('md', 'secretary')),
    state application_state NOT NULL DEFAULT 'draft',
    -- MD details entered by the Secretary (Secretary-first path), as in Form XII.
    md_full_name TEXT,
    md_email TEXT,
    md_phone TEXT,
    md_named_in_form_xii BOOLEAN NOT NULL DEFAULT false,
    submitted_at TIMESTAMP WITH TIME ZONE,
    md_confirmed_at TIMESTAMP WITH TIME ZONE,
    md_confirmed_by UUID REFERENCES users(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES users(id),
    review_note TEXT,
    withdrawn_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    -- A draft can be withdrawn before it was ever submitted.
    CHECK (state IN ('draft', 'withdrawn') OR submitted_at IS NOT NULL),
    CHECK (state NOT IN ('under_review', 'approved') OR md_confirmed_at IS NOT NULL),
    CHECK (state NOT IN ('changes_requested', 'approved', 'rejected') OR reviewed_at IS NOT NULL),
    CHECK ((state = 'withdrawn') = (withdrawn_at IS NOT NULL))
);

-- Only one open application per company.
CREATE UNIQUE INDEX onboarding_applications_one_open_per_company
    ON onboarding_applications (company_id)
    WHERE state NOT IN ('approved', 'rejected', 'withdrawn');
CREATE INDEX idx_onboarding_applications_state ON onboarding_applications (state);
CREATE INDEX idx_onboarding_applications_started_by ON onboarding_applications (started_by);

-- ============================================================================
-- INVITATIONS: Secretary invites and MD confirmation links
-- ============================================================================
ALTER TABLE invitations
    ADD COLUMN kind invitation_kind NOT NULL DEFAULT 'secretary_invite',
    ADD COLUMN application_id UUID REFERENCES onboarding_applications(id) ON DELETE CASCADE,
    ADD COLUMN full_name TEXT,
    ADD COLUMN phone TEXT,
    ADD COLUMN token_hash TEXT,
    ADD COLUMN accepted_by UUID REFERENCES users(id),
    ADD COLUMN revoked_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN last_sent_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    ADD COLUMN send_count INTEGER NOT NULL DEFAULT 1 CHECK (send_count >= 1),
    ADD CONSTRAINT invitations_token_hash_format
        CHECK (token_hash IS NULL OR token_hash ~ '^[0-9a-f]{64}$');

-- New invitations store only a SHA-256 hash of the token. The plain `token`
-- column is kept for the old accept-invite page until it is retired.
ALTER TABLE invitations ALTER COLUMN token DROP NOT NULL;
ALTER TABLE invitations ADD CONSTRAINT invitations_has_token
    CHECK (token IS NOT NULL OR token_hash IS NOT NULL);

CREATE UNIQUE INDEX invitations_token_hash_key ON invitations (token_hash)
    WHERE token_hash IS NOT NULL;
-- At most one open invitation of each kind per application.
CREATE UNIQUE INDEX invitations_one_open_per_application
    ON invitations (application_id, kind)
    WHERE accepted_at IS NULL AND revoked_at IS NULL AND application_id IS NOT NULL;
CREATE INDEX idx_invitations_company_id ON invitations (company_id);

-- ============================================================================
-- DOCUMENTS: tie uploads to an application, one current file per type
-- ============================================================================
ALTER TABLE documents
    ADD COLUMN application_id UUID REFERENCES onboarding_applications(id) ON DELETE CASCADE,
    ADD COLUMN sha256 TEXT CHECK (sha256 IS NULL OR sha256 ~ '^[0-9a-f]{64}$');

CREATE INDEX idx_documents_application_id ON documents (application_id);
-- One current file per document type in an application. Replacing a file
-- deletes the old row first.
CREATE UNIQUE INDEX documents_one_per_type_per_application
    ON documents (application_id, document_type) WHERE application_id IS NOT NULL;

-- ============================================================================
-- INDEXES on user foreign keys of the sign-up tables (Supabase advisor 0001)
-- ============================================================================
CREATE INDEX idx_company_members_invited_by ON company_members (invited_by);
CREATE INDEX idx_onboarding_applications_md_confirmed_by ON onboarding_applications (md_confirmed_by);
CREATE INDEX idx_onboarding_applications_reviewed_by ON onboarding_applications (reviewed_by);
CREATE INDEX idx_invitations_invited_by ON invitations (invited_by);
CREATE INDEX idx_invitations_accepted_by ON invitations (accepted_by);
CREATE INDEX idx_documents_uploaded_by ON documents (uploaded_by);

-- ============================================================================
-- AUDIT LOGS: keep history after the records it describes are deleted
-- ============================================================================
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_company_id_fkey;
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_user_id_fkey;
ALTER TABLE audit_logs ADD COLUMN actor_is_service BOOLEAN NOT NULL DEFAULT false;
COMMENT ON COLUMN audit_logs.user_id IS
    'Who made the change. NULL for trigger rows written by server services; those services write their own audit row naming the user.';

-- ============================================================================
-- RLS HELPERS
-- SECURITY DEFINER so policies can look up membership without recursing into
-- the policies on company_members and users. search_path is pinned to stop
-- objects in other schemas from being picked up.
-- ============================================================================
CREATE OR REPLACE FUNCTION private.is_staff()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT COALESCE(
        (SELECT u.is_staff FROM public.users u WHERE u.id = (SELECT auth.uid())),
        false
    );
$$;

CREATE OR REPLACE FUNCTION private.is_member(target_company UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.company_members m
        WHERE m.company_id = target_company
          AND m.user_id = (SELECT auth.uid())
          AND m.status <> 'revoked'
    );
$$;

CREATE OR REPLACE FUNCTION private.has_role(target_company UUID, wanted public.user_role)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.company_members m
        WHERE m.company_id = target_company
          AND m.user_id = (SELECT auth.uid())
          AND m.role = wanted
          AND m.status <> 'revoked'
    );
$$;

CREATE OR REPLACE FUNCTION private.shares_company(other_user UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.company_members mine
        JOIN public.company_members theirs ON theirs.company_id = mine.company_id
        WHERE mine.user_id = (SELECT auth.uid())
          AND mine.status <> 'revoked'
          AND theirs.user_id = other_user
          AND theirs.status <> 'revoked'
    );
$$;

REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA private TO authenticated, service_role;

-- ============================================================================
-- POLICIES: replace the baseline ones (they queried users from inside users'
-- own policy and allowed direct writes from the browser)
-- ============================================================================
DROP POLICY IF EXISTS "Users can view their own company" ON companies;
DROP POLICY IF EXISTS "MD can update their company" ON companies;
DROP POLICY IF EXISTS md_can_create_company ON companies;
DROP POLICY IF EXISTS "Users can view company members" ON users;
DROP POLICY IF EXISTS users_can_insert_own_profile ON users;
DROP POLICY IF EXISTS "Users can view directors in their company" ON director_profiles;
DROP POLICY IF EXISTS "Secretary can manage directors" ON director_profiles;
DROP POLICY IF EXISTS "Users can view company documents" ON documents;
DROP POLICY IF EXISTS "Secretary can upload documents" ON documents;
DROP POLICY IF EXISTS "Secretary can view audit logs" ON audit_logs;

ALTER TABLE company_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE onboarding_applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY companies_select ON companies FOR SELECT TO authenticated
    USING ((SELECT private.is_member(id)) OR (SELECT private.is_staff()));

CREATE POLICY users_select ON users FOR SELECT TO authenticated
    USING (
        id = (SELECT auth.uid())
        OR (SELECT private.shares_company(id))
        OR (SELECT private.is_staff())
    );

CREATE POLICY company_members_select ON company_members FOR SELECT TO authenticated
    USING ((SELECT private.is_member(company_id)) OR (SELECT private.is_staff()));

CREATE POLICY onboarding_applications_select ON onboarding_applications FOR SELECT TO authenticated
    USING ((SELECT private.is_member(company_id)) OR (SELECT private.is_staff()));

CREATE POLICY invitations_select ON invitations FOR SELECT TO authenticated
    USING ((SELECT private.is_member(company_id)) OR (SELECT private.is_staff()));

CREATE POLICY documents_select ON documents FOR SELECT TO authenticated
    USING ((SELECT private.is_member(company_id)) OR (SELECT private.is_staff()));

CREATE POLICY director_profiles_select ON director_profiles FOR SELECT TO authenticated
    USING ((SELECT private.is_member(company_id)) OR (SELECT private.is_staff()));

CREATE POLICY audit_logs_select ON audit_logs FOR SELECT TO authenticated
    USING (
        (SELECT private.has_role(company_id, 'secretary'))
        OR (SELECT private.is_staff())
    );

-- Token hashes are only for the server. Hide the column from signed-in users
-- even though they can read their own company's invitations.
REVOKE SELECT ON invitations FROM anon, authenticated;
GRANT SELECT (
    id, email, role, company_id, invited_by, expires_at, accepted_at, created_at,
    kind, application_id, full_name, phone, accepted_by, revoked_at, last_sent_at, send_count
) ON invitations TO authenticated;

-- ============================================================================
-- TRIGGERS
-- ============================================================================
-- Pin search_path on the baseline timestamp function (Supabase advisor 0011).
ALTER FUNCTION public.update_updated_at_column() SET search_path = '';

CREATE TRIGGER update_company_members_updated_at BEFORE UPDATE ON company_members
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_onboarding_applications_updated_at BEFORE UPDATE ON onboarding_applications
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Recreate the audit function with a pinned search_path (the baseline one was
-- SECURITY DEFINER without it) and record the company when the row has one.
CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
    row_data JSONB := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
BEGIN
    INSERT INTO public.audit_logs (
        user_id, actor_is_service, company_id, action, table_name, record_id, old_values, new_values
    ) VALUES (
        auth.uid(),
        COALESCE(auth.role() = 'service_role', false),
        CASE
            WHEN TG_TABLE_NAME = 'companies' THEN (row_data ->> 'id')::UUID
            ELSE (row_data ->> 'company_id')::UUID
        END,
        TG_OP,
        TG_TABLE_NAME,
        (row_data ->> 'id')::UUID,
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END
    );
    RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER audit_company_members AFTER INSERT OR UPDATE OR DELETE ON company_members
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE TRIGGER audit_onboarding_applications AFTER INSERT OR UPDATE OR DELETE ON onboarding_applications
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

CREATE TRIGGER audit_documents AFTER INSERT OR UPDATE OR DELETE ON documents
    FOR EACH ROW EXECUTE FUNCTION log_audit_event();

-- ============================================================================
-- STORAGE: private bucket for statutory documents and NID scans
-- No storage.objects policies on purpose: the browser gets signed URLs only.
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'documents',
    'documents',
    false,
    10485760, -- 10 MB
    ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE SET
    public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
