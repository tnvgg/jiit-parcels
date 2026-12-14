-- pickup_requests.notification_email is no longer written or read by the app
-- (acceptance emails go to the requester's profile email). Every logged-in
-- user can read pickup_requests, and realtime sends whole rows to the feed, so
-- clear the stored values.
--
-- Apply BEFORE deploying the app version that stops sending this field: if the
-- column is NOT NULL, new requests would fail to insert until this runs.

alter table public.pickup_requests
  alter column notification_email drop not null;

update public.pickup_requests
  set notification_email = null
  where notification_email is not null;
