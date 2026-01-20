
import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  ChevronDown,
  ChevronRight,
  Calendar,
  CalendarDays
} from 'lucide-react';

interface SidebarProps {
  onNavigate: (view: 'gradebook' | 'dashboard') => void;
  activeTab: 'gradebook' | 'dashboard';
}

const Sidebar: React.FC<SidebarProps> = ({ onNavigate, activeTab }) => {
  // State to manage collapsible sections (Default open to match screenshot look)
  const [openSections, setOpenSections] = useState({
    periodic: true,
    monthly: true
  });

  const toggleSection = (section: 'periodic' | 'monthly') => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <div className="w-64 bg-[#0b1120] text-slate-300 h-screen flex flex-col fixed left-0 top-0 z-50 font-sans shadow-xl border-r border-slate-800/50">
      {/* 1. Logo Area */}
      <div className="h-20 flex flex-col items-center justify-center mt-4 mb-6">
        <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center shadow-lg border-2 border-slate-200">
             <div className="text-[#1e3a8a] font-black text-[10px] text-center leading-tight">
               VIET NAM<br/>EDU
             </div>
        </div>
      </div>

      {/* 2. Navigation Menu */}
      <nav className="flex-1 overflow-y-auto px-4 space-y-1 custom-scrollbar">
        
        {/* === DASHBOARD TỔNG HỢP (Blue Button) === */}
        <div 
            onClick={() => onNavigate('dashboard')}
            className={`
              flex items-center px-3 py-3 rounded-lg cursor-pointer transition-all duration-200 group mb-2
              ${activeTab === 'dashboard' 
                ? 'bg-blue-600 text-white shadow-md' 
                : 'text-slate-400 hover:text-white hover:bg-white/5'
              }
            `}
          >
            <LayoutDashboard size={20} className="mr-3" />
            <span className="text-sm font-bold">Dashboard tổng hợp</span>
        </div>

        {/* === SECTION: ĐỊNH KỲ === */}
        <div className="pt-2">
          {/* Header aligned exactly with Dashboard button */}
          <div 
            onClick={() => toggleSection('periodic')}
            className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-slate-400 hover:text-white hover:bg-white/5 transition-colors group"
          >
            <div className="flex items-center text-xs font-bold uppercase tracking-wider">
              <Calendar size={20} className="mr-3" />
              ĐỊNH KỲ
            </div>
            {openSections.periodic ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </div>

          {/* Sub-menu items (Text Only, Indented to align with text) */}
          {openSections.periodic && (
            <div className="mt-1 space-y-0.5">
               {/* 1. Nhập/Xuất điểm hàng loạt */}
               <div className="flex items-center px-3 py-2 pl-12 rounded-md cursor-pointer text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                  <span className="truncate">Nhập/Xuất điểm hàng loạt</span>
               </div>

               {/* 2. Quản lý theo bộ môn */}
               <div className="flex items-center px-3 py-2 pl-12 rounded-md cursor-pointer text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                  <span className="truncate">Quản lý theo bộ môn</span>
               </div>

               {/* 3. Quản lý theo lớp học (Active State Highlight) */}
               <div 
                 onClick={() => onNavigate('gradebook')}
                 className={`
                   flex items-center px-3 py-2 pl-12 rounded-md cursor-pointer text-sm transition-all duration-200
                   ${activeTab === 'gradebook' 
                     ? 'bg-white/10 text-white font-medium' 
                     : 'text-slate-400 hover:text-white hover:bg-white/5'
                   }
                 `}
               >
                  <span className="truncate">Quản lý theo lớp học</span>
               </div>

               {/* 4. Ôn luyện lại trong hè */}
               <div className="flex items-center px-3 py-2 pl-12 rounded-md cursor-pointer text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                  <span className="truncate">Ôn luyện lại trong hè</span>
               </div>
            </div>
          )}
        </div>

        {/* === SECTION: HÀNG THÁNG === */}
        <div className="pt-2">
          <div 
            onClick={() => toggleSection('monthly')}
            className="flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-slate-400 hover:text-white hover:bg-white/5 transition-colors group"
          >
            <div className="flex items-center text-xs font-bold uppercase tracking-wider">
              <CalendarDays size={20} className="mr-3" />
              HÀNG THÁNG
            </div>
            {openSections.monthly ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </div>

          {openSections.monthly && (
            <div className="mt-1 space-y-0.5">
               {/* 1. Nhận xét đánh giá thường xuyên */}
               <div className="flex items-center px-3 py-2 pl-12 rounded-md cursor-pointer text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                  <span className="truncate">Nhận xét đánh giá thường xuyên</span>
               </div>
            </div>
          )}
        </div>

      </nav>

      {/* Footer / Version */}
      <div className="p-4 border-t border-slate-800/50 mt-auto bg-[#0b1120]">
        <div className="flex items-center text-[10px] text-slate-600 justify-center">
            <span>© 2024 Education System</span>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
