# Teacher Dashboard - Complete Guide

## 🎯 Overview

The Teacher Dashboard is a comprehensive teaching platform built into StudyMate that provides teachers with all the tools they need to manage students, share materials, create AI-powered tests, communicate with students, and make announcements.

## ✨ Features

### 1. **Dashboard Home**
- Quick stats overview (students, materials, tests, messages)
- Recent activity feed
- Quick action cards for common tasks
- Clean, modern UI with real-time updates

### 2. **Materials Manager**
- Upload study materials (PDF, DOC, PPT, images, videos)
- Organize materials by subject and grade level
- Search and filter materials
- Download and delete materials
- File size limit: 50MB per file
- Drag-and-drop file upload

### 3. **AI Test Generator**
- Generate tests using Google Gemini AI
- Customize by subject, topic, difficulty, and question count
- Multiple question types: multiple choice, true/false, short answer, essay
- Edit and review generated questions
- Download tests as text files
- View detailed test breakdowns with answers and explanations

### 4. **Student List**
- View all enrolled students
- See student stats (study hours, completed tasks)
- Search and filter students
- Quick message access
- Student grade levels and enrollment dates

### 5. **Chat Center**
- WhatsApp-style real-time messaging
- Individual conversations with each student
- Message read receipts (✓ sent, ✓✓ read)
- File attachment support
- Real-time updates using Supabase subscriptions
- Unread message counters
- Search conversations

### 6. **Announcements Manager**
- Create announcements for students
- Priority levels (low, normal, high)
- Target specific grades or all students
- Edit and delete announcements
- Rich text support
- Timestamp tracking

### 7. **Settings**
- Update profile information
- Change password
- Notification preferences
- Email and push notification controls
- Appearance settings (coming soon)

## 🚀 Getting Started

### Prerequisites
1. Supabase account and project
2. Google Gemini API key
3. Node.js and npm installed

### Step 1: Database Setup

1. Go to your Supabase project
2. Navigate to SQL Editor
3. Open `TEACHER_DATABASE_SCHEMA.md`
4. Copy the SQL schema
5. Paste and run in SQL Editor
6. This creates all necessary tables with Row Level Security

### Step 2: Storage Setup

1. Go to Supabase Storage
2. Create two buckets:
   - **materials**: Public bucket for study materials
   - **chat-files**: Private bucket for chat attachments

3. Set up storage policies (in each bucket's policies tab):

**Materials Bucket Policies:**
```sql
-- Allow teachers to upload
CREATE POLICY "Teachers can upload materials"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'materials' AND auth.jwt()->>'role' = 'teacher');

-- Allow everyone to download
CREATE POLICY "Anyone can download materials"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'materials');
```

**Chat Files Bucket Policies:**
```sql
-- Allow authenticated users to upload
CREATE POLICY "Users can upload chat files"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'chat-files');

-- Allow users to view their conversation files
CREATE POLICY "Users can view their chat files"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'chat-files');
```

### Step 3: Environment Variables

Create or update `.env` file:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
VITE_GEMINI_API_KEY=your-gemini-api-key
```

### Step 4: Install Dependencies

```bash
npm install
```

### Step 5: Run the Application

```bash
npm run dev
```

## 👤 Creating Teacher Accounts

### Option 1: During Signup
1. Go to `/signup`
2. Fill in the form
3. Select "Teacher" role
4. Complete signup

### Option 2: Manual Database Update
If you already have an account, update the role in Supabase:

1. Go to Supabase Authentication
2. Find your user
3. Click to edit
4. In "User Metadata", add:
```json
{
  "role": "teacher",
  "name": "Your Name"
}
```

## 🔐 Authentication & Routing

- Teachers are automatically redirected to `/teacher` dashboard
- Students cannot access teacher routes (protected by role check)
- Teachers cannot access student dashboard
- Logout redirects to login page

## 📱 Using the Dashboard

### Uploading Materials

1. Go to Materials Manager
2. Click "Upload Material"
3. Fill in details:
   - Title (required)
   - Description (optional)
   - Subject
   - Grade level
   - File (required, max 50MB)
4. Click "Upload"
5. Material appears in grid view

### Generating Tests

1. Go to AI Test Generator
2. Click "Generate Test"
3. Fill in parameters:
   - Test title
   - Subject
   - Topic (what the test is about)
   - Grade level
   - Difficulty (easy/medium/hard)
   - Number of questions (5-50)
4. Click "Generate"
5. Wait for AI to create test (takes 5-10 seconds)
6. View, download, or edit the generated test

### Chatting with Students

1. Go to Chat Center
2. Select a student from the conversations list
3. Type your message
4. Press Send or hit Enter
5. Messages update in real-time
6. See read receipts (✓ = sent, ✓✓ = read)

### Creating Announcements

1. Go to Announcements
2. Click "New Announcement"
3. Enter title and content
4. Set priority (low/normal/high)
5. Choose target audience (all students or specific grade)
6. Click "Publish"
7. Students will see the announcement

## 🎨 UI Components

All components are built with:
- **React** + **TypeScript**
- **Tailwind CSS** for styling
- **lucide-react** for icons
- **react-hot-toast** for notifications
- **Supabase** for backend
- **Google Gemini AI** for test generation

## 📊 Features Overview

| Feature | Status | Description |
|---------|--------|-------------|
| Dashboard Home | ✅ Complete | Stats, quick actions, activity feed |
| Materials Manager | ✅ Complete | Upload, organize, download materials |
| AI Test Generator | ✅ Complete | Generate tests with Gemini AI |
| Student List | ✅ Complete | View and manage students |
| Chat Center | ✅ Complete | Real-time messaging system |
| Announcements | ✅ Complete | Post updates for students |
| Settings | ✅ Complete | Profile, notifications, preferences |

## 🔧 Customization

### Changing Colors

Edit the theme in `TeacherDashboard.tsx`:
- Primary color: `indigo-600` → Change to your preferred color
- Sidebar: Currently white, can be customized
- Icons: Using lucide-react, easily replaceable

### Adding New Sections

1. Create new component in `src/pages/teacher/`
2. Add route in `TeacherDashboard.tsx`
3. Add navigation item to sidebar
4. Create corresponding database table if needed

## 🐛 Troubleshooting

### "Materials not loading"
- Check Supabase connection
- Verify storage bucket is created
- Check browser console for errors

### "AI Test generation failed"
- Verify Gemini API key is correct
- Check API quota limits
- Ensure topic is clear and specific

### "Chat not updating in real-time"
- Check Supabase Realtime is enabled
- Verify chat_messages table is in publication
- Check browser console for subscription errors

### "Students can access teacher dashboard"
- Verify user role is set correctly in auth metadata
- Check App.tsx routing logic
- Clear browser cache and try again

## 📝 Database Tables

- `students` - Student profiles and stats
- `teacher_materials` - Uploaded study materials
- `ai_tests` - AI-generated tests
- `chat_conversations` - Chat conversation metadata
- `chat_messages` - Individual chat messages
- `announcements` - Teacher announcements

## 🔒 Security

- All tables have Row Level Security (RLS) enabled
- Teachers can only access their own data
- Students can view but not edit teacher content
- Chat messages are private to participants
- File uploads are validated for size and type

## 🚀 Future Enhancements

- [ ] Bulk student import
- [ ] Test analytics and student performance tracking
- [ ] Calendar integration for scheduling
- [ ] Video conferencing integration
- [ ] Assignment grading system
- [ ] Parent portal
- [ ] Mobile app

## 📞 Support

For issues or questions:
1. Check the database schema setup
2. Verify environment variables
3. Check Supabase logs
4. Review browser console errors

## 📄 License

Part of the StudyMate application.
