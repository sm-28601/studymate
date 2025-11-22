import { useState, useEffect } from 'react';
import { Sparkles, Trash2, X, Download, Upload, FileText, Eye } from 'lucide-react';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import type { AITest, TestQuestion } from '../../types/teacher';
import toast from 'react-hot-toast';
import LoadingSpinner from '../../components/LoadingSpinner';
import * as pdfjsLib from 'pdfjs-dist';

// Configure PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function AITestGenerator() {
  const { user } = useAuth();
  const [tests, setTests] = useState<AITest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedTest, setSelectedTest] = useState<AITest | null>(null);
  const [generatedTest, setGeneratedTest] = useState<AITest | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [extractedText, setExtractedText] = useState('');
  const [generateParams, setGenerateParams] = useState({
    title: '',
    subject: '',
    num_questions: 10,
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
  });

  useEffect(() => {
    loadTests();
  }, [user]);

  const loadTests = async () => {
    try {
      setIsLoading(true);
      
      const { data, error } = await supabase
        .from('ai_tests')
        .select('*')
        .eq('teacher_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTests(data || []);
    } catch (error) {
      console.error('Error loading tests:', error);
      toast.error('Failed to load tests');
    } finally {
      setIsLoading(false);
    }
  };

  const extractTextFromPDF = async (file: File): Promise<string> => {
    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      }

      return fullText.trim();
    } catch (error) {
      console.error('Error extracting PDF text:', error);
      throw new Error('Failed to extract text from PDF');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== 'application/pdf') {
      toast.error('Please upload a PDF file');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setUploadedFile(file);
    toast.loading('Extracting text from PDF...');

    try {
      const text = await extractTextFromPDF(file);
      setExtractedText(text);
      toast.dismiss();
      toast.success('PDF processed successfully!');
    } catch (error) {
      toast.dismiss();
      toast.error('Failed to process PDF');
      setUploadedFile(null);
    }
  };

  const generateTest = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!generateParams.title.trim()) {
      toast.error('Please enter a test title');
      return;
    }

    if (!uploadedFile || !extractedText) {
      toast.error('Please upload a PDF file first');
      return;
    }

    setIsGenerating(true);

    try {
      const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Gemini API key not configured');
      }

      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      const prompt = `Based on the following study material, generate a ${generateParams.difficulty} difficulty quiz with ${generateParams.num_questions} questions.

STUDY MATERIAL:
${extractedText.substring(0, 15000)}

Create ${generateParams.num_questions} high-quality questions based ONLY on the content provided above.

Return ONLY a valid JSON array with this exact structure:
[
  {
    "question": "Question text here",
    "type": "multiple_choice",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "correct_answer": "Option A",
    "marks": 2,
    "explanation": "Brief explanation based on the material"
  }
]

Requirements:
- All questions MUST be based on the provided material
- Use a mix of question types: multiple_choice (4 options), true_false (2 options: "True", "False")
- For multiple choice, provide 4 realistic options
- Correct answer must be one of the options
- Marks: 1-3 points per question based on difficulty
- Include clear explanations
- Make questions test understanding, not just memorization

Return ONLY the JSON array, no other text.`;

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      
      let jsonText = text.trim();
      if (jsonText.startsWith('```json')) {
        jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      }
      if (jsonText.startsWith('```')) {
        jsonText = jsonText.replace(/```\n?/g, '');
      }
      
      const questions: TestQuestion[] = JSON.parse(jsonText).map((q: any, index: number) => ({
        id: `q${index + 1}`,
        ...q
      }));

      const totalMarks = questions.reduce((sum, q) => sum + q.marks, 0);

      const newTest: AITest = {
        id: Date.now().toString(),
        teacher_id: user?.id || '',
        title: generateParams.title,
        subject: generateParams.subject,
        grade_level: '',
        difficulty: generateParams.difficulty,
        questions,
        total_marks: totalMarks,
        duration_minutes: generateParams.num_questions * 2,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      setGeneratedTest(newTest);
      toast.success('Test generated successfully! Review and save below.');
    } catch (error: any) {
      console.error('Error generating test:', error);
      
      // More detailed error messages
      if (error?.message?.includes('API key')) {
        toast.error('Invalid API key. Please check your VITE_GEMINI_API_KEY in .env file');
      } else if (error?.message?.includes('404') || error?.message?.includes('not found')) {
        toast.error('Model not available. Please update @google/generative-ai package to latest version');
      } else if (error?.message?.includes('quota')) {
        toast.error('API quota exceeded. Please check your Gemini API usage');
      } else {
        toast.error('Failed to generate test. Please try again or check your API key.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const saveGeneratedTest = async () => {
    if (!generatedTest) return;

    try {
      const { error } = await supabase
        .from('ai_tests')
        .insert({
          teacher_id: user?.id,
          title: generatedTest.title,
          subject: generatedTest.subject,
          grade_level: generatedTest.grade_level,
          difficulty: generatedTest.difficulty,
          questions: generatedTest.questions,
          total_marks: generatedTest.total_marks,
          duration_minutes: generatedTest.duration_minutes,
        });

      if (error) throw error;

      toast.success('Test saved to library!');
      setShowGenerateModal(false);
      setGeneratedTest(null);
      setUploadedFile(null);
      setExtractedText('');
      setGenerateParams({
        title: '',
        subject: '',
        num_questions: 10,
        difficulty: 'medium',
      });
      await loadTests();
    } catch (error) {
      console.error('Error saving test:', error);
      toast.error('Failed to save test');
    }
  };

  const deleteTest = async (id: string) => {
    if (!confirm('Are you sure you want to delete this test?')) return;

    try {
      const { error } = await supabase
        .from('ai_tests')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTests(tests.filter(t => t.id !== id));
      toast.success('Test deleted successfully');
    } catch (error) {
      console.error('Error deleting test:', error);
      toast.error('Failed to delete test');
    }
  };

  const downloadTest = (test: AITest) => {
    const content = `${test.title}\n${test.subject ? test.subject + ' - ' : ''}Difficulty: ${test.difficulty}\nTotal Marks: ${test.total_marks}\nDuration: ${test.duration_minutes} minutes\n\n` +
      test.questions.map((q, i) => {
        let questionText = `${i + 1}. ${q.question} (${q.marks} marks)\n`;
        if (q.options) {
          questionText += q.options.map((opt, j) => `   ${String.fromCharCode(65 + j)}. ${opt}`).join('\n') + '\n';
        }
        questionText += `\nCorrect Answer: ${q.correct_answer}\n`;
        if (q.explanation) {
          questionText += `Explanation: ${q.explanation}\n`;
        }
        return questionText;
      }).join('\n\n');

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${test.title.replace(/\s+/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const viewTest = (test: AITest) => {
    setSelectedTest(test);
    setShowViewModal(true);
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">AI Test Generator</h1>
          <p className="text-gray-600 mt-2">Upload your notes PDF and generate instant quizzes</p>
        </div>
        <button
          onClick={() => setShowGenerateModal(true)}
          className="mt-4 sm:mt-0 inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Sparkles className="h-5 w-5 mr-2" />
          Generate Test
        </button>
      </div>

      {/* Tests Grid */}
      {tests.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-12 text-center border border-gray-100">
          <Sparkles className="h-16 w-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No tests yet</h3>
          <p className="text-gray-600 mb-6">Upload your notes PDF and generate your first AI-powered test.</p>
          <button
            onClick={() => setShowGenerateModal(true)}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
          >
            <Sparkles className="h-5 w-5 mr-2" />
            Generate Test
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tests.map((test) => (
            <div key={test.id} className="bg-white rounded-lg shadow-sm p-6 border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">{test.title}</h3>
                  <div className="flex flex-wrap gap-2">
                    {test.subject && (
                      <span className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">
                        {test.subject}
                      </span>
                    )}
                    <span className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded-full">
                      {test.difficulty}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Questions:</span>
                  <span className="font-medium text-gray-900">{test.questions.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Total Marks:</span>
                  <span className="font-medium text-gray-900">{test.total_marks}</span>
                </div>
                {test.duration_minutes && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-medium text-gray-900">{test.duration_minutes} min</span>
                  </div>
                )}
              </div>
              
              <div className="flex items-center justify-between pt-4 border-t border-gray-100 gap-2">
                <button
                  onClick={() => viewTest(test)}
                  className="flex-1 inline-flex items-center justify-center text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  <Eye className="h-4 w-4 mr-1" />
                  View
                </button>
                <button
                  onClick={() => downloadTest(test)}
                  className="p-2 text-green-600 hover:bg-green-50 rounded"
                  title="Download"
                >
                  <Download className="h-4 w-4" />
                </button>
                <button
                  onClick={() => deleteTest(test.id)}
                  className="p-2 text-red-600 hover:bg-red-50 rounded"
                  title="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Generate Test Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">Generate AI Test</h2>
              <button
                onClick={() => {
                  setShowGenerateModal(false);
                  setGeneratedTest(null);
                  setUploadedFile(null);
                  setExtractedText('');
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6">
              {!generatedTest ? (
                <form onSubmit={generateTest} className="space-y-6">
                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Upload Notes PDF *
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-indigo-400 transition-colors">
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={handleFileUpload}
                        className="hidden"
                        id="pdf-upload"
                      />
                      <label htmlFor="pdf-upload" className="cursor-pointer">
                        {uploadedFile ? (
                          <div className="flex items-center justify-center gap-3">
                            <FileText className="h-8 w-8 text-green-500" />
                            <div className="text-left">
                              <p className="font-medium text-gray-900">{uploadedFile.name}</p>
                              <p className="text-sm text-gray-500">
                                {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                            <p className="text-gray-600 font-medium">Click to upload PDF</p>
                            <p className="text-sm text-gray-500 mt-1">Maximum file size: 10MB</p>
                          </div>
                        )}
                      </label>
                    </div>
                    {extractedText && (
                      <p className="mt-2 text-sm text-green-600">
                        ✓ {extractedText.length} characters extracted from PDF
                      </p>
                    )}
                  </div>

                  {/* Test Details */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Test Title *
                      </label>
                      <input
                        type="text"
                        value={generateParams.title}
                        onChange={(e) => setGenerateParams({ ...generateParams, title: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="e.g., Chapter 5 Quiz"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Subject (Optional)
                      </label>
                      <input
                        type="text"
                        value={generateParams.subject}
                        onChange={(e) => setGenerateParams({ ...generateParams, subject: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="e.g., Mathematics"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Number of Questions
                      </label>
                      <input
                        type="number"
                        min="5"
                        max="50"
                        value={generateParams.num_questions}
                        onChange={(e) => setGenerateParams({ ...generateParams, num_questions: parseInt(e.target.value) })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Difficulty Level
                      </label>
                      <select
                        value={generateParams.difficulty}
                        onChange={(e) => setGenerateParams({ ...generateParams, difficulty: e.target.value as 'easy' | 'medium' | 'hard' })}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                      >
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowGenerateModal(false);
                        setUploadedFile(null);
                        setExtractedText('');
                      }}
                      className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isGenerating || !uploadedFile}
                      className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center gap-2"
                    >
                      {isGenerating ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-5 w-5" />
                          Generate Test
                        </>
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                /* Generated Test Preview */
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                    <h3 className="font-semibold text-indigo-900 mb-2">{generatedTest.title}</h3>
                    <div className="flex gap-4 text-sm text-indigo-700">
                      {generatedTest.subject && <span>Subject: {generatedTest.subject}</span>}
                      <span>Difficulty: {generatedTest.difficulty}</span>
                      <span>Questions: {generatedTest.questions.length}</span>
                      <span>Total Marks: {generatedTest.total_marks}</span>
                      <span>Duration: {generatedTest.duration_minutes} min</span>
                    </div>
                  </div>

                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {generatedTest.questions.map((q, index) => (
                      <div key={q.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                        <p className="font-medium text-gray-900 mb-2">
                          {index + 1}. {q.question} <span className="text-sm text-gray-500">({q.marks} marks)</span>
                        </p>
                        {q.options && (
                          <div className="space-y-1 ml-4">
                            {q.options.map((opt, i) => (
                              <p
                                key={i}
                                className={`text-sm ${opt === q.correct_answer ? 'text-green-700 font-medium' : 'text-gray-600'}`}
                              >
                                {String.fromCharCode(65 + i)}. {opt}
                                {opt === q.correct_answer && ' ✓'}
                              </p>
                            ))}
                          </div>
                        )}
                        {q.explanation && (
                          <p className="text-sm text-gray-600 mt-2 ml-4">
                            <span className="font-medium">Explanation:</span> {q.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                    <button
                      onClick={() => setGeneratedTest(null)}
                      className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                    >
                      Regenerate
                    </button>
                    <button
                      onClick={saveGeneratedTest}
                      className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                    >
                      <Download className="h-5 w-5" />
                      Save to Library
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Test Modal */}
      {showViewModal && selectedTest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-900">{selectedTest.title}</h2>
              <button
                onClick={() => {
                  setShowViewModal(false);
                  setSelectedTest(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-6 w-6" />
              </button>
            </div>

            <div className="p-6">
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                  {selectedTest.subject && (
                    <div>
                      <span className="text-gray-600">Subject:</span>
                      <p className="font-medium text-gray-900">{selectedTest.subject}</p>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-600">Difficulty:</span>
                    <p className="font-medium text-gray-900 capitalize">{selectedTest.difficulty}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Questions:</span>
                    <p className="font-medium text-gray-900">{selectedTest.questions.length}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Total Marks:</span>
                    <p className="font-medium text-gray-900">{selectedTest.total_marks}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                {selectedTest.questions.map((q, index) => (
                  <div key={q.id} className="border-b border-gray-200 pb-6 last:border-0">
                    <p className="font-semibold text-gray-900 mb-3">
                      {index + 1}. {q.question}
                      <span className="ml-2 text-sm text-gray-500">({q.marks} marks)</span>
                    </p>
                    {q.options && (
                      <div className="space-y-2 ml-6">
                        {q.options.map((opt, i) => (
                          <p
                            key={i}
                            className={`${opt === q.correct_answer ? 'text-green-700 font-medium bg-green-50 px-3 py-2 rounded' : 'text-gray-700'}`}
                          >
                            {String.fromCharCode(65 + i)}. {opt}
                            {opt === q.correct_answer && ' ✓ Correct'}
                          </p>
                        ))}
                      </div>
                    )}
                    {q.explanation && (
                      <p className="text-sm text-gray-600 mt-3 ml-6 bg-blue-50 px-3 py-2 rounded">
                        <span className="font-medium text-blue-900">Explanation:</span> {q.explanation}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-gray-200 mt-6">
                <button
                  onClick={() => downloadTest(selectedTest)}
                  className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center gap-2"
                >
                  <Download className="h-5 w-5" />
                  Download
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
