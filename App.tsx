
import React, { useState, useMemo, useRef, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import DashboardPage from './components/DashboardPanel'; // Renamed internally to Page
import GradebookTable from './components/GradebookTable';
import { 
  MOCK_GVCN, 
  MOCK_ADMIN,
  MOCK_GVBM,
  MOCK_GRADE_HEAD,
  MOCK_CLASSES, 
  MOCK_STUDENTS,
  getFilteredStudents
} from './services/dataService';
import { User } from './types';
import { Search, Bell, ChevronDown, Check, LogOut } from 'lucide-react';

const App: React.FC = () => {
  // --- Global State ---
  const [currentUser, setCurrentUser] = useState<User>(MOCK_GVCN);
  
  // UI State
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Navigation State
  const [currentView, setCurrentView] = useState<'gradebook' | 'dashboard'>('dashboard');
  
  // Filter State (Shared)
  const [selectedClassId, setSelectedClassId] = useState<string>(
    currentUser.role === 'GVCN' ? currentUser.assignedClasses[0] : 'ALL'
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Sync initial class when user changes role
  const handleRoleSwitch = (role: 'ADMIN' | 'GVCN' | 'GVBM' | 'GRADE_HEAD') => {
    let newUser;
    if (role === 'ADMIN') newUser = MOCK_ADMIN;
    else if (role === 'GVBM') newUser = MOCK_GVBM;
    else if (role === 'GRADE_HEAD') newUser = MOCK_GRADE_HEAD;
    else newUser = MOCK_GVCN;

    setCurrentUser(newUser);
    
    // Determine default class selection
    let defaultClass = 'ALL';
    if (role === 'GVCN') {
        defaultClass = MOCK_GVCN.assignedClasses[0];
    } 
    // Admin, GVBM, GRADE_HEAD all default to 'ALL' initially
    
    setSelectedClassId(defaultClass);
    setIsUserMenuOpen(false); // Close menu after selection
  };

  // --- Handlers ---
  const handleNavigate = (view: 'gradebook' | 'dashboard') => {
      setCurrentView(view);
  };

  const handleDeepLink = (classId: string) => {
    // Switch to gradebook and set the class filter
    setSelectedClassId(classId);
    setCurrentView('gradebook');
  };

  // Filter students for the Gradebook Table
  const filteredStudents = useMemo(() => {
    // If specific class selected
    if (selectedClassId !== 'ALL') {
        return getFilteredStudents(MOCK_STUDENTS, selectedClassId);
    }
    // If ALL selected
    if (currentUser.role === 'ADMIN' || currentUser.role === 'GVBM') return MOCK_STUDENTS;
    if (currentUser.role === 'GRADE_HEAD' && currentUser.managedGrade) {
        // Filter students belonging to the managed grade
        const gradeClasses = MOCK_CLASSES.filter(c => c.grade === currentUser.managedGrade).map(c => c.id);
        return MOCK_STUDENTS.filter(s => gradeClasses.includes(s.classId));
    }
    // GVCN selecting ALL -> Show all their assigned students
    return MOCK_STUDENTS.filter(s => currentUser.assignedClasses.includes(s.classId));
  }, [selectedClassId, currentUser]);

  // Helper to get visual properties for users
  const getUserVisuals = (role: string, name: string) => {
      switch(role) {
          case 'ADMIN': return { bg: 'bg-blue-600', char: 'A', desc: ' / Ban giám hiệu' };
          case 'GVBM': return { bg: 'bg-rose-500', char: name.charAt(0), desc: 'GV Bộ môn' };
          case 'GVCN': return { bg: 'bg-emerald-600', char: name.charAt(0), desc: 'GV Chủ nhiệm' };
          case 'GRADE_HEAD': return { bg: 'bg-purple-600', char: name.charAt(0), desc: 'Tổ trưởng Khối' };
          default: return { bg: 'bg-gray-500', char: 'U', desc: 'User' };
      }
  };

  const currentVisuals = getUserVisuals(currentUser.role, currentUser.name);

  // List of available personas for the dropdown
  const simulationUsers = [
      { role: 'ADMIN', data: MOCK_ADMIN, label: 'Administrator' },
      { role: 'GRADE_HEAD', data: MOCK_GRADE_HEAD, label: MOCK_GRADE_HEAD.name }, // Cô Phạm Thị Thu
      { role: 'GVBM', data: MOCK_GVBM, label: MOCK_GVBM.name }, // Thầy David Phạm
      { role: 'GVCN', data: MOCK_GVCN, label: MOCK_GVCN.name }, // Cô Nguyễn Thị Lan
  ];

  return (
    <div className="flex min-h-screen bg-[#f1f5f9]">
      <Sidebar 
        onNavigate={handleNavigate} 
        activeTab={currentView}
      />
      
      <div className="flex-1 ml-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-gray-200 px-6 flex items-center justify-between sticky top-0 z-40 shadow-sm z-50">
           <div className="flex items-center text-gray-800 text-lg font-bold">
               <span 
                 className={`text-gray-400 font-normal mr-2 ${currentView === 'dashboard' ? 'hover:underline cursor-pointer' : ''}`}
                 onClick={() => currentView === 'dashboard' && setCurrentView('gradebook')}
               >
                   Sổ đánh giá
               </span>
               <span className="text-gray-300 mx-2">/</span>
               <span className="truncate max-w-[150px] sm:max-w-none">{currentView === 'gradebook' ? 'Sổ ghi điểm' : 'Dashboard Tổng hợp'}</span>
           </div>

           <div className="flex items-center space-x-3 md:space-x-5">
              <Search className="text-gray-400 cursor-pointer hover:text-gray-600 hidden sm:block" size={20} />
              <div className="relative hidden sm:block">
                 <Bell className="text-gray-400 cursor-pointer hover:text-gray-600" size={20} />
                 <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">3</span>
              </div>
              <button className="px-4 py-1.5 bg-primary text-white text-sm rounded-md font-medium hover:bg-blue-800 transition shadow-sm hidden sm:block">
                 ← Trang chủ
              </button>
              
              {/* User Profile Dropdown */}
              <div className="relative" ref={userMenuRef}>
                 <button 
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center space-x-2 bg-gray-50 hover:bg-gray-100 py-1.5 px-3 rounded-lg border border-gray-200 transition-colors"
                 >
                    <div className={`w-8 h-8 rounded-full ${currentVisuals.bg} flex items-center justify-center text-white text-sm font-bold shadow-sm`}>
                        {currentVisuals.char}
                    </div>
                    <div className="text-left hidden lg:block max-w-[120px]">
                        <div className="text-xs font-bold text-gray-700 truncate">{currentUser.name}</div>
                        <div className="text-[10px] text-gray-500 font-medium truncate">{currentVisuals.desc}</div>
                    </div>
                    <ChevronDown size={14} className="text-gray-400" />
                 </button>

                 {/* Dropdown Menu */}
                 {isUserMenuOpen && (
                    <div className="absolute top-full right-0 mt-2 w-80 bg-white rounded-lg shadow-xl border border-gray-200 z-[100] animate-in fade-in zoom-in-95 duration-200 overflow-hidden">
                        {/* Dropdown Header */}
                        <div className="px-4 py-3 border-b border-gray-100 bg-gray-50/50">
                            <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-0.5">Giả lập: Chuyển đổi tài khoản</h3>
                            <p className="text-[11px] text-gray-400">Chọn user để test phân quyền dữ liệu</p>
                        </div>
                        
                        {/* User List */}
                        <div className="py-1">
                            {simulationUsers.map((u) => {
                                const visuals = getUserVisuals(u.role, u.label);
                                const isActive = currentUser.role === u.role;
                                return (
                                    <div 
                                        key={u.role}
                                        onClick={() => handleRoleSwitch(u.role as any)}
                                        className={`flex items-center px-4 py-3 cursor-pointer transition-colors relative group ${isActive ? 'bg-blue-50' : 'hover:bg-gray-50'}`}
                                    >
                                        {/* Avatar */}
                                        <div className={`w-10 h-10 rounded-full ${visuals.bg} flex items-center justify-center text-white font-bold mr-3 shadow-sm flex-shrink-0`}>
                                            {visuals.char}
                                        </div>
                                        
                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className={`text-sm font-semibold truncate ${isActive ? 'text-blue-700' : 'text-gray-700'}`}>
                                                {u.label}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                {visuals.desc}
                                            </div>
                                        </div>

                                        {/* Checkmark */}
                                        {isActive && (
                                            <Check size={16} className="text-blue-600 ml-2" />
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Footer / Logout */}
                        <div className="border-t border-gray-100 py-1">
                            <button className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center transition-colors">
                                <LogOut size={16} className="mr-3" />
                                Đăng xuất
                            </button>
                        </div>
                    </div>
                 )}
              </div>
           </div>
        </header>

        {/* Main Content Area */}
        <main className="p-4 sm:p-6 flex-1 overflow-y-auto">
            
            {currentView === 'gradebook' && (
                <div className="animate-in fade-in duration-300">
                    {/* Gradebook Header Filters */}
                    <div className="mb-6">
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 w-full">
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Năm học</label>
                            <select className="w-full bg-gray-100 border border-gray-200 rounded px-3 py-2 text-sm">
                                <option>2024-2025</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Khối học</label>
                            <select 
                                className="w-full bg-gray-100 border border-gray-200 rounded px-3 py-2 text-sm"
                                disabled={currentUser.role === 'GRADE_HEAD'}
                                value={currentUser.role === 'GRADE_HEAD' ? `Khối 0${currentUser.managedGrade}` : undefined}
                            >
                                <option>Khối 01</option>
                                <option>Khối 02</option>
                                <option>Khối 03</option>
                                <option>Khối 04</option>
                                <option>Khối 05</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Học kỳ</label>
                            <select className="w-full bg-gray-100 border border-gray-200 rounded px-3 py-2 text-sm">
                                <option>Giữa kỳ 1</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-500 mb-1">Tên lớp</label>
                            <select 
                                value={selectedClassId}
                                onChange={(e) => setSelectedClassId(e.target.value)}
                                className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-sm font-semibold text-gray-800 shadow-sm"
                            >
                                {(currentUser.role === 'ADMIN' || currentUser.role === 'GVBM' || currentUser.role === 'GRADE_HEAD') && <option value="ALL">Toàn trường / Khối</option>}
                                {currentUser.role === 'GVCN' && <option value="ALL">Tất cả lớp của tôi</option>}
                                {
                                    (() => {
                                        if (currentUser.role === 'ADMIN' || currentUser.role === 'GVBM') return MOCK_CLASSES;
                                        if (currentUser.role === 'GRADE_HEAD') return MOCK_CLASSES.filter(c => c.grade === currentUser.managedGrade);
                                        return MOCK_CLASSES.filter(c => currentUser.assignedClasses.includes(c.id));
                                    })().map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        </div>
                        </div>
                    </div>

                    <div id="gradebook-table-container">
                        <div className="flex justify-end mb-2">
                            <button className="flex items-center px-4 py-2 border border-green-500 text-green-600 bg-white rounded hover:bg-green-50 text-sm font-medium">
                                <span className="mr-2">📄</span> Xuất excel
                            </button>
                        </div>
                        <GradebookTable 
                            students={filteredStudents}
                            currentClassId={selectedClassId}
                        />
                    </div>
                </div>
            )}

            {currentView === 'dashboard' && (
                <DashboardPage 
                    user={currentUser}
                    allClasses={MOCK_CLASSES}
                    students={MOCK_STUDENTS}
                    currentClassId={selectedClassId}
                    onClassChange={setSelectedClassId}
                    onDeepLink={handleDeepLink}
                />
            )}

        </main>
      </div>
    </div>
  );
};

export default App;
