-- =====================================================
-- CREATE TEACHERS VIEW FOR CHAT SYSTEM
-- =====================================================
-- This creates a view to access teacher information
-- from auth.users metadata for the chat system
-- =====================================================

-- 1. CREATE A SERVER-SIDE FUNCTION TO GET TEACHERS
-- This function can access auth.users which clients cannot
CREATE OR REPLACE FUNCTION get_teachers()
RETURNS TABLE (
  id UUID,
  name TEXT,
  email TEXT
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    au.id,
    COALESCE(au.raw_user_meta_data->>'name', au.email) as name,
    au.email
  FROM auth.users au
  WHERE au.raw_user_meta_data->>'role' = 'teacher';
END;
$$;

-- 2. GRANT EXECUTE PERMISSION TO AUTHENTICATED USERS
GRANT EXECUTE ON FUNCTION get_teachers() TO authenticated;

-- =====================================================
-- ALTERNATIVE: CREATE A MATERIALIZED VIEW (RECOMMENDED)
-- =====================================================
-- This creates a cached view that's faster to query

-- First, create a regular table to store teacher info
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  subject TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

-- Allow everyone to read teacher list
CREATE POLICY "Anyone can view teachers"
ON teachers
FOR SELECT
TO authenticated
USING (true);

-- Only teachers can update their own info
CREATE POLICY "Teachers can update their own info"
ON teachers
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_teachers_email ON teachers(email);

-- =====================================================
-- POPULATE TEACHERS TABLE (RUN MANUALLY)
-- =====================================================
-- Insert existing teachers from auth.users
-- You need to run this after teacher signups or create a trigger

-- Example: Insert a teacher manually
-- INSERT INTO teachers (id, name, email)
-- SELECT 
--   id, 
--   raw_user_meta_data->>'name' as name,
--   email
-- FROM auth.users
-- WHERE raw_user_meta_data->>'role' = 'teacher'
-- ON CONFLICT (id) DO UPDATE
-- SET 
--   name = EXCLUDED.name,
--   email = EXCLUDED.email,
--   updated_at = NOW();

-- =====================================================
-- CREATE TRIGGER TO AUTO-POPULATE TEACHERS TABLE
-- =====================================================
CREATE OR REPLACE FUNCTION sync_teacher_on_signup()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if user is a teacher
  IF NEW.raw_user_meta_data->>'role' = 'teacher' THEN
    INSERT INTO teachers (id, name, email)
    VALUES (
      NEW.id,
      COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
      NEW.email
    )
    ON CONFLICT (id) DO UPDATE
    SET 
      name = EXCLUDED.name,
      email = EXCLUDED.email,
      updated_at = NOW();
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Note: Creating triggers on auth.users requires superuser access
-- This trigger should be created by Supabase admin
-- For now, you'll need to manually populate the teachers table

-- =====================================================
-- MANUAL SYNC FUNCTION (USE THIS TO POPULATE INITIALLY)
-- =====================================================
CREATE OR REPLACE FUNCTION sync_all_teachers()
RETURNS INTEGER AS $$
DECLARE
  synced_count INTEGER;
BEGIN
  INSERT INTO teachers (id, name, email)
  SELECT 
    id, 
    COALESCE(raw_user_meta_data->>'name', email) as name,
    email
  FROM auth.users
  WHERE raw_user_meta_data->>'role' = 'teacher'
  ON CONFLICT (id) DO UPDATE
  SET 
    name = EXCLUDED.name,
    email = EXCLUDED.email,
    updated_at = NOW();
  
  GET DIAGNOSTICS synced_count = ROW_COUNT;
  RETURN synced_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION sync_all_teachers() TO authenticated;

-- =====================================================
-- USAGE INSTRUCTIONS
-- =====================================================
-- 1. Run this entire SQL script in Supabase SQL Editor
-- 2. After running, execute the sync function:
--    SELECT sync_all_teachers();
-- 3. This will populate the teachers table with existing teachers
-- 4. New teacher signups will need manual sync or use the RPC function
-- =====================================================
