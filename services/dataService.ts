
import { Student, ClassInfo, User, EvaluationLevel, ContentGroup, StatData } from '../types';

// Generate Mock Classes for Grades 1-5 (7-8 classes per grade)
const generateMockClasses = (): ClassInfo[] => {
  const classes: ClassInfo[] = [];
  const grades = ['1', '2', '3', '4', '5'];
  
  grades.forEach(grade => {
    // Randomize between 7 and 8 classes per grade
    const numClasses = grade === '1' || grade === '3' || grade === '5' ? 8 : 7;
    
    for (let i = 1; i <= numClasses; i++) {
      classes.push({
        id: `${grade}.${i}`,
        name: `${grade}A${i}`, // Changed to 3A1, 3A2 format
        grade: grade
      });
    }
  });
  
  return classes;
};

export const MOCK_CLASSES: ClassInfo[] = generateMockClasses();

// Mock Users
export const MOCK_GVCN: User = {
  id: 'gv01',
  name: 'Cô Nguyễn Thị Lan', // Updated Persona
  role: 'GVCN',
  // Assign GVCN to a few classes in Grade 3
  assignedClasses: ['3.1', '3.2', '3.3', '3.4'],
  // GVCN Lan teaches basic subjects, but NOT specialized subjects like Music, PE, English
  assignedSubjects: ['Toán', 'Tiếng Việt', 'Đạo đức', 'Tự nhiên & Xã hội', 'Công nghệ'],
};

export const MOCK_ADMIN: User = {
  id: 'admin01',
  name: 'Administrator',
  role: 'ADMIN',
  assignedClasses: [], // Can access all
};

export const MOCK_GVBM: User = {
  id: 'gvbm01',
  name: 'Thầy David Phạm',
  role: 'GVBM',
  assignedClasses: [], // GVBM access logic handled in App.tsx (similar to Admin for reading)
  assignedSubjects: ['Tiếng Anh'], // Only sees English
};

export const MOCK_GRADE_HEAD: User = {
  id: 'tt01',
  name: 'Cô Phạm Thị Thu',
  role: 'GRADE_HEAD',
  managedGrade: '3', // Head of Grade 3
  assignedClasses: [], // Access implied by managedGrade
  assignedSubjects: [], // Access to all subjects in that grade
};

// Subjects and Competencies configuration
export const SUBJECTS = ['Toán', 'Tiếng Việt', 'Tiếng Anh', 'Đạo đức', 'Tự nhiên & Xã hội', 'Tin học', 'Công nghệ', 'Giáo dục thể chất', 'Âm nhạc', 'Mỹ thuật'];

export const COMPETENCIES = [
  // Năng lực chung
  'Tự chủ và tự học', 
  'Giao tiếp và hợp tác', 
  'Giải quyết vấn đề và sáng tạo',
  // Năng lực đặc thù
  'Ngôn ngữ',
  'Tính toán',
  'Khoa học',
  'Thẩm mỹ',
  'Thể chất'
];

export const QUALITIES = ['Yêu nước', 'Nhân ái', 'Chăm chỉ', 'Trung thực', 'Trách nhiệm'];

// Helper to generate random evaluation
const randomLevel = (group: ContentGroup): EvaluationLevel => {
  const rand = Math.random();
  
  // 5% chance of "Not Entered" (Chưa nhập)
  if (rand > 0.95) return EvaluationLevel.CND;

  if (group === ContentGroup.SUBJECT) {
    if (rand > 0.6) return EvaluationLevel.HTT; // 40% HTT
    if (rand > 0.15) return EvaluationLevel.HT; // 45% HT
    return EvaluationLevel.CHT; // 15% CHT
  } else {
    if (rand > 0.7) return EvaluationLevel.T;
    if (rand > 0.1) return EvaluationLevel.D;
    return EvaluationLevel.C;
  }
};

const COMMENTS = [
  "Hoàn thành tốt nội dung môn học",
  "Tiếp thu bài nhanh, hăng hái phát biểu",
  "Cần cẩn thận hơn trong tính toán",
  "Có tiến bộ rõ rệt trong kỳ này",
  "Ngoan ngoãn, lễ phép với thầy cô",
  "Biết giúp đỡ bạn bè",
  "Cần rèn luyện thêm chữ viết",
  "Thường xuyên quên sách vở"
];

// Generate Mock Students
export const generateStudents = (): Student[] => {
  const students: Student[] = [];
  let studentIdCounter = 1;

  MOCK_CLASSES.forEach(cls => {
    // Generate 30-45 students per class
    const count = 30 + Math.floor(Math.random() * 16); 
    for (let i = 0; i < count; i++) {
      const id = `HS${studentIdCounter.toString().padStart(5, '0')}`;
      const assessments = [
        ...SUBJECTS.map(sub => {
          const level = randomLevel(ContentGroup.SUBJECT);
          return {
            subject: sub,
            group: ContentGroup.SUBJECT,
            level: level,
            comment: level === EvaluationLevel.CND ? "" : COMMENTS[Math.floor(Math.random() * COMMENTS.length)]
          };
        }),
        ...COMPETENCIES.map(comp => ({
          subject: comp,
          group: ContentGroup.COMPETENCE,
          level: randomLevel(ContentGroup.COMPETENCE),
          comment: ""
        })),
        ...QUALITIES.map(qual => ({
          subject: qual,
          group: ContentGroup.QUALITY,
          level: randomLevel(ContentGroup.QUALITY),
          comment: ""
        }))
      ];

      students.push({
        id: id,
        studentCode: `0${243190000 + studentIdCounter}`,
        fullName: `Học Sinh ${cls.name} - ${i + 1}`,
        classId: cls.id,
        assessments
      });
      studentIdCounter++;
    }
  });
  return students;
};

export const MOCK_STUDENTS = generateStudents();

// Statistics Aggregation Logic
export const aggregateData = (students: Student[], filterClassId: string): StatData[] => {
  const filteredStudents = filterClassId === 'ALL' 
    ? students 
    : students.filter(s => s.classId === filterClassId);

  const statsMap: Record<string, StatData> = {};
  // For 'ALL' context, we also need to track stats per class
  const classBreakdownMap: Record<string, Record<string, StatData>> = {};

  // Initialize Map
  [...SUBJECTS, ...COMPETENCIES, ...QUALITIES].forEach(item => {
    statsMap[item] = { name: item, total: 0, HTT: 0, HT: 0, CHT: 0, CND: 0, T: 0, D: 0, C: 0 };
    classBreakdownMap[item] = {};
  });

  const updateStatEntry = (entry: StatData, level: string) => {
    entry.total++;
    // Handle mapping for 'Đ'
    let key: string = level;
    if (level === EvaluationLevel.D) {
        key = 'D';
    }
    // @ts-ignore - Dynamic key access
    if (entry[key] !== undefined) {
        // @ts-ignore
        entry[key]++;
    }
  };

  filteredStudents.forEach(student => {
    student.assessments.forEach(ass => {
      // 1. Update Aggregate Total
      const mainEntry = statsMap[ass.subject];
      if (mainEntry) {
        updateStatEntry(mainEntry, ass.level);
      }

      // 2. Update Class Breakdown (Only if viewing ALL)
      if (filterClassId === 'ALL') {
          if (!classBreakdownMap[ass.subject][student.classId]) {
              // Initialize class entry if not exists
              const clsInfo = MOCK_CLASSES.find(c => c.id === student.classId);
              const clsName = clsInfo ? `Lớp ${clsInfo.name}` : `Lớp ${student.classId}`;
              
              classBreakdownMap[ass.subject][student.classId] = {
                  name: clsName,
                  classId: student.classId,
                  total: 0, HTT: 0, HT: 0, CHT: 0, CND: 0, T: 0, D: 0, C: 0
              };
          }
          const classEntry = classBreakdownMap[ass.subject][student.classId];
          updateStatEntry(classEntry, ass.level);
      }
    });
  });

  // Convert map to array and attach children
  return Object.values(statsMap).map(stat => {
      if (filterClassId === 'ALL') {
          // Sort children by class name naturally (1.1, 1.2 ... 1.10)
          const children = Object.values(classBreakdownMap[stat.name]).sort((a, b) => {
             return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
          });
          return { ...stat, children };
      }
      return stat;
  });
};

export const getFilteredStudents = (students: Student[], filterClassId: string) => {
    return filterClassId === 'ALL' 
    ? students 
    : students.filter(s => s.classId === filterClassId);
}
