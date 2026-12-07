-- DESTRUCTIVE: clears every non-extension table in public and restarts its
-- identity sequences. Database schema, Supabase Auth, and Storage are not reset.
--
-- Before running this script in Supabase SQL Editor:
--   1. Keep admin@ecotrack.com in Authentication > Users and confirm its email.
--      Do not delete Auth users yet; public tables may still reference them.
--   2. Run this script to clear public data and recreate the admin's public rows.
--   3. Empty uploaded files from each bucket in Storage.
--   4. Delete non-admin Auth users in the dashboard.
--
-- If Auth deletion still fails after these steps, investigate remaining
-- references outside public or Storage ownership before retrying.
-- Deleting storage.objects rows with SQL does not safely remove the underlying
-- files.
--
-- This script requires admin@ecotrack.com to exist and be confirmed. It does
-- not delete or create Auth users or modify passwords. Run only against the
-- intended project after taking a backup.

BEGIN;

DO $reset$
DECLARE
  v_admin_id UUID;
  v_email_confirmed_at TIMESTAMPTZ;
  v_public_tables TEXT;
  v_user_code TEXT;
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE EXCEPTION 'public.profiles is missing; run supabase/schema.sql first.';
  END IF;

  IF to_regclass('public.system_users') IS NULL THEN
    RAISE EXCEPTION 'public.system_users is missing; run supabase/users.sql first.';
  END IF;

  SELECT id, email_confirmed_at
  INTO v_admin_id, v_email_confirmed_at
  FROM auth.users
  WHERE lower(email) = 'admin@ecotrack.com';

  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION
      'admin@ecotrack.com was not found. Create it in Authentication > Users, then rerun.';
  END IF;

  IF v_email_confirmed_at IS NULL THEN
    RAISE EXCEPTION
      'admin@ecotrack.com is not confirmed. Confirm it in Authentication > Users, then rerun.';
  END IF;

  SELECT string_agg(
    format('%I.%I', namespace.nspname, relation.relname),
    ', '
    ORDER BY relation.relname
  )
  INTO v_public_tables
  FROM pg_class AS relation
  JOIN pg_namespace AS namespace
    ON namespace.oid = relation.relnamespace
  WHERE namespace.nspname = 'public'
    AND (
      relation.relkind = 'p'
      OR (relation.relkind = 'r' AND NOT relation.relispartition)
    )
    AND NOT EXISTS (
      SELECT 1
      FROM pg_depend AS dependency
      WHERE dependency.classid = 'pg_class'::regclass
        AND dependency.objid = relation.oid
        AND dependency.refclassid = 'pg_extension'::regclass
        AND dependency.deptype = 'e'
    );

  IF v_public_tables IS NULL THEN
    RAISE EXCEPTION 'No eligible public tables were found; nothing was reset.';
  END IF;

  EXECUTE format(
    'TRUNCATE TABLE %s RESTART IDENTITY',
    v_public_tables
  );

  v_user_code := format(
    'USR-%s-%s',
    EXTRACT(YEAR FROM NOW())::INTEGER,
    upper(replace(v_admin_id::TEXT, '-', ''))
  );

  INSERT INTO public.system_users (
    id,
    user_code,
    first_name,
    middle_name,
    last_name,
    email,
    phone,
    role,
    username,
    status,
    email_verified_at,
    archived_at
  )
  VALUES (
    v_admin_id,
    v_user_code,
    'EcoTrack',
    NULL,
    'Admin',
    'admin@ecotrack.com',
    '',
    'admin',
    'admin',
    'active',
    v_email_confirmed_at,
    NULL
  );

  INSERT INTO public.profiles (
    id,
    username,
    full_name,
    role,
    email,
    phone,
    avatar_url
  )
  VALUES (
    v_admin_id,
    'admin',
    'EcoTrack Admin',
    'administrator',
    'admin@ecotrack.com',
    '',
    NULL
  );

  RAISE NOTICE
    'Public application tables were reset; admin@ecotrack.com was retained. Delete non-admin Auth users in the dashboard now.';
END;
$reset$;

COMMIT;
