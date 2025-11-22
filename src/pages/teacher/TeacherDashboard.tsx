import { useState } from 'react';
import { Routes, Route, Link, useLocation, Navigate, useNavigate } from 'react-router-dom';
import { 
  Home, 
  FileText, 
  ClipboardList, 
  Users, 
  MessageSquare, 
  Megaphone, 
  Settings, 
  LogOut,
  Menu,
  X,
  Wrench,
  MessageSquareText
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import TeacherHome from './TeacherHome';
import MaterialsManager from './MaterialsManager';
import AITestGenerator from './AITestGenerator';
import StudentList from './StudentList';
import ChatCenter from './ChatCenter';
import AnnouncementsManager from './AnnouncementsManager';
import SurveyManager from './SurveyManager';
import TeacherSettings from './TeacherSettings';
import AdminTools from './AdminTools';

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Check if user is a teacher
  if (user?.user_metadata?.role !== 'teacher') {
    return <Navigate to="/" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navigation = [
    { name: 'Dashboard', href: '/teacher', icon: Home },
    { name: 'Materials', href: '/teacher/materials', icon: FileText },
    { name: 'AI Test Generator', href: '/teacher/tests', icon: ClipboardList },
    { name: 'Students', href: '/teacher/students', icon: Users },
    { name: 'Chat Center', href: '/teacher/chat', icon: MessageSquare },
    { name: 'Surveys & Feedback', href: '/teacher/surveys', icon: MessageSquareText },
    { name: 'Announcements', href: '/teacher/announcements', icon: Megaphone },
    { name: 'Admin Tools', href: '/teacher/admin', icon: Wrench },
    { name: 'Settings', href: '/teacher/settings', icon: Settings },
  ];

  const isActive = (path: string) => {
    if (path === '/teacher') {
      return location.pathname === '/teacher';
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-gray-900 bg-opacity-50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-30 w-64 bg-white shadow-lg transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-between px-6 py-5 border-b">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">T</span>
              </div>
              <span className="text-xl font-bold text-gray-900">Teacher Portal</span>
            </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden text-gray-500 hover:text-gray-700"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* User info */}
          <div className="px-6 py-4 border-b bg-gray-50">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                <span className="text-indigo-700 font-semibold text-sm">
                  {user?.user_metadata?.name?.charAt(0).toUpperCase() || 'T'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {user?.user_metadata?.name || 'Teacher'}
                </p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'text-indigo-700' : 'text-gray-500'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          {/* Logout button */}
          <div className="p-4 border-t">
            <button
              onClick={handleLogout}
              className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 w-full transition-colors"
            >
              <LogOut className="h-5 w-5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Mobile header */}
        <div className="lg:hidden sticky top-0 z-10 bg-white shadow-sm px-4 py-3 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="text-gray-500 hover:text-gray-700"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="text-lg font-semibold text-gray-900">Teacher Portal</span>
          <div className="w-6" /> {/* Spacer for centering */}
        </div>

        {/* Page content */}
        <main className="min-h-screen">
          <Routes>
            <Route index element={<TeacherHome />} />
            <Route path="materials" element={<MaterialsManager />} />
            <Route path="tests" element={<AITestGenerator />} />
            <Route path="students" element={<StudentList />} />
            <Route path="chat" element={<ChatCenter />} />
            <Route path="surveys" element={<SurveyManager />} />
            <Route path="announcements" element={<AnnouncementsManager />} />
            <Route path="admin" element={<AdminTools />} />
            <Route path="settings" element={<TeacherSettings />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}
