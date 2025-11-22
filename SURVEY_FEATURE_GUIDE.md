# Survey & Feedback System - Setup Guide

## 📋 Overview
The Survey & Feedback system allows teachers to create surveys, quizzes, and feedback forms that students can fill out. All responses are stored in the database and can be viewed by teachers.

## 🚀 Features

### For Teachers:
- ✅ Create unlimited surveys, feedback forms, and quizzes
- ✅ Multiple question types:
  - Multiple Choice
  - Rating (1-5 stars)
  - Text Answer
  - Yes/No
- ✅ Set deadlines for surveys
- ✅ Make surveys anonymous or named
- ✅ Target all students or specific grades
- ✅ View all responses in real-time
- ✅ Activate/deactivate surveys
- ✅ Delete surveys and responses
- ✅ View statistics (total surveys, active surveys, response count, avg response rate)

### For Students:
- ✅ View all active surveys
- ✅ Fill out surveys with different question types
- ✅ See completed surveys
- ✅ Submit responses once per survey
- ✅ Anonymous responses (when enabled by teacher)
- ✅ View deadlines
- ✅ Stats dashboard (available, completed, total)

## 📦 Database Setup

### Step 1: Run SQL Script
1. Open Supabase Dashboard
2. Go to **SQL Editor**
3. Open the file `SETUP_SURVEYS.sql` from your project
4. Copy and paste the entire content
5. Click **Run**

### Step 2: Enable Realtime
1. Go to **Database** → **Replication**
2. Find and enable these tables:
   - ✅ `surveys`
   - ✅ `survey_responses`
3. Click **Save**

## 🗄️ Database Schema

### `surveys` Table
```sql
- id (UUID, Primary Key)
- teacher_id (UUID, Foreign Key to auth.users)
- teacher_name (TEXT)
- title (TEXT)
- description (TEXT, optional)
- type (TEXT: 'survey' | 'feedback' | 'quiz')
- questions (JSONB array)
- is_active (BOOLEAN)
- is_anonymous (BOOLEAN)
- deadline (TIMESTAMP, optional)
- target_audience (TEXT: 'all' | 'specific_grade' | 'specific_students')
- grade_level (TEXT, optional)
- student_ids (TEXT[], optional)
- total_responses (INTEGER)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)
```

### `survey_responses` Table
```sql
- id (UUID, Primary Key)
- survey_id (UUID, Foreign Key to surveys)
- student_id (UUID, Foreign Key to auth.users)
- student_name (TEXT, null if anonymous)
- student_email (TEXT, null if anonymous)
- answers (JSONB array)
- submitted_at (TIMESTAMP)
- UNIQUE constraint on (survey_id, student_id) - one response per student
```

## 🎯 Usage Guide

### For Teachers

#### Creating a Survey
1. Go to **Teacher Dashboard** → **Surveys & Feedback**
2. Click **Create Survey**
3. Fill in:
   - Title (required)
   - Description (optional)
   - Type (Survey/Feedback/Quiz)
   - Deadline (optional)
   - Target Audience
   - Anonymous toggle
4. Add questions:
   - Click **Add Question**
   - Enter question text
   - Choose question type
   - Set if required
   - Add options (for multiple choice)
5. Click **Create Survey**

#### Managing Surveys
- **View Responses**: Click the bar chart icon
- **Activate/Deactivate**: Click the eye icon
- **Delete**: Click the trash icon

#### Viewing Responses
- Click on any survey's response icon
- See all student responses
- Anonymous surveys hide student names
- Filter and analyze feedback

### For Students

#### Taking a Survey
1. Go to **Student Dashboard** → **Surveys**
2. Browse **Active Surveys** section
3. Click **Start** on any survey
4. Answer all required questions
5. Click **Submit Survey**

#### Question Types
- **Multiple Choice**: Select one option
- **Rating**: Click stars (1-5)
- **Text Answer**: Type your response
- **Yes/No**: Select one option

## 🔒 Security & Permissions

### Row Level Security (RLS) Policies:
- ✅ Teachers can only manage their own surveys
- ✅ Teachers can only view responses to their surveys
- ✅ Students can view active surveys
- ✅ Students can submit one response per survey
- ✅ Students can only view their own responses
- ✅ Anonymous responses don't store student info

## 📱 Navigation

### Teacher Portal
Path: `/teacher/surveys`
Icon: MessageSquareText
Location: Sidebar between Chat Center and Announcements

### Student Portal
Path: `/surveys`
Icon: MessageSquareText
Location: Navbar between Announcements and Analytics

## 🎨 UI Components

### Teacher Components
- **SurveyManager.tsx**: Main management page
  - Survey creation modal
  - Survey list with stats
  - Response viewing modal
  - Question builder

### Student Components
- **Surveys.tsx**: Student survey page
  - Active surveys list
  - Completed surveys list
  - Survey form with all question types
  - Stats cards

## 🔄 Real-time Updates
- New surveys appear instantly for students
- Response counts update live for teachers
- Survey status changes sync immediately

## 📊 Statistics Tracked
- Total surveys created
- Active surveys count
- Total responses received
- Average response rate
- Student completion tracking

## 🧪 Testing

### Test as Teacher:
1. Login with teacher account
2. Create a test survey with all question types
3. Set it to active
4. Verify it appears in the list

### Test as Student:
1. Login with student account
2. Navigate to Surveys page
3. Verify survey appears
4. Fill and submit
5. Check completed section

### Verify Database:
1. Check Supabase Table Editor
2. `surveys` table should have your survey
3. `survey_responses` table should have submission
4. Verify JSON structure of questions and answers

## 🐛 Troubleshooting

### Survey not appearing for students?
- Check if survey `is_active` is true
- Verify deadline hasn't passed
- Check target_audience settings

### Can't submit response?
- Check if student already submitted (unique constraint)
- Verify all required questions are answered
- Check student authentication

### Responses not showing?
- Enable Realtime replication for tables
- Check RLS policies are created
- Verify teacher_id matches in survey

## 📝 Example Data

### Sample Survey JSON:
```json
{
  "title": "Course Feedback - Semester 1",
  "description": "Please share your thoughts on the course",
  "type": "feedback",
  "questions": [
    {
      "id": "q1",
      "question": "How would you rate the course content?",
      "type": "rating",
      "is_required": true
    },
    {
      "id": "q2",
      "question": "What did you like most?",
      "type": "text",
      "is_required": true
    },
    {
      "id": "q3",
      "question": "Would you recommend this course?",
      "type": "yes_no",
      "is_required": true
    }
  ]
}
```

## 🎓 Best Practices

1. **Survey Design**:
   - Keep surveys short (5-10 questions)
   - Mix question types for engagement
   - Use clear, concise language
   - Mark only critical questions as required

2. **Anonymity**:
   - Use anonymous for honest feedback
   - Use named for accountability

3. **Deadlines**:
   - Set reasonable deadlines
   - Send reminders before deadline

4. **Analysis**:
   - Review responses regularly
   - Look for patterns
   - Act on feedback

## 📞 Support
For issues or questions about the survey system, contact your system administrator or check the project documentation.

---

**Version**: 1.0.0  
**Last Updated**: November 2025
