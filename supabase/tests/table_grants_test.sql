BEGIN;
SELECT plan(8);

SELECT is_empty(
    $$ SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
       AND NOT (has_table_privilege('service_role', c.oid, 'SELECT') AND has_table_privilege('service_role', c.oid, 'INSERT')
            AND has_table_privilege('service_role', c.oid, 'UPDATE') AND has_table_privilege('service_role', c.oid, 'DELETE')) $$,
    'the server can read and write every table');
SELECT is_empty(
    $$ SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
       AND (has_any_column_privilege('anon', c.oid, 'SELECT') OR has_table_privilege('anon', c.oid, 'INSERT, UPDATE, DELETE, TRUNCATE')) $$,
    'visitors have no table access');
SELECT is_empty(
    $$ SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
       AND has_table_privilege('authenticated', c.oid, 'INSERT, UPDATE, DELETE, TRUNCATE') $$,
    'signed-in users cannot write to any table');
SELECT is_empty(
    $$ SELECT c.relname FROM pg_class c WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r' AND NOT c.relrowsecurity $$,
    'every table has row-level security on');
SELECT ok(has_table_privilege('authenticated', 'public.company_members', 'SELECT'), 'signed-in users can read memberships');
SELECT ok(has_column_privilege('authenticated', 'public.invitations', 'email', 'SELECT'), 'signed-in users can read invitations');
SELECT ok(NOT has_column_privilege('authenticated', 'public.invitations', 'token_hash', 'SELECT'), 'but not token hashes');
SELECT ok(NOT has_column_privilege('authenticated', 'public.invitations', 'token', 'SELECT'), 'or old plain tokens');

SELECT * FROM finish();
ROLLBACK;
