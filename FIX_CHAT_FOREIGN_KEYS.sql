-- =====================================================
-- FIX CHAT FOREIGN KEY CONSTRAINTS
-- =====================================================
-- This fixes the foreign key issue where chat_conversations
-- references 'students' table instead of 'auth.users'
-- =====================================================

-- 1. DROP THE INCORRECT FOREIGN KEY CONSTRAINTS
ALTER TABLE chat_conversations 
  DROP CONSTRAINT IF EXISTS chat_conversations_student_id_fkey;

ALTER TABLE chat_conversations 
  DROP CONSTRAINT IF EXISTS chat_conversations_teacher_id_fkey;

-- 2. ADD CORRECT FOREIGN KEY CONSTRAINTS TO auth.users
ALTER TABLE chat_conversations
  ADD CONSTRAINT chat_conversations_student_id_fkey
  FOREIGN KEY (student_id) REFERENCES auth.users(id) ON DELETE CASCADE;

ALTER TABLE chat_conversations
  ADD CONSTRAINT chat_conversations_teacher_id_fkey
  FOREIGN KEY (teacher_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- 3. VERIFY THE CONSTRAINTS ARE CORRECT
SELECT 
  'chat_conversations foreign keys:' as info,
  constraint_name,
  table_name,
  column_name
FROM information_schema.key_column_usage
WHERE table_name = 'chat_conversations'
  AND constraint_name LIKE '%fkey%';

-- =====================================================
-- DONE!
-- =====================================================
-- Now try creating a chat conversation again
-- =====================================================
