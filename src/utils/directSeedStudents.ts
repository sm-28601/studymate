import { supabase } from '../lib/supabase';

interface StudentData {
  full_name: string;
  email: string;
  department: string;
  semester: string;
  section: string;
  enrollment_date: string;
  study_hours: number;
  tasks_completed: number;
  current_streak: number;
}

const studentData: StudentData[] = [
  {
    full_name: 'Farhaan Ahmed',
    email: 'farhan.ahmed@student.com',
    department: 'ISE',
    semester: '5th',
    section: 'A',
    enrollment_date: '2024-07-15',
    study_hours: 120,
    tasks_completed: 18,
    current_streak: 6
  },
  {
    full_name: 'Tanya Mehta',
    email: 'tanya.mehta@student.com',
    department: 'ISE',
    semester: '4th',
    section: 'B',
    enrollment_date: '2024-08-03',
    study_hours: 98,
    tasks_completed: 15,
    current_streak: 4
  },
  {
    full_name: 'Shivang Kathait',
    email: 'shivang.kathait@student.com',
    department: 'ISE',
    semester: '6th',
    section: 'A',
    enrollment_date: '2024-07-28',
    study_hours: 140,
    tasks_completed: 22,
    current_streak: 7
  },
  {
    full_name: 'Rokkam Akash',
    email: 'rokkam.akash@student.com',
    department: 'ISE',
    semester: '3rd',
    section: 'C',
    enrollment_date: '2024-08-10',
    study_hours: 75,
    tasks_completed: 10,
    current_streak: 3
  },
  {
    full_name: 'Ayesha Singh',
    email: 'ayesha.singh@student.com',
    department: 'ISE',
    semester: '7th',
    section: 'A',
    enrollment_date: '2024-08-05',
    study_hours: 160,
    tasks_completed: 25,
    current_streak: 8
  },
  {
    full_name: 'Sarika Raj',
    email: 'sarika.raj@student.com',
    department: 'ISE',
    semester: '5th',
    section: 'B',
    enrollment_date: '2024-07-20',
    study_hours: 112,
    tasks_completed: 17,
    current_streak: 5
  },
  {
    full_name: 'Rohan Mehra',
    email: 'rohan.mehra@student.com',
    department: 'ISE',
    semester: '4th',
    section: 'C',
    enrollment_date: '2024-07-30',
    study_hours: 89,
    tasks_completed: 14,
    current_streak: 4
  },
  {
    full_name: 'Kirti Gupta',
    email: 'kirti.gupta@student.com',
    department: 'ISE',
    semester: '6th',
    section: 'B',
    enrollment_date: '2024-07-18',
    study_hours: 132,
    tasks_completed: 20,
    current_streak: 6
  },
  {
    full_name: 'Harpreet Singh',
    email: 'harpreet.singh@student.com',
    department: 'ISE',
    semester: '8th',
    section: 'A',
    enrollment_date: '2024-08-08',
    study_hours: 170,
    tasks_completed: 30,
    current_streak: 9
  },
  {
    full_name: 'Raushan Kumar',
    email: 'raushan.kumar@student.com',
    department: 'ISE',
    semester: '3rd',
    section: 'D',
    enrollment_date: '2024-07-25',
    study_hours: 68,
    tasks_completed: 9,
    current_streak: 2
  }
];

export async function directSeedStudents() {
  console.log('🌱 Starting direct student database insertion...');
  
  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  };

  for (const student of studentData) {
    try {
      // Generate a UUID for the student (mimicking auth user ID)
      const studentId = crypto.randomUUID();
      
      // Construct grade_level in format: "ISE 5th sem C sec"
      const gradeLevel = `${student.department} ${student.semester} sem ${student.section} sec`;

      // Insert directly into students table
      const { error } = await supabase
        .from('students')
        .insert({
          id: studentId,
          email: student.email,
          full_name: student.full_name,
          grade_level: gradeLevel,
          enrollment_date: student.enrollment_date,
          study_hours: student.study_hours,
          tasks_completed: student.tasks_completed,
          current_streak: student.current_streak,
          last_active: new Date().toISOString()
        });

      if (error) {
        // Check if it's a duplicate email error
        if (error.code === '23505') {
          console.log(`⚠️  Student already exists: ${student.full_name}`);
          results.success++; // Count as success since data is there
        } else {
          results.failed++;
          results.errors.push(`${student.full_name}: ${error.message}`);
          console.error(`❌ Failed for ${student.full_name}:`, error.message);
        }
        continue;
      }

      results.success++;
      console.log(`✅ Successfully added: ${student.full_name} (${gradeLevel})`);

    } catch (error) {
      results.failed++;
      results.errors.push(`${student.full_name}: ${error}`);
      console.error(`❌ Unexpected error for ${student.full_name}:`, error);
    }
  }

  console.log('\n📊 Direct Seeding Results:');
  console.log(`✅ Success: ${results.success}`);
  console.log(`❌ Failed: ${results.failed}`);
  
  if (results.errors.length > 0) {
    console.log('\n❌ Errors:');
    results.errors.forEach(error => console.log(`  - ${error}`));
  }

  return results;
}

// Helper function to delete all directly seeded students
export async function cleanupDirectSeedData() {
  console.log('🧹 Cleaning up directly seeded student data...');
  
  const emails = studentData.map(s => s.email);
  
  const { error } = await supabase
    .from('students')
    .delete()
    .in('email', emails);

  if (error) {
    console.error('❌ Cleanup failed:', error);
    return false;
  }

  console.log('✅ Cleanup completed');
  return true;
}
