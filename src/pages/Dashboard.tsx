import { useState, useEffect } from 'react';
import { StudySession, StudyStreak, Subject } from '../types';
import PomodoroTimer from '../components/PomodoroTimer';
import StudyStreakComponent from '../components/StudyStreak';
import FocusMode from '../components/FocusMode';
import LoadingSpinner from '../components/LoadingSpinner';
import { GraduationCap, FileText, ArrowRight, Bell } from 'lucide-react';
import { getFromStorage, setToStorage } from '../utils/storage';
import { supabase } from '../lib/supabase';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [studyTime, setStudyTime] = useState<StudySession[]>([]);
  const [isStudyActive, setIsStudyActive] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [materialsCount, setMaterialsCount] = useState(0);
  const [recentMaterials, setRecentMaterials] = useState<any[]>([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState<any[]>([]);

  const [streak, setStreak] = useState<StudyStreak>({
    currentStreak: 0,
    bestStreak: 0,
    lastStudyDate: new Date().toISOString()
  });

  useEffect(() => {
    async function loadData() {
      try {
        const [loadedSubjects, loadedStudyTime, loadedStreak] = await Promise.all([
          getFromStorage<Subject[]>('subjects', []),
          getFromStorage<StudySession[]>('studyTime', []),
          getFromStorage<StudyStreak>('streak', {
            currentStreak: 0,
            bestStreak: 0,
            lastStudyDate: new Date().toISOString()
          })
        ]);

        setSubjects(loadedSubjects || []);
        setStudyTime(loadedStudyTime || []);
        setStreak(loadedStreak);

        // Load materials count and recent materials
        const { data: materials, error: materialsError } = await supabase
          .from('teacher_materials')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(3);

        if (materialsError) {
          console.error('Materials error:', materialsError);
        } else {
          console.log('Dashboard materials loaded:', materials);
          setMaterialsCount(materials?.length || 0);
          setRecentMaterials(materials || []);
        }

        // Load recent announcements
        const { data: announcements, error: announcementsError } = await supabase
          .from('announcements')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(3);

        if (announcementsError) {
          console.error('Announcements error:', announcementsError);
          console.error('Announcements error message:', announcementsError.message);
        } else {
          console.log('Dashboard announcements loaded:', announcements);
          console.log('Announcements count:', announcements?.length || 0);
          setRecentAnnouncements(announcements || []);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
        setError('Failed to load data. Please try refreshing the page.');
      } finally {
        setIsLoading(false);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setToStorage('studyTime', studyTime).catch(console.error);
    }
  }, [studyTime, isLoading]);

  useEffect(() => {
    if (!isLoading) {
      setToStorage('streak', streak).catch(console.error);
    }
  }, [streak, isLoading]);

  const handleStudySessionComplete = (minutes: number) => {
    if (minutes <= 0) {
      console.error('Invalid study session duration');
      return;
    }

    try {
      const newSession: StudySession = {
        id: crypto.randomUUID(),
        date: new Date().toISOString(),
        durationMinutes: minutes,
        subject: selectedSubject || 'General',
      };
      setStudyTime(prev => [...prev, newSession]);
      
      // Update streak
      const today = new Date();
      const lastStudy = new Date(streak.lastStudyDate);
      
      today.setHours(0, 0, 0, 0);
      lastStudy.setHours(0, 0, 0, 0);
      
      const timeDiff = Math.floor((today.getTime() - lastStudy.getTime()) / (1000 * 60 * 60 * 24));
      
      if (timeDiff <= 1) {
        if (timeDiff === 1 || (timeDiff === 0 && streak.currentStreak === 0)) {
          setStreak(prev => ({
            currentStreak: prev.currentStreak + 1,
            bestStreak: Math.max(prev.bestStreak, prev.currentStreak + 1),
            lastStudyDate: today.toISOString()
          }));
        }
      } else {
        setStreak({
          currentStreak: 1,
          bestStreak: streak.bestStreak,
          lastStudyDate: today.toISOString()
        });
      }
    } catch (error) {
      console.error('Failed to handle study session completion:', error);
    } finally {
      setIsStudyActive(false);
      setSelectedSubject('');
    }
  };

  if (isLoading) {
    return <LoadingSpinner />;
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600">{error}</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div className="flex items-center gap-3">
          <GraduationCap className="text-indigo-600" size={28} />
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        </div>
        <FocusMode isStudyActive={isStudyActive} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <StudyStreakComponent
            streak={streak}
          />
        </div>
        <div className="space-y-4">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 mb-4"
              aria-label="Select study subject"
            >
              <option value="">General Study</option>
              {subjects?.map(subject => (
                <option key={subject.id} value={subject.name}>
                  {subject.name}
                </option>
              ))}
            </select>
            <PomodoroTimer 
              onSessionComplete={handleStudySessionComplete}
              onStart={() => setIsStudyActive(true)}
              onStop={() => setIsStudyActive(false)}
            />
          </div>
        </div>
      </div>

      {/* Study Materials Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-gray-900">Study Materials</h2>
          </div>
          <Link
            to="/materials"
            className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            View All
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>

        {materialsCount === 0 ? (
          <div className="text-center py-8">
            <FileText className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No materials available yet</p>
            <p className="text-sm text-gray-500 mt-1">Check back when your teachers upload resources</p>
          </div>
        ) : (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {recentMaterials.map((material) => (
                <div
                  key={material.id}
                  className="border border-gray-200 rounded-lg p-4 hover:border-indigo-300 hover:shadow-sm transition-all"
                >
                  <h3 className="font-medium text-gray-900 mb-2 truncate">{material.title}</h3>
                  {material.subject && (
                    <p className="text-sm text-gray-600 mb-2">{material.subject}</p>
                  )}
                  <p className="text-xs text-gray-500">
                    {new Date(material.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>
            <div className="text-center">
              <Link
                to="/materials"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
              >
                Browse All {materialsCount} Materials
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Announcements Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Bell className="h-6 w-6 text-indigo-600" />
            <h2 className="text-xl font-bold text-gray-900">Latest Announcements</h2>
          </div>
          <Link
            to="/announcements"
            className="inline-flex items-center text-indigo-600 hover:text-indigo-700 font-medium text-sm"
          >
            View All
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </div>

        {recentAnnouncements.length === 0 ? (
          <div className="text-center py-8">
            <Bell className="h-12 w-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">No announcements yet</p>
            <p className="text-sm text-gray-500 mt-1">Check back for updates from your teachers</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentAnnouncements.map((announcement) => (
              <div
                key={announcement.id}
                className={`border-l-4 rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition-colors ${
                  announcement.priority === 'high'
                    ? 'border-red-500'
                    : announcement.priority === 'medium'
                    ? 'border-yellow-500'
                    : 'border-blue-500'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">{announcement.title}</h3>
                    <p className="text-sm text-gray-600 line-clamp-2 mt-1">{announcement.content}</p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(announcement.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {announcement.priority === 'high' && (
                    <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full font-medium flex-shrink-0">
                      Important
                    </span>
                  )}
                </div>
              </div>
            ))}
            <div className="text-center pt-2">
              <Link
                to="/announcements"
                className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm"
              >
                View All Announcements
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}