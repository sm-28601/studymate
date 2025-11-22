-- ========================================
-- RUN THIS IN SUPABASE SQL EDITOR
-- Fix test visibility for students
-- ========================================

-- First, let's check if ai_tests table has RLS enabled
ALTER TABLE ai_tests ENABLE ROW LEVEL SECURITY;

-- Drop any existing conflicting policies
DROP POLICY IF EXISTS "Students can view all tests" ON ai_tests;
DROP POLICY IF EXISTS "Teachers can manage own tests" ON ai_tests;
DROP POLICY IF EXISTS "Anyone can view tests" ON ai_tests;
DROP POLICY IF EXISTS "Enable read access for all users" ON ai_tests;

-- Create a simple policy that allows ALL authenticated users to read tests
CREATE POLICY "Enable read access for all users"
ON ai_tests
FOR SELECT
TO authenticated
USING (true);

-- Keep teacher management policies
CREATE POLICY "Teachers can manage own tests"
ON ai_tests
FOR ALL
TO authenticated
USING (auth.uid() = teacher_id)
WITH CHECK (auth.uid() = teacher_id);

-- Now create test_attempts table if it doesn't exist
CREATE TABLE IF NOT EXISTS test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES ai_tests(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  time_taken INTEGER NOT NULL,
  attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_student_id ON test_attempts(student_id);

-- Enable RLS on test_attempts
ALTER TABLE test_attempts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Students can view their own attempts" ON test_attempts;
DROP POLICY IF EXISTS "Students can insert their own attempts" ON test_attempts;

-- Students can view their own attempts
CREATE POLICY "Students can view their own attempts"
ON test_attempts
FOR SELECT
TO authenticated
USING (auth.uid() = student_id);

-- Students can insert their own attempts
CREATE POLICY "Students can insert their own attempts"
ON test_attempts
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = student_id);

-- Verify setup
SELECT 'Setup complete! Students can now view all tests.' as message;
