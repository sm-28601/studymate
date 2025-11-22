import { useState, useEffect } from 'react';
import { Bell, Calendar, User } from 'lucide-react';
import { supabase } from '../lib/supabase';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

interface Announcement {
  id: string;
  teacher_id: string;
  title: string;
  content: string;
  priority: 'low' | 'medium' | 'high';
  created_at: string;
  updated_at: string;
}

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnnouncements();

    // Real-time subscription for new announcements
    const channel = supabase
      .channel('announcements_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'announcements'
        },
        (payload) => {
          console.log('Announcement change:', payload);
          if (payload.eventType === 'INSERT') {
            setAnnouncements((prev) => [payload.new as Announcement, ...prev]);
            toast.success('New announcement posted!');
          } else if (payload.eventType === 'DELETE') {
            setAnnouncements((prev) => prev.filter((a) => a.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setAnnouncements((prev) =>
              prev.map((a) => (a.id === payload.new.id ? (payload.new as Announcement) : a))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error loading announcements:', error);
        toast.error(`Error: ${error.message}`);
        throw error;
      }

      console.log('Announcements loaded successfully:', data);
      console.log('Total announcements:', data?.length || 0);
      setAnnouncements(data || []);
    } catch (error: any) {
      console.error('Error loading announcements:', error);
      toast.error(error?.message || 'Failed to load announcements');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const mins = Math.floor(diffInHours * 60);
      return mins <= 1 ? 'Just now' : `${mins} minutes ago`;
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else if (diffInHours < 168) {
      const days = Math.floor(diffInHours / 24);
      return `${days} days ago`;
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
      });
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return '🔴';
      case 'medium':
        return '🟡';
      case 'low':
        return '🔵';
      default:
        return '⚪';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <Bell className="h-8 w-8 text-indigo-600" />
          <h1 className="text-3xl font-bold text-gray-900">Announcements</h1>
        </div>
        <p className="text-gray-600">Stay updated with latest announcements from your teachers</p>
      </div>

      {/* Announcements List */}
      {announcements.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center border border-gray-100">
          <Bell className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No announcements yet</h3>
          <p className="text-gray-600">Check back later for updates from your teachers</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <div
              key={announcement.id}
              className={`bg-white rounded-lg shadow-sm border-l-4 p-6 hover:shadow-md transition-shadow ${
                announcement.priority === 'high'
                  ? 'border-red-500'
                  : announcement.priority === 'medium'
                  ? 'border-yellow-500'
                  : 'border-blue-500'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="text-xl font-semibold text-gray-900">
                      {announcement.title}
                    </h3>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium border ${getPriorityColor(
                        announcement.priority
                      )}`}
                    >
                      {getPriorityIcon(announcement.priority)} {announcement.priority.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Content */}
              <div className="mb-4">
                <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {announcement.content}
                </p>
              </div>

              {/* Footer */}
              <div className="flex items-center gap-4 text-sm text-gray-500 pt-3 border-t border-gray-100">
                <div className="flex items-center gap-1">
                  <User className="h-4 w-4" />
                  <span>Teacher</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  <span>{formatDate(announcement.created_at)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Statistics */}
      {announcements.length > 0 && (
        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow-sm p-4 text-center border border-gray-100">
            <p className="text-2xl font-bold text-gray-900">{announcements.length}</p>
            <p className="text-sm text-gray-600">Total</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 text-center border border-gray-100">
            <p className="text-2xl font-bold text-red-600">
              {announcements.filter((a) => a.priority === 'high').length}
            </p>
            <p className="text-sm text-gray-600">High Priority</p>
          </div>
          <div className="bg-white rounded-lg shadow-sm p-4 text-center border border-gray-100">
            <p className="text-2xl font-bold text-indigo-600">
              {announcements.filter(
                (a) =>
                  (new Date().getTime() - new Date(a.created_at).getTime()) /
                    (1000 * 60 * 60 * 24) <
                  7
              ).length}
            </p>
            <p className="text-sm text-gray-600">This Week</p>
          </div>
        </div>
      )}
    </div>
  );
}
