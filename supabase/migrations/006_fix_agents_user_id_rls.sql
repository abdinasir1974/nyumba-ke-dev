-- ============================================================
-- Nyumba.ke – Fix agents table: rename profile_id → user_id,
--             update FK reference, and fix RLS policies.
-- ============================================================

-- Safe rename: only executes if the old column still exists
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agents' AND column_name = 'profile_id'
  ) THEN
    ALTER TABLE agents RENAME COLUMN profile_id TO user_id;
  END IF;
END $$;

-- If the FK still points at profiles, re-target it at users
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name
    WHERE tc.table_name = 'agents'
      AND tc.constraint_type = 'FOREIGN KEY'
      AND kcu.column_name = 'user_id'
      AND tc.constraint_name LIKE '%profile%'
  ) THEN
    EXECUTE (
      SELECT 'ALTER TABLE agents DROP CONSTRAINT ' || tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name
      WHERE tc.table_name = 'agents'
        AND tc.constraint_type = 'FOREIGN KEY'
        AND kcu.column_name = 'user_id'
        AND tc.constraint_name LIKE '%profile%'
      LIMIT 1
    );
    ALTER TABLE agents
      ADD CONSTRAINT agents_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Add missing columns if they were not added by migration 005
ALTER TABLE agents ADD COLUMN IF NOT EXISTS county              varchar(80);
ALTER TABLE agents ADD COLUMN IF NOT EXISTS mpesa_phone         varchar(15);
ALTER TABLE agents ADD COLUMN IF NOT EXISTS sub_county          varchar(80);
ALTER TABLE agents ADD COLUMN IF NOT EXISTS earb_expiry_date    date;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS earb_verified_at    timestamptz;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS is_diaspora_agent   boolean      DEFAULT false;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS subscription_plan   varchar(20)  DEFAULT 'starter';
ALTER TABLE agents ADD COLUMN IF NOT EXISTS subscription_expires timestamptz;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS verified            boolean      DEFAULT false;
ALTER TABLE agents ADD COLUMN IF NOT EXISTS total_reviews       int          DEFAULT 0;

-- Drop stale policies that reference the old profile_id column name
DROP POLICY IF EXISTS "agents_owner_all"   ON agents;
DROP POLICY IF EXISTS "agents_insert_own"  ON agents;

-- Recreate policies using the correct user_id column
CREATE POLICY "agents_owner_all" ON agents
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "agents_insert_own" ON agents
  FOR INSERT WITH CHECK (auth.uid() = user_id);
