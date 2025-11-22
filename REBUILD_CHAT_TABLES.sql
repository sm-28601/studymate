-- =====================================================
-- COMPREHENSIVE CHAT TABLES FIX
-- =====================================================
-- This will completely rebuild chat tables to match the code
-- WARNING: This will delete all existing chat messages!
-- =====================================================

-- 1. DROP EXISTING TABLES (clean slate)
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_conversations CASCADE;

-- 2. CREATE CHAT_CONVERSATIONS TABLE (correct schema)
CREATE TABLE chat_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  teacher_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  teacher_name TEXT NOT NULL,
  teacher_email TEXT NOT NULL,
  last_message TEXT,
  last_message_at TIMESTAMP WITH TIME ZONE,
  unread_by_student INTEGER DEFAULT 0,
  unread_by_teacher INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(student_id, teacher_id)
);

-- Create indexes
CREATE INDEX idx_conversations_student ON chat_conversations(student_id);
CREATE INDEX idx_conversations_teacher ON chat_conversations(teacher_id);
CREATE INDEX idx_conversations_updated ON chat_conversations(updated_at DESC);

-- 3. CREATE CHAT_MESSAGES TABLE (correct schema)
CREATE TABLE chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX idx_messages_created ON chat_messages(created_at DESC);
CREATE INDEX idx_messages_sender ON chat_messages(sender_id);

-- 4. ENABLE ROW LEVEL SECURITY
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- 5. CREATE RLS POLICIES FOR CONVERSATIONS
CREATE POLICY "Students view own conversations"
ON chat_conversations FOR SELECT TO authenticated
USING (student_id = auth.uid());

CREATE POLICY "Teachers view own conversations"
ON chat_conversations FOR SELECT TO authenticated
USING (teacher_id = auth.uid());

CREATE POLICY "Students create conversations"
ON chat_conversations FOR INSERT TO authenticated
WITH CHECK (student_id = auth.uid());

CREATE POLICY "Teachers create conversations"
ON chat_conversations FOR INSERT TO authenticated
WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Users update own conversations"
ON chat_conversations FOR UPDATE TO authenticated
USING (student_id = auth.uid() OR teacher_id = auth.uid());

-- 6. CREATE RLS POLICIES FOR MESSAGES
CREATE POLICY "Users view own messages"
ON chat_messages FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM chat_conversations 
    WHERE id = chat_messages.conversation_id 
    AND (student_id = auth.uid() OR teacher_id = auth.uid())
  )
);

CREATE POLICY "Users insert messages"
ON chat_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = auth.uid() AND
  EXISTS (
    SELECT 1 FROM chat_conversations 
    WHERE id = conversation_id 
    AND (student_id = auth.uid() OR teacher_id = auth.uid())
  )
);

CREATE POLICY "Users update messages"
ON chat_messages FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM chat_conversations 
    WHERE id = chat_messages.conversation_id 
    AND (student_id = auth.uid() OR teacher_id = auth.uid())
  )
);

-- 7. CREATE TRIGGER TO AUTO-UPDATE CONVERSATION
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS TRIGGER AS $$
DECLARE
  is_student BOOLEAN;
BEGIN
  SELECT (student_id = NEW.sender_id) INTO is_student
  FROM chat_conversations
  WHERE id = NEW.conversation_id;

  UPDATE chat_conversations
  SET 
    last_message = NEW.message,
    last_message_at = NEW.created_at,
    updated_at = NEW.created_at,
    unread_by_student = CASE 
      WHEN is_student THEN unread_by_student 
      ELSE unread_by_student + 1 
    END,
    unread_by_teacher = CASE 
      WHEN is_student THEN unread_by_teacher + 1 
      ELSE unread_by_teacher 
    END
  WHERE id = NEW.conversation_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_conversation
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_on_message();

-- 8. CREATE TEACHERS TABLE IF NOT EXISTS
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  subject TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view teachers" ON teachers;
CREATE POLICY "Anyone can view teachers"
ON teachers FOR SELECT TO authenticated USING (true);

CREATE INDEX IF NOT EXISTS idx_teachers_email ON teachers(email);

-- 9. CREATE SYNC FUNCTION FOR TEACHERS
CREATE OR REPLACE FUNCTION sync_all_teachers()
RETURNS INTEGER AS $$
DECLARE
  synced_count INTEGER;
BEGIN
  INSERT INTO teachers (id, name, email)
  SELECT 
    id, 
    COALESCE(
      raw_user_meta_data->>'name',
      raw_user_meta_data->>'full_name',
      email
    ) as name,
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

-- 10. SYNC TEACHERS NOW
SELECT sync_all_teachers();

-- 11. VERIFY SETUP
SELECT 'Tables created:' as info;
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('chat_conversations', 'chat_messages', 'teachers');

SELECT 'chat_conversations columns:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'chat_conversations'
ORDER BY ordinal_position;

SELECT 'chat_messages columns:' as info;
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'chat_messages'
ORDER BY ordinal_position;

SELECT 'Teachers synced:' as info;
SELECT id, name, email FROM teachers;

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================
-- Next steps:
-- 1. Enable Realtime in Supabase Dashboard:
--    Database > Replication > Enable for chat_conversations and chat_messages
-- 2. Test the chat: Student clicks on Sahil Maurya to start chat
-- 3. Send messages - they will be stored permanently!
-- =====================================================
