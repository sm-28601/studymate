# Quiz/Test System Setup Guide

## ✅ Implementation Complete!

The quiz system has been fully implemented. Students can now view and attempt tests created by teachers.

## 🗄️ Database Setup (REQUIRED)

**Run this SQL in Supabase SQL Editor:**

1. Go to your Supabase Dashboard: https://lxqlcmtjphlgtatimvwc.supabase.co
2. Navigate to SQL Editor
3. Copy and paste the SQL from `SETUP_TEST_SYSTEM.sql`
4. Click "Run"

This creates:
- `test_attempts` table to store student quiz submissions
- RLS policies for security
- Indexes for performance
- Permissions for students to view all tests

## 🎯 Features Implemented

### For Teachers:
- ✅ Generate AI-powered quizzes from PDF notes (already working)
- ✅ Tests automatically available to all students
- ✅ Real-time sync - students see new tests instantly

### For Students:

#### 1. **Tests Page** (`/tests`)
- View all available tests from teachers
- Two tabs: "Available Tests" and "My Attempts"
- Real-time updates when teachers create new tests
- Test cards show:
  - Title, Subject, Difficulty level
  - Number of questions and total marks
  - Duration
  - "Start Test" button

#### 2. **Test Attempt Interface**
- Full-screen quiz experience
- Progress bar showing current question
- Answer counter (X/Y answered)
- Multiple choice options (A, B, C, D)
- Previous/Next navigation
- Submit with confirmation
- Timer tracking

#### 3. **Results & Review**
- Score display with percentage
- Performance feedback (Great Job / Good Effort / Keep Practicing)
- Time taken display
- Question-by-question review:
  - Correct answers highlighted in green ✓
  - Wrong answers highlighted in red ✗
  - Explanations for each question
  - Visual indicators (CheckCircle/XCircle)

#### 4. **My Attempts History**
- View all previously attempted tests
- See scores and percentages
- Review past answers anytime
- Track progress over time
- Attempt date tracking

## 🚀 How It Works

### Workflow:
1. **Teacher creates test** in AI Test Generator
   - Uploads PDF
   - Generates quiz with Gemini AI
   - Saves to database
   
2. **Test appears for students** instantly
   - Real-time Supabase subscription
   - Toast notification: "New test available!"
   
3. **Student starts test**
   - Full-screen interface
   - Progress tracking
   - Answer selection
   
4. **Student submits**
   - Score calculated automatically
   - Saved to `test_attempts` table
   - Results displayed immediately
   
5. **Review anytime**
   - Access from "My Attempts" tab
   - See all answers with explanations
   - Track improvement

## 📊 Database Tables

### `ai_tests`
- Stores tests created by teachers
- Questions stored as JSONB
- Includes title, subject, difficulty, marks

### `test_attempts` (NEW)
- Student quiz submissions
- Answers stored as JSONB
- Score, time taken, attempt date
- Links to test and student

## 🔒 Security (RLS Policies)

- ✅ Students can view ALL tests
- ✅ Students can only view/insert their OWN attempts
- ✅ Teachers can view attempts for THEIR tests
- ✅ No cross-student data access
- ✅ Authenticated users only

## 🎨 UI/UX Features

- **Color-coded performance:**
  - Green (70%+): Great Job!
  - Yellow (40-69%): Good Effort!
  - Red (<40%): Keep Practicing!

- **Responsive design:**
  - Mobile-friendly
  - Full-screen test mode
  - Card-based layouts

- **Smart formatting:**
  - Time: "5m 32s"
  - Dates: "Attempted on Nov 18, 2025"
  - Percentages: "85.5%"

## 📱 Navigation

New "Tests" link added to student navbar (ClipboardList icon)

## ✅ Testing Checklist

### Teacher:
1. Login as teacher
2. Go to AI Test Generator
3. Upload PDF and generate test
4. Save to library

### Student:
1. Login as student
2. Click "Tests" in navbar
3. See the generated test in "Available Tests"
4. Click "Start Test"
5. Answer questions
6. Submit test
7. View results with explanations
8. Check "My Attempts" tab

## 🌐 Running

Server is running on: **http://localhost:5174/**

## 🔧 Troubleshooting

### Tests not showing for students?
1. Check if `SETUP_TEST_SYSTEM.sql` has been run in Supabase
2. Verify RLS policies are created
3. Check browser console for errors

### Can't submit test?
1. Ensure `test_attempts` table exists
2. Check if student is authenticated
3. Verify RLS policies allow INSERT

### Real-time not working?
1. Check Supabase Realtime is enabled
2. Verify subscription in browser console
3. Refresh page

## 📝 Notes

- Students can only attempt each test ONCE
- Once attempted, test moves to "My Attempts" tab
- Teachers can create unlimited tests
- All tests are visible to all students
- Explanations help students learn from mistakes

---

**Everything is ready to use! Just run the SQL setup and start testing.** 🎉
