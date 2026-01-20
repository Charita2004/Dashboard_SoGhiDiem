
export enum EvaluationLevel {
  HTT = 'HTT', // Hoàn thành tốt
  HT = 'HT',   // Hoàn thành
  CHT = 'CHT', // Chưa hoàn thành
  CND = 'CND', // Chưa nhập dữ liệu
  T = 'T',     // Tốt
  D = 'Đ',     // Đạt
  C = 'C',     // Cần cố gắng
}

export enum ContentGroup {
  SUBJECT = 'Môn học',
  COMPETENCE = 'Năng lực',
  QUALITY = 'Phẩm chất',
}

export interface Student {
  id: string;
  studentCode: string; // ma_hs
  fullName: string;    // ho_va_ten
  classId: string;     // lop
  assessments: Assessment[];
}

export interface Assessment {
  subject: string;       // mon
  group: ContentGroup;   // nhom_noidung
  level: EvaluationLevel;// muc_danh_gia
  comment: string;       // nhan_xet
}

export interface ClassInfo {
  id: string;
  name: string;
  grade: string;
}

export interface User {
  id: string;
  name: string;
  role: 'GVCN' | 'ADMIN' | 'GVBM' | 'GRADE_HEAD';
  assignedClasses: string[]; // List of class IDs
  assignedSubjects?: string[]; // List of subjects GVCN is responsible for
  managedGrade?: string; // Specific grade this user manages (For GRADE_HEAD)
}

export interface DashboardFilter {
  year: string;
  classId: string; // 'ALL' or specific class ID
  scope: 'CLASS' | 'SCHOOL';
}

export interface StatData {
  name: string; // Subject Name OR Class Name (in children)
  classId?: string; // Optional for child rows
  HTT?: number;
  HT?: number;
  CHT?: number;
  CND?: number;
  T?: number;
  D?: number;
  C?: number;
  total: number;
  children?: StatData[]; // Breakdown by class
}
