-- =====================================================
-- FIX CHAT_MESSAGES TABLE SCHEMA
-- =====================================================
-- Remove receiver_id constraint since we don't use it
-- (we determine receiver from conversation participants)
-- =====================================================

-- 1. MAKE receiver_id NULLABLE (if it exists)
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'chat_messages' 
    AND column_name = 'receiver_id'
  ) THEN
    ALTER TABLE chat_messages ALTER COLUMN receiver_id DROP NOT NULL;
  END IF;
END $$;

-- 2. OR DROP receiver_id column entirely (recommended)
-- Uncomment if you want to remove it completely
-- ALTER TABLE chat_messages DROP COLUMN IF EXISTS receiver_id;

-- 3. ENSURE sender_name column exists and is nullable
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

-- 4. VERIFY SCHEMA
SELECT 'chat_messages columns:' as info;
SELECT 
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_name = 'chat_messages'
ORDER BY ordinal_position;

-- =====================================================
-- DONE!
-- =====================================================
-- Now try sending a message again
-- =====================================================
