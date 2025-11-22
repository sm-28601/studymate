import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Download, FileText, Book, Calendar, Eye, ExternalLink } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

interface Material {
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

export default function Materials() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadMaterials();

    // Set up real-time subscription for automatic sync
    const channel = supabase
      .channel('materials-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'teacher_materials'
        },
        (payload) => {
          console.log('Material change detected:', payload);
          if (payload.eventType === 'INSERT') {
            setMaterials((prev) => [payload.new as Material, ...prev]);
            toast.success('New material added!');
          } else if (payload.eventType === 'DELETE') {
            setMaterials((prev) => prev.filter((m) => m.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setMaterials((prev) =>
              prev.map((m) => (m.id === payload.new.id ? (payload.new as Material) : m))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadMaterials = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('teacher_materials')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error:', error);
        throw error;
      }
      
      console.log('Materials loaded:', data);
      setMaterials(data || []);
    } catch (error: any) {
      console.error('Error loading materials:', error);
      toast.error(error?.message || 'Failed to load materials');
    } finally {
      setIsLoading(false);
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return 'Today';
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else if (diffInHours < 168) {
      return Math.floor(diffInHours / 24) + ' days ago';
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  };

  const getFileIcon = (fileType: string) => {
    if (fileType.includes('pdf')) {
      return <FileText className="h-8 w-8 text-red-500" />;
    } else if (fileType.includes('image')) {
      return <FileText className="h-8 w-8 text-blue-500" />;
    } else if (fileType.includes('document') || fileType.includes('word')) {
      return <FileText className="h-8 w-8 text-blue-600" />;
    } else {
      return <FileText className="h-8 w-8 text-gray-500" />;
    }
  };

  const downloadMaterial = async (material: Material) => {
    try {
      // Extract the file path from the public URL
      // URL format: https://[project].supabase.co/storage/v1/object/public/materials/[user-id]/[filename]
      const urlParts = material.file_url.split('/materials/');
      if (urlParts.length < 2) {
        throw new Error('Invalid file URL format');
      }
      const filePath = urlParts[1]; // This gets "user-id/timestamp.ext"

      console.log('Downloading file from path:', filePath);

      const { data, error } = await supabase.storage
        .from('materials')
        .download(filePath);

      if (error) {
        console.error('Storage download error:', error);
        throw error;
      }

      const url = URL.createObjectURL(data);
      const a = document.createElement('a');
      a.href = url;
      a.download = material.file_name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success('Download started!');
    } catch (error) {
      console.error('Error downloading material:', error);
      toast.error('Failed to download material. Please try viewing it instead.');
    }
  };

  const viewMaterial = (material: Material) => {
    window.open(material.file_url, '_blank');
  };

  // Get unique subjects for filter
  const subjects = Array.from(new Set(materials.map((m) => m.subject).filter(Boolean))) as string[];

  // Filter materials
  const filteredMaterials = materials.filter((material) => {
    const matchesSubject = selectedSubject === 'all' || material.subject === selectedSubject;
    const matchesSearch =
      material.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      material.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      material.subject?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSubject && matchesSearch;
  });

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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Study Materials</h1>
        <p className="text-gray-600">
          Access all course materials uploaded by your teachers
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6 border border-gray-100">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Search Materials
            </label>
            <input
              type="text"
              placeholder="Search by title, subject, or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            >
              <option value="all">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Materials Count */}
      <div className="mb-4">
        <p className="text-sm text-gray-600">
          Showing {filteredMaterials.length} of {materials.length} materials
        </p>
      </div>

      {/* Materials Grid */}
      {filteredMaterials.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center border border-gray-100">
          <Book className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            {materials.length === 0 ? 'No materials yet' : 'No materials found'}
          </h3>
          <p className="text-gray-600">
            {materials.length === 0
              ? 'Your teachers haven\'t uploaded any materials yet. Check back later!'
              : 'Try adjusting your search or filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMaterials.map((material) => (
            <div
              key={material.id}
              className="bg-white rounded-lg shadow-sm border border-gray-100 hover:shadow-md transition-shadow overflow-hidden"
            >
              {/* Card Header */}
              <div className="p-6">
                <div className="flex items-start gap-4 mb-4">
                  <div className="flex-shrink-0">{getFileIcon(material.file_type)}</div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1 truncate">
                      {material.title}
                    </h3>
                    {material.description && (
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {material.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Metadata */}
                <div className="space-y-2 mb-4">
                  {material.subject && (
                    <div className="flex items-center gap-2">
                      <Book className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-600">{material.subject}</span>
                    </div>
                  )}
                  {material.grade_level && (
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full">
                        {material.grade_level}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600">{formatDate(material.created_at)}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {material.file_name} • {formatFileSize(material.file_size)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Footer - Actions */}
              <div className="bg-gray-50 px-6 py-4 flex items-center justify-between gap-3 border-t border-gray-100">
                <button
                  onClick={() => viewMaterial(material)}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View
                </button>
                <button
                  onClick={() => downloadMaterial(material)}
                  className="flex-1 inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-green-600 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
