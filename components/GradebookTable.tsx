import React from 'react';
import { Student } from '../types';

interface GradebookTableProps {
  students: Student[];
  currentClassId: string;
}

const GradebookTable: React.FC<GradebookTableProps> = ({ students, currentClassId }) => {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 mt-4">
      {/* Table Controls (Visual Only) */}
      <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-blue-50/30">
        <div>
           <h3 className="text-gray-700 font-bold">Số học sinh: {students.length}</h3>
           <p className="text-xs text-red-500 font-medium mt-1">(Thầy cô có thể nhấn trực tiếp vào cột điểm để sửa điểm)</p>
           <p className="text-xs text-red-500 font-medium">(Thầy Cô nhấn tab/enter để hiển thị nhận xét tự động)</p>
        </div>
        <div className="flex space-x-2">
            <button className="px-4 py-2 bg-red-500 text-white text-sm font-medium rounded shadow hover:bg-red-600">Chốt sổ</button>
            <button className="px-4 py-2 bg-blue-500 text-white text-sm font-medium rounded shadow hover:bg-blue-600">Lịch sử chỉnh sửa</button>
            <button className="px-4 py-2 bg-indigo-600 text-white text-sm font-medium rounded shadow hover:bg-indigo-700">Lưu</button>
        </div>
      </div>
      
      {/* Student List Tab */}
      <div className="px-4 py-2 bg-blue-100/50 flex items-center">
          <div className="flex items-center space-x-2 bg-white px-3 py-1 rounded-t-lg border-t border-l border-r border-gray-200 text-primary font-bold text-sm">
             <span>Đang học ({students.length})</span>
             <span className="bg-indigo-600 text-white text-[10px] px-1.5 rounded-full">Thu gọn</span>
          </div>
      </div>

      {/* The Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-100 text-gray-700 text-xs uppercase font-bold text-center border-y border-gray-300">
              <th className="p-3 border-r border-gray-300 w-12">STT</th>
              <th className="p-3 border-r border-gray-300 w-32">Số định danh</th>
              <th className="p-3 border-r border-gray-300 text-left w-64">Họ và tên</th>
              <th className="p-3 border-r border-gray-300 w-24">Mức đạt được</th>
              <th className="p-3 text-left">Nhận xét</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {students.length === 0 ? (
                <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-400">
                        Không có học sinh nào trong danh sách lọc hiện tại.
                    </td>
                </tr>
            ) : (
                students.map((student, index) => {
                // Determine display evaluation for "Toan" just for demo
                const mathAssessment = student.assessments.find(a => a.subject === 'Toán');
                return (
                    <tr key={student.id} className="border-b border-gray-200 hover:bg-blue-50">
                    <td className="p-3 border-r border-gray-200 text-center">{index + 1}</td>
                    <td className="p-3 border-r border-gray-200 text-center">{student.studentCode}</td>
                    <td className="p-3 border-r border-gray-200 font-medium text-gray-800">{student.fullName}</td>
                    <td className="p-3 border-r border-gray-200 text-center">
                        <span className={`inline-block w-8 py-1 rounded text-xs font-bold ${
                            mathAssessment?.level === 'HTT' ? 'bg-blue-100 text-blue-800' :
                            mathAssessment?.level === 'HT' ? 'bg-blue-50 text-blue-600' :
                            mathAssessment?.level === 'CND' ? 'bg-gray-100 text-gray-500' :
                            'bg-red-50 text-red-600'
                        }`}>
                            {mathAssessment?.level || '-'}
                        </span>
                    </td>
                    <td className="p-3">
                        <div className="border border-gray-200 rounded p-2 text-gray-600 bg-white min-h-[40px]">
                            {mathAssessment?.comment}
                        </div>
                    </td>
                    </tr>
                );
                })
            )}
            
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default GradebookTable;