-- Public, non-sensitive profile fields of every user.
--
-- Apply this BEFORE deploying the app version that reads from public_profiles
-- (the home feed embeds requester/accepter through this view).
--
-- The view runs with its owner's rights (security_invoker is off, the default),
-- so it keeps working after RLS on profiles restricts direct reads to the
-- caller's own row (see 20261214000002_profiles_rls.sql). It deliberately
-- exposes only id, name and hostel. Never add email, phone, phone_encrypted,
-- gender, role or banned here.

create or replace view public.public_profiles as
  select id, name, hostel
  from public.profiles;

revoke all on public.public_profiles from anon, public;
grant select on public.public_profiles to authenticated;
