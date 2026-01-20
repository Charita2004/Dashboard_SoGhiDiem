
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Download, 
  ExternalLink,
  Users,
  Filter,
  ArrowLeft,
  Layers,
  ChevronDown,
  FileSpreadsheet,
  Files,
  Layout,
  Grid,
  ArrowDownCircle,
  FileText,
  Table,
  CalendarClock,
  MoveRight  // Kept for the pointer
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer
} from 'recharts';
import { User, ClassInfo, StatData, Student } from '../types';
import { aggregateData, SUBJECTS, COMPETENCIES, QUALITIES } from '../services/dataService';
import { generateExcelReport, generateWholeSchoolExcelReport } from '../services/excelService';

interface DashboardPageProps {
  user: User;
  allClasses: ClassInfo[];
  students: Student[];
  currentClassId: string;
  onClassChange: (classId: string) => void;
  onDeepLink: (classId: string) => void;
}

const COLORS = {
  BEST: '#1e3a8a',  // HTT / Tốt - Dark Blue
  GOOD: '#60a5fa',  // HT / Đạt - Light Blue
  BAD: '#ef4444',   // CHT / Chưa đạt - Red
  NONE: '#cbd5e1'   // Chưa nhập - Slate 300
};

type TabType = 'SUBJECT' | 'COMPETENCE' | 'QUALITY';
type ViewMode = 'COUNT' | 'PERCENT';
type ScopeMode = 'GRADE' | 'CLASS';

// --- NEW COMPONENT: Toggle Switch (Classic Style + Attention Grabber) ---
const ViewModeToggle = ({ mode, setMode }: { mode: ViewMode, setMode: (m: ViewMode) => void }) => {
  return (
    <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Animated Attention Grabber (Hidden on smaller screens to save space) */}
        <div className="hidden xl:flex items-center gap-1.5 animate-horizontal-bounce text-orange-500">
             <span className="text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-orange-700 px-2 py-0.5 rounded shadow-sm">
                Chế độ xem
             </span>
             <MoveRight size={20} strokeWidth={2.5} />
        </div>

        {/* The Toggle Container */}
        <div className="bg-white p-1 rounded-md flex text-xs font-semibold shadow-sm border border-gray-200">
            {/* Count Button */}
            <button 
                onClick={() => setMode('COUNT')} 
                className={`
                    px-2 sm:px-3 py-1 rounded transition-all duration-200 whitespace-nowrap
                    ${mode === 'COUNT' 
                        ? 'bg-blue-900 text-white shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }
                `}
            >
                Số lượng
            </button>

            {/* Percent Button */}
            <button 
                onClick={() => setMode('PERCENT')} 
                className={`
                    px-2 sm:px-3 py-1 rounded transition-all duration-200 whitespace-nowrap
                    ${mode === 'PERCENT' 
                        ? 'bg-blue-900 text-white shadow-sm' 
                        : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                    }
                `}
            >
                Phần trăm
            </button>
        </div>
    </div>
  );
};

const DashboardPage: React.FC<DashboardPageProps> = ({
  user,
  allClasses,
  students,
  currentClassId,
  onClassChange,
  onDeepLink
}) => {
  const [selectedYear, setSelectedYear] = useState('2024-2025');
  const [selectedTerm, setSelectedTerm] = useState('Cuối năm'); // New Semester State
  const [activeTab, setActiveTab] = useState<TabType>('SUBJECT');
  
  // View Modes - Separated for Zone A and Zone B
  const [viewModeA, setViewModeA] = useState<ViewMode>('COUNT');
  const [viewModeB, setViewModeB] = useState<ViewMode>('COUNT'); // Also used for Single Tier

  // Modified: GVCN defaults to CLASS mode
  const [scopeMode, setScopeMode] = useState<ScopeMode>(() => {
    if (user.role === 'GVCN') return 'CLASS';
    return currentClassId === 'ALL' ? 'GRADE' : 'CLASS';
  });
  
  // Subject Selection
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  
  // Grade Selection
  const [selectedGrade, setSelectedGrade] = useState<string>(
    user.role === 'GVCN' ? '3' : 
    user.role === 'GRADE_HEAD' ? (user.managedGrade || '3') : '1'
  );

  // Refs
  const exportMenuRef = useRef<HTMLDivElement>(null);
  const zoneBRef = useRef<HTMLDivElement>(null);
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false);

  // --- Effects ---

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (exportMenuRef.current && !exportMenuRef.current.contains(event.target as Node)) {
        setIsExportMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Enforce Class View for GVCN if entering with ALL
  useEffect(() => {
    if (user.role === 'GVCN' && scopeMode === 'CLASS' && currentClassId === 'ALL') {
         if (user.assignedClasses && user.assignedClasses.length > 0) {
             onClassChange(user.assignedClasses[0]);
         }
    }
  }, [user.role, scopeMode, currentClassId, user.assignedClasses, onClassChange]);

  // Sync selectedGrade when user role changes
  useEffect(() => {
    if (user.role === 'GVCN') {
        setSelectedGrade('3');
        setSelectedSubject('ALL'); // Force 'Overview' for GVCN
    }
    if (user.role === 'GRADE_HEAD' && user.managedGrade) setSelectedGrade(user.managedGrade);
    if (user.role === 'GVBM') setActiveTab('SUBJECT');
  }, [user.role, user.managedGrade]);

  // Default Subject Logic
  useEffect(() => {
    if (user.role === 'GVBM' && activeTab === 'SUBJECT' && user.assignedSubjects && user.assignedSubjects.length > 0) {
        setSelectedSubject(user.assignedSubjects[0]);
    } 
    // If in Grade Mode (Two-Tier), we generally want a specific subject selected for Zone B to work immediately
    else if (scopeMode === 'GRADE' && selectedSubject === 'ALL') {
        // We'll let the logic below pick the first one from stats if 'ALL' is set
    }
  }, [activeTab, currentClassId, user.role, user.assignedSubjects, scopeMode]);

  // FIX: Explicitly handle scope mode when role changes
  useEffect(() => {
    if (user.role === 'GVCN') {
        setScopeMode('CLASS'); // Force Class Mode for GVCN
    } else if (user.role === 'ADMIN' || user.role === 'GVBM' || user.role === 'GRADE_HEAD') {
        onClassChange('ALL');
        setScopeMode('GRADE');
    }
  }, [selectedGrade, user.role]);

  // Reset selected subject when active tab changes to ensure data consistency
  useEffect(() => {
      setSelectedSubject('ALL');
  }, [activeTab]);

  // --- Data Logic ---

  // Visible Tabs
  const visibleTabs: TabType[] = useMemo(() => {
    if (user.role === 'GVBM') return ['SUBJECT'];
    return ['SUBJECT', 'COMPETENCE', 'QUALITY'];
  }, [user.role]);

  // Available Classes for Dropdown
  const availableClasses = useMemo(() => {
    if (user.role === 'GVBM') return [{ id: 'ALL', name: `Toàn Khối ${selectedGrade}` }];
    
    let baseList = allClasses;
    let label = 'Toàn khối';

    if (user.role === 'ADMIN') {
        baseList = allClasses.filter(c => c.grade === selectedGrade);
        label = `Toàn Khối ${selectedGrade}`;
    } else if (user.role === 'GRADE_HEAD' && user.managedGrade) {
        baseList = allClasses.filter(c => c.grade === user.managedGrade);
        label = `Toàn Khối ${user.managedGrade}`;
    } else if (user.role === 'GVCN') {
        // Mock specific classes
        baseList = allClasses.filter(c => c.name.startsWith('3')); // Simplified
    }

    baseList.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    return [{ id: 'ALL', name: label }, ...baseList];
  }, [user, allClasses, selectedGrade]);

  // 1. Filter Students
  const filteredStudents = useMemo(() => {
    let targets = students;
    if (currentClassId === 'ALL') {
        let effectiveGrade = selectedGrade;
        if (user.role === 'GVCN') effectiveGrade = '3';
        if (user.role === 'GRADE_HEAD' && user.managedGrade) effectiveGrade = user.managedGrade;
        
        const gradeClassIds = allClasses.filter(c => c.grade === effectiveGrade).map(c => c.id);
        targets = students.filter(s => gradeClassIds.includes(s.classId));
    } else {
        targets = students.filter(s => s.classId === currentClassId);
    }
    return targets;
  }, [students, currentClassId, selectedGrade, allClasses, user.role, user.managedGrade]);

  const totalStudents = filteredStudents.length;

  // 2. Aggregate Data
  const fullStats = useMemo(() => {
    return aggregateData(filteredStudents, currentClassId === 'ALL' ? 'ALL' : currentClassId);
  }, [filteredStudents, currentClassId]);

  // 3. Filter by Active Tab (Zone A Data)
  const zoneAStats = useMemo(() => {
    let stats: StatData[] = [];
    switch (activeTab) {
        case 'SUBJECT':
            stats = fullStats.filter(s => SUBJECTS.includes(s.name));
            if (user.role === 'GVBM' && user.assignedSubjects) {
                stats = stats.filter(s => user.assignedSubjects?.includes(s.name));
            }
            break;
        case 'COMPETENCE': stats = fullStats.filter(s => COMPETENCIES.includes(s.name)); break;
        case 'QUALITY': stats = fullStats.filter(s => QUALITIES.includes(s.name)); break;
    }
    return stats;
  }, [fullStats, activeTab, user]);

  // 4. Zone B Data (Drill-down)
  const zoneBStats = useMemo(() => {
      // Check if selectedSubject is valid for current list
      const isValid = zoneAStats.some(s => s.name === selectedSubject);
      
      // Logic: If 'ALL' is selected OR currently selected item doesn't exist in new list (invalid), 
      // default to the first subject in Zone A
      const targetSubjectName = (selectedSubject === 'ALL' || !isValid) && zoneAStats.length > 0 
        ? zoneAStats[0].name 
        : selectedSubject;
      
      const stat = zoneAStats.find(s => s.name === targetSubjectName);
      return stat ? (stat.children || []) : [];
  }, [zoneAStats, selectedSubject]);

  // --- Handlers ---

  const handleExportCurrent = async () => {
    const exportDataRaw = aggregateData(filteredStudents, currentClassId === 'ALL' ? 'ALL' : currentClassId);
    let finalExportData = exportDataRaw;
    if (user.role === 'GVBM' && user.assignedSubjects) {
        finalExportData = exportDataRaw.filter(s => user.assignedSubjects?.includes(s.name));
    }

    // Determine if we should use the Single Class layout
    // Condition: User is GVCN OR a specific class is selected
    let targetClassName: string | undefined = undefined;
    if (currentClassId !== 'ALL') {
        const cls = allClasses.find(c => c.id === currentClassId);
        if (cls) targetClassName = cls.name;
    } else if (user.role === 'GVCN') {
         const cls = allClasses.find(c => c.id === user.assignedClasses[0]);
         if (cls) targetClassName = cls.name;
    }

    try { 
        await generateExcelReport(finalExportData, targetClassName); 
    } 
    catch (error) { 
        console.error(error);
        alert("Lỗi xuất báo cáo."); 
    }
    setIsExportMenuOpen(false);
  };

  // NEW: Handler for Grade Overview Export
  const handleExportGradeOverview = async () => {
      if (user.role !== 'GRADE_HEAD') return;
      
      // Get aggregated data for the WHOLE grade (Scope = ALL)
      const exportDataRaw = aggregateData(filteredStudents, 'ALL');
      const gradeTitle = `Khối ${user.managedGrade || selectedGrade}`;

      try {
          // Passing a string starting with "Khối" triggers the Grade Overview List layout in the service
          await generateExcelReport(exportDataRaw, gradeTitle);
      } catch (error) {
          console.error(error);
          alert("Lỗi xuất báo cáo tổng hợp khối.");
      }
      setIsExportMenuOpen(false);
  };

  // NEW: Handler for Grade Detail Export (Grid View)
  const handleExportGradeDetails = async () => {
      if (user.role !== 'GRADE_HEAD') return;
      
      // Get aggregated data for the WHOLE grade, but we want the Grid View
      // Passing undefined for the second argument triggers Grid View
      const exportDataRaw = aggregateData(filteredStudents, 'ALL');
      
      try {
          await generateExcelReport(exportDataRaw, undefined);
      } catch (error) {
           console.error(error);
          alert("Lỗi xuất báo cáo chi tiết lớp.");
      }
      setIsExportMenuOpen(false);
  };

  const handleExportWholeSchool = async () => {
      if (user.role !== 'ADMIN') return;
      try { await generateWholeSchoolExcelReport(students, allClasses); } 
      catch (error) { alert("Lỗi xuất báo cáo toàn trường."); }
      setIsExportMenuOpen(false);
  }

  const handleScopeChange = (mode: ScopeMode) => {
    setScopeMode(mode);
    if (mode === 'GRADE') {
        onClassChange('ALL');
    } else {
        if (user.role === 'GVCN' && user.assignedClasses?.length > 0) {
            onClassChange(user.assignedClasses[0]); // Force default class (e.g. 3A1) for GVCN
        } else {
            const firstSpecificClass = availableClasses.find(c => c.id !== 'ALL');
            if (firstSpecificClass) onClassChange(firstSpecificClass.id);
        }
    }
  };

  const handleSubjectClick = (subjectName: string) => {
      // Only scroll if we are in Two Tier layout
      if (isTwoTierLayout) {
          setSelectedSubject(subjectName);
          setTimeout(() => {
            zoneBRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 100);
      } 
  };

  // --- Render Helpers ---

  const getTabLabel = (type: TabType) => {
      if (type === 'SUBJECT') return 'MÔN HỌC & HĐGD';
      if (type === 'COMPETENCE') return 'NĂNG LỰC CỐT LÕI'; // Uppercase for new design
      return 'PHẨM CHẤT CHỦ YẾU'; // Uppercase for new design
  };

  const headers = activeTab === 'SUBJECT' 
      ? { best: 'HTT', good: 'HT', bad: 'CHT' }
      : { best: 'Tốt', good: 'Đạt', bad: 'Chưa đạt' };

  const formatCellData = (value: number | undefined, total: number, mode: ViewMode) => {
      const safeValue = value || 0;
      if (mode === 'COUNT') return safeValue;
      if (total === 0) return '0%';
      return `${((safeValue / total) * 100).toFixed(1)}%`;
  };

  const getTooltipData = (value: number | undefined, total: number, mode: ViewMode) => {
      const safeValue = value || 0;
      if (mode === 'PERCENT') return `Số lượng: ${safeValue} HS`;
      if (total === 0) return 'Tỷ lệ: 0%';
      return `Tỷ lệ: ${((safeValue / total) * 100).toFixed(1)}%`;
  };

  // NEW Custom Tooltip for Stacked 100% Chart
  const CustomStackedTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{ fontSize: '12px', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)', backgroundColor: 'white', padding: '10px' }}>
          <p className="font-bold text-gray-700 mb-2">{label}</p>
          {payload.map((entry: any, index: number) => {
             // entry.value in 100% chart is the normalized range (e.g., [0.5, 0.8]).
             // We need the original data point to get raw counts.
             const rawData = entry.payload; 
             const dataKey = entry.dataKey;
             const rawValue = rawData[dataKey] || 0;
             const total = rawData.total || 1; // Prevent div by zero
             const percent = (rawValue / total) * 100;
             
             return (
               <div key={index} style={{ color: entry.color, marginBottom: '4px' }}>
                 <span className="font-semibold">{entry.name}:</span> {rawValue} ({percent.toFixed(1)}%)
               </div>
             );
          })}
        </div>
      );
    }
    return null;
  };

  // Reusable Chart Component
  // Modified to always be 100% Stacked based on user request
  // Removed footer annotation
  const renderChart = (data: StatData[], height: number) => (
    <div style={{ height: `${height}px`, minHeight: '100%' }} className="flex flex-col">
        <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                    data={data} 
                    layout="vertical" 
                    margin={{ top: 0, right: 30, left: 40, bottom: 0 }} 
                    barSize={20}
                    stackOffset="expand" // Always expand to 100%
                >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis 
                        type="number" 
                        hide={false} // Always show axis for % context
                        tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
                        tick={{fontSize: 10, fill: '#94a3b8'}}
                        domain={[0, 1]}
                    />
                    <YAxis type="category" dataKey="name" width={110} tick={{fontSize: 11, fontWeight: 600, fill: '#475569'}} interval={0} />
                    
                    <Tooltip content={<CustomStackedTooltip />} cursor={{fill: 'transparent'}} />
                    
                    <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{fontSize: '11px', paddingTop: '10px'}} />
                    {activeTab === 'SUBJECT' ? (
                        <>
                            <Bar dataKey="HTT" name={headers.best} stackId="a" fill={COLORS.BEST} radius={0} />
                            <Bar dataKey="HT" name={headers.good} stackId="a" fill={COLORS.GOOD} />
                            <Bar dataKey="CHT" name={headers.bad} stackId="a" fill={COLORS.BAD} />
                            <Bar dataKey="CND" name="Chưa nhập" stackId="a" fill={COLORS.NONE} radius={0} />
                        </>
                    ) : (
                        <>
                            <Bar dataKey="T" name={headers.best} stackId="a" fill={COLORS.BEST} radius={0} />
                            <Bar dataKey="D" name={headers.good} stackId="a" fill={COLORS.GOOD} />
                            <Bar dataKey="C" name={headers.bad} stackId="a" fill={COLORS.BAD} />
                            <Bar dataKey="CND" name="Chưa nhập" stackId="a" fill={COLORS.NONE} radius={0} />
                        </>
                    )}
                </BarChart>
            </ResponsiveContainer>
        </div>
    </div>
  );

  // Reusable Table Row
  const renderTableRow = (row: StatData, isClickable: boolean, mode: ViewMode, isFooter: boolean = false) => {
      let valBest, valGood, valBad;
      if (activeTab === 'SUBJECT') {
          valBest = row.HTT; valGood = row.HT; valBad = row.CHT;
      } else {
          valBest = row.T; valGood = row.D; valBad = row.C;
      }
      const valNone = row.CND || 0;
      const total = row.total;

      const rowClass = isFooter 
        ? 'bg-blue-50 border-t-2 border-blue-100 font-bold' 
        : isClickable 
            ? 'hover:bg-blue-50/50 border-b border-gray-100 transition-colors cursor-pointer group'
            : 'hover:bg-gray-50 border-b border-gray-100 transition-colors';

      return (
        <tr key={row.name} className={rowClass} onClick={() => isClickable && handleSubjectClick(row.name)}>
            <td className={`px-2 pl-4 py-3 flex items-center text-gray-800`}>
                <span className={`truncate max-w-[140px] xl:max-w-none ${isFooter ? 'uppercase tracking-wider text-xs' : 'font-medium'}`}>
                    {isFooter ? 'Tổng cộng' : row.name}
                </span>
                {isClickable && <ArrowDownCircle size={14} className="ml-auto text-blue-300 opacity-0 group-hover:opacity-100 transition-opacity" />}
            </td>
            <td className={`px-1 py-3 text-center cursor-help text-blue-900 ${isFooter ? 'text-lg' : ''}`} title={getTooltipData(valBest, total, mode)}>{formatCellData(valBest, total, mode)}</td>
            <td className="px-1 py-3 text-center text-blue-500 cursor-help" title={getTooltipData(valGood, total, mode)}>{formatCellData(valGood, total, mode)}</td>
            <td className={`px-1 py-3 text-center cursor-help ${valBad && valBad > 0 ? 'text-red-600 bg-red-50/30 font-semibold' : 'text-gray-300'}`} title={getTooltipData(valBad, total, mode)}>{formatCellData(valBad, total, mode)}</td>
            <td className={`px-1 py-3 text-center text-xs cursor-help ${valNone > 0 ? 'text-orange-500 font-bold' : 'text-gray-300'}`} title={getTooltipData(valNone, total, mode)}>{formatCellData(valNone, total, mode)}</td>
        </tr>
      );
  }

  // --- RENDER START ---

  // Determine Layout: Two Tier only for Grade Head and Admin in GRADE scope
  const isTwoTierLayout = scopeMode === 'GRADE' && (user.role === 'GRADE_HEAD' || user.role === 'ADMIN');

  // Logic for Single Tier Data (Restoring GVBM/GVCN specific views)
  const singleTierData = useMemo(() => {
    // GVBM Case: Always pivot to Classes
    if (user.role === 'GVBM') {
        if (zoneAStats.length > 0) return zoneAStats[0].children || [];
        return [];
    }
    // Specific Class Selected (GVCN) -> Show Subjects
    if (currentClassId !== 'ALL') {
        return zoneAStats;
    }
    // ALL Classes Selected (GVCN viewing 'All My Classes')
    if (selectedSubject !== 'ALL') {
        const stat = zoneAStats.find(s => s.name === selectedSubject);
        return stat ? (stat.children || []) : [];
    }
    // Fallback: Show Subjects
    return zoneAStats;
  }, [user.role, zoneAStats, currentClassId, selectedSubject]);

  const showDropdown = user.role === 'ADMIN' || user.role === 'GRADE_HEAD';

  return (
    <div className="h-full flex flex-col animate-in fade-in duration-300 bg-[#f5f7fa]">
      
      {/* 1. New Filter Bar Design: Compact & Flex-wrapped for 14 inch screens */}
      <div className="bg-white p-4 rounded-xl shadow-md border border-gray-200 mb-4 flex-shrink-0">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            
            {/* Filter Groups Container - Use Flex Wrap with auto width for left alignment */}
            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto mr-auto">
                
                {/* GROUP 1: TIME CONTEXT (Year + Semester) */}
                <div className="flex items-center gap-3">
                    {/* Year Select - COMPACT WIDTH */}
                    <div className="flex items-center bg-white border border-slate-300 hover:border-blue-500 rounded-md px-3 py-2 transition-colors shadow-sm w-auto min-w-[150px]">
                        <Filter size={16} className="text-slate-500 mr-2 flex-shrink-0" />
                        <span className="text-xs font-bold text-slate-500 mr-2 whitespace-nowrap">Năm:</span>
                        <select 
                            value={selectedYear} 
                            onChange={(e) => setSelectedYear(e.target.value)} 
                            className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer w-full min-w-0"
                        >
                            <option value="2024-2025">2024-2025</option>
                            <option value="2023-2024">2023-2024</option>
                        </select>
                    </div>

                    {/* Semester Select - COMPACT WIDTH */}
                    <div className="flex items-center bg-white border border-slate-300 hover:border-blue-500 rounded-md px-3 py-2 transition-colors shadow-sm w-auto min-w-[150px]">
                        <CalendarClock size={16} className="text-slate-500 mr-2 flex-shrink-0" />
                        <select 
                            value={selectedTerm} 
                            onChange={(e) => setSelectedTerm(e.target.value)} 
                            className="bg-transparent text-sm font-bold text-slate-700 outline-none cursor-pointer w-full min-w-0"
                        >
                             <option value="Giữa kì 1">Giữa kì 1</option>
                             <option value="Cuối kì 1">Cuối kì 1</option>
                             <option value="Giữa kì 2">Giữa kì 2</option>
                             <option value="Cuối năm">Cuối năm</option>
                        </select>
                    </div>
                </div>

                {/* Divider 1 - Hidden on mobile, visible on desktop */}
                <div className="hidden lg:block h-8 w-px bg-gray-200 mx-1"></div>

                {/* GROUP 3: VIEW MODE TOGGLE */}
                 {user.role !== 'GVBM' && (
                    <div className="flex items-center gap-3">
                        <div className="bg-gray-100 p-1.5 rounded-lg flex shadow-inner w-auto">
                            <button 
                                onClick={() => handleScopeChange('GRADE')} 
                                className={`px-3 py-2 rounded-md text-xs font-bold flex justify-center items-center transition-all duration-200 ${scopeMode === 'GRADE' ? 'bg-blue-900 text-white shadow-md transform scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'}`}
                            >
                                <Layout size={14} className="mr-2" /> <span className="whitespace-nowrap">Tổng hợp Khối</span>
                            </button>
                            <button 
                                onClick={() => handleScopeChange('CLASS')} 
                                className={`px-3 py-2 rounded-md text-xs font-bold flex justify-center items-center transition-all duration-200 ${scopeMode === 'CLASS' ? 'bg-blue-900 text-white shadow-md transform scale-105' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-200'}`}
                            >
                                <Grid size={14} className="mr-2" /> <span className="whitespace-nowrap">Chi tiết Lớp</span>
                            </button>
                        </div>
                    </div>
                )}
                
                {/* Divider 2 */}
                {user.role !== 'GVCN' && <div className="hidden lg:block h-8 w-px bg-gray-200 mx-1"></div>}

                {/* GROUP 2: TARGET CONTEXT (Grade + Class) */}
                {user.role !== 'GVCN' && (
                <div className="flex items-center gap-3">
                    {/* Grade Select - COMPACT */}
                    <div className={`flex items-center border border-slate-300 rounded-md px-3 py-2 shadow-sm w-auto min-w-[120px] transition-colors ${(user.role !== 'ADMIN' && user.role !== 'GVBM') ? 'bg-gray-100 cursor-not-allowed opacity-80' : 'bg-white hover:border-blue-500'}`}>
                        <Layers size={16} className="text-slate-500 mr-2 flex-shrink-0" />
                        <span className="text-xs font-bold text-slate-500 mr-2 whitespace-nowrap">Khối:</span>
                        <select 
                            value={selectedGrade} 
                            onChange={(e) => setSelectedGrade(e.target.value)} 
                            disabled={user.role !== 'ADMIN' && user.role !== 'GVBM'} 
                            className={`bg-transparent text-sm font-bold text-slate-700 outline-none w-full min-w-0 ${(user.role !== 'ADMIN' && user.role !== 'GVBM') ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                            <option value="1">Khối 1</option>
                            <option value="2">Khối 2</option>
                            <option value="3">Khối 3</option>
                            <option value="4">Khối 4</option>
                            <option value="5">Khối 5</option>
                        </select>
                    </div>

                     {/* Class Select - COMPACT */}
                     {user.role !== 'GVBM' && scopeMode === 'CLASS' && (
                         <div className="flex items-center animate-in fade-in slide-in-from-left-2 duration-200">
                             <div className="relative flex items-center bg-white border border-slate-300 hover:border-blue-500 rounded-md px-3 py-2 shadow-sm w-auto min-w-[140px]">
                                 <Grid size={16} className="text-slate-500 mr-2 flex-shrink-0" />
                                 <select 
                                    value={currentClassId} 
                                    onChange={(e) => onClassChange(e.target.value)} 
                                    className="appearance-none bg-transparent text-slate-700 text-sm font-bold w-full min-w-0 outline-none pr-4 cursor-pointer"
                                 >
                                     {availableClasses.filter(c => c.id !== 'ALL').map(cls => <option key={cls.id} value={cls.id}>Lớp {cls.name}</option>)}
                                 </select>
                                 <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                             </div>
                         </div>
                    )}
                </div>
                )}

            </div>

            {/* Right Side: Stats & Export */}
            <div className="flex items-center justify-between xl:justify-end gap-6 border-t xl:border-t-0 border-gray-100 pt-3 xl:pt-0 w-full xl:w-auto mt-2 xl:mt-0">
                 <div className="flex flex-col items-end">
                    <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider whitespace-nowrap">Tổng học sinh</span>
                    <span className="text-2xl sm:text-3xl font-extrabold text-blue-900 leading-none">{totalStudents}</span>
                 </div>
                 
                 <div className="relative" ref={exportMenuRef}>
                     <div className="flex">
                        <button onClick={showDropdown ? () => setIsExportMenuOpen(!isExportMenuOpen) : handleExportCurrent} className={`flex items-center px-4 py-2.5 text-white text-sm font-bold rounded-lg shadow-md transition-all active:scale-95 hover:shadow-lg ${showDropdown ? 'bg-emerald-600 hover:bg-emerald-700 pr-3' : 'bg-emerald-600 hover:bg-emerald-700'}`}>
                            <Download size={18} className="mr-2" /> <span className="whitespace-nowrap">Xuất Báo Cáo</span> {showDropdown && <ChevronDown size={16} className="ml-2" />}
                        </button>
                     </div>
                     {isExportMenuOpen && (
                         <div className="absolute top-full right-0 mt-2 w-72 bg-white rounded-xl shadow-2xl border border-gray-100 z-[60] animate-in fade-in zoom-in-95 duration-200 overflow-hidden ring-1 ring-black/5">
                             <div className="px-4 py-3 bg-gray-50/80 border-b border-gray-100 text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Tùy chọn xuất dữ liệu</div>
                             
                             {/* ADMIN OPTIONS */}
                             {user.role === 'ADMIN' && (
                                <>
                                    <button onClick={handleExportCurrent} className="w-full text-left px-5 py-3.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center transition-colors border-b border-gray-50 group">
                                        <div className="bg-emerald-100 text-emerald-600 p-2 rounded-md mr-3 group-hover:bg-emerald-200 transition-colors"><FileSpreadsheet size={18} /></div>
                                        <div><div className="font-bold">Xuất dữ liệu toàn khối</div><div className="text-[11px] text-gray-500 mt-0.5">Theo bộ lọc đang chọn</div></div>
                                    </button>
                                    <button onClick={handleExportWholeSchool} className="w-full text-left px-5 py-3.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center transition-colors group">
                                        <div className="bg-blue-100 text-blue-600 p-2 rounded-md mr-3 group-hover:bg-blue-200 transition-colors"><Files size={18} /></div>
                                        <div><div className="font-bold">Xuất báo cáo Toàn trường</div><div className="text-[11px] text-gray-500 mt-0.5">Tất cả các khối (1-5)</div></div>
                                    </button>
                                </>
                             )}

                             {/* GRADE HEAD OPTIONS */}
                             {user.role === 'GRADE_HEAD' && (
                                 <>
                                     <button onClick={handleExportGradeOverview} className="w-full text-left px-5 py-3.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center transition-colors border-b border-gray-50 group">
                                        <div className="bg-purple-100 text-purple-600 p-2 rounded-md mr-3 group-hover:bg-purple-200 transition-colors"><FileText size={18} /></div>
                                        <div><div className="font-bold">Xuất Tổng hợp Khối</div><div className="text-[11px] text-gray-500 mt-0.5">Tổng hợp số lượng toàn khối</div></div>
                                    </button>
                                    <button onClick={handleExportGradeDetails} className="w-full text-left px-5 py-3.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-blue-700 flex items-center transition-colors group">
                                        <div className="bg-emerald-100 text-emerald-600 p-2 rounded-md mr-3 group-hover:bg-emerald-200 transition-colors"><Table size={18} /></div>
                                        <div><div className="font-bold">Xuất Chi tiết các Lớp</div><div className="text-[11px] text-gray-500 mt-0.5">Bảng phân tách từng lớp</div></div>
                                    </button>
                                 </>
                             )}
                         </div>
                     )}
                 </div>
            </div>
        </div>
      </div>

      {/* 2. New Tab Navigation System (Typographic High-Contrast) */}
      <div className="flex items-center space-x-2 md:space-x-3 mb-4 px-2 flex-shrink-0 overflow-x-auto pb-1">
          {visibleTabs.map((tab) => {
              const isActive = activeTab === tab;
              return (
                  <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`
                          px-4 md:px-6 py-2 md:py-3 rounded-lg text-xs md:text-sm font-extrabold transition-all duration-200 border-2 whitespace-nowrap
                          ${isActive
                              ? 'bg-blue-900 text-white border-blue-900 shadow-md transform scale-105'
                              : 'bg-white text-blue-900 border-blue-900 hover:bg-blue-50'
                          }
                      `}
                  >
                      {getTabLabel(tab)}
                  </button>
              )
          })}
      </div>

      {/* 3. Main Content: TWO-TIER vs SINGLE-TIER */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pb-6 px-1">
          
          {isTwoTierLayout ? (
            // === ZONE A + ZONE B LAYOUT (For GRADE_HEAD & ADMIN) ===
            <div className="flex flex-col gap-6">
                
                {/* ZONE A: GRADE OVERVIEW */}
                <div className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden">
                    <div className="bg-blue-50/30 px-4 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide border-l-4 border-blue-900 pl-3">
                                A. BÁO CÁO TỔNG QUAN THEO KHỐI
                            </h3>
                            <p className="text-[11px] text-rose-600 font-normal italic pl-4 mt-1">
                                * Tỷ lệ xếp loại của các môn học
                            </p>
                        </div>
                         {/* Zone A Controls - Replaced with New Toggle */}
                         <ViewModeToggle mode={viewModeA} setMode={setViewModeA} />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-6 p-4">
                        {/* Zone A Chart - UPDATED TO 100% STACKED */}
                        <div className="lg:col-span-5 h-[300px] lg:h-[350px]">
                            {renderChart(zoneAStats, 350)}
                        </div>
                        {/* Zone A Table */}
                        <div className="lg:col-span-7 h-[300px] lg:h-[350px] overflow-auto custom-scrollbar border border-gray-100 rounded-md">
                            <table className="w-full text-sm text-left text-gray-600">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50 sticky top-0 z-10 shadow-sm">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold w-[30%]">Nội dung đánh giá</th>
                                        <th className="px-2 py-3 text-center text-blue-900 w-[15%]">{headers.best}</th>
                                        <th className="px-2 py-3 text-center text-blue-500 w-[15%]">{headers.good}</th>
                                        <th className="px-2 py-3 text-center text-red-500 w-[15%]">{headers.bad}</th>
                                        <th className="px-2 py-3 text-center text-gray-400 w-[15%]">Chưa nhập</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {zoneAStats.map(row => renderTableRow(row, true, viewModeA))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

                {/* ZONE B: SUBJECT ANALYSIS */}
                <div ref={zoneBRef} className="bg-white border border-gray-200 rounded-lg shadow-sm overflow-hidden scroll-mt-6">
                    <div className="bg-blue-50/30 px-4 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-4 flex-wrap">
                                <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide border-l-4 border-blue-900 pl-3">
                                    B. Phân tích Chi tiết theo Môn học
                                </h3>
                                {/* Subject Selector Moved Here */}
                                <div className="flex items-center bg-white border border-blue-200 rounded-md px-2 py-1 shadow-sm">
                                    <span className="text-xs text-gray-500 mr-2 font-semibold whitespace-nowrap">Chọn môn:</span>
                                    <select 
                                        value={
                                            ((selectedSubject === 'ALL' || !zoneAStats.some(s => s.name === selectedSubject)) && zoneAStats.length > 0)
                                            ? zoneAStats[0].name 
                                            : selectedSubject
                                        }
                                        onChange={(e) => setSelectedSubject(e.target.value)}
                                        className="text-sm font-bold text-blue-900 outline-none cursor-pointer bg-transparent max-w-[150px]"
                                    >
                                        {zoneAStats.map(stat => (
                                            <option key={stat.name} value={stat.name}>{stat.name}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <p className="text-[11px] text-rose-600 font-semibold italic pl-4">
                                * Biểu đồ phân bố tỉ lệ đánh giá (Đơn vị tính: % trên tổng sĩ số mỗi lớp)
                            </p>
                        </div>
                        
                        {/* Zone B Controls - Replaced with New Toggle */}
                        <ViewModeToggle mode={viewModeB} setMode={setViewModeB} />
                    </div>
                    
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-0 lg:gap-6 p-4">
                         {/* Zone B Chart (Comparing Classes) - UPDATED TO 100% STACKED */}
                        <div className="lg:col-span-5 min-h-[300px]">
                            {renderChart(zoneBStats, Math.max(300, zoneBStats.length * 40))}
                        </div>
                        {/* Zone B Table (Class List) */}
                        <div className="lg:col-span-7 h-[300px] lg:h-[400px] overflow-auto custom-scrollbar border border-gray-100 rounded-md">
                             <table className="w-full text-sm text-left text-gray-600">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50 sticky top-0 z-10 shadow-sm">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold w-[30%]">Tên lớp</th>
                                        <th className="px-2 py-3 text-center text-blue-900 w-[15%]">{headers.best}</th>
                                        <th className="px-2 py-3 text-center text-blue-500 w-[15%]">{headers.good}</th>
                                        <th className="px-2 py-3 text-center text-red-500 w-[15%]">{headers.bad}</th>
                                        <th className="px-2 py-3 text-center text-gray-400 w-[15%]">Chưa nhập</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {zoneBStats.map(row => renderTableRow(row, false, viewModeB))}
                                    {/* Footer for Zone B */}
                                    {zoneBStats.length > 0 && (() => {
                                        const totalRow = zoneAStats.find(s => s.name === (selectedSubject === 'ALL' ? zoneAStats[0].name : selectedSubject));
                                        return totalRow ? renderTableRow(totalRow, false, viewModeB, true) : null;
                                    })()}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>

            </div>
          ) : (
            // === SINGLE TIER LAYOUT (For GVBM, GVCN) ===
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 h-full min-h-[400px]">
                {/* Left: Chart */}
                <div className="lg:col-span-5 flex flex-col h-full">
                    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm h-full flex flex-col overflow-hidden">
                        <div className="mb-4 flex-shrink-0">
                            <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide border-l-4 border-blue-900 pl-3">
                                Biểu đồ trực quan
                            </h3>

                            <p className="text-[11px] text-rose-600 font-semibold italic pl-4">
                                * Biểu đồ phân bố tỉ lệ đánh giá (Đơn vị tính: % trên tổng sĩ số mỗi lớp)
                            </p>
                        </div>
                        <div className="flex-1 w-full min-h-0 overflow-y-auto custom-scrollbar pr-2">
                            {renderChart(singleTierData, Math.max(350, singleTierData.length * 50))}
                        </div>
                    </div>
                </div>

                {/* Right: Table */}
                <div className="lg:col-span-7 flex flex-col h-full">
                    <div className="bg-white border border-gray-200 rounded-lg shadow-sm h-full flex flex-col">
                        <div className="px-4 py-3 border-b border-gray-100 flex justify-between items-center bg-blue-50/30 rounded-t-lg flex-wrap gap-2">
                             <div className="flex items-center gap-3">
                                <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide whitespace-nowrap">
                                    Bảng chi tiết
                                </h3>
                                {/* Subject Dropdown for Single Tier (GVCN ALL mode) */}
                                {user.role !== 'GVBM' && currentClassId === 'ALL' && (
                                    <div className="flex items-center space-x-2">
                                        <select 
                                            value={
                                                ((selectedSubject === 'ALL' || !zoneAStats.some(s => s.name === selectedSubject)) && zoneAStats.length > 0)
                                                ? zoneAStats[0].name 
                                                : selectedSubject
                                            }
                                            onChange={(e) => setSelectedSubject(e.target.value)}
                                            disabled={user.role === 'GVCN'}
                                            className={`text-sm border border-gray-300 rounded px-2 py-1 bg-white focus:ring-2 focus:ring-blue-100 outline-none max-w-[150px] ${user.role === 'GVCN' ? 'opacity-80 cursor-default bg-gray-50' : ''}`}
                                        >
                                            <option value="ALL">Tổng quan</option>
                                            {user.role !== 'GVCN' && zoneAStats.map(stat => (
                                                <option key={stat.name} value={stat.name}>{stat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                             </div>
                            
                            <div className="flex items-center ml-auto">
                               {/* Single Tier Controls - Replaced with New Toggle */}
                               <ViewModeToggle mode={viewModeB} setMode={setViewModeB} />
                            </div>
                        </div>
                         <div className="overflow-auto custom-scrollbar flex-1">
                            <table className="w-full text-sm text-left text-gray-600">
                                <thead className="text-xs text-gray-500 uppercase bg-gray-50 sticky top-0 z-10 shadow-sm">
                                    <tr>
                                        <th className="px-5 py-3 font-semibold w-[30%]">
                                            {user.role === 'GVBM' || (currentClassId === 'ALL' && selectedSubject !== 'ALL') ? 'Tên lớp' : 'Nội dung'}
                                        </th>
                                        <th className="px-2 py-3 text-center text-blue-900 w-[15%]">{headers.best}</th>
                                        <th className="px-2 py-3 text-center text-blue-500 w-[15%]">{headers.good}</th>
                                        <th className="px-2 py-3 text-center text-red-500 w-[15%]">{headers.bad}</th>
                                        <th className="px-2 py-3 text-center text-gray-400 w-[15%]">Chưa nhập</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {singleTierData.map(row => renderTableRow(row, false, viewModeB))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
          )}
      </div>
    </div>
  );
};

export default DashboardPage;
