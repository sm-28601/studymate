-- Create surveys table
CREATE TABLE IF NOT EXISTS surveys (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  teacher_name TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL CHECK (type IN ('survey', 'feedback', 'quiz')),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  is_anonymous BOOLEAN DEFAULT false,
  deadline TIMESTAMP WITH TIME ZONE,
  target_audience TEXT NOT NULL CHECK (target_audience IN ('all', 'specific_grade', 'specific_students')),
  grade_level TEXT,
  student_ids TEXT[],
  total_responses INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create survey_responses table
CREATE TABLE IF NOT EXISTS survey_responses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name TEXT,
  student_email TEXT,
  answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(survey_id, student_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_surveys_teacher_id ON surveys(teacher_id);
CREATE INDEX IF NOT EXISTS idx_surveys_is_active ON surveys(is_active);
CREATE INDEX IF NOT EXISTS idx_surveys_created_at ON surveys(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_survey_responses_survey_id ON survey_responses(survey_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_student_id ON survey_responses(student_id);
CREATE INDEX IF NOT EXISTS idx_survey_responses_submitted_at ON survey_responses(submitted_at DESC);

-- Enable Row Level Security
ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;

-- RLS Policies for surveys table
-- Teachers can create, read, update, and delete their own surveys
CREATE POLICY "Teachers can manage their own surveys"
  ON surveys
  FOR ALL
  USING (auth.uid() = teacher_id)
  WITH CHECK (auth.uid() = teacher_id);

-- Students can view active surveys
CREATE POLICY "Students can view active surveys"
  ON surveys
  FOR SELECT
  USING (is_active = true);

-- RLS Policies for survey_responses table
-- Teachers can view responses to their surveys
CREATE POLICY "Teachers can view responses to their surveys"
  ON survey_responses
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM surveys
      WHERE surveys.id = survey_responses.survey_id
      AND surveys.teacher_id = auth.uid()
    )
  );

-- Students can create their own responses
CREATE POLICY "Students can create responses"
  ON survey_responses
  FOR INSERT
  WITH CHECK (auth.uid() = student_id);

-- Students can view their own responses
CREATE POLICY "Students can view their own responses"
  ON survey_responses
  FOR SELECT
  USING (auth.uid() = student_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for surveys table
DROP TRIGGER IF EXISTS update_surveys_updated_at ON surveys;
CREATE TRIGGER update_surveys_updated_at
  BEFORE UPDATE ON surveys
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON surveys TO authenticated;
GRANT ALL ON survey_responses TO authenticated;

-- Enable Realtime (for live updates)
-- Run this in Supabase Dashboard -> Database -> Replication
-- Or uncomment and run if you have the permissions:
-- ALTER PUBLICATION supabase_realtime ADD TABLE surveys;
-- ALTER PUBLICATION supabase_realtime ADD TABLE survey_responses;

COMMIT;

-- ============================================
-- INSTRUCTIONS:
-- ============================================
-- 1. Copy this entire SQL script
-- 2. Go to Supabase Dashboard -> SQL Editor
-- 3. Paste and run this script
-- 4. Go to Database -> Replication
-- 5. Enable Realtime for 'surveys' and 'survey_responses' tables
-- 6. That's it! Your survey system is ready to use.
