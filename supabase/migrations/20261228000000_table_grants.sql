-- Who may touch which table, written out instead of left to Supabase's default
-- grants. Projects that do not expose new tables automatically would
-- otherwise refuse the app's own queries.
--
--   service_role   everything: the server-side services write with it
--   authenticated  read only, and row-level security picks the rows
--   anon           nothing

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;

GRANT SELECT ON
    users, companies, company_members, onboarding_applications,
    documents, director_profiles, audit_logs
TO authenticated;

-- Every column except token and token_hash (see the signup_flow migration).
GRANT SELECT (
    id, email, role, company_id, invited_by, expires_at, accepted_at, created_at,
    kind, application_id, full_name, phone, accepted_by, revoked_at, last_sent_at, send_count
) ON invitations TO authenticated;

-- Added by hand on the hosted project and never in a migration. It let whoever
-- created a company keep reading it after leaving; companies_select replaces it.
DROP POLICY IF EXISTS "Company owner can view company" ON companies;
