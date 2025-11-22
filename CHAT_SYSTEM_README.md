# 💬 Real-Time Chat System Setup Guide

## Overview
The chat system enables **real-time messaging** between students and teachers with live sync across both portals.

## Features
✅ **Real-time messaging** with Supabase Realtime  
✅ **Student-to-Teacher** communication  
✅ **Read receipts** (single check = sent, double check = read)  
✅ **Conversation threads** with last message preview  
✅ **Search conversations** and teachers  
✅ **Start new chats** from teacher list  
✅ **Unread message counts**  
✅ **Auto-scrolling** to latest messages  
✅ **Mobile responsive** design  

## Database Setup

### Step 1: Run SQL Script
1. Open **Supabase Dashboard** at https://lxqlcmtjphlgtatimvwc.supabase.co
2. Navigate to **SQL Editor**
3. Copy and paste the content from `SETUP_CHAT_SYSTEM.sql`
4. Click **Run** to execute

### Step 2: Enable Realtime
1. Go to **Database** > **Replication** in Supabase Dashboard
2. Enable **Realtime** for these tables:
   - ✅ `chat_conversations`
   - ✅ `chat_messages`
3. Click **Save** to apply changes

## Tables Created

### 1. `chat_conversations`
Stores conversation threads between students and teachers.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `student_id` | UUID | Reference to student user |
| `teacher_id` | UUID | Reference to teacher user |
| `last_message` | TEXT | Preview of last message |
| `last_message_at` | TIMESTAMP | When last message was sent |
| `created_at` | TIMESTAMP | Conversation start time |
| `updated_at` | TIMESTAMP | Last update time |

**Unique Constraint:** One conversation per student-teacher pair

### 2. `chat_messages`
Stores individual messages within conversations.

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `conversation_id` | UUID | Reference to conversation |
| `sender_id` | UUID | Who sent the message |
| `sender_type` | TEXT | 'student' or 'teacher' |
| `message` | TEXT | Message content |
| `attachment_url` | TEXT | File attachment (future) |
| `is_read` | BOOLEAN | Read status |
| `created_at` | TIMESTAMP | When message was sent |

## Student Portal Features

### Navigation
- **Replaced:** `/subjects` with `/chat`
- **Icon:** MessageCircle (chat bubble)
- **Label:** "Chat"

### Chat Interface

#### Left Sidebar
- **My Chats Tab:** View existing conversations
- **New Chat Button:** Browse all teachers
- **Search Bar:** Filter conversations or teachers
- **Conversation Cards:**
  - Teacher name and avatar
  - Last message preview
  - Timestamp
  - Unread count badge

#### Chat Area
- **Header:** Teacher name and role
- **Messages:**
  - Student messages: Right-aligned, indigo background
  - Teacher messages: Left-aligned, white background
  - Timestamps on all messages
  - Read receipts on student messages (✓ = sent, ✓✓ = read)
- **Input:**
  - Text field for typing
  - Attachment button (placeholder for future)
  - Send button

### How Students Use It

1. **Start New Chat:**
   - Click "New Chat" button
   - Search for teacher by name
   - Click teacher card to start conversation

2. **Send Message:**
   - Type in the input field
   - Press Enter or click Send button
   - Message appears instantly with sending animation

3. **View Conversations:**
   - Click "My Chats" to see all conversations
   - Unread messages show with badge count
   - Click conversation to view messages

## Teacher Portal Features

### Existing ChatCenter
The teacher chat interface (`/teacher/chat`) is already built and works with the same database tables.

### Features for Teachers
- View all student conversations
- Search students by name
- Send and receive messages in real-time
- See read receipts
- Automatic conversation updates

## Technical Implementation

### Real-time Sync
```typescript
// Supabase Realtime subscription for new messages
const channel = supabase
  .channel(`messages:${conversationId}`)
  .on('postgres_changes', {
    event: 'INSERT',
    schema: 'public',
    table: 'chat_messages',
    filter: `conversation_id=eq.${conversationId}`
  }, (payload) => {
    // Add new message to chat
  })
  .subscribe();
```

### Security (RLS Policies)
- Students can only view/create their own conversations
- Teachers can only view conversations where they're the teacher
- Messages are filtered by conversation membership
- Auto-update triggers maintain conversation state

### Message Sending
```typescript
// Insert message into database
await supabase.from('chat_messages').insert({
  conversation_id: selectedConversation.id,
  sender_id: user?.id,
  sender_type: 'student', // or 'teacher'
  message: newMessage.trim()
});
```

### Auto-Update Trigger
When a new message is inserted, a database trigger automatically:
- Updates `last_message` in the conversation
- Updates `last_message_at` timestamp
- Updates `updated_at` timestamp

## Current State

### ✅ Completed
- Student Chat page (`/chat`) created
- Teacher ChatCenter integration
- Database schema designed
- RLS policies configured
- Real-time subscriptions setup
- Navigation updated (Subjects → Chat)
- UI/UX with read receipts and timestamps
- Search functionality
- Mobile responsive design

### ⚠️ Pending
- **Run SQL script** in Supabase
- **Enable Realtime** for tables
- Test end-to-end messaging
- (Optional) Add file attachments
- (Optional) Add typing indicators

## Testing Checklist

After running the SQL script:

### Student Portal
- [ ] Navigate to /chat page
- [ ] Click "New Chat" button
- [ ] See list of teachers
- [ ] Select a teacher to start conversation
- [ ] Send a test message
- [ ] Message appears in chat
- [ ] Check "My Chats" shows conversation

### Teacher Portal
- [ ] Navigate to /teacher/chat
- [ ] See student conversation appear
- [ ] Send reply message
- [ ] Student receives message in real-time

### Real-time Sync
- [ ] Open student chat in one window
- [ ] Open teacher chat in another window
- [ ] Send message from student → appears for teacher
- [ ] Send message from teacher → appears for student
- [ ] Check read receipts update

## Troubleshooting

### Messages not appearing?
1. Check browser console for errors
2. Verify Realtime is enabled in Supabase
3. Check RLS policies are active
4. Ensure user is authenticated

### Can't start conversation?
1. Verify teachers exist in profiles table with `role='teacher'`
2. Check student has valid auth.uid()
3. Review RLS policy for INSERT on chat_conversations

### Realtime not working?
1. Enable Realtime in Supabase Dashboard
2. Check subscription is active in browser console
3. Verify filter matches conversation_id

## Next Steps

1. **Run the SQL:** Execute `SETUP_CHAT_SYSTEM.sql` in Supabase
2. **Enable Realtime:** Turn on replication for chat tables
3. **Test messaging:** Send messages between student and teacher
4. **Optional enhancements:**
   - File attachments
   - Typing indicators
   - Message deletion
   - Conversation archiving
   - Push notifications

## Support

If you encounter issues:
- Check Supabase logs in Dashboard
- Review browser console for errors
- Verify database schema matches expected structure
- Test RLS policies with sample queries
