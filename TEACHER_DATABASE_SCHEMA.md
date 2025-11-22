# Supabase Database Schema for Teacher Dashboard

This document contains the SQL schema needed to set up all the tables for the Teacher Dashboard in StudyMate.

## Instructions

1. Go to your Supabase project dashboard
2. Navigate to SQL Editor
3. Create a new query
4. Copy and paste the SQL below
5. Run the query to create all tables and policies

## SQL Schema

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- STUDENTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS students (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar TEXT,
  grade_level TEXT,
  enrolled_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE,
  total_study_hours INTEGER DEFAULT 0,
  completed_tasks INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- TEACHER MATERIALS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS teacher_materials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  subject TEXT,
  grade_level TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- AI TESTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS ai_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  grade_level TEXT,
  difficulty TEXT CHECK (difficulty IN ('easy', 'medium', 'hard')),
  questions JSONB NOT NULL,
  total_marks INTEGER NOT NULL,
  duration_minutes INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- CHAT CONVERSATIONS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_avatar TEXT,
  last_message TEXT,
  last_message_at TIMESTAMP WITH TIME ZONE,
  unread_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(teacher_id, student_id)
);

-- =============================================
-- CHAT MESSAGES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_type TEXT CHECK (sender_type IN ('teacher', 'student')) NOT NULL,
  message TEXT NOT NULL,
  file_url TEXT,
  file_name TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- ANNOUNCEMENTS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  teacher_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  priority TEXT CHECK (priority IN ('low', 'normal', 'high')) DEFAULT 'normal',
  target_audience TEXT CHECK (target_audience IN ('all', 'specific_grade', 'specific_students')) DEFAULT 'all',
  grade_level TEXT,
  student_ids UUID[],
  is_published BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================
CREATE INDEX IF NOT EXISTS idx_students_user_id ON students(user_id);
CREATE INDEX IF NOT EXISTS idx_teacher_materials_teacher_id ON teacher_materials(teacher_id);
CREATE INDEX IF NOT EXISTS idx_ai_tests_teacher_id ON ai_tests(teacher_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_teacher_id ON chat_conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_student_id ON chat_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation_id ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_announcements_teacher_id ON announcements(teacher_id);

-- =============================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================

-- Students policies
ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can view their own profile"
  ON students FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Teachers can view all students"
  ON students FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'teacher'
    )
  );

CREATE POLICY "Students can update their own profile"
  ON students FOR UPDATE
  USING (auth.uid() = user_id);

-- Teacher Materials policies
ALTER TABLE teacher_materials ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage their own materials"
  ON teacher_materials FOR ALL
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students can view materials"
  ON teacher_materials FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'student'
    )
  );

-- AI Tests policies
ALTER TABLE ai_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage their own tests"
  ON ai_tests FOR ALL
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students can view tests"
  ON ai_tests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'student'
    )
  );

-- Chat Conversations policies
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can view their conversations"
  ON chat_conversations FOR SELECT
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students can view their conversations"
  ON chat_conversations FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "Teachers can create/update conversations"
  ON chat_conversations FOR INSERT
  WITH CHECK (auth.uid() = teacher_id);

CREATE POLICY "Teachers can update their conversations"
  ON chat_conversations FOR UPDATE
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students can update their conversations"
  ON chat_conversations FOR UPDATE
  USING (auth.uid() = student_id);

-- Chat Messages policies
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view messages in their conversations"
  ON chat_messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM chat_conversations
      WHERE chat_conversations.id = chat_messages.conversation_id
      AND (chat_conversations.teacher_id = auth.uid() OR chat_conversations.student_id = auth.uid())
    )
  );

CREATE POLICY "Users can send messages in their conversations"
  ON chat_messages FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM chat_conversations
      WHERE chat_conversations.id = conversation_id
      AND (chat_conversations.teacher_id = auth.uid() OR chat_conversations.student_id = auth.uid())
    )
  );

CREATE POLICY "Users can update their own messages"
  ON chat_messages FOR UPDATE
  USING (auth.uid() = sender_id);

-- Announcements policies
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teachers can manage their own announcements"
  ON announcements FOR ALL
  USING (auth.uid() = teacher_id);

CREATE POLICY "Students can view published announcements"
  ON announcements FOR SELECT
  USING (
    is_published = TRUE
    AND EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND auth.users.raw_user_meta_data->>'role' = 'student'
    )
  );

-- =============================================
-- STORAGE BUCKETS
-- =============================================
-- You'll need to create these in Supabase Storage UI:
-- 1. Bucket name: "materials" - for study materials
-- 2. Bucket name: "chat-files" - for chat attachments
-- 
-- Storage policies (run after creating buckets):

-- Materials bucket policies
-- Allow teachers to upload
-- Allow students to download

-- Chat files bucket policies
-- Allow teachers and students to upload
-- Allow conversation participants to download

-- =============================================
-- FUNCTIONS AND TRIGGERS
-- =============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add triggers to update updated_at
CREATE TRIGGER update_students_updated_at
  BEFORE UPDATE ON students
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_teacher_materials_updated_at
  BEFORE UPDATE ON teacher_materials
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_tests_updated_at
  BEFORE UPDATE ON ai_tests
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_chat_conversations_updated_at
  BEFORE UPDATE ON chat_conversations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON announcements
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- REALTIME SUBSCRIPTIONS
-- =============================================
-- Enable realtime for chat
ALTER PUBLICATION supabase_realtime ADD TABLE chat_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE chat_conversations;
```

## Storage Setup

After running the SQL schema, you need to create storage buckets:

### 1. Materials Bucket
- Name: `materials`
- Public: Yes (for students to access)
- File size limit: 50MB

### 2. Chat Files Bucket
- Name: `chat-files`
- Public: No (restricted to conversation participants)
- File size limit: 10MB

## Environment Variables

Make sure your `.env` file has:

```
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_GEMINI_API_KEY=your_gemini_api_key
```

## Testing

1. Create a teacher account with role='teacher'
2. Create a student account with role='student'
3. Login as teacher to access teacher dashboard
4. Test all features: materials upload, test generation, chat, announcements

## Notes

- All tables have Row Level Security (RLS) enabled
- Teachers can only access their own data
- Students can view materials and tests but cannot edit
- Real-time chat is enabled for instant messaging
- All timestamps are in UTC with timezone support
