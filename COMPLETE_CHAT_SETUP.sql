-- =====================================================
-- COMPLETE CHAT SYSTEM DATABASE SETUP
-- =====================================================
-- Run this entire script in Supabase SQL Editor
-- This will enable persistent real-time chat between
-- student 1bi23is099@bit-bangalore.edu-in and teacher Sahil Maurya
-- =====================================================

-- 1. CREATE TEACHERS TABLE
CREATE TABLE IF NOT EXISTS teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  subject TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS on teachers
ALTER TABLE teachers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view teachers" ON teachers;
CREATE POLICY "Anyone can view teachers"
ON teachers FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Teachers can update own info" ON teachers;
CREATE POLICY "Teachers can update own info"
ON teachers FOR UPDATE TO authenticated
USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Create index
CREATE INDEX IF NOT EXISTS idx_teachers_email ON teachers(email);

-- 2. CREATE FUNCTION TO SYNC TEACHERS FROM AUTH.USERS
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

-- 3. SYNC TEACHERS NOW
SELECT sync_all_teachers();

-- 4. CREATE CHAT_CONVERSATIONS TABLE
CREATE TABLE IF NOT EXISTS chat_conversations (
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

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_conversations_student ON chat_conversations(student_id);
CREATE INDEX IF NOT EXISTS idx_conversations_teacher ON chat_conversations(teacher_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated ON chat_conversations(updated_at DESC);

-- Enable RLS
ALTER TABLE chat_conversations ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Students view own conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Teachers view own conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Students create conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Teachers create conversations" ON chat_conversations;
DROP POLICY IF EXISTS "Users update own conversations" ON chat_conversations;

-- Create RLS policies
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

-- 5. CREATE CHAT_MESSAGES TABLE
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_name TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON chat_messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON chat_messages(sender_id);

-- Enable RLS
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "Users view own messages" ON chat_messages;
DROP POLICY IF EXISTS "Users insert messages" ON chat_messages;
DROP POLICY IF EXISTS "Users update own messages" ON chat_messages;

-- Create RLS policies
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

CREATE POLICY "Users update own messages"
ON chat_messages FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM chat_conversations 
    WHERE id = chat_messages.conversation_id 
    AND (student_id = auth.uid() OR teacher_id = auth.uid())
  )
);

-- 6. CREATE TRIGGER TO AUTO-UPDATE CONVERSATION
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS TRIGGER AS $$
DECLARE
  is_student BOOLEAN;
BEGIN
  -- Check if sender is student or teacher
  SELECT (student_id = NEW.sender_id) INTO is_student
  FROM chat_conversations
  WHERE id = NEW.conversation_id;

  -- Update conversation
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

-- Create trigger
DROP TRIGGER IF EXISTS trigger_update_conversation ON chat_messages;
CREATE TRIGGER trigger_update_conversation
  AFTER INSERT ON chat_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_conversation_on_message();

-- =====================================================
-- VERIFICATION QUERIES
-- =====================================================

-- Check teachers table
SELECT 'Teachers in database:' as info;
SELECT id, name, email FROM teachers;

-- Check if student exists
SELECT 'Student info:' as info;
SELECT id, email, raw_user_meta_data->>'name' as name, raw_user_meta_data->>'role' as role
FROM auth.users 
WHERE email = '1bi23is099@bit-bangalore.edu-in';

-- Check if teacher Sahil Maurya exists
SELECT 'Sahil Maurya info:' as info;
SELECT id, email, raw_user_meta_data->>'name' as name, raw_user_meta_data->>'role' as role
FROM auth.users 
WHERE raw_user_meta_data->>'name' ILIKE '%sahil%'
   OR email ILIKE '%sahil%';

-- =====================================================
-- IMPORTANT: ENABLE REALTIME
-- =====================================================
-- After running this script, go to Supabase Dashboard:
-- 1. Database > Replication
-- 2. Enable for: chat_conversations
-- 3. Enable for: chat_messages
-- 4. Save changes
-- =====================================================

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================
-- ✅ Teachers table created and populated
-- ✅ Chat conversations table ready
-- ✅ Chat messages table ready
-- ✅ All RLS policies configured
-- ✅ Auto-update triggers active
-- 
-- NEXT STEPS:
-- 1. Enable Realtime (see above)
-- 2. Login as student: 1bi23is099@bit-bangalore.edu-in
-- 3. Go to Chat section
-- 4. Click "Start New Chat"
-- 5. Select "Sahil Maurya"
-- 6. Send a message
-- 7. Login as teacher: Sahil Maurya
-- 8. Go to Chat Center
-- 9. See the conversation and reply
-- 
-- All messages will be stored permanently in the database!
-- =====================================================
