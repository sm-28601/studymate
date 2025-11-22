// Teacher-specific types
export interface TeacherMaterial {
  id: string;
  teacher_id: string;
  title: string;
  description?: string;
  file_url: string;
  file_name: string;
  file_type: string;
  file_size: number;
  subject?: string;
  grade_level?: string;
  created_at: string;
  updated_at: string;
}

export interface AITest {
  id: string;
  teacher_id: string;
  title: string;
  subject: string;
  grade_level?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: TestQuestion[];
  total_marks: number;
  duration_minutes?: number;
  created_at: string;
  updated_at: string;
}

export interface TestQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer' | 'essay';
  options?: string[];
  correct_answer: string;
  marks: number;
  explanation?: string;
}

export interface Student {
  id: string;
  user_id: string;
  name: string;
  email: string;
  avatar?: string;
  grade_level?: string;
  enrolled_at: string;
  last_active?: string;
  total_study_hours?: number;
  completed_tasks?: number;
  current_streak?: number;
}

export interface ChatConversation {
  id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_email: string;
  student_id: string;
  student_name: string;
  student_email: string;
  student_avatar?: string;
  last_message?: string;
  last_message_at?: string;
  unread_by_student: number;
  unread_by_teacher: number;
  created_at: string;
  updated_at: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  message: string;
  file_url?: string;
  file_name?: string;
  is_read: boolean;
  created_at: string;
}

export interface Announcement {
  id: string;
  teacher_id: string;
  title: string;
  content: string;
  priority: 'low' | 'normal' | 'high';
  target_audience: 'all' | 'specific_grade' | 'specific_students';
  grade_level?: string;
  student_ids?: string[];
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeacherStats {
  total_students: number;
  total_materials: number;
  total_tests: number;
  unread_messages: number;
  active_students_today: number;
  materials_uploaded_this_week: number;
}

export interface TeacherProfile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  avatar?: string;
  bio?: string;
  subjects: string[];
  grade_levels: string[];
  joined_at: string;
}

export interface Survey {
  id: string;
  teacher_id: string;
  teacher_name: string;
  title: string;
  description?: string;
  type: 'survey' | 'feedback' | 'quiz';
  questions: SurveyQuestion[];
  is_active: boolean;
  is_anonymous: boolean;
  deadline?: string;
  target_audience: 'all' | 'specific_grade' | 'specific_students';
  grade_level?: string;
  student_ids?: string[];
  total_responses: number;
  created_at: string;
  updated_at: string;
}

export interface SurveyQuestion {
  id: string;
  question: string;
  type: 'multiple_choice' | 'rating' | 'text' | 'yes_no';
  options?: string[];
  is_required: boolean;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  student_id: string;
  student_name?: string;
  student_email?: string;
  answers: SurveyAnswer[];
  submitted_at: string;
}

export interface SurveyAnswer {
  question_id: string;
  question: string;
  answer: string | number;
  question_type: string;
}
