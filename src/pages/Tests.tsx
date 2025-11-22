import { useState, useEffect } from 'react';
import { FileText, Clock, Award, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/LoadingSpinner';

interface AITest {
  id: string;
  teacher_id: string;
  title: string;
  subject: string;
  grade_level?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: TestQuestion[];
  total_marks: number;
  duration_minutes?: number;
  created_at: string;
  updated_at: string;
}

interface TestQuestion {
  id: string;
  question: string;
  type: string;
  options?: string[];
  correct_answer: string;
  marks: number;
  explanation?: string;
}

interface TestAttempt {
  id: string;
  test_id: string;
  student_id: string;
  answers: { [key: number]: string };
  score: number;
  total_questions: number;
  time_taken: number;
  attempted_at: string;
}

export default function Tests() {
  const { user } = useAuth();
  const [tests, setTests] = useState<AITest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTest, setSelectedTest] = useState<AITest | null>(null);
  const [isAttempting, setIsAttempting] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: string }>({});
  const [startTime, setStartTime] = useState<number>(0);
  const [showResults, setShowResults] = useState(false);
  const [testResult, setTestResult] = useState<TestAttempt | null>(null);
  const [myAttempts, setMyAttempts] = useState<TestAttempt[]>([]);
  const [viewMode, setViewMode] = useState<'available' | 'attempted'>('available');

  useEffect(() => {
    loadTests();
    loadMyAttempts();

    // Real-time subscription for new tests
    const channel = supabase
      .channel('ai_tests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ai_tests'
        },
        () => {
          loadTests();
          toast.success('New test available!');
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadTests = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_tests')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Supabase error loading tests:', error);
        throw error;
      }
      
      console.log('Tests loaded:', data);
      setTests(data || []);
    } catch (error: any) {
      console.error('Error loading tests:', error);
      toast.error(error?.message || 'Failed to load tests');
    } finally {
      setLoading(false);
    }
  };

  const loadMyAttempts = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('test_attempts')
        .select('*')
        .eq('student_id', user.id)
        .order('attempted_at', { ascending: false });

      if (error) throw error;
      setMyAttempts(data || []);
    } catch (error) {
      console.error('Error loading attempts:', error);
    }
  };

  const startTest = (test: AITest) => {
    setSelectedTest(test);
    setIsAttempting(true);
    setCurrentQuestion(0);
    setAnswers({});
    setStartTime(Date.now());
    setShowResults(false);
  };

  const selectAnswer = (questionIndex: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionIndex]: answer
    }));
  };

  const nextQuestion = () => {
    if (selectedTest && currentQuestion < selectedTest.questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    }
  };

  const previousQuestion = () => {
    if (currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
    }
  };

  const submitTest = async () => {
    if (!selectedTest || !user) return;

    const confirmSubmit = window.confirm(
      `You have answered ${Object.keys(answers).length} out of ${selectedTest.questions.length} questions. Submit test?`
    );

    if (!confirmSubmit) return;

    try {
      // Calculate score
      let score = 0;
      let totalMarks = 0;
      selectedTest.questions.forEach((question, index) => {
        totalMarks += question.marks;
        if (answers[index] === question.correct_answer) {
          score += question.marks;
        }
      });

      const timeTaken = Math.floor((Date.now() - startTime) / 1000); // in seconds

      // Save attempt to database
      const { data, error } = await supabase
        .from('test_attempts')
        .insert({
          test_id: selectedTest.id,
          student_id: user.id,
          answers: answers,
          score: score,
          total_marks: totalMarks,
          total_questions: selectedTest.questions.length,
          time_taken: timeTaken
        })
        .select()
        .single();

      if (error) throw error;

      setTestResult(data);
      setShowResults(true);
      setIsAttempting(false);
      loadMyAttempts();
      toast.success('Test submitted successfully!');
    } catch (error) {
      console.error('Error submitting test:', error);
      toast.error('Failed to submit test');
    }
  };

  const viewTestResults = (attempt: TestAttempt) => {
    const test = tests.find(t => t.id === attempt.test_id);
    if (test) {
      setSelectedTest(test);
      setAnswers(attempt.answers);
      setTestResult(attempt);
      setShowResults(true);
    }
  };

  const closeTest = () => {
    setSelectedTest(null);
    setIsAttempting(false);
    setShowResults(false);
    setTestResult(null);
    setAnswers({});
    setCurrentQuestion(0);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  // Test Attempt View
  if (isAttempting && selectedTest) {
    const question = selectedTest.questions[currentQuestion];
    const progress = ((currentQuestion + 1) / selectedTest.questions.length) * 100;

    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          {/* Header */}
          <div className="mb-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-2xl font-bold text-gray-900">{selectedTest.title}</h2>
              <button
                onClick={() => {
                  if (window.confirm('Are you sure you want to exit? Your progress will be lost.')) {
                    closeTest();
                  }
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl font-bold"
              >
                ✕
              </button>
            </div>
            
            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-2">
                <span>Question {currentQuestion + 1} of {selectedTest.questions.length}</span>
                <span>Answered: {Object.keys(answers).length}/{selectedTest.questions.length}</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-indigo-600 h-2 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Question */}
          <div className="mb-8">
            <p className="text-lg font-medium text-gray-900 mb-6">
              {currentQuestion + 1}. {question.question}
              <span className="ml-2 text-sm text-gray-500">({question.marks} marks)</span>
            </p>

            {/* Options */}
            <div className="space-y-3">
              {question.options && question.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => selectAnswer(currentQuestion, option)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    answers[currentQuestion] === option
                      ? 'border-indigo-600 bg-indigo-50'
                      : 'border-gray-200 hover:border-indigo-300'
                  }`}
                >
                  <span className="font-medium">{String.fromCharCode(65 + index)}.</span> {option}
                </button>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between items-center pt-6 border-t">
            <button
              onClick={previousQuestion}
              disabled={currentQuestion === 0}
              className="px-6 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              Previous
            </button>

            {currentQuestion === selectedTest.questions.length - 1 ? (
              <button
                onClick={submitTest}
                className="px-8 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
              >
                Submit Test
              </button>
            ) : (
              <button
                onClick={nextQuestion}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Results View
  if (showResults && selectedTest && testResult) {
    const percentage = ((testResult.score / (testResult as any).total_marks) * 100) || 0;

    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          {/* Results Header */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-indigo-100 mb-4">
              {percentage >= 70 ? (
                <CheckCircle className="w-12 h-12 text-green-600" />
              ) : percentage >= 40 ? (
                <AlertCircle className="w-12 h-12 text-yellow-600" />
              ) : (
                <XCircle className="w-12 h-12 text-red-600" />
              )}
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">
              {percentage >= 70 ? 'Great Job!' : percentage >= 40 ? 'Good Effort!' : 'Keep Practicing!'}
            </h2>
            <p className="text-gray-600">You scored {testResult.score} out of {(testResult as any).total_marks} marks</p>
            <p className="text-2xl font-bold text-indigo-600 mt-2">{percentage.toFixed(1)}%</p>
            <p className="text-sm text-gray-500 mt-2">Time taken: {formatTime(testResult.time_taken)}</p>
          </div>

          {/* Question Review */}
          <div className="space-y-6">
            <h3 className="text-xl font-semibold text-gray-900">Review Answers</h3>
            {selectedTest.questions.map((question, index) => {
              const userAnswer = answers[index];
              const isCorrect = userAnswer === question.correct_answer;

              return (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start gap-3 mb-3">
                    {isCorrect ? (
                      <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-1" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-1" />
                    )}
                    <div className="flex-1">
                      <p className="font-medium text-gray-900 mb-2">
                        {index + 1}. {question.question}
                        <span className="ml-2 text-sm text-gray-500">({question.marks} marks)</span>
                      </p>
                      
                      <div className="space-y-2 mb-3">
                        {question.options && question.options.map((option, optIndex) => {
                          const isUserAnswer = option === userAnswer;
                          const isCorrectAnswer = option === question.correct_answer;

                          return (
                            <div
                              key={optIndex}
                              className={`p-2 rounded ${
                                isCorrectAnswer
                                  ? 'bg-green-50 border border-green-200'
                                  : isUserAnswer
                                  ? 'bg-red-50 border border-red-200'
                                  : 'bg-gray-50'
                              }`}
                            >
                              <span className="font-medium">{String.fromCharCode(65 + optIndex)}.</span> {option}
                              {isCorrectAnswer && <span className="ml-2 text-green-600 text-sm">✓ Correct</span>}
                              {isUserAnswer && !isCorrectAnswer && <span className="ml-2 text-red-600 text-sm">✗ Your answer</span>}
                            </div>
                          );
                        })}
                      </div>

                      {question.explanation && (
                        <div className="bg-blue-50 border border-blue-200 rounded p-3">
                          <p className="text-sm text-blue-900">
                            <strong>Explanation:</strong> {question.explanation}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex gap-3">
            <button
              onClick={closeTest}
              className="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
            >
              Back to Tests
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Tests List View
  const availableTests = tests.filter(test => 
    !myAttempts.some(attempt => attempt.test_id === test.id)
  );

  const attemptedTests = myAttempts.map(attempt => {
    const test = tests.find(t => t.id === attempt.test_id);
    return { ...attempt, test };
  }).filter(item => item.test);

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Tests & Quizzes</h1>
        <p className="text-gray-600">Attempt tests created by your teachers</p>
      </div>

      {/* View Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setViewMode('available')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            viewMode === 'available'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          Available Tests ({availableTests.length})
        </button>
        <button
          onClick={() => setViewMode('attempted')}
          className={`px-6 py-2 rounded-lg font-medium transition-colors ${
            viewMode === 'attempted'
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          My Attempts ({myAttempts.length})
        </button>
      </div>

      {/* Available Tests */}
      {viewMode === 'available' && (
        <>
          {availableTests.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No available tests</h3>
              <p className="text-gray-600">Check back later for new tests from your teachers</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              {availableTests.map(test => (
                <div key={test.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">{test.title}</h3>
                      {test.subject && (
                        <span className="inline-block px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium">
                          {test.subject}
                        </span>
                      )}
                    </div>
                    <FileText className="w-8 h-8 text-indigo-600" />
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex items-center text-gray-600">
                      <Award className="w-4 h-4 mr-2" />
                      <span className="text-sm">{test.questions.length} Questions • {test.total_marks} Marks</span>
                    </div>
                    {test.duration_minutes && (
                      <div className="flex items-center text-gray-600">
                        <Clock className="w-4 h-4 mr-2" />
                        <span className="text-sm">{test.duration_minutes} minutes</span>
                      </div>
                    )}
                    <div className="flex items-center text-gray-600">
                      <span className={`text-sm px-2 py-1 rounded capitalize ${
                        test.difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                        test.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {test.difficulty}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => startTest(test)}
                    className="w-full bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 font-medium"
                  >
                    Start Test
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* My Attempts */}
      {viewMode === 'attempted' && (
        <>
          {attemptedTests.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No attempts yet</h3>
              <p className="text-gray-600">Start attempting tests to see your results here</p>
            </div>
          ) : (
            <div className="space-y-4">
              {attemptedTests.map((item: any) => {
                const percentage = ((item.score / item.total_marks) * 100) || 0;
                return (
                  <div key={item.id} className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h3 className="text-xl font-semibold text-gray-900 mb-2">{item.test.title}</h3>
                        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                          <span>Score: {item.score}/{item.total_marks}</span>
                          <span className={`font-medium ${
                            percentage >= 70 ? 'text-green-600' :
                            percentage >= 40 ? 'text-yellow-600' :
                            'text-red-600'
                          }`}>
                            {percentage.toFixed(1)}%
                          </span>
                          <span>Time: {formatTime(item.time_taken)}</span>
                        </div>
                        <p className="text-sm text-gray-500">
                          Attempted on {new Date(item.attempted_at).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => viewTestResults(item)}
                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium"
                      >
                        View Results
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
