-- ============================================================
-- Nyumba.ke – Extended agent registration fields
-- ============================================================

ALTER TABLE agents
  ADD COLUMN IF NOT EXISTS earb_verified        boolean     DEFAULT false,
  ADD COLUMN IF NOT EXISTS earb_expiry_date      date,
  ADD COLUMN IF NOT EXISTS earb_certificate_url  text,
  ADD COLUMN IF NOT EXISTS sub_county            varchar(100),
  ADD COLUMN IF NOT EXISTS is_diaspora_agent     boolean     DEFAULT false,
  ADD COLUMN IF NOT EXISTS subscription_plan     varchar(20) DEFAULT 'starter'
    CHECK (subscription_plan IN ('starter', 'growth', 'agency'));

-- EARB certificate documents (private — service-role access only for admin review)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'earb-certificates',
  'earb-certificates',
  false,
  10485760,   -- 10 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Authenticated agents can upload their own certificate
CREATE POLICY "earb_certs_auth_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'earb-certificates' AND
    auth.role() = 'authenticated'
  );

-- Agents can read only their own folder
CREATE POLICY "earb_certs_owner_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'earb-certificates' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
