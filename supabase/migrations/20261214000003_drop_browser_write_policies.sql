-- Remove browser write access. All writes now go through server routes that
-- use the service role key (which bypasses RLS), so the app does not need
-- these policies, and keeping them would let the browser skip the route checks.
--
-- Apply after 20261214000002_profiles_rls.sql.
-- After this, the browser can only:
--   - read pickup_requests (feed and realtime updates)
--   - read its own profiles row
-- and has no access to reports.

-- profiles: rows are created by the on_auth_user_created trigger on auth.users,
-- not by the browser.
drop policy if exists "Allow insert own profile" on public.profiles;
drop policy if exists "Self Insert" on public.profiles;

-- pickup_requests: create, accept, price change and delete all go through
-- /api routes.
drop policy if exists "Allow delete for own requests or admin" on public.pickup_requests;
drop policy if exists "Allow insert for authenticated users" on public.pickup_requests;
drop policy if exists "Requester can update own requests" on public.pickup_requests;

-- reports: created through /api/report; the app never reads reports from the
-- browser (and reading them would show a user who reported them).
drop policy if exists "Users can create reports" on public.reports;
drop policy if exists "Users can view their own reports" on public.reports;
