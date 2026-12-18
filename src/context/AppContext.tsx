import React, { createContext, useContext, useEffect, useState } from 'react';
import { createInitialDatabase } from '../data/mockData';
import type {
  AppDatabase,
  AttendanceStatus,
  Collaborator,
  Employee,
  Project,
  ProjectDesignCtv,
  ProjectExtra,
  ProjectLaborDetails,
  ProjectLaborRate,
  ProjectMaterial,
  ProjectPayment,
  User,
} from '../types/database';
import { calculateEmployeeMonthPayroll, calculateLaborAmount } from '../utils/calculations';
import { getTodayISO } from '../utils/format';

const DB_STORAGE_KEY = 'archiflow_prototype_db_v2';
const SESSION_STORAGE_KEY = 'archiflow_prototype_session_v2';

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface AppContextValue {
  db: AppDatabase;
  currentUser: User | null;
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: number) => void;
  login: (username: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  resetDemoData: () => void;

  // Users
  addUser: (data: { username: string; password: string; full_name: string }) => { ok: boolean; error?: string };
  updateUserPassword: (userId: number, newPassword: string) => void;
  toggleUserActive: (userId: number) => { ok: boolean; error?: string };

  // Projects
  addProject: (data: {
    name: string;
    project_type: Project['project_type'];
    client_name?: string | null;
    client_phone?: string | null;
    start_date?: string | null;
    design_contract_value?: number | null;
    construction_contract_value?: number | null;
  }) => Project;
  updateProject: (projectId: number, patch: Partial<Project>) => void;
  deleteProject: (projectId: number) => void;

  // Payments
  addPayment: (data: Omit<ProjectPayment, 'id'>) => void;
  updatePayment: (id: number, patch: Partial<ProjectPayment>) => void;
  deletePayment: (id: number) => void;

  // Collaborators & Design CTVs
  addCollaborator: (data: { full_name: string; phone?: string | null }) => Collaborator;
  updateCollaborator: (id: number, patch: Partial<Collaborator>) => void;
  deleteCollaborator: (id: number) => { ok: boolean; error?: string };
  addProjectDesignCtv: (data: Omit<ProjectDesignCtv, 'id'>) => void;
  updateProjectDesignCtv: (id: number, patch: Partial<ProjectDesignCtv>) => void;
  deleteProjectDesignCtv: (id: number) => void;

  // Materials
  addProjectMaterial: (data: Omit<ProjectMaterial, 'id'>) => void;
  updateProjectMaterial: (id: number, patch: Partial<ProjectMaterial>) => void;
  deleteProjectMaterial: (id: number) => void;

  // Labors
  addProjectLabor: (details: ProjectLaborDetails, rate: ProjectLaborRate) => boolean;
  updateProjectLabor: (id: number, details: ProjectLaborDetails, rate: ProjectLaborRate | null) => boolean;
  deleteProjectLabor: (id: number) => void;

  // Extras
  addProjectExtra: (data: Omit<ProjectExtra, 'id'>) => void;
  updateProjectExtra: (id: number, patch: Partial<ProjectExtra>) => void;
  deleteProjectExtra: (id: number) => void;

  // Employees
  addEmployee: (data: Omit<Employee, 'id' | 'created_at'>) => void;
  updateEmployee: (id: number, patch: Partial<Employee>) => void;
  deleteEmployee: (id: number) => void;

  // Attendances
  upsertAttendance: (data: {
    employee_id: number;
    work_date: string;
    status: AttendanceStatus;
    overtime_hours?: number;
    note?: string | null;
  }) => void;
  removeAttendance: (employeeId: number, workDate: string) => void;

  // Payrolls
  finalizeMonthPayroll: (year: number, month: number) => void;
  togglePayrollPaid: (payrollId: number) => void;
  markAllMonthPayrollsPaid: (year: number, month: number) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function nextId(items: { id: number }[]): number {
  return items.length === 0 ? 1 : Math.max(...items.map((i) => i.id)) + 1;
}

function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppDatabase;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.projects)) {
        return {
          ...parsed,
          project_labors: (parsed.project_labors ?? []).map((labor) => labor.rate_unit
            ? labor
            : { ...labor, rate_unit: null, quantity: null, unit_price: null }),
        };
      }
    }
  } catch {
    // Fallback to initial mock data
  }
  return createInitialDatabase();
}

function loadSessionUserId(): number | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const id = Number(raw);
    return Number.isFinite(id) ? id : null;
  } catch {
    return null;
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<AppDatabase>(loadDatabase);
  const [currentUserId, setCurrentUserId] = useState<number | null>(loadSessionUserId);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors
    }
  }, [db]);

  useEffect(() => {
    try {
      if (currentUserId === null) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        localStorage.setItem(SESSION_STORAGE_KEY, String(currentUserId));
      }
    } catch {
      // Ignore
    }
  }, [currentUserId]);

  const showToast = (message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const dismissToast = (id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const currentUser =
    currentUserId !== null
      ? db.users.find((u) => u.id === currentUserId && u.is_active) ?? null
      : null;

  const login = (username: string, password: string) => {
    const cleanUsername = username.trim().toLowerCase();
    const found = db.users.find((u) => u.username.toLowerCase() === cleanUsername);
    if (!found || found.password_hash !== password) {
      return { ok: false, error: 'Tên đăng nhập hoặc mật khẩu chưa chính xác.' };
    }
    if (!found.is_active) {
      return {
        ok: false,
        error: 'Tài khoản này đang bị khóa. Vui lòng liên hệ quản trị viên.',
      };
    }
    setCurrentUserId(found.id);
    showToast(`Chào mừng ${found.full_name} quay trở lại!`);
    return { ok: true };
  };

  const logout = () => {
    setCurrentUserId(null);
    showToast('Đã đăng xuất khỏi hệ thống.', 'info');
  };

  const resetDemoData = () => {
    const fresh = createInitialDatabase();
    setDb(fresh);
    setCurrentUserId(1);
    showToast('Đã khôi phục toàn bộ dữ liệu mẫu ban đầu.', 'info');
  };

  // Users
  const addUser = (data: { username: string; password: string; full_name: string }) => {
    const clean = data.username.trim();
    if (!clean) return { ok: false, error: 'Vui lòng nhập tên đăng nhập.' };
    if (db.users.some((u) => u.username.toLowerCase() === clean.toLowerCase())) {
      return { ok: false, error: 'Tên đăng nhập đã tồn tại trong hệ thống.' };
    }
    const newUser: User = {
      id: nextId(db.users),
      username: clean,
      password_hash: data.password,
      full_name: data.full_name.trim(),
      is_active: true,
      created_by: currentUser?.id ?? null,
      created_at: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, users: [...prev.users, newUser] }));
    showToast(`Đã tạo tài khoản "${newUser.username}"`);
    return { ok: true };
  };

  const updateUserPassword = (userId: number, newPassword: string) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, password_hash: newPassword } : u)),
    }));
    showToast('Đã cập nhật mật khẩu thành công.');
  };

  const toggleUserActive = (userId: number) => {
    if (currentUser && currentUser.id === userId) {
      return { ok: false, error: 'Không thể tự khóa tài khoản đang đăng nhập.' };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, is_active: !u.is_active } : u)),
    }));
    showToast('Đã cập nhật trạng thái tài khoản.');
    return { ok: true };
  };

  // Projects
  const addProject = (data: {
    name: string;
    project_type: Project['project_type'];
    client_name?: string | null;
    client_phone?: string | null;
    start_date?: string | null;
    design_contract_value?: number | null;
    construction_contract_value?: number | null;
  }) => {
    const now = new Date().toISOString();
    const newProject: Project = {
      id: nextId(db.projects),
      name: data.name.trim(),
      project_type: data.project_type,
      client_name: data.client_name?.trim() || null,
      client_phone: data.client_phone?.trim() || null,
      start_date: data.start_date || null,
      status: 'IN_PROGRESS',
      design_contract_value: data.design_contract_value ?? null,
      construction_contract_value:
        data.project_type === 'FULL_PACKAGE' ? data.construction_contract_value ?? null : null,
      created_by: currentUser?.id ?? null,
      created_at: now,
      updated_at: now,
    };
    setDb((prev) => ({ ...prev, projects: [newProject, ...prev.projects] }));
    showToast(`Đã tạo công trình "${newProject.name}"`);
    return newProject;
  };

  const updateProject = (projectId: number, patch: Partial<Project>) => {
    setDb((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, ...patch, updated_at: new Date().toISOString() } : p
      ),
    }));
  };

  const deleteProject = (projectId: number) => {
    setDb((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projectId),
      project_payments: prev.project_payments.filter((x) => x.project_id !== projectId),
      project_design_ctvs: prev.project_design_ctvs.filter((x) => x.project_id !== projectId),
      project_materials: prev.project_materials.filter((x) => x.project_id !== projectId),
      project_labors: prev.project_labors.filter((x) => x.project_id !== projectId),
      project_extras: prev.project_extras.filter((x) => x.project_id !== projectId),
    }));
    showToast('Đã xóa hồ sơ công trình.', 'info');
  };

  // Payments
  const addPayment = (data: Omit<ProjectPayment, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      project_payments: [...prev.project_payments, { ...data, id: nextId(prev.project_payments) }],
    }));
    showToast('Đã ghi nhận đợt thanh toán.');
  };

  const updatePayment = (id: number, patch: Partial<ProjectPayment>) => {
    setDb((prev) => ({
      ...prev,
      project_payments: prev.project_payments.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    showToast('Đã cập nhật đợt thanh toán.');
  };

  const deletePayment = (id: number) => {
    setDb((prev) => ({
      ...prev,
      project_payments: prev.project_payments.filter((p) => p.id !== id),
    }));
    showToast('Đã xóa đợt thanh toán.', 'info');
  };

  // Collaborators
  const addCollaborator = (data: { full_name: string; phone?: string | null }) => {
    const newCollab: Collaborator = {
      id: nextId(db.collaborators),
      full_name: data.full_name.trim(),
      phone: data.phone?.trim() || null,
      created_at: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, collaborators: [...prev.collaborators, newCollab] }));
    showToast(`Đã thêm CTV "${newCollab.full_name}"`);
    return newCollab;
  };

  const updateCollaborator = (id: number, patch: Partial<Collaborator>) => {
    setDb((prev) => ({
      ...prev,
      collaborators: prev.collaborators.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
    showToast('Đã cập nhật thông tin CTV.');
  };

  const deleteCollaborator = (id: number) => {
    const isUsed = db.project_design_ctvs.some((c) => c.collaborator_id === id);
    if (isUsed) {
      return {
        ok: false,
        error: 'Không thể xóa CTV này vì đã có dữ liệu chi phí gắn với công trình.',
      };
    }
    setDb((prev) => ({
      ...prev,
      collaborators: prev.collaborators.filter((c) => c.id !== id),
    }));
    showToast('Đã xóa CTV khỏi danh sách.', 'info');
    return { ok: true };
  };

  // Project Design CTVs
  const addProjectDesignCtv = (data: Omit<ProjectDesignCtv, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      project_design_ctvs: [
        ...prev.project_design_ctvs,
        { ...data, id: nextId(prev.project_design_ctvs) },
      ],
    }));
    showToast('Đã thêm chi phí CTV thiết kế.');
  };

  const updateProjectDesignCtv = (id: number, patch: Partial<ProjectDesignCtv>) => {
    setDb((prev) => ({
      ...prev,
      project_design_ctvs: prev.project_design_ctvs.map((c) =>
        c.id === id ? { ...c, ...patch } : c
      ),
    }));
    showToast('Đã cập nhật chi phí CTV.');
  };

  const deleteProjectDesignCtv = (id: number) => {
    setDb((prev) => ({
      ...prev,
      project_design_ctvs: prev.project_design_ctvs.filter((c) => c.id !== id),
    }));
    showToast('Đã xóa dòng chi phí CTV.', 'info');
  };

  // Materials
  const addProjectMaterial = (data: Omit<ProjectMaterial, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      project_materials: [
        ...prev.project_materials,
        { ...data, id: nextId(prev.project_materials) },
      ],
    }));
    showToast(`Đã lưu hạng mục vật liệu "${data.category_name}"`);
  };

  const updateProjectMaterial = (id: number, patch: Partial<ProjectMaterial>) => {
    setDb((prev) => ({
      ...prev,
      project_materials: prev.project_materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
    showToast('Đã cập nhật hạng mục vật liệu.');
  };

  const deleteProjectMaterial = (id: number) => {
    setDb((prev) => ({
      ...prev,
      project_materials: prev.project_materials.filter((m) => m.id !== id),
    }));
    showToast('Đã xóa hạng mục vật liệu.', 'info');
  };

  // Labors
  const addProjectLabor = (details: ProjectLaborDetails, rate: ProjectLaborRate) => {
    const amount = calculateLaborAmount(rate);
    if (amount === null) return false;

    setDb((prev) => ({
      ...prev,
      project_labors: [
        ...prev.project_labors,
        { ...details, ...rate, amount, id: nextId(prev.project_labors) },
      ],
    }));
    showToast('Đã thêm chi phí nhân công thuê ngoài.');
    return true;
  };

  const updateProjectLabor = (id: number, details: ProjectLaborDetails, rate: ProjectLaborRate | null) => {
    const amount = rate ? calculateLaborAmount(rate) : null;
    if (rate && amount === null) return false;

    const changes = rate && amount !== null ? { ...details, ...rate, amount } : details;
    setDb((prev) => ({
      ...prev,
      project_labors: prev.project_labors.map((l) => (l.id === id ? { ...l, ...changes } : l)),
    }));
    showToast('Đã cập nhật chi phí nhân công.');
    return true;
  };

  const deleteProjectLabor = (id: number) => {
    setDb((prev) => ({
      ...prev,
      project_labors: prev.project_labors.filter((l) => l.id !== id),
    }));
    showToast('Đã xóa khoản nhân công.', 'info');
  };

  // Extras
  const addProjectExtra = (data: Omit<ProjectExtra, 'id'>) => {
    setDb((prev) => ({
      ...prev,
      project_extras: [...prev.project_extras, { ...data, id: nextId(prev.project_extras) }],
    }));
    showToast('Đã thêm khoản phát sinh.');
  };

  const updateProjectExtra = (id: number, patch: Partial<ProjectExtra>) => {
    setDb((prev) => ({
      ...prev,
      project_extras: prev.project_extras.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    showToast('Đã cập nhật khoản phát sinh.');
  };

  const deleteProjectExtra = (id: number) => {
    setDb((prev) => ({
      ...prev,
      project_extras: prev.project_extras.filter((e) => e.id !== id),
    }));
    showToast('Đã xóa khoản phát sinh.', 'info');
  };

  // Employees
  const addEmployee = (data: Omit<Employee, 'id' | 'created_at'>) => {
    const newEmp: Employee = {
      ...data,
      id: nextId(db.employees),
      created_at: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, employees: [...prev.employees, newEmp] }));
    showToast(`Đã thêm nhân viên "${newEmp.full_name}"`);
  };

  const updateEmployee = (id: number, patch: Partial<Employee>) => {
    setDb((prev) => ({
      ...prev,
      employees: prev.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
    showToast('Đã cập nhật hồ sơ nhân viên.');
  };

  const deleteEmployee = (id: number) => {
    setDb((prev) => ({
      ...prev,
      employees: prev.employees.filter((e) => e.id !== id),
      attendances: prev.attendances.filter((a) => a.employee_id !== id),
      payrolls: prev.payrolls.filter((p) => p.employee_id !== id),
    }));
    showToast('Đã xóa nhân viên và dữ liệu chấm công liên quan.', 'info');
  };

  // Attendances
  const upsertAttendance = (data: {
    employee_id: number;
    work_date: string;
    status: AttendanceStatus;
    overtime_hours?: number;
    note?: string | null;
  }) => {
    setDb((prev) => {
      const existing = prev.attendances.find(
        (a) => a.employee_id === data.employee_id && a.work_date === data.work_date
      );
      if (existing) {
        return {
          ...prev,
          attendances: prev.attendances.map((a) =>
            a.id === existing.id
              ? {
                  ...a,
                  status: data.status,
                  overtime_hours:
                    data.overtime_hours !== undefined ? data.overtime_hours : a.overtime_hours,
                  note: data.note !== undefined ? data.note : a.note,
                }
              : a
          ),
        };
      }
      return {
        ...prev,
        attendances: [
          ...prev.attendances,
          {
            id: nextId(prev.attendances),
            employee_id: data.employee_id,
            work_date: data.work_date,
            status: data.status,
            overtime_hours: data.overtime_hours ?? 0,
            note: data.note ?? null,
          },
        ],
      };
    });
  };

  const removeAttendance = (employeeId: number, workDate: string) => {
    setDb((prev) => ({
      ...prev,
      attendances: prev.attendances.filter(
        (a) => !(a.employee_id === employeeId && a.work_date === workDate)
      ),
    }));
  };

  // Payrolls
  const finalizeMonthPayroll = (year: number, month: number) => {
    setDb((prev) => {
      const activeEmps = prev.employees.filter((e) => e.is_active);
      let nextPId = nextId(prev.payrolls);
      const updated = [...prev.payrolls];

      for (const emp of activeEmps) {
        const calc = calculateEmployeeMonthPayroll(emp, prev.attendances, year, month);
        const idx = updated.findIndex(
          (p) => p.employee_id === emp.id && p.year === year && p.month === month
        );
        if (idx >= 0) {
          updated[idx] = {
            ...updated[idx],
            total_work_days: calc.totalWorkDays,
            total_overtime_hours: calc.totalOvertimeHours,
            base_salary_amount: calc.baseSalaryAmount,
            overtime_amount: calc.overtimeAmount,
            total_salary: calc.totalSalary,
          };
        } else {
          updated.push({
            id: nextPId++,
            employee_id: emp.id,
            month,
            year,
            total_work_days: calc.totalWorkDays,
            total_overtime_hours: calc.totalOvertimeHours,
            base_salary_amount: calc.baseSalaryAmount,
            overtime_amount: calc.overtimeAmount,
            total_salary: calc.totalSalary,
            is_paid: false,
            paid_at: null,
          });
        }
      }
      return { ...prev, payrolls: updated };
    });
    showToast(`Đã tổng hợp & lưu bảng lương tháng ${month}/${year}.`);
  };

  const togglePayrollPaid = (payrollId: number) => {
    setDb((prev) => ({
      ...prev,
      payrolls: prev.payrolls.map((p) =>
        p.id === payrollId
          ? {
              ...p,
              is_paid: !p.is_paid,
              paid_at: !p.is_paid ? getTodayISO() : null,
            }
          : p
      ),
    }));
    showToast('Đã cập nhật trạng thái chi trả lương.');
  };

  const markAllMonthPayrollsPaid = (year: number, month: number) => {
    const today = getTodayISO();
    setDb((prev) => ({
      ...prev,
      payrolls: prev.payrolls.map((p) =>
        p.year === year && p.month === month && !p.is_paid
          ? { ...p, is_paid: true, paid_at: today }
          : p
      ),
    }));
    showToast(`Đã đánh dấu chi trả toàn bộ lương tháng ${month}/${year}.`);
  };

  return (
    <AppContext.Provider
      value={{
        db,
        currentUser,
        toasts,
        showToast,
        dismissToast,
        login,
        logout,
        resetDemoData,
        addUser,
        updateUserPassword,
        toggleUserActive,
        addProject,
        updateProject,
        deleteProject,
        addPayment,
        updatePayment,
        deletePayment,
        addCollaborator,
        updateCollaborator,
        deleteCollaborator,
        addProjectDesignCtv,
        updateProjectDesignCtv,
        deleteProjectDesignCtv,
        addProjectMaterial,
        updateProjectMaterial,
        deleteProjectMaterial,
        addProjectLabor,
        updateProjectLabor,
        deleteProjectLabor,
        addProjectExtra,
        updateProjectExtra,
        deleteProjectExtra,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        upsertAttendance,
        removeAttendance,
        finalizeMonthPayroll,
        togglePayrollPaid,
        markAllMonthPayrollsPaid,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
