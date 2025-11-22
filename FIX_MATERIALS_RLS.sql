-- Fix Row Level Security policies for teacher_materials table
-- This allows students to read (SELECT) all materials uploaded by teachers

-- Drop existing SELECT policy if it exists
DROP POLICY IF EXISTS "Allow students to view materials" ON teacher_materials;

-- Create new policy to allow all authenticated users to read materials
CREATE POLICY "Allow students to view materials"
ON teacher_materials
FOR SELECT
TO authenticated
USING (true);

-- Ensure teachers can still insert their own materials
DROP POLICY IF EXISTS "Teachers can insert materials" ON teacher_materials;

CREATE POLICY "Teachers can insert materials"
ON teacher_materials
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = teacher_id);

-- Ensure teachers can update their own materials
DROP POLICY IF EXISTS "Teachers can update own materials" ON teacher_materials;

CREATE POLICY "Teachers can update own materials"
ON teacher_materials
FOR UPDATE
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);

-- Ensure teachers can delete their own materials
DROP POLICY IF EXISTS "Teachers can delete own materials" ON teacher_materials;

CREATE POLICY "Teachers can delete own materials"
ON teacher_materials
FOR DELETE
TO authenticated
USING (auth.uid() = teacher_id);

-- Verify RLS is enabled
ALTER TABLE teacher_materials ENABLE ROW LEVEL SECURITY;

-- Check storage bucket policy for materials
-- Make sure the materials bucket allows public read access
UPDATE storage.buckets 
SET public = true 
WHERE id = 'materials';

-- Create storage policy for public access to materials
DROP POLICY IF EXISTS "Public Access" ON storage.objects;

CREATE POLICY "Public Access"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'materials');

-- Allow authenticated users to upload to materials bucket
DROP POLICY IF EXISTS "Authenticated users can upload materials" ON storage.objects;

CREATE POLICY "Authenticated users can upload materials"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'materials');

-- Allow teachers to delete their own uploads
DROP POLICY IF EXISTS "Users can delete own materials" ON storage.objects;

CREATE POLICY "Users can delete own materials"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'materials' AND auth.uid() = owner);
