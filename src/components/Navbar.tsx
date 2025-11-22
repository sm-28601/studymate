import { Link, useLocation } from 'react-router-dom';
import { BarChart2, CheckSquare, Home, MessageCircle, Bot, User, LogOut, FileText, ClipboardList, Bell, MessageSquareText, ThumbsUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

export default function Navbar() {
  const location = useLocation();
  const { user, logout } = useAuth();
  
  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    toast.success('Logged out successfully');
  };
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 
      px-4 py-2 z-30 
      md:top-0 md:bottom-auto md:right-auto md:h-screen md:w-64 
      md:border-t-0 md:border-r md:flex md:flex-col">

      {/* Logo */}
      <div className="hidden md:flex items-center h-20 px-4">
        <h1 className="text-2xl font-bold text-indigo-600">StudyMate</h1>
      </div>

      {/* User info */}
      {user && (
        <div className="hidden md:block px-4 py-4 border-b">
          <div className="font-medium">{user.user_metadata.name}</div>
          <div className="text-sm text-gray-500">{user.email}</div>
        </div>
      )}

      {/* NAV ITEMS */}
      <ul className="flex overflow-x-auto md:flex-col md:space-y-2 md:mt-6 
        md:overflow-y-auto md:overflow-x-hidden md:flex-1 md:px-2 
        scrollbar-hide pb-20 md:pb-6">
        
        <NavItem to="/" icon={<Home />} label="Dashboard" isActive={isActive('/')} />
        <NavItem to="/tasks" icon={<CheckSquare />} label="Tasks" isActive={isActive('/tasks')} />
        <NavItem to="/chat" icon={<MessageCircle />} label="Chat" isActive={isActive('/chat')} />
        <NavItem to="/materials" icon={<FileText />} label="Materials" isActive={isActive('/materials')} />
        <NavItem to="/tests" icon={<ClipboardList />} label="Tests" isActive={isActive('/tests')} />
        <NavItem to="/announcements" icon={<Bell />} label="Announcements" isActive={isActive('/announcements')} />
        <NavItem to="/surveys" icon={<MessageSquareText />} label="Surveys" isActive={isActive('/surveys')} />
        <NavItem to="/feedback" icon={<ThumbsUp />} label="Feedback" isActive={isActive('/feedback')} />
        <NavItem to="/analytics" icon={<BarChart2 />} label="Analytics" isActive={isActive('/analytics')} />
        <NavItem to="/ai-assistant" icon={<Bot />} label="AI Assistant" isActive={isActive('/ai-assistant')} />
        <NavItem to="/profile" icon={<User />} label="Profile" isActive={isActive('/profile')} />
      </ul>

      {/* LOGOUT BUTTON */}
      {user && (
        <div className="hidden md:block px-4 py-4 border-t bg-white">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full p-3 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut />
            <span>Logout</span>
          </button>
        </div>
      )}
    </nav>
  );
}

function NavItem({ to, icon, label, isActive }: { to: string; icon: React.ReactNode; label: string; isActive: boolean }) {
  return (
    <li className="flex-shrink-0">
      <Link
        to={to}
        className={`flex items-center gap-3 p-3 rounded-lg transition-colors whitespace-nowrap
          ${isActive 
            ? 'text-indigo-600 bg-indigo-50' 
            : 'text-gray-600 hover:bg-gray-100'}`}
      >
        {icon}
        <span className="hidden md:inline">{label}</span>
      </Link>
    </li>
  );
}
