-- ============================================================
-- Nyumba.ke – Explicit RLS policies for saved_properties
-- The existing saved_properties_owner_all covers SELECT/UPDATE/DELETE.
-- These add unambiguous INSERT and DELETE policies.
-- ============================================================

CREATE POLICY "users_insert_saved" ON saved_properties
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "users_delete_saved" ON saved_properties
  FOR DELETE USING (user_id = auth.uid());
