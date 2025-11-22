-- QUICK FIX: Allow students to view all materials
-- Run this in Supabase SQL Editor

-- Enable RLS on teacher_materials table
ALTER TABLE teacher_materials ENABLE ROW LEVEL SECURITY;

-- Allow ALL authenticated users (students and teachers) to view materials
CREATE POLICY IF NOT EXISTS "Anyone can view materials"
ON teacher_materials
FOR SELECT
TO authenticated
USING (true);

-- Teachers can manage their own materials
CREATE POLICY IF NOT EXISTS "Teachers manage own materials"
ON teacher_materials
FOR ALL
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);
