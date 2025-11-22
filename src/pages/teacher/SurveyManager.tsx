import { useState, useEffect } from 'react';
import { Plus, Trash2, Eye, BarChart3, X, Calendar, Users, AlertCircle, ClipboardList, MessageSquare, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import type { Survey, SurveyQuestion, SurveyResponse } from '../../types/teacher';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function SurveyManager() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResponsesModal, setShowResponsesModal] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [responses, setResponses] = useState<SurveyResponse[]>([]);
  
  const [newSurvey, setNewSurvey] = useState({
    title: '',
    description: '',
    type: 'survey' as 'survey' | 'feedback' | 'quiz',
    is_anonymous: false,
    deadline: '',
    target_audience: 'all' as 'all' | 'specific_grade',
    grade_level: '',
  });

  const [questions, setQuestions] = useState<SurveyQuestion[]>([
    {
      id: crypto.randomUUID(),
      question: '',
      type: 'multiple_choice',
      options: ['', ''],
      is_required: true,
    }
  ]);

  useEffect(() => {
    loadSurveys();
  }, [user]);

  const loadSurveys = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .eq('teacher_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setSurveys(data || []);
    } catch (error) {
      console.error('Error loading surveys:', error);
      toast.error('Failed to load surveys');
    } finally {
      setIsLoading(false);
    }
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        id: crypto.randomUUID(),
        question: '',
        type: 'multiple_choice',
        options: ['', ''],
        is_required: true,
      }
    ]);
  };

  const removeQuestion = (id: string) => {
    if (questions.length > 1) {
      setQuestions(questions.filter(q => q.id !== id));
    }
  };

  const updateQuestion = (id: string, field: string, value: any) => {
    setQuestions(questions.map(q => 
      q.id === id ? { ...q, [field]: value } : q
    ));
  };

  const addOption = (questionId: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId && q.options) {
        return { ...q, options: [...q.options, ''] };
      }
      return q;
    }));
  };

  const removeOption = (questionId: string, optionIndex: number) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId && q.options && q.options.length > 2) {
        return { ...q, options: q.options.filter((_, i) => i !== optionIndex) };
      }
      return q;
    }));
  };

  const updateOption = (questionId: string, optionIndex: number, value: string) => {
    setQuestions(questions.map(q => {
      if (q.id === questionId && q.options) {
        const newOptions = [...q.options];
        newOptions[optionIndex] = value;
        return { ...q, options: newOptions };
      }
      return q;
    }));
  };

  const handleCreateSurvey = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newSurvey.title.trim()) {
      toast.error('Please enter a title');
      return;
    }

    const hasEmptyQuestions = questions.some(q => !q.question.trim());
    if (hasEmptyQuestions) {
      toast.error('Please fill in all questions');
      return;
    }

    const hasEmptyOptions = questions.some(q => 
      (q.type === 'multiple_choice' || q.type === 'rating') && 
      q.options?.some(opt => !opt.trim())
    );
    if (hasEmptyOptions) {
      toast.error('Please fill in all options');
      return;
    }

    try {
      const { error } = await supabase.from('surveys').insert({
        teacher_id: user?.id,
        teacher_name: user?.user_metadata?.name || user?.email || 'Teacher',
        title: newSurvey.title,
        description: newSurvey.description,
        type: newSurvey.type,
        questions: questions,
        is_active: true,
        is_anonymous: newSurvey.is_anonymous,
        deadline: newSurvey.deadline || null,
        target_audience: newSurvey.target_audience,
        grade_level: newSurvey.grade_level || null,
        total_responses: 0,
      });

      if (error) throw error;

      toast.success('Survey created successfully!');
      setShowCreateModal(false);
      resetForm();
      await loadSurveys();
    } catch (error) {
      console.error('Error creating survey:', error);
      toast.error('Failed to create survey');
    }
  };

  const resetForm = () => {
    setNewSurvey({
      title: '',
      description: '',
      type: 'survey',
      is_anonymous: false,
      deadline: '',
      target_audience: 'all',
      grade_level: '',
    });
    setQuestions([{
      id: crypto.randomUUID(),
      question: '',
      type: 'multiple_choice',
      options: ['', ''],
      is_required: true,
    }]);
  };

  const toggleSurveyStatus = async (surveyId: string, currentStatus: boolean) => {
    try {
      const { error } = await supabase
        .from('surveys')
        .update({ is_active: !currentStatus })
        .eq('id', surveyId);

      if (error) throw error;

      toast.success(currentStatus ? 'Survey deactivated' : 'Survey activated');
      await loadSurveys();
    } catch (error) {
      console.error('Error updating survey status:', error);
      toast.error('Failed to update survey status');
    }
  };

  const deleteSurvey = async (surveyId: string) => {
    if (!confirm('Are you sure you want to delete this survey? All responses will be lost.')) return;

    try {
      // Delete responses first
      await supabase.from('survey_responses').delete().eq('survey_id', surveyId);
      
      // Delete survey
      const { error } = await supabase.from('surveys').delete().eq('id', surveyId);

      if (error) throw error;

      toast.success('Survey deleted successfully');
      await loadSurveys();
    } catch (error) {
      console.error('Error deleting survey:', error);
      toast.error('Failed to delete survey');
    }
  };

  const viewResponses = async (survey: Survey) => {
    try {
      setSelectedSurvey(survey);
      setShowResponsesModal(true);

      const { data, error } = await supabase
        .from('survey_responses')
        .select('*')
        .eq('survey_id', survey.id)
        .order('submitted_at', { ascending: false });

      if (error) throw error;
      setResponses(data || []);
    } catch (error) {
      console.error('Error loading responses:', error);
      toast.error('Failed to load responses');
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'survey': return <ClipboardList className="h-5 w-5" />;
      case 'feedback': return <MessageSquare className="h-5 w-5" />;
      case 'quiz': return <CheckCircle className="h-5 w-5" />;
      default: return <ClipboardList className="h-5 w-5" />;
    }
  };

  const getTypeBadgeColor = (type: string) => {
    switch (type) {
      case 'survey': return 'bg-blue-100 text-blue-700';
      case 'feedback': return 'bg-green-100 text-green-700';
      case 'quiz': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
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
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Surveys & Feedback</h1>
          <p className="text-gray-600">Create surveys and collect feedback from students</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Plus size={20} />
          Create Survey
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Surveys</p>
              <p className="text-2xl font-bold text-gray-900">{surveys.length}</p>
            </div>
            <ClipboardList className="h-10 w-10 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Surveys</p>
              <p className="text-2xl font-bold text-green-600">
                {surveys.filter(s => s.is_active).length}
              </p>
            </div>
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Responses</p>
              <p className="text-2xl font-bold text-blue-600">
                {surveys.reduce((sum, s) => sum + (s.total_responses || 0), 0)}
              </p>
            </div>
            <Users className="h-10 w-10 text-blue-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Response Rate</p>
              <p className="text-2xl font-bold text-purple-600">
                {surveys.length > 0 
                  ? Math.round(surveys.reduce((sum, s) => sum + (s.total_responses || 0), 0) / surveys.length)
                  : 0}%
              </p>
            </div>
            <BarChart3 className="h-10 w-10 text-purple-600" />
          </div>
        </div>
      </div>

      {/* Surveys List */}
      <div className="space-y-4">
        {surveys.length === 0 ? (
          <div className="bg-white p-12 rounded-xl shadow-sm border text-center">
            <ClipboardList className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No surveys yet</h3>
            <p className="text-gray-600 mb-4">Create your first survey to collect feedback from students</p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 bg-indigo-600 text-white px-6 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus size={20} />
              Create Survey
            </button>
          </div>
        ) : (
          surveys.map((survey) => (
            <div key={survey.id} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">{survey.title}</h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeBadgeColor(survey.type)}`}>
                      {survey.type.charAt(0).toUpperCase() + survey.type.slice(1)}
                    </span>
                    {survey.is_active ? (
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        Active
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
                        Inactive
                      </span>
                    )}
                  </div>
                  {survey.description && (
                    <p className="text-gray-600 mb-3">{survey.description}</p>
                  )}
                  <div className="flex items-center gap-6 text-sm text-gray-500">
                    <div className="flex items-center gap-1">
                      <Users size={16} />
                      <span>{survey.total_responses || 0} responses</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <ClipboardList size={16} />
                      <span>{survey.questions?.length || 0} questions</span>
                    </div>
                    {survey.deadline && (
                      <div className="flex items-center gap-1">
                        <Calendar size={16} />
                        <span>Due: {new Date(survey.deadline).toLocaleDateString()}</span>
                      </div>
                    )}
                    {survey.is_anonymous && (
                      <span className="text-indigo-600 font-medium">Anonymous</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => viewResponses(survey)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    title="View Responses"
                  >
                    <BarChart3 size={20} />
                  </button>
                  <button
                    onClick={() => toggleSurveyStatus(survey.id, survey.is_active)}
                    className={`p-2 rounded-lg transition-colors ${
                      survey.is_active 
                        ? 'text-orange-600 hover:bg-orange-50' 
                        : 'text-green-600 hover:bg-green-50'
                    }`}
                    title={survey.is_active ? 'Deactivate' : 'Activate'}
                  >
                    <Eye size={20} />
                  </button>
                  <button
                    onClick={() => deleteSurvey(survey.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete Survey"
                  >
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create Survey Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Create New Survey</h2>
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleCreateSurvey} className="p-6 space-y-6">
              {/* Basic Info */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Survey Title *
                  </label>
                  <input
                    type="text"
                    value={newSurvey.title}
                    onChange={(e) => setNewSurvey({ ...newSurvey, title: e.target.value })}
                    placeholder="e.g., Course Feedback for Semester 1"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={newSurvey.description}
                    onChange={(e) => setNewSurvey({ ...newSurvey, description: e.target.value })}
                    placeholder="Describe the purpose of this survey..."
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Type
                    </label>
                    <select
                      value={newSurvey.type}
                      onChange={(e) => setNewSurvey({ ...newSurvey, type: e.target.value as any })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="survey">Survey</option>
                      <option value="feedback">Feedback</option>
                      <option value="quiz">Quiz</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Deadline (Optional)
                    </label>
                    <input
                      type="date"
                      value={newSurvey.deadline}
                      onChange={(e) => setNewSurvey({ ...newSurvey, deadline: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Target Audience
                    </label>
                    <select
                      value={newSurvey.target_audience}
                      onChange={(e) => setNewSurvey({ ...newSurvey, target_audience: e.target.value as any })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    >
                      <option value="all">All Students</option>
                      <option value="specific_grade">Specific Grade</option>
                    </select>
                  </div>
                </div>

                {newSurvey.target_audience === 'specific_grade' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Grade Level
                    </label>
                    <input
                      type="text"
                      value={newSurvey.grade_level}
                      onChange={(e) => setNewSurvey({ ...newSurvey, grade_level: e.target.value })}
                      placeholder="e.g., Grade 10"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="anonymous"
                    checked={newSurvey.is_anonymous}
                    onChange={(e) => setNewSurvey({ ...newSurvey, is_anonymous: e.target.checked })}
                    className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                  />
                  <label htmlFor="anonymous" className="text-sm text-gray-700">
                    Make this survey anonymous
                  </label>
                </div>
              </div>

              {/* Questions */}
              <div className="border-t pt-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-gray-900">Questions</h3>
                  <button
                    type="button"
                    onClick={addQuestion}
                    className="flex items-center gap-2 text-indigo-600 hover:text-indigo-700 font-medium"
                  >
                    <Plus size={20} />
                    Add Question
                  </button>
                </div>

                <div className="space-y-6">
                  {questions.map((question, index) => (
                    <div key={question.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-start justify-between mb-3">
                        <h4 className="font-medium text-gray-900">Question {index + 1}</h4>
                        {questions.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeQuestion(question.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>

                      <div className="space-y-3">
                        <input
                          type="text"
                          value={question.question}
                          onChange={(e) => updateQuestion(question.id, 'question', e.target.value)}
                          placeholder="Enter your question..."
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          required
                        />

                        <div className="grid grid-cols-2 gap-3">
                          <select
                            value={question.type}
                            onChange={(e) => updateQuestion(question.id, 'type', e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                          >
                            <option value="multiple_choice">Multiple Choice</option>
                            <option value="rating">Rating (1-5)</option>
                            <option value="text">Text Answer</option>
                            <option value="yes_no">Yes/No</option>
                          </select>

                          <label className="flex items-center gap-2 px-4 py-2">
                            <input
                              type="checkbox"
                              checked={question.is_required}
                              onChange={(e) => updateQuestion(question.id, 'is_required', e.target.checked)}
                              className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                            />
                            <span className="text-sm text-gray-700">Required</span>
                          </label>
                        </div>

                        {question.type === 'multiple_choice' && (
                          <div className="space-y-2">
                            <label className="block text-sm font-medium text-gray-700">Options</label>
                            {question.options?.map((option, optIndex) => (
                              <div key={optIndex} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={option}
                                  onChange={(e) => updateOption(question.id, optIndex, e.target.value)}
                                  placeholder={`Option ${optIndex + 1}`}
                                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                                  required
                                />
                                {question.options && question.options.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => removeOption(question.id, optIndex)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <X size={18} />
                                  </button>
                                )}
                              </div>
                            ))}
                            <button
                              type="button"
                              onClick={() => addOption(question.id)}
                              className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                            >
                              + Add Option
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Submit Button */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    resetForm();
                  }}
                  className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Create Survey
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Responses Modal */}
      {showResponsesModal && selectedSurvey && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">{selectedSurvey.title}</h2>
                <p className="text-sm text-gray-600 mt-1">{responses.length} total responses</p>
              </div>
              <button
                onClick={() => {
                  setShowResponsesModal(false);
                  setSelectedSurvey(null);
                }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              {responses.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">No responses yet</h3>
                  <p className="text-gray-600">Students haven't submitted any responses for this survey.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {responses.map((response, idx) => (
                    <div key={response.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900">
                          {selectedSurvey.is_anonymous 
                            ? `Response ${idx + 1}` 
                            : response.student_name || response.student_email}
                        </h3>
                        <span className="text-sm text-gray-500">
                          {new Date(response.submitted_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="space-y-3">
                        {response.answers.map((answer, ansIdx) => (
                          <div key={ansIdx}>
                            <p className="text-sm font-medium text-gray-700 mb-1">
                              Q{ansIdx + 1}: {answer.question}
                            </p>
                            <p className="text-gray-900 pl-4">
                              {answer.question_type === 'rating' ? `${answer.answer}/5 stars` : answer.answer}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
