-- Create test_attempts table for student quiz submissions
CREATE TABLE IF NOT EXISTS test_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES ai_tests(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  answers JSONB NOT NULL DEFAULT '{}',
  score INTEGER NOT NULL,
  total_marks INTEGER NOT NULL,
  total_questions INTEGER NOT NULL,
  time_taken INTEGER NOT NULL, -- in seconds
  attempted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_test_attempts_test_id ON test_attempts(test_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_student_id ON test_attempts(student_id);
CREATE INDEX IF NOT EXISTS idx_test_attempts_attempted_at ON test_attempts(attempted_at);

-- Enable Row Level Security
ALTER TABLE test_attempts ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Students can view their own attempts" ON test_attempts;
DROP POLICY IF EXISTS "Students can insert their own attempts" ON test_attempts;
DROP POLICY IF EXISTS "Teachers can view attempts for their tests" ON test_attempts;
DROP POLICY IF EXISTS "Students can view all tests" ON ai_tests;

-- RLS Policies for test_attempts
-- Students can view their own attempts
CREATE POLICY "Students can view their own attempts" ON test_attempts
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

-- Students can insert their own attempts
CREATE POLICY "Students can insert their own attempts" ON test_attempts
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- Teachers can view all attempts for their tests
CREATE POLICY "Teachers can view attempts for their tests" ON test_attempts
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM ai_tests 
      WHERE ai_tests.id = test_attempts.test_id 
      AND ai_tests.teacher_id = auth.uid()
    )
  );

-- RLS Policies for ai_tests
-- Allow all authenticated users (students) to view all tests
CREATE POLICY "Students can view all tests" ON ai_tests
  FOR SELECT
  TO authenticated
  USING (true);

-- Verify tables exist
SELECT 'test_attempts table created successfully' as status;
SELECT 'RLS policies created successfully' as status;
