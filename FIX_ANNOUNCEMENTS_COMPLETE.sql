-- ========================================
-- COMPLETE ANNOUNCEMENTS FIX
-- Run this ENTIRE script in Supabase SQL Editor
-- ========================================

-- Step 1: Verify announcements table exists and has correct structure
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT FROM pg_tables WHERE tablename = 'announcements') THEN
        RAISE EXCEPTION 'announcements table does not exist!';
    END IF;
END $$;

-- Step 2: Enable RLS on announcements table
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Step 3: Drop ALL existing policies to start fresh
DO $$ 
DECLARE
    r RECORD;
BEGIN
    FOR r IN (SELECT policyname FROM pg_policies WHERE tablename = 'announcements') LOOP
        EXECUTE 'DROP POLICY IF EXISTS ' || quote_ident(r.policyname) || ' ON announcements';
    END LOOP;
END $$;

-- Step 4: Create simple, clear policies
-- Allow ALL authenticated users (students and teachers) to READ announcements
CREATE POLICY "allow_authenticated_read"
ON announcements
FOR SELECT
TO authenticated
USING (true);

-- Allow users to INSERT their own announcements (teachers only via teacher_id match)
CREATE POLICY "allow_own_insert"
ON announcements
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = teacher_id);

-- Allow users to UPDATE their own announcements
CREATE POLICY "allow_own_update"
ON announcements
FOR UPDATE
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);

-- Allow users to DELETE their own announcements
CREATE POLICY "allow_own_delete"
ON announcements
FOR DELETE
TO authenticated
USING (auth.uid() = teacher_id);

-- Step 5: Verify policies were created
SELECT 
    tablename,
    policyname,
    cmd,
    roles
FROM pg_policies 
WHERE tablename = 'announcements'
ORDER BY policyname;

-- Step 6: Show current announcements (if any)
SELECT 
    id,
    title,
    priority,
    created_at,
    '(content hidden for privacy)' as content_preview
FROM announcements 
ORDER BY created_at DESC 
LIMIT 5;

-- Step 7: Count total announcements
SELECT 
    COUNT(*) as total_announcements,
    COUNT(CASE WHEN priority = 'high' THEN 1 END) as high_priority,
    COUNT(CASE WHEN priority = 'medium' THEN 1 END) as medium_priority,
    COUNT(CASE WHEN priority = 'low' THEN 1 END) as low_priority
FROM announcements;

-- Final message
SELECT '✅ Announcements table setup complete! Students can now view all announcements.' as status;
