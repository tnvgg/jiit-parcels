-- Row level security for profiles: a signed-in user can read only their own row.
-- Other users' public fields (id, name, hostel) are available through the
-- public_profiles view (20261214000001_public_profiles_view.sql).
--
-- Order: apply 20261214000001 first, deploy the app, then apply this file.
--
-- IMPORTANT: Postgres ORs permissive policies together. If profiles already has
-- a broader SELECT policy (for example Supabase's template policy
-- "Public profiles are viewable by everyone."), this policy changes nothing
-- until that one is dropped. List the existing policies first:
--
--   select policyname, cmd, roles, qual
--   from pg_policies
--   where schemaname = 'public' and tablename = 'profiles';
--
-- and drop any SELECT policy that allows reading other users' rows:
--
--   drop policy "<policy name>" on public.profiles;
--
-- Server routes use the service role key, which bypasses RLS, so they are not
-- affected. Note that with RLS enabled and no INSERT/UPDATE policies, the
-- browser cannot insert or update profiles; all current writes go through
-- server routes.

alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;

create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);
