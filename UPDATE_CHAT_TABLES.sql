-- =====================================================
-- UPDATE EXISTING CHAT TABLES - ADD MISSING COLUMNS
-- =====================================================
-- Run this if you already have chat_conversations table
-- but are getting errors about missing columns
-- =====================================================

-- 1. ADD MISSING COLUMNS TO chat_conversations (if they don't exist)

-- Add student_name if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'student_name'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN student_name TEXT;
  END IF;
END $$;

-- Add student_email if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'student_email'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN student_email TEXT;
  END IF;
END $$;

-- Add teacher_name if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'teacher_name'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN teacher_name TEXT;
  END IF;
END $$;

-- Add teacher_email if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'teacher_email'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN teacher_email TEXT;
  END IF;
END $$;

-- Add unread_by_student if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'unread_by_student'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN unread_by_student INTEGER DEFAULT 0;
  END IF;
END $$;

-- Add unread_by_teacher if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_conversations' 
    AND column_name = 'unread_by_teacher'
  ) THEN
    ALTER TABLE chat_conversations ADD COLUMN unread_by_teacher INTEGER DEFAULT 0;
  END IF;
END $$;

-- 2. ADD MISSING COLUMNS TO chat_messages (if they don't exist)

-- Add sender_name if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_messages' 
    AND column_name = 'sender_name'
  ) THEN
    ALTER TABLE chat_messages ADD COLUMN sender_name TEXT;
  END IF;
END $$;

-- 3. POPULATE EXISTING DATA WITH MISSING VALUES

-- Update student_name and student_email from auth.users
UPDATE chat_conversations cc
SET 
  student_name = COALESCE(
    au.raw_user_meta_data->>'name',
    au.raw_user_meta_data->>'full_name',
    au.email
  ),
  student_email = au.email
FROM auth.users au
WHERE cc.student_id = au.id
  AND (cc.student_name IS NULL OR cc.student_email IS NULL);

-- Update teacher_name and teacher_email from auth.users
UPDATE chat_conversations cc
SET 
  teacher_name = COALESCE(
    au.raw_user_meta_data->>'name',
    au.raw_user_meta_data->>'full_name',
    au.email
  ),
  teacher_email = au.email
FROM auth.users au
WHERE cc.teacher_id = au.id
  AND (cc.teacher_name IS NULL OR cc.teacher_email IS NULL);

-- Update sender_name in messages from auth.users
UPDATE chat_messages cm
SET sender_name = COALESCE(
  au.raw_user_meta_data->>'name',
  au.raw_user_meta_data->>'full_name',
  au.email
)
FROM auth.users au
WHERE cm.sender_id = au.id
  AND cm.sender_name IS NULL;

-- 4. MAKE COLUMNS NOT NULL (after populating data)
ALTER TABLE chat_conversations 
  ALTER COLUMN student_name SET DEFAULT '',
  ALTER COLUMN student_email SET DEFAULT '',
  ALTER COLUMN teacher_name SET DEFAULT '',
  ALTER COLUMN teacher_email SET DEFAULT '';

ALTER TABLE chat_messages
  ALTER COLUMN sender_name SET DEFAULT '';

-- 5. VERIFY CHANGES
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

-- =====================================================
-- DONE! 
-- =====================================================
-- Now try starting a chat again from the student portal
-- =====================================================
