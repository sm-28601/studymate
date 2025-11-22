import { useState, useEffect } from 'react';
import { ClipboardList, Send, Calendar, CheckCircle, AlertCircle, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Survey, SurveyAnswer } from '../types/teacher';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function StudentSurveys() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [completedSurveyIds, setCompletedSurveyIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<SurveyAnswer[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadSurveys();
    loadCompletedSurveys();
  }, [user]);

  const loadSurveys = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .eq('is_active', true)
        .in('type', ['survey', 'quiz'])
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

  const loadCompletedSurveys = async () => {
    try {
      const { data: responses, error } = await supabase
        .from('survey_responses')
        .select('survey_id, surveys!inner(type)')
        .eq('student_id', user?.id);

      if (error) throw error;
      
      // Filter to only include survey and quiz types, not feedback
      const filteredIds = responses
        ?.filter((r: any) => r.surveys?.type === 'survey' || r.surveys?.type === 'quiz')
        .map((r: any) => r.survey_id) || [];
      
      setCompletedSurveyIds(filteredIds);
    } catch (error) {
      console.error('Error loading completed surveys:', error);
    }
  };

  const startSurvey = (survey: Survey) => {
    setSelectedSurvey(survey);
    const initialAnswers: SurveyAnswer[] = survey.questions.map(q => ({
      question_id: q.id,
      question: q.question,
      answer: q.type === 'rating' ? 0 : '',
      question_type: q.type,
    }));
    setAnswers(initialAnswers);
  };

  const updateAnswer = (questionId: string, value: string | number) => {
    setAnswers(answers.map(a => 
      a.question_id === questionId ? { ...a, answer: value } : a
    ));
  };

  const handleSubmit = async () => {
    if (!selectedSurvey) return;

    // Validate required questions
    const requiredQuestions = selectedSurvey.questions.filter(q => q.is_required);
    const missingAnswers = requiredQuestions.filter(q => {
      const answer = answers.find(a => a.question_id === q.id);
      return !answer || (typeof answer.answer === 'string' && !answer.answer.trim()) || (typeof answer.answer === 'number' && answer.answer === 0);
    });

    if (missingAnswers.length > 0) {
      toast.error('Please answer all required questions');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error: responseError } = await supabase
        .from('survey_responses')
        .insert({
          survey_id: selectedSurvey.id,
          student_id: user?.id,
          student_name: selectedSurvey.is_anonymous ? null : (user?.user_metadata?.name || null),
          student_email: selectedSurvey.is_anonymous ? null : (user?.email || null),
          answers: answers,
        });

      if (responseError) throw responseError;

      // Update response count
      const { error: updateError } = await supabase
        .from('surveys')
        .update({ total_responses: (selectedSurvey.total_responses || 0) + 1 })
        .eq('id', selectedSurvey.id);

      if (updateError) console.error('Error updating response count:', updateError);

      toast.success('Survey submitted successfully!');
      setSelectedSurvey(null);
      setAnswers([]);
      await loadSurveys();
      await loadCompletedSurveys();
    } catch (error) {
      console.error('Error submitting survey:', error);
      toast.error('Failed to submit survey');
    } finally {
      setIsSubmitting(false);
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

  const isDeadlinePassed = (deadline?: string) => {
    if (!deadline) return false;
    return new Date(deadline) < new Date();
  };

  const isCompleted = (surveyId: string) => {
    return completedSurveyIds.includes(surveyId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  // Survey Form View
  if (selectedSurvey) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold text-gray-900">{selectedSurvey.title}</h1>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeBadgeColor(selectedSurvey.type)}`}>
                {selectedSurvey.type.charAt(0).toUpperCase() + selectedSurvey.type.slice(1)}
              </span>
            </div>
            {selectedSurvey.description && (
              <p className="text-gray-600 mb-4">{selectedSurvey.description}</p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>By {selectedSurvey.teacher_name}</span>
              {selectedSurvey.deadline && (
                <div className="flex items-center gap-1">
                  <Calendar size={16} />
                  <span>Due: {new Date(selectedSurvey.deadline).toLocaleDateString()}</span>
                </div>
              )}
              {selectedSurvey.is_anonymous && (
                <span className="text-indigo-600 font-medium">Anonymous Response</span>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {selectedSurvey.questions.map((question, index) => {
              const answer = answers.find(a => a.question_id === question.id);
              
              return (
                <div key={question.id} className="bg-gray-50 p-6 rounded-lg border border-gray-200">
                  <div className="mb-4">
                    <label className="block text-lg font-medium text-gray-900 mb-1">
                      {index + 1}. {question.question}
                      {question.is_required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                  </div>

                  {question.type === 'multiple_choice' && (
                    <div className="space-y-2">
                      {question.options?.map((option, optIdx) => (
                        <label key={optIdx} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 cursor-pointer transition-colors">
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={option}
                            checked={answer?.answer === option}
                            onChange={(e) => updateAnswer(question.id, e.target.value)}
                            className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                          />
                          <span className="text-gray-900">{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {question.type === 'rating' && (
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          onClick={() => updateAnswer(question.id, rating)}
                          className={`p-3 rounded-lg transition-all ${
                            answer && typeof answer.answer === 'number' && answer.answer >= rating
                              ? 'text-yellow-500'
                              : 'text-gray-300 hover:text-yellow-400'
                          }`}
                        >
                          <Star size={32} fill={answer && typeof answer.answer === 'number' && answer.answer >= rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                      {answer && typeof answer.answer === 'number' && answer.answer > 0 && (
                        <span className="ml-2 text-gray-600 font-medium">{answer.answer}/5</span>
                      )}
                    </div>
                  )}

                  {question.type === 'text' && (
                    <textarea
                      value={answer?.answer as string || ''}
                      onChange={(e) => updateAnswer(question.id, e.target.value)}
                      placeholder="Type your answer here..."
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                    />
                  )}

                  {question.type === 'yes_no' && (
                    <div className="flex gap-4">
                      <label className="flex items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 cursor-pointer transition-colors flex-1">
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value="Yes"
                          checked={answer?.answer === 'Yes'}
                          onChange={(e) => updateAnswer(question.id, e.target.value)}
                          className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                        />
                        <span className="text-gray-900 font-medium">Yes</span>
                      </label>
                      <label className="flex items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 hover:border-indigo-300 cursor-pointer transition-colors flex-1">
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value="No"
                          checked={answer?.answer === 'No'}
                          onChange={(e) => updateAnswer(question.id, e.target.value)}
                          className="w-4 h-4 text-indigo-600 border-gray-300 focus:ring-indigo-500"
                        />
                        <span className="text-gray-900 font-medium">No</span>
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t">
            <button
              onClick={() => {
                setSelectedSurvey(null);
                setAnswers([]);
              }}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={20} />
              {isSubmitting ? 'Submitting...' : 'Submit Survey'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Surveys List View
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Surveys & Feedback</h1>
        <p className="text-gray-600">Share your thoughts and help us improve</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Available Surveys</p>
              <p className="text-2xl font-bold text-gray-900">
                {surveys.filter(s => !isCompleted(s.id) && !isDeadlinePassed(s.deadline)).length}
              </p>
            </div>
            <ClipboardList className="h-10 w-10 text-indigo-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-600">{completedSurveyIds.length}</p>
            </div>
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Surveys</p>
              <p className="text-2xl font-bold text-blue-600">{surveys.length}</p>
            </div>
            <ClipboardList className="h-10 w-10 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Active Surveys */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Active Surveys</h2>
        <div className="space-y-4">
          {surveys.filter(s => !isCompleted(s.id) && !isDeadlinePassed(s.deadline)).length === 0 ? (
            <div className="bg-white p-12 rounded-xl shadow-sm border text-center">
              <ClipboardList className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active surveys</h3>
              <p className="text-gray-600">Check back later for new surveys from your teachers</p>
            </div>
          ) : (
            surveys
              .filter(s => !isCompleted(s.id) && !isDeadlinePassed(s.deadline))
              .map((survey) => (
                <div key={survey.id} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-900">{survey.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeBadgeColor(survey.type)}`}>
                          {survey.type.charAt(0).toUpperCase() + survey.type.slice(1)}
                        </span>
                      </div>
                      {survey.description && (
                        <p className="text-gray-600 mb-3">{survey.description}</p>
                      )}
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span>By {survey.teacher_name}</span>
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
                    <button
                      onClick={() => startSurvey(survey)}
                      className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 transition-colors"
                    >
                      Start
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Completed Surveys */}
      {completedSurveyIds.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Completed Surveys</h2>
          <div className="space-y-4">
            {surveys
              .filter(s => isCompleted(s.id))
              .map((survey) => (
                <div key={survey.id} className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-gray-700">{survey.title}</h3>
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getTypeBadgeColor(survey.type)}`}>
                          {survey.type.charAt(0).toUpperCase() + survey.type.slice(1)}
                        </span>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1">
                          <CheckCircle size={14} />
                          Completed
                        </span>
                      </div>
                      {survey.description && (
                        <p className="text-gray-600 mb-3">{survey.description}</p>
                      )}
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span>By {survey.teacher_name}</span>
                        <div className="flex items-center gap-1">
                          <ClipboardList size={16} />
                          <span>{survey.questions?.length || 0} questions</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
