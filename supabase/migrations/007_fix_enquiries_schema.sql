-- ============================================================
-- Nyumba.ke – Fix enquiries table to match API route
-- Renames: sender_id → user_id, phone_number → contact_phone
-- Drops NOT NULL on full_name (name comes from profiles join)
-- Fixes RLS policy referencing stale column names
-- ============================================================

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'enquiries' AND column_name = 'sender_id'
  ) THEN
    ALTER TABLE enquiries RENAME COLUMN sender_id TO user_id;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'enquiries' AND column_name = 'phone_number'
  ) THEN
    ALTER TABLE enquiries RENAME COLUMN phone_number TO contact_phone;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'enquiries' AND column_name = 'full_name'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE enquiries ALTER COLUMN full_name DROP NOT NULL;
  END IF;
END $$;

-- Drop stale policy referencing old sender_id and profile_id columns
DROP POLICY IF EXISTS "enquiries_owner_read" ON enquiries;

-- Recreate with correct column names (agents now uses user_id, not profile_id)
CREATE POLICY "enquiries_owner_read" ON enquiries
  FOR SELECT USING (
    auth.uid() = user_id OR
    auth.uid() = (SELECT owner_id FROM properties WHERE id = property_id) OR
    auth.uid() = (SELECT user_id  FROM agents     WHERE id = agent_id)
  );
