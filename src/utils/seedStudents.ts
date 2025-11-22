import { supabase } from '../lib/supabase';

interface StudentSeedData {
  email: string;
  password: string;
  full_name: string;
  department: string;
  semester: string;
  section: string;
  enrollment_date: string;
  study_hours: number;
  tasks_completed: number;
  current_streak: number;
}

const studentData: StudentSeedData[] = [
  {
    email: 'farhan.ahmed@student.com',
    password: 'Farhaan@123',
    full_name: 'Farhaan Ahmed',
    department: 'ISE',
    semester: '5th',
    section: 'A',
    enrollment_date: '2024-07-15',
    study_hours: 120,
    tasks_completed: 18,
    current_streak: 6
  },
  {
    email: 'tanya.mehta@student.com',
    password: 'Tanya@123',
    full_name: 'Tanya Mehta',
    department: 'ISE',
    semester: '4th',
    section: 'B',
    enrollment_date: '2024-08-03',
    study_hours: 98,
    tasks_completed: 15,
    current_streak: 4
  },
  {
    email: 'shivang.kathait@student.com',
    password: 'Shivang@123',
    full_name: 'Shivang Kathait',
    department: 'ISE',
    semester: '6th',
    section: 'A',
    enrollment_date: '2024-07-28',
    study_hours: 140,
    tasks_completed: 22,
    current_streak: 7
  },
  {
    email: 'rokkam.akash@student.com',
    password: 'Akash@123',
    full_name: 'Rokkam Akash',
    department: 'ISE',
    semester: '3rd',
    section: 'C',
    enrollment_date: '2024-08-10',
    study_hours: 75,
    tasks_completed: 10,
    current_streak: 3
  },
  {
    email: 'ayesha.singh@student.com',
    password: 'Ayesha@123',
    full_name: 'Ayesha Singh',
    department: 'ISE',
    semester: '7th',
    section: 'A',
    enrollment_date: '2024-08-05',
    study_hours: 160,
    tasks_completed: 25,
    current_streak: 8
  },
  {
    email: 'sarika.raj@student.com',
    password: 'Sarika@123',
    full_name: 'Sarika Raj',
    department: 'ISE',
    semester: '5th',
    section: 'B',
    enrollment_date: '2024-07-20',
    study_hours: 112,
    tasks_completed: 17,
    current_streak: 5
  },
  {
    email: 'rohan.mehra@student.com',
    password: 'Rohan@123',
    full_name: 'Rohan Mehra',
    department: 'ISE',
    semester: '4th',
    section: 'C',
    enrollment_date: '2024-07-30',
    study_hours: 89,
    tasks_completed: 14,
    current_streak: 4
  },
  {
    email: 'kirti.gupta@student.com',
    password: 'Kirti@123',
    full_name: 'Kirti Gupta',
    department: 'ISE',
    semester: '6th',
    section: 'B',
    enrollment_date: '2024-07-18',
    study_hours: 132,
    tasks_completed: 20,
    current_streak: 6
  },
  {
    email: 'harpreet.singh@student.com',
    password: 'Harpreet@123',
    full_name: 'Harpreet Singh',
    department: 'ISE',
    semester: '8th',
    section: 'A',
    enrollment_date: '2024-08-08',
    study_hours: 170,
    tasks_completed: 30,
    current_streak: 9
  },
  {
    email: 'raushan.kumar@student.com',
    password: 'Raushan@123',
    full_name: 'Raushan Kumar',
    department: 'ISE',
    semester: '3rd',
    section: 'D',
    enrollment_date: '2024-07-25',
    study_hours: 68,
    tasks_completed: 9,
    current_streak: 2
  }
];

export async function seedStudents() {
  console.log('🌱 Starting student seeding process...');
  
  const results = {
    success: 0,
    failed: 0,
    errors: [] as string[]
  };

  for (const student of studentData) {
    try {
      // Construct grade_level in format: "ISE 5th sem A sec"
      const gradeLevel = `${student.department} ${student.semester} sem ${student.section} sec`;

      console.log(`Creating student: ${student.full_name} (${gradeLevel})`);

      // 1. Create auth user
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: student.email,
        password: student.password,
        options: {
          data: {
            name: student.full_name,
            role: 'student'
          }
        }
      });

      if (authError) {
        results.failed++;
        results.errors.push(`${student.email}: ${authError.message}`);
        console.error(`❌ Failed to create auth for ${student.email}:`, authError.message);
        continue;
      }

      if (!authData.user) {
        results.failed++;
        results.errors.push(`${student.email}: No user data returned`);
        console.error(`❌ No user data for ${student.email}`);
        continue;
      }

      // 2. Create student record in students table
      const { error: studentError } = await supabase
        .from('students')
        .insert({
          user_id: authData.user.id,
          name: student.full_name,
          email: student.email,
          grade_level: gradeLevel,
          enrolled_at: student.enrollment_date,
          total_study_hours: student.study_hours,
          completed_tasks: student.tasks_completed,
          last_active: new Date().toISOString()
        });

      if (studentError) {
        results.failed++;
        results.errors.push(`${student.email}: ${studentError.message}`);
        console.error(`❌ Failed to create student record for ${student.email}:`, studentError.message);
        continue;
      }

      results.success++;
      console.log(`✅ Successfully created student: ${student.full_name} (${gradeLevel})`);

    } catch (error) {
      results.failed++;
      results.errors.push(`${student.email}: ${error}`);
      console.error(`❌ Unexpected error for ${student.email}:`, error);
    }

    // Small delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 100));
  }

  console.log('\n📊 Seeding Results:');
  console.log(`✅ Success: ${results.success}`);
  console.log(`❌ Failed: ${results.failed}`);
  
  if (results.errors.length > 0) {
    console.log('\n❌ Errors:');
    results.errors.forEach(error => console.log(`  - ${error}`));
  }

  return results;
}

// Helper function to delete all seeded students (for testing)
export async function cleanupSeedData() {
  console.log('🧹 Cleaning up seed data...');
  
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

// Export student data for reference
export { studentData };
