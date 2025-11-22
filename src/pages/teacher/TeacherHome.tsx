import { useEffect, useState } from 'react';
import { Users, FileText, ClipboardList, MessageSquare, TrendingUp, Calendar } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { TeacherStats } from '../../types/teacher';
import LoadingSpinner from '../../components/LoadingSpinner';
import { supabase } from '../../lib/supabase';

export default function TeacherHome() {
  const { user } = useAuth();
  const [stats, setStats] = useState<TeacherStats>({
    total_students: 0,
    total_materials: 0,
    total_tests: 0,
    unread_messages: 0,
    active_students_today: 0,
    materials_uploaded_this_week: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [recentActivity] = useState<any[]>([]);

  useEffect(() => {
    loadDashboardData();
  }, [user]);

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);
      
      // Calculate date for weekly stats
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weekAgoISO = weekAgo.toISOString();
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayISO = today.toISOString();

      // Fetch total students count
      const { count: studentsCount } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true });

      // Fetch total materials count for this teacher
      const { count: materialsCount } = await supabase
        .from('teacher_materials')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', user?.id);

      // Fetch total tests count for this teacher
      const { count: testsCount } = await supabase
        .from('ai_tests')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', user?.id);

      // Fetch materials uploaded this week
      const { count: weeklyMaterialsCount } = await supabase
        .from('teacher_materials')
        .select('*', { count: 'exact', head: true })
        .eq('teacher_id', user?.id)
        .gte('created_at', weekAgoISO);

      // Fetch active students today (students with last_active today)
      const { count: activeStudentsCount } = await supabase
        .from('students')
        .select('*', { count: 'exact', head: true })
        .gte('last_active', todayISO);

      // Fetch unread messages count
      const { count: unreadCount } = await supabase
        .from('chat_messages')
        .select('*', { count: 'exact', head: true })
        .eq('is_read', false)
        .eq('receiver_id', user?.id);

      setStats({
        total_students: studentsCount || 0,
        total_materials: materialsCount || 0,
        total_tests: testsCount || 0,
        unread_messages: unreadCount || 0,
        active_students_today: activeStudentsCount || 0,
        materials_uploaded_this_week: weeklyMaterialsCount || 0,
      });

    } catch (error) {
      console.error('Error loading dashboard data:', error);
      // Set to 0 if there's an error (tables might not exist yet)
      setStats({
        total_students: 0,
        total_materials: 0,
        total_tests: 0,
        unread_messages: 0,
        active_students_today: 0,
        materials_uploaded_this_week: 0,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    {
      name: 'Total Students',
      value: stats.total_students,
      icon: Users,
      color: 'bg-blue-500',
      bgColor: 'bg-blue-50',
      textColor: 'text-blue-700',
    },
    {
      name: 'Materials Uploaded',
      value: stats.total_materials,
      icon: FileText,
      color: 'bg-green-500',
      bgColor: 'bg-green-50',
      textColor: 'text-green-700',
    },
    {
      name: 'Tests Generated',
      value: stats.total_tests,
      icon: ClipboardList,
      color: 'bg-purple-500',
      bgColor: 'bg-purple-50',
      textColor: 'text-purple-700',
    },
    {
      name: 'Unread Messages',
      value: stats.unread_messages,
      icon: MessageSquare,
      color: 'bg-orange-500',
      bgColor: 'bg-orange-50',
      textColor: 'text-orange-700',
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.user_metadata?.name || 'Teacher'}!
        </h1>
        <p className="text-gray-600 mt-2">Here's what's happening with your classes today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.name}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                </div>
                <div className={`${stat.bgColor} p-3 rounded-lg`}>
                  <Icon className={`h-6 w-6 ${stat.textColor}`} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <QuickActionCard
          title="Upload Material"
          description="Share new study resources with students"
          icon={FileText}
          href="/teacher/materials"
          color="bg-blue-500"
        />
        <QuickActionCard
          title="Generate Test"
          description="Create AI-powered tests instantly"
          icon={ClipboardList}
          href="/teacher/tests"
          color="bg-purple-500"
        />
        <QuickActionCard
          title="Message Students"
          description="Connect with your students"
          icon={MessageSquare}
          href="/teacher/chat"
          color="bg-green-500"
        />
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Recent Activity</h2>
          <Calendar className="h-5 w-5 text-gray-400" />
        </div>
        
        {recentActivity.length === 0 ? (
          <div className="text-center py-12">
            <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No recent activity yet.</p>
            <p className="text-sm text-gray-400 mt-2">
              Your activity will appear here once you start using the platform.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentActivity.map((activity, index) => (
              <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex-shrink-0 w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-5 w-5 text-indigo-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{activity.title}</p>
                  <p className="text-sm text-gray-500 mt-1">{activity.description}</p>
                </div>
                <span className="text-xs text-gray-400">{activity.time}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  href: string;
  color: string;
}

function QuickActionCard({ title, description, icon: Icon, href, color }: QuickActionCardProps) {
  return (
    <a
      href={href}
      className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md transition-all hover:scale-105 group"
    >
      <div className={`${color} w-12 h-12 rounded-lg flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
        <Icon className="h-6 w-6 text-white" />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </a>
  );
}
