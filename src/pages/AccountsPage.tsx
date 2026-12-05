import React, { useState } from 'react';
import { KeyRound, Lock, Plus, ShieldCheck, Unlock, UserCheck } from 'lucide-react';
import { Modal } from '../components/ui';
import { useApp } from '../context/AppContext';
import type { User } from '../types/database';
import { formatDateVN } from '../utils/format';

export const AccountsPage: React.FC = () => {
  const { db, currentUser, addUser, updateUserPassword, toggleUserActive, showToast } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [pwModalUser, setPwModalUser] = useState<User | null>(null);

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (password.length < 4) {
      setFormError('Mật khẩu cần tối thiểu 4 ký tự.');
      return;
    }
    const res = addUser({ full_name: fullName, username, password });
    if (!res.ok) {
      setFormError(res.error ?? 'Không thể tạo tài khoản.');
      return;
    }
    setFullName('');
    setUsername('');
    setPassword('');
    setCreateOpen(false);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwModalUser) return;
    if (newPassword.length < 4) {
      showToast('Mật khẩu mới cần tối thiểu 4 ký tự.', 'error');
      return;
    }
    updateUserPassword(pwModalUser.id, newPassword);
    setNewPassword('');
    setPwModalUser(null);
  };

  const handleToggleActive = (user: User) => {
    const res = toggleUserActive(user.id);
    if (!res.ok && res.error) {
      showToast(res.error, 'error');
    }
  };

  const activeCount = db.users.filter((u) => u.is_active).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Quản lý Tài khoản nội bộ
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Cấp tài khoản sử dụng cho nhân sự trong công ty ({activeCount}/{db.users.length} tài khoản đang hoạt động).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setCreateOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo tài khoản mới</span>
        </button>
      </div>

      {/* Info notice */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-4 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-blue-50 text-blue-600 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="text-sm text-slate-600">
          <p className="font-semibold text-slate-900">Quyền truy cập nội bộ</p>
          <p className="mt-0.5">
            Hệ thống không cho phép tự đăng ký từ bên ngoài. Chỉ người dùng đã đăng nhập mới có thể tạo thêm tài khoản, đổi mật khẩu hoặc tạm khóa quyền truy cập khi nhân sự nghỉ việc.
          </p>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-5">Người dùng</th>
                <th className="py-3.5 px-5">Tên đăng nhập</th>
                <th className="py-3.5 px-5">Người cấp</th>
                <th className="py-3.5 px-5">Ngày tạo</th>
                <th className="py-3.5 px-5">Trạng thái</th>
                <th className="py-3.5 px-5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {db.users.map((user) => {
                const creator = user.created_by
                  ? db.users.find((u) => u.id === user.created_by)?.full_name ?? 'Hệ thống'
                  : 'Tài khoản gốc';
                const isSelf = currentUser?.id === user.id;

                return (
                  <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-semibold text-xs flex items-center justify-center">
                          {user.full_name
                            .split(' ')
                            .slice(-2)
                            .map((s) => s[0])
                            .join('')
                            .toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 flex items-center gap-2">
                            <span>{user.full_name}</span>
                            {isSelf && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                                <UserCheck className="w-3 h-3" />
                                Bạn
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5 font-mono text-xs text-slate-700">@{user.username}</td>
                    <td className="py-4 px-5 text-slate-600">{creator}</td>
                    <td className="py-4 px-5 text-slate-600 tabular-nums">
                      {formatDateVN(user.created_at)}
                    </td>
                    <td className="py-4 px-5">
                      {user.is_active ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          Đang hoạt động
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                          Đã khóa
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setNewPassword('');
                            setPwModalUser(user);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <KeyRound className="w-3.5 h-3.5 text-slate-400" />
                          <span>Đổi mật khẩu</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(user)}
                          title={isSelf ? 'Không thể tự khóa tài khoản đang sử dụng' : undefined}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            user.is_active
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {user.is_active ? (
                            <>
                              <Lock className="w-3.5 h-3.5" />
                              <span>Khóa</span>
                            </>
                          ) : (
                            <>
                              <Unlock className="w-3.5 h-3.5" />
                              <span>Mở khóa</span>
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo tài khoản nội bộ mới"
        subtitle="Tài khoản được tạo có thể đăng nhập ngay vào hệ thống."
        maxWidth="md"
      >
        <form onSubmit={handleCreateUser} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700">
              {formError}
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Minh Tuấn"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tên đăng nhập <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: kts.tuan"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Mật khẩu khởi tạo <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 4 ký tự"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Tạo tài khoản
            </button>
          </div>
        </form>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        open={Boolean(pwModalUser)}
        onClose={() => setPwModalUser(null)}
        title={`Đổi mật khẩu — ${pwModalUser?.full_name ?? ''}`}
        subtitle={pwModalUser ? `Tài khoản @${pwModalUser.username}` : undefined}
        maxWidth="sm"
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Mật khẩu mới <span className="text-rose-500">*</span>
            </label>
            <input
              type="password"
              required
              autoFocus
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPwModalUser(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Cập nhật mật khẩu
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
