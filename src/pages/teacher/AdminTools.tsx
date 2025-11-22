import { useState } from 'react';
import { Trash2, RefreshCw, CheckCircle, XCircle, AlertCircle, Database } from 'lucide-react';
import { directSeedStudents, cleanupDirectSeedData } from '../../utils/directSeedStudents';

export default function AdminTools() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [results, setResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const handleSeedStudents = async () => {
    if (!confirm('This will add 10 students directly to the database. Continue?')) return;
    
    setIsSeeding(true);
    setResults(null);
    
    try {
      const seedResults = await directSeedStudents();
      setResults(seedResults);
    } catch (error) {
      console.error('Seeding error:', error);
      setResults({
        success: 0,
        failed: 10,
        errors: [String(error)]
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleCleanup = async () => {
    if (!confirm('This will DELETE all seeded student records. Continue?')) return;
    
    setIsCleaning(true);
    
    try {
      await cleanupDirectSeedData();
      setResults(null);
      alert('✅ Cleanup completed successfully');
    } catch (error) {
      console.error('Cleanup error:', error);
      alert('❌ Cleanup failed');
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Admin Tools</h1>
          <p className="text-gray-600 mt-2">Manage student data and database operations</p>
        </div>

        <div className="grid gap-6">
          {/* Direct Database Seed Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Database className="w-6 h-6 text-indigo-600" />
                  <h2 className="text-xl font-semibold text-gray-900">Add Students to Database</h2>
                </div>
                <p className="text-gray-600">
                  Add 10 students directly to the database (bypasses email verification).
                </p>
              </div>
            </div>

            <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4 mb-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-indigo-800">
                  <p className="font-medium mb-1">Direct Database Insertion</p>
                  <p>Students will appear in the Student List immediately. No email verification needed.</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4 mb-4">
              <h3 className="font-medium text-gray-900 mb-2">Students to be added:</h3>
              <div className="grid grid-cols-2 gap-2 text-sm text-gray-600">
                <div>
                  <p>• Farhaan Ahmed (ISE 5th A)</p>
                  <p>• Tanya Mehta (ISE 4th B)</p>
                  <p>• Shivang Kathait (ISE 6th A)</p>
                  <p>• Rokkam Akash (ISE 3rd C)</p>
                  <p>• Ayesha Singh (ISE 7th A)</p>
                </div>
                <div>
                  <p>• Sarika Raj (ISE 5th B)</p>
                  <p>• Rohan Mehra (ISE 4th C)</p>
                  <p>• Kirti Gupta (ISE 6th B)</p>
                  <p>• Harpreet Singh (ISE 8th A)</p>
                  <p>• Raushan Kumar (ISE 3rd D)</p>
                </div>
              </div>
            </div>

            <button
              onClick={handleSeedStudents}
              disabled={isSeeding}
              className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium transition-colors"
            >
              {isSeeding ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Adding Students...
                </>
              ) : (
                <>
                  <Database className="w-5 h-5" />
                  Add 10 Students to Database
                </>
              )}
            </button>
          </div>

          {/* Cleanup Card */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Trash2 className="w-6 h-6 text-red-600" />
                  <h2 className="text-xl font-semibold text-gray-900">Remove Student Records</h2>
                </div>
                <p className="text-gray-600">
                  Remove all seeded student records from the database.
                </p>
              </div>
            </div>

            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
              <div className="flex gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="text-sm text-red-800">
                  <p className="font-medium mb-1">Warning: This action cannot be undone!</p>
                  <p>This will permanently delete the 10 student records from the database.</p>
                </div>
              </div>
            </div>

            <button
              onClick={handleCleanup}
              disabled={isCleaning}
              className="w-full bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed flex items-center justify-center gap-2 font-medium transition-colors"
            >
              {isCleaning ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  Removing Records...
                </>
              ) : (
                <>
                  <Trash2 className="w-5 h-5" />
                  Delete All Student Records
                </>
              )}
            </button>
          </div>

          {/* Results Display */}
          {results && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Operation Results</h2>
              
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <div>
                    <p className="font-medium text-green-900">Success</p>
                    <p className="text-sm text-green-700">{results.success} students added to database</p>
                  </div>
                </div>

                {results.failed > 0 && (
                  <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
                    <XCircle className="w-6 h-6 text-red-600" />
                    <div>
                      <p className="font-medium text-red-900">Failed</p>
                      <p className="text-sm text-red-700">{results.failed} operations failed</p>
                    </div>
                  </div>
                )}

                {results.errors.length > 0 && (
                  <div className="mt-4">
                    <p className="font-medium text-gray-900 mb-2">Errors:</p>
                    <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto">
                      {results.errors.map((error, index) => (
                        <p key={index} className="text-sm text-red-600 mb-1">
                          • {error}
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    ✅ Students are now visible in the <strong>Student List</strong> page!
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Student List Reference */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Added Students</h2>
            <p className="text-gray-600 mb-4">These students will appear in your Student List:</p>
            
            <div className="bg-gray-50 rounded-lg p-4 overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 px-3 font-medium text-gray-900">Name</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-900">Email</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-900">Class</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-900">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  <tr>
                    <td className="py-2 px-3">Farhaan Ahmed</td>
                    <td className="py-2 px-3 text-xs">farhan.ahmed@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 5th A</td>
                    <td className="py-2 px-3">120h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Tanya Mehta</td>
                    <td className="py-2 px-3 text-xs">tanya.mehta@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 4th B</td>
                    <td className="py-2 px-3">98h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Shivang Kathait</td>
                    <td className="py-2 px-3 text-xs">shivang.kathait@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 6th A</td>
                    <td className="py-2 px-3">140h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Rokkam Akash</td>
                    <td className="py-2 px-3 text-xs">rokkam.akash@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 3rd C</td>
                    <td className="py-2 px-3">75h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Ayesha Singh</td>
                    <td className="py-2 px-3 text-xs">ayesha.singh@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 7th A</td>
                    <td className="py-2 px-3">160h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Sarika Raj</td>
                    <td className="py-2 px-3 text-xs">sarika.raj@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 5th B</td>
                    <td className="py-2 px-3">112h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Rohan Mehra</td>
                    <td className="py-2 px-3 text-xs">rohan.mehra@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 4th C</td>
                    <td className="py-2 px-3">89h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Kirti Gupta</td>
                    <td className="py-2 px-3 text-xs">kirti.gupta@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 6th B</td>
                    <td className="py-2 px-3">132h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Harpreet Singh</td>
                    <td className="py-2 px-3 text-xs">harpreet.singh@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 8th A</td>
                    <td className="py-2 px-3">170h</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3">Raushan Kumar</td>
                    <td className="py-2 px-3 text-xs">raushan.kumar@student.com</td>
                    <td className="py-2 px-3 text-xs">ISE 3rd D</td>
                    <td className="py-2 px-3">68h</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
