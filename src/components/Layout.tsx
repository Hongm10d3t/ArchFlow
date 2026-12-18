import React, { useState } from 'react';
import {
  Building2,
  Home,
  LogOut,
  Menu,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Modal } from './ui';

const NAV_ITEMS: {
  to: string;
  end?: boolean;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { to: '/', end: true, label: 'Tổng quan', icon: Home },
  { to: '/cong-trinh', label: 'Công trình', icon: Building2 },
  { to: '/nhan-su', label: 'Nhân sự & Lương', icon: Users },
  { to: '/tai-khoan', label: 'Tài khoản', icon: ShieldCheck },
];

export const ArchiFlowLogo: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({
  size = 'md',
}) => {
  const iconCls =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textCls =
    size === 'sm'
      ? 'text-[18px]'
      : size === 'lg'
        ? 'text-[25px]'
        : 'text-[21px]';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 36 36"
        className={`${iconCls} shrink-0 text-[#1E293B]`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Top apex bar */}
        <path d="M15.5 5H20.5" />
        {/* Left architectural ribbon */}
        <path d="M15.5 5L4.5 30H9.5L20.5 5" />
        {/* Right architectural ribbon */}
        <path d="M20.5 5L31.5 30H26.5L15.5 5" />
        {/* Crossed drafting diagonals */}
        <path d="M10.4 16.6L26.5 30" />
        <path d="M9.5 30L29.5 12.6" />
      </svg>

      <span
        className={`${textCls} font-medium tracking-[-0.02em] text-[#0F172A] leading-none`}
      >
        ArchiFlow
      </span>
    </div>
  );
};

export const Layout: React.FC = () => {
  const { currentUser, logout, resetDemoData } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const initials = currentUser?.full_name
    ? currentUser.full_name
        .split(' ')
        .slice(-2)
        .map((s) => s[0])
        .join('')
        .toUpperCase()
    : 'AD';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200/80">
      <div className="px-5 py-6 flex items-center justify-between">
        <NavLink to="/" onClick={() => setMobileOpen(false)}>
          <ArchiFlowLogo />
        </NavLink>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-all ${
                  isActive
                    ? 'bg-slate-100/90 text-slate-900 font-semibold shadow-[inset_0_0_0_1px_rgba(226,232,240,0.9)]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`w-[18px] h-[18px] ${
                      isActive ? 'text-blue-600' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3.5 border-t border-slate-100 space-y-2.5">
        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
          title="Đưa dữ liệu thử nghiệm về trạng thái ban đầu"
        >
          <RotateCcw className="w-3.5 h-3.5 text-slate-400" />
          <span>Khôi phục dữ liệu mẫu</span>
        </button>

        <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-slate-50/80 border border-slate-200/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-xs font-semibold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {currentUser?.full_name}
              </p>
              <p className="text-[11px] text-slate-500 truncate">@{currentUser?.username}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0 cursor-pointer"
            title="Đăng xuất"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC]">
      <aside className="hidden lg:block w-56 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-white border-b border-slate-200">
          <NavLink to="/">
            <ArchiFlowLogo size="sm" />
          </NavLink>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            aria-label="Mở menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 w-full min-w-0 px-4 py-5 sm:px-6 sm:py-6 2xl:px-8">
          <Outlet />
        </main>
      </div>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Khôi phục dữ liệu mẫu"
        subtitle="Thao tác này sẽ đặt lại toàn bộ công trình, chấm công, bảng lương và tài khoản về dữ liệu demo ban đầu."
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Mọi thay đổi bạn đã nhập thử trên trình duyệt sẽ bị xóa và thay bằng dữ liệu mẫu chuẩn. Bạn có chắc chắn muốn tiếp tục?
          </p>
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setConfirmResetOpen(false);
              }}
              className="px-4 py-2 rounded-xl bg-slate-900 text-sm font-medium text-white hover:bg-slate-800 cursor-pointer"
            >
              Xác nhận khôi phục
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
