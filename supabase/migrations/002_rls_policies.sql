-- ============================================================
-- Nyumba.ke – Row Level Security Policies
-- ============================================================

-- Enable RLS on all tables
alter table profiles          enable row level security;
alter table agents            enable row level security;
alter table properties        enable row level security;
alter table property_images   enable row level security;
alter table enquiries         enable row level security;
alter table saved_properties  enable row level security;
alter table property_views    enable row level security;
alter table mpesa_transactions enable row level security;
alter table sms_alerts        enable row level security;
alter table search_history    enable row level security;
alter table agent_reviews     enable row level security;
alter table counties          enable row level security;

-- ─── Helper function ─────────────────────────────────────────
create or replace function auth.is_agent() returns boolean language sql stable as $$
  select coalesce((select is_agent from profiles where id = auth.uid()), false);
$$;

-- ─── Counties (public read) ──────────────────────────────────
create policy "counties_public_read" on counties
  for select using (true);

-- ─── Profiles ────────────────────────────────────────────────
create policy "profiles_public_read" on profiles
  for select using (true);

create policy "profiles_owner_update" on profiles
  for update using (auth.uid() = id);

create policy "profiles_owner_insert" on profiles
  for insert with check (auth.uid() = id);

-- ─── Agents ──────────────────────────────────────────────────
create policy "agents_public_read" on agents
  for select using (true);

create policy "agents_owner_all" on agents
  for all using (auth.uid() = profile_id);

-- ─── Properties ──────────────────────────────────────────────
create policy "properties_public_read" on properties
  for select using (status = 'active');

-- Owners can see all their listings regardless of status
create policy "properties_owner_read_all" on properties
  for select using (auth.uid() = owner_id);

create policy "properties_owner_insert" on properties
  for insert with check (auth.uid() = owner_id);

create policy "properties_owner_update" on properties
  for update using (auth.uid() = owner_id);

create policy "properties_owner_delete" on properties
  for delete using (auth.uid() = owner_id);

-- ─── Property Images ─────────────────────────────────────────
create policy "property_images_public_read" on property_images
  for select using (true);

create policy "property_images_owner_all" on property_images
  for all using (
    auth.uid() = (select owner_id from properties where id = property_id)
  );

-- ─── Inquiries ───────────────────────────────────────────────
create policy "enquiries_owner_read" on enquiries
  for select using (
    auth.uid() = sender_id or
    auth.uid() = (select owner_id from properties where id = property_id) or
    auth.uid() = (select profile_id from agents where id = agent_id)
  );

create policy "enquiries_authenticated_insert" on enquiries
  for insert with check (true);  -- allow anonymous enquiries

-- ─── Saved Properties ────────────────────────────────────────
create policy "saved_properties_owner_all" on saved_properties
  for all using (auth.uid() = user_id);

-- ─── Property Views ──────────────────────────────────────────
create policy "property_views_insert" on property_views
  for insert with check (true);

create policy "property_views_owner_read" on property_views
  for select using (
    auth.uid() = (select owner_id from properties where id = property_id)
  );

-- ─── M-Pesa Transactions ─────────────────────────────────────
create policy "mpesa_owner_read" on mpesa_transactions
  for select using (auth.uid() = user_id);

create policy "mpesa_service_role_all" on mpesa_transactions
  for all using (auth.role() = 'service_role');

-- ─── SMS Alerts ──────────────────────────────────────────────
create policy "sms_owner_read" on sms_alerts
  for select using (auth.uid() = user_id);

create policy "sms_service_role_all" on sms_alerts
  for all using (auth.role() = 'service_role');

-- ─── Search History ──────────────────────────────────────────
create policy "search_history_owner_all" on search_history
  for all using (auth.uid() = user_id);

-- ─── Agent Reviews ───────────────────────────────────────────
create policy "agent_reviews_public_read" on agent_reviews
  for select using (true);

create policy "agent_reviews_auth_insert" on agent_reviews
  for insert with check (auth.uid() = reviewer_id);

create policy "agent_reviews_owner_delete" on agent_reviews
  for delete using (auth.uid() = reviewer_id);
