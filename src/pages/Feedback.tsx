import { useState, useEffect } from 'react';
import { MessageSquare, Send, Calendar, CheckCircle, AlertCircle, Star } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Survey, SurveyAnswer } from '../types/teacher';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Feedback() {
  const { user } = useAuth();
  const [feedbacks, setFeedbacks] = useState<Survey[]>([]);
  const [completedFeedbackIds, setCompletedFeedbackIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<Survey | null>(null);
  const [answers, setAnswers] = useState<SurveyAnswer[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadFeedbacks();
    loadCompletedFeedbacks();
  }, [user]);

  const loadFeedbacks = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .eq('is_active', true)
        .eq('type', 'feedback')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFeedbacks(data || []);
    } catch (error) {
      console.error('Error loading feedback:', error);
      toast.error('Failed to load feedback forms');
    } finally {
      setIsLoading(false);
    }
  };

  const loadCompletedFeedbacks = async () => {
    try {
      const { data, error } = await supabase
        .from('survey_responses')
        .select('survey_id, surveys!inner(type)')
        .eq('student_id', user?.id)
        .eq('surveys.type', 'feedback');

      if (error) throw error;
      setCompletedFeedbackIds(data?.map(r => r.survey_id) || []);
    } catch (error) {
      console.error('Error loading completed feedback:', error);
    }
  };

  const startFeedback = (feedback: Survey) => {
    setSelectedFeedback(feedback);
    const initialAnswers: SurveyAnswer[] = feedback.questions.map(q => ({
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
    if (!selectedFeedback) return;

    const requiredQuestions = selectedFeedback.questions.filter(q => q.is_required);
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
          survey_id: selectedFeedback.id,
          student_id: user?.id,
          student_name: selectedFeedback.is_anonymous ? null : (user?.user_metadata?.name || null),
          student_email: selectedFeedback.is_anonymous ? null : (user?.email || null),
          answers: answers,
        });

      if (responseError) throw responseError;

      const { error: updateError } = await supabase
        .from('surveys')
        .update({ total_responses: (selectedFeedback.total_responses || 0) + 1 })
        .eq('id', selectedFeedback.id);

      if (updateError) console.error('Error updating response count:', updateError);

      toast.success('Feedback submitted successfully!');
      setSelectedFeedback(null);
      setAnswers([]);
      await loadFeedbacks();
      await loadCompletedFeedbacks();
    } catch (error) {
      console.error('Error submitting feedback:', error);
      toast.error('Failed to submit feedback');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDeadlinePassed = (deadline?: string) => {
    if (!deadline) return false;
    return new Date(deadline) < new Date();
  };

  const isCompleted = (feedbackId: string) => {
    return completedFeedbackIds.includes(feedbackId);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  // Feedback Form View
  if (selectedFeedback) {
    return (
      <div className="p-6 lg:p-8 max-w-4xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border p-8">
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-2">
              <MessageSquare className="h-8 w-8 text-green-600" />
              <h1 className="text-3xl font-bold text-gray-900">{selectedFeedback.title}</h1>
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                Feedback
              </span>
            </div>
            {selectedFeedback.description && (
              <p className="text-gray-600 mb-4">{selectedFeedback.description}</p>
            )}
            <div className="flex items-center gap-4 text-sm text-gray-500">
              <span>By {selectedFeedback.teacher_name}</span>
              {selectedFeedback.deadline && (
                <div className="flex items-center gap-1">
                  <Calendar size={16} />
                  <span>Due: {new Date(selectedFeedback.deadline).toLocaleDateString()}</span>
                </div>
              )}
              {selectedFeedback.is_anonymous && (
                <span className="text-green-600 font-medium">Anonymous Response</span>
              )}
            </div>
          </div>

          <div className="space-y-6">
            {selectedFeedback.questions.map((question, index) => {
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
                        <label key={optIdx} className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:border-green-300 cursor-pointer transition-colors">
                          <input
                            type="radio"
                            name={`question-${question.id}`}
                            value={option}
                            checked={answer?.answer === option}
                            onChange={(e) => updateAnswer(question.id, e.target.value)}
                            className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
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
                            answer && answer.answer >= rating
                              ? 'text-yellow-500'
                              : 'text-gray-300 hover:text-yellow-400'
                          }`}
                        >
                          <Star size={32} fill={answer && answer.answer >= rating ? 'currentColor' : 'none'} />
                        </button>
                      ))}
                      {answer && answer.answer > 0 && (
                        <span className="ml-2 text-gray-600 font-medium">{answer.answer}/5</span>
                      )}
                    </div>
                  )}

                  {question.type === 'text' && (
                    <textarea
                      value={answer?.answer as string || ''}
                      onChange={(e) => updateAnswer(question.id, e.target.value)}
                      placeholder="Share your feedback here..."
                      rows={4}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
                    />
                  )}

                  {question.type === 'yes_no' && (
                    <div className="flex gap-4">
                      <label className="flex items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 hover:border-green-300 cursor-pointer transition-colors flex-1">
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value="Yes"
                          checked={answer?.answer === 'Yes'}
                          onChange={(e) => updateAnswer(question.id, e.target.value)}
                          className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
                        />
                        <span className="text-gray-900 font-medium">Yes</span>
                      </label>
                      <label className="flex items-center gap-3 p-4 bg-white rounded-lg border border-gray-200 hover:border-green-300 cursor-pointer transition-colors flex-1">
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          value="No"
                          checked={answer?.answer === 'No'}
                          onChange={(e) => updateAnswer(question.id, e.target.value)}
                          className="w-4 h-4 text-green-600 border-gray-300 focus:ring-green-500"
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
                setSelectedFeedback(null);
                setAnswers([]);
              }}
              className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={20} />
              {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Feedback List View
  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <MessageSquare className="h-8 w-8 text-green-600" />
          <h1 className="text-3xl font-bold text-gray-900">Feedback Forms</h1>
        </div>
        <p className="text-gray-600">Share your thoughts and help us improve</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Available Feedback</p>
              <p className="text-2xl font-bold text-gray-900">
                {feedbacks.filter(f => !isCompleted(f.id) && !isDeadlinePassed(f.deadline)).length}
              </p>
            </div>
            <MessageSquare className="h-10 w-10 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-600">{completedFeedbackIds.length}</p>
            </div>
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Forms</p>
              <p className="text-2xl font-bold text-blue-600">{feedbacks.length}</p>
            </div>
            <MessageSquare className="h-10 w-10 text-blue-600" />
          </div>
        </div>
      </div>

      {/* Active Feedback */}
      <div className="mb-8">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Active Feedback Forms</h2>
        <div className="space-y-4">
          {feedbacks.filter(f => !isCompleted(f.id) && !isDeadlinePassed(f.deadline)).length === 0 ? (
            <div className="bg-white p-12 rounded-xl shadow-sm border text-center">
              <MessageSquare className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No active feedback forms</h3>
              <p className="text-gray-600">Check back later for new feedback requests from your teachers</p>
            </div>
          ) : (
            feedbacks
              .filter(f => !isCompleted(f.id) && !isDeadlinePassed(f.deadline))
              .map((feedback) => (
                <div key={feedback.id} className="bg-white p-6 rounded-xl shadow-sm border hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <MessageSquare className="h-5 w-5 text-green-600" />
                        <h3 className="text-lg font-semibold text-gray-900">{feedback.title}</h3>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                          Feedback
                        </span>
                      </div>
                      {feedback.description && (
                        <p className="text-gray-600 mb-3">{feedback.description}</p>
                      )}
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span>By {feedback.teacher_name}</span>
                        <div className="flex items-center gap-1">
                          <MessageSquare size={16} />
                          <span>{feedback.questions?.length || 0} questions</span>
                        </div>
                        {feedback.deadline && (
                          <div className="flex items-center gap-1">
                            <Calendar size={16} />
                            <span>Due: {new Date(feedback.deadline).toLocaleDateString()}</span>
                          </div>
                        )}
                        {feedback.is_anonymous && (
                          <span className="text-green-600 font-medium">Anonymous</span>
                        )}
                      </div>
                    </div>
                    <button
                      onClick={() => startFeedback(feedback)}
                      className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                    >
                      Start
                    </button>
                  </div>
                </div>
              ))
          )}
        </div>
      </div>

      {/* Completed Feedback */}
      {completedFeedbackIds.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Completed Feedback</h2>
          <div className="space-y-4">
            {feedbacks
              .filter(f => isCompleted(f.id))
              .map((feedback) => (
                <div key={feedback.id} className="bg-gray-50 p-6 rounded-xl border border-gray-200">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <MessageSquare className="h-5 w-5 text-gray-600" />
                        <h3 className="text-lg font-semibold text-gray-700">{feedback.title}</h3>
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700 flex items-center gap-1">
                          <CheckCircle size={14} />
                          Completed
                        </span>
                      </div>
                      {feedback.description && (
                        <p className="text-gray-600 mb-3">{feedback.description}</p>
                      )}
                      <div className="flex items-center gap-6 text-sm text-gray-500">
                        <span>By {feedback.teacher_name}</span>
                        <div className="flex items-center gap-1">
                          <MessageSquare size={16} />
                          <span>{feedback.questions?.length || 0} questions</span>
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
