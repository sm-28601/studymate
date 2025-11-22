-- =====================================================
-- CHAT SYSTEM DATABASE SETUP
-- =====================================================
-- This script creates the necessary tables and policies
-- for the real-time chat system between students and teachers
-- =====================================================

-- 0. CREATE TEACHERS TABLE (for chat user discovery)
-- This table stores teacher information for easy access
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  subject TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on teachers table
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

-- Allow everyone to view teachers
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

-- Create RPC function to sync teachers from auth.users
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

-- 1. CREATE CHAT_CONVERSATIONS TABLE
-- Stores conversation threads between students and teachers
CREATE TABLE IF NOT EXISTS chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  last_message TEXT,
  last_message_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, teacher_id)
);

-- 2. CREATE CHAT_MESSAGES TABLE
-- Stores individual messages within conversations
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_type TEXT NOT NULL CHECK (sender_type IN ('student', 'teacher')),
  message TEXT NOT NULL,
  attachment_url TEXT,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_chat_conversations_student ON chat_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_teacher ON chat_conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_chat_conversations_updated ON chat_conversations(updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_sender ON chat_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_created ON chat_messages(created_at);
CREATE INDEX IF NOT EXISTS idx_chat_messages_unread ON chat_messages(is_read) WHERE is_read = false;

-- 4. ENABLE ROW LEVEL SECURITY
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 5. DROP EXISTING POLICIES (if any)
DROP POLICY IF EXISTS "Students can view their own conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Teachers can view their own conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Students can create conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Students and teachers can update their conversations" ON chat_conversations;

DROP POLICY IF EXISTS "Users can view messages in their conversations" ON chat_messages;
DROP POLICY IF EXISTS "Users can send messages in their conversations" ON chat_messages;
DROP POLICY IF EXISTS "Users can update their own messages" ON chat_messages;

-- 6. CREATE RLS POLICIES FOR CHAT_CONVERSATIONS

-- Students can view their own conversations
CREATE POLICY "Students can view their own conversations"
ON chat_conversations
FOR SELECT
TO authenticated
USING (student_id = auth.uid());

-- Teachers can view their own conversations
CREATE POLICY "Teachers can view their own conversations"
ON chat_conversations
FOR SELECT
TO authenticated
USING (teacher_id = auth.uid());

-- Students can create conversations with teachers
CREATE POLICY "Students can create conversations"
ON chat_conversations
FOR INSERT
TO authenticated
WITH CHECK (student_id = auth.uid());

-- Both students and teachers can update conversations (for last_message, etc.)
CREATE POLICY "Students and teachers can update their conversations"
ON chat_conversations
FOR UPDATE
TO authenticated
USING (student_id = auth.uid() OR teacher_id = auth.uid())
WITH CHECK (student_id = auth.uid() OR teacher_id = auth.uid());

-- 7. CREATE RLS POLICIES FOR CHAT_MESSAGES

-- Users can view messages in conversations they're part of
CREATE POLICY "Users can view messages in their conversations"
ON chat_messages
FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM chat_conversations
    WHERE chat_conversations.id = chat_messages.conversation_id
    AND (chat_conversations.student_id = auth.uid() OR chat_conversations.teacher_id = auth.uid())
  )
);

-- Users can send messages in conversations they're part of
CREATE POLICY "Users can send messages in their conversations"
ON chat_messages
FOR INSERT
TO authenticated
WITH CHECK (
  sender_id = auth.uid()
  AND EXISTS (
    SELECT 1 FROM chat_conversations
    WHERE chat_conversations.id = conversation_id
    AND (chat_conversations.student_id = auth.uid() OR chat_conversations.teacher_id = auth.uid())
  )
);

-- Users can update messages (for marking as read, etc.)
CREATE POLICY "Users can update their own messages"
ON chat_messages
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM chat_conversations
    WHERE chat_conversations.id = chat_messages.conversation_id
    AND (chat_conversations.student_id = auth.uid() OR chat_conversations.teacher_id = auth.uid())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM chat_conversations
    WHERE chat_conversations.id = chat_messages.conversation_id
    AND (chat_conversations.student_id = auth.uid() OR chat_conversations.teacher_id = auth.uid())
  )
);

-- 8. CREATE FUNCTION TO UPDATE CONVERSATION ON NEW MESSAGE
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE chat_conversations
  SET 
    last_message = NEW.message,
    last_message_at = NEW.created_at,
    updated_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 9. CREATE TRIGGER FOR AUTO-UPDATING CONVERSATIONS
DROP TRIGGER IF EXISTS trigger_update_conversation ON chat_messages;
CREATE TRIGGER trigger_update_conversation
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_on_message();

-- 10. CREATE VIEW FOR CONVERSATION WITH UNREAD COUNT
CREATE OR REPLACE VIEW conversation_with_unread AS
SELECT 
  c.*,
  COUNT(CASE WHEN m.is_read = false AND m.sender_id != auth.uid() THEN 1 END) as unread_count
FROM chat_conversations c
LEFT JOIN chat_messages m ON m.conversation_id = c.id
WHERE c.student_id = auth.uid() OR c.teacher_id = auth.uid()
GROUP BY c.id;

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================
-- Next steps:
-- 1. Run this SQL in your Supabase SQL Editor
-- 2. Sync existing teachers by running:
--    SELECT sync_all_teachers();
-- 3. Enable Realtime for both tables in Supabase Dashboard:
--    - Go to Database > Replication
--    - Enable for: chat_conversations, chat_messages
-- 4. Test the chat functionality in your app
-- =====================================================

-- RUN THIS NOW to populate teachers table:
SELECT sync_all_teachers();

-- VERIFICATION QUERIES (optional - run these to verify setup)
-- Check if tables exist:
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('teachers', 'chat_conversations', 'chat_messages');

-- Check if policies are created:
SELECT tablename, policyname FROM pg_policies 
WHERE tablename IN ('teachers', 'chat_conversations', 'chat_messages');

-- Verify teachers were synced:
SELECT id, name, email FROM teachers;
