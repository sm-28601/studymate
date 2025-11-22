-- ========================================
-- ANNOUNCEMENTS SYSTEM SETUP
-- Run this in Supabase SQL Editor
-- ========================================

-- Enable RLS on announcements table (should already be enabled)
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

-- Drop any existing conflicting policies
DROP POLICY IF EXISTS "Students can view all announcements" ON announcements;
DROP POLICY IF EXISTS "Anyone can view announcements" ON announcements;
DROP POLICY IF EXISTS "Enable read access for announcements" ON announcements;
DROP POLICY IF EXISTS "Teachers can manage own announcements" ON announcements;

-- Allow ALL authenticated users (students and teachers) to read announcements
CREATE POLICY "Enable read access for announcements"
ON announcements
FOR SELECT
TO authenticated
USING (true);

-- Teachers can manage (insert, update, delete) their own announcements
CREATE POLICY "Teachers can manage own announcements"
ON announcements
FOR ALL
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);

-- Verify the announcements table structure
SELECT 'Announcements table policies updated successfully!' as message;

-- Show sample of announcements (if any exist)
SELECT COUNT(*) as total_announcements FROM announcements;
