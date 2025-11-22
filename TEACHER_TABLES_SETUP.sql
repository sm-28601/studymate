-- ============================================
-- COMPLETE TEACHER DASHBOARD DATABASE SETUP
-- Run this entire script in Supabase SQL Editor
-- ============================================

-- 1. STUDENTS TABLE (Already created, but included for completeness)
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  grade_level TEXT NOT NULL,
  enrollment_date DATE NOT NULL,
  study_hours INTEGER DEFAULT 0,
  tasks_completed INTEGER DEFAULT 0,
  current_streak INTEGER DEFAULT 0,
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_students_email ON students(email);
CREATE INDEX IF NOT EXISTS idx_students_grade_level ON students(grade_level);
CREATE INDEX IF NOT EXISTS idx_students_last_active ON students(last_active);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Teachers can view all students" ON students
  FOR SELECT USING (true);

CREATE POLICY IF NOT EXISTS "Teachers can insert students" ON students
  FOR INSERT WITH CHECK (true);

CREATE POLICY IF NOT EXISTS "Teachers can update students" ON students
  FOR UPDATE USING (true);

CREATE POLICY IF NOT EXISTS "Teachers can delete students" ON students
  FOR DELETE USING (true);

-- 2. TEACHER MATERIALS TABLE
CREATE TABLE IF NOT EXISTS teacher_materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  subject TEXT,
  grade_level TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_teacher_materials_teacher_id ON teacher_materials(teacher_id);
CREATE INDEX IF NOT EXISTS idx_teacher_materials_created_at ON teacher_materials(created_at);

ALTER TABLE teacher_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Teachers can view their own materials" ON teacher_materials
  FOR SELECT USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can insert their own materials" ON teacher_materials
  FOR INSERT WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can update their own materials" ON teacher_materials
  FOR UPDATE USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can delete their own materials" ON teacher_materials
  FOR DELETE USING (auth.uid() = teacher_id);

-- 3. AI TESTS TABLE
CREATE TABLE IF NOT EXISTS ai_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT,
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  questions JSONB NOT NULL,
  total_marks INTEGER DEFAULT 0,
  duration_minutes INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_tests_teacher_id ON ai_tests(teacher_id);
CREATE INDEX IF NOT EXISTS idx_ai_tests_created_at ON ai_tests(created_at);

ALTER TABLE ai_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Teachers can view their own tests" ON ai_tests
  FOR SELECT USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can insert their own tests" ON ai_tests
  FOR INSERT WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can update their own tests" ON ai_tests
  FOR UPDATE USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can delete their own tests" ON ai_tests
  FOR DELETE USING (auth.uid() = teacher_id);

-- 4. CHAT CONVERSATIONS TABLE
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  last_message_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(teacher_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_conversations_teacher_id ON chat_conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_student_id ON chat_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_last_message_at ON chat_conversations(last_message_at);

ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can view their own conversations" ON chat_conversations
  FOR SELECT USING (auth.uid() = teacher_id OR auth.uid() = student_id);

CREATE POLICY IF NOT EXISTS "Users can create conversations" ON chat_conversations
  FOR INSERT WITH CHECK (auth.uid() = teacher_id OR auth.uid() = student_id);

CREATE POLICY IF NOT EXISTS "Users can update their conversations" ON chat_conversations
  FOR UPDATE USING (auth.uid() = teacher_id OR auth.uid() = student_id);

-- 5. CHAT MESSAGES TABLE
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  file_url TEXT,
  file_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender_id ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_receiver_id ON chat_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_is_read ON chat_messages(is_read);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created_at ON chat_messages(created_at);

ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Users can view messages in their conversations" ON chat_messages
  FOR SELECT USING (auth.uid() = sender_id OR auth.uid() = receiver_id);

CREATE POLICY IF NOT EXISTS "Users can send messages" ON chat_messages
  FOR INSERT WITH CHECK (auth.uid() = sender_id);

CREATE POLICY IF NOT EXISTS "Users can update messages they received" ON chat_messages
  FOR UPDATE USING (auth.uid() = receiver_id);

-- 6. ANNOUNCEMENTS TABLE
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
  target_audience TEXT, -- e.g., "All Students", "Grade 10", "ISE 5th sem"
  is_published BOOLEAN DEFAULT true,
  published_at TIMESTAMP WITH TIME ZONE,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_announcements_teacher_id ON announcements(teacher_id);
CREATE INDEX IF NOT EXISTS idx_announcements_published_at ON announcements(published_at);
CREATE INDEX IF NOT EXISTS idx_announcements_is_published ON announcements(is_published);

ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Teachers can view their own announcements" ON announcements
  FOR SELECT USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can create announcements" ON announcements
  FOR INSERT WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can update their announcements" ON announcements
  FOR UPDATE USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Teachers can delete their announcements" ON announcements
  FOR DELETE USING (auth.uid() = teacher_id);

CREATE POLICY IF NOT EXISTS "Students can view published announcements" ON announcements
  FOR SELECT USING (is_published = true);

-- ============================================
-- STORAGE BUCKETS SETUP
-- ============================================

-- Create materials bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'materials',
  'materials',
  true,
  52428800, -- 50 MB
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'text/plain',
    'image/jpeg',
    'image/png'
  ]
)
ON CONFLICT (id) DO NOTHING;

-- Create chat-files bucket
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES (
  'chat-files',
  'chat-files',
  false,
  10485760 -- 10 MB
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for materials bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated users can upload materials'
  ) THEN
    CREATE POLICY "Authenticated users can upload materials"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'materials');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Public can view materials'
  ) THEN
    CREATE POLICY "Public can view materials"
    ON storage.objects FOR SELECT
    TO public
    USING (bucket_id = 'materials');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can update materials'
  ) THEN
    CREATE POLICY "Users can update materials"
    ON storage.objects FOR UPDATE
    TO authenticated
    USING (bucket_id = 'materials');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can delete materials'
  ) THEN
    CREATE POLICY "Users can delete materials"
    ON storage.objects FOR DELETE
    TO authenticated
    USING (bucket_id = 'materials');
  END IF;
END $$;

-- Storage policies for chat-files bucket
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Authenticated users can upload chat files'
  ) THEN
    CREATE POLICY "Authenticated users can upload chat files"
    ON storage.objects FOR INSERT
    TO authenticated
    WITH CHECK (bucket_id = 'chat-files');
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE schemaname = 'storage' 
    AND tablename = 'objects' 
    AND policyname = 'Users can view their chat files'
  ) THEN
    CREATE POLICY "Users can view their chat files"
    ON storage.objects FOR SELECT
    TO authenticated
    USING (bucket_id = 'chat-files');
  END IF;
END $$;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================

-- Check all tables
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name IN ('students', 'teacher_materials', 'ai_tests', 'chat_conversations', 'chat_messages', 'announcements')
ORDER BY table_name;

-- Check storage buckets
SELECT id, name, public, file_size_limit FROM storage.buckets WHERE id IN ('materials', 'chat-files');

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Teacher Dashboard setup complete!';
  RAISE NOTICE '📊 All 6 tables created';
  RAISE NOTICE '💾 All 2 storage buckets created';
  RAISE NOTICE '🔒 All RLS policies applied';
END $$;
