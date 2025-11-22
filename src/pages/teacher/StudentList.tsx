import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Mail, User, TrendingUp, Clock } from 'lucide-react';
import type { Student } from '../../types/teacher';
import LoadingSpinner from '../../components/LoadingSpinner';
import { supabase } from '../../lib/supabase';

export default function StudentList() {
  const navigate = useNavigate();
  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadStudents();
  }, []);

  const loadStudents = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Map database fields to Student type
      const mappedStudents: Student[] = (data || []).map((student: any) => ({
        id: student.id,
        user_id: student.id, // Use same ID as user_id
        name: student.full_name,
        email: student.email,
        grade_level: student.grade_level,
        enrolled_at: student.enrollment_date || student.created_at,
        last_active: student.last_active,
        total_study_hours: student.study_hours || 0,
        completed_tasks: student.tasks_completed || 0,
        current_streak: student.current_streak || 0,
      }));
      
      setStudents(mappedStudents);
    } catch (error) {
      console.error('Error loading students:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredStudents = students.filter(student =>
    student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    student.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSendMessage = (student: Student) => {
    // Navigate to chat with student info in URL state
    navigate('/teacher/chat', { 
      state: { 
        studentId: student.id,
        studentName: student.name,
        studentEmail: student.email
      } 
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Students</h1>
        <p className="text-gray-600 mt-2">View and manage your students</p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6 border border-gray-100">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search students..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Students Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStudents.map((student) => (
          <div key={student.id} className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <User className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{student.name}</h3>
                  <p className="text-sm text-gray-500">{student.email}</p>
                </div>
              </div>
            </div>

            {student.grade_level && (
              <div className="mb-4">
                <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                  Grade {student.grade_level}
                </span>
              </div>
            )}

            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 flex items-center">
                  <Clock className="h-4 w-4 mr-1" />
                  Study Hours
                </span>
                <span className="font-medium text-gray-900">{student.total_study_hours || 0}h</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 flex items-center">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  Tasks Done
                </span>
                <span className="font-medium text-gray-900">{student.completed_tasks || 0}</span>
              </div>
            </div>

            <button 
              onClick={() => handleSendMessage(student)}
              className="w-full mt-4 inline-flex items-center justify-center px-4 py-2 border border-indigo-600 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors"
            >
              <Mail className="h-4 w-4 mr-2" />
              Send Message
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
