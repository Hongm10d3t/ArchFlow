import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { CurrencyInput, Modal } from '../components/ui';
import { useApp } from '../context/AppContext';
import type { AttendanceStatus, Collaborator, Employee } from '../types/database';
import { calculateEmployeeMonthPayroll } from '../utils/calculations';
import { formatDateVN, formatVND, getMonthDays, getWeeksInMonth } from '../utils/format';

export type HrTab = 'ATTENDANCE' | 'PAYROLL' | 'EMPLOYEES' | 'COLLABORATORS';
type AttendanceViewMode = 'WEEK' | 'MONTH';
type ClickMode = 'CYCLE' | 'DETAIL';

const STATUS_CYCLE: (AttendanceStatus | null)[] = [
  'FULL',
  'HALF',
  'PAID_LEAVE',
  'UNPAID_LEAVE',
  null,
];

function getStatusMeta(status: AttendanceStatus | undefined) {
  switch (status) {
    case 'FULL':
      return {
        short: '1',
        label: 'Đủ công',
        cellCls: 'bg-emerald-100/80 text-emerald-800 border-emerald-200 hover:bg-emerald-200/70',
      };
    case 'HALF':
      return {
        short: '0.5',
        label: 'Nửa công',
        cellCls: 'bg-sky-100/80 text-sky-800 border-sky-200 hover:bg-sky-200/70',
      };
    case 'PAID_LEAVE':
      return {
        short: 'P',
        label: 'Nghỉ phép',
        cellCls: 'bg-amber-100/80 text-amber-800 border-amber-200 hover:bg-amber-200/70',
      };
    case 'UNPAID_LEAVE':
      return {
        short: 'K',
        label: 'Không lương',
        cellCls: 'bg-rose-100/80 text-rose-700 border-rose-200 hover:bg-rose-200/70',
      };
    default:
      return {
        short: '—',
        label: 'Chưa chấm',
        cellCls: 'bg-slate-50 text-slate-300 border-slate-200/70 hover:bg-slate-100 hover:text-slate-500',
      };
  }
}

export const HRPage: React.FC<{ activeTab: HrTab }> = ({ activeTab }) => {
  const navigate = useNavigate();
  const {
    db,
    upsertAttendance,
    removeAttendance,
    finalizeMonthPayroll,
    togglePayrollPaid,
    markAllMonthPayrollsPaid,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    addCollaborator,
    updateCollaborator,
    deleteCollaborator,
    showToast,
  } = useApp();

  const [selectedYear, setSelectedYear] = useState(2026);
  const [selectedMonth, setSelectedMonth] = useState(12);
  const [viewMode, setViewMode] = useState<AttendanceViewMode>('WEEK');
  const [selectedWeekIndex, setSelectedWeekIndex] = useState(0);
  const [clickMode, setClickMode] = useState<ClickMode>('CYCLE');

  // Day detail modal (for OT & note editing)
  const [dayModalOpen, setDayModalOpen] = useState(false);
  const [dayTargetEmp, setDayTargetEmp] = useState<Employee | null>(null);
  const [dayTargetDate, setDayTargetDate] = useState('');
  const [dayStatus, setDayStatus] = useState<AttendanceStatus>('FULL');
  const [dayOtHours, setDayOtHours] = useState<number>(0);
  const [dayNote, setDayNote] = useState('');

  // Employee modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empBaseSalary, setEmpBaseSalary] = useState(12000000);
  const [empStdDays, setEmpStdDays] = useState(26);
  const [empOtRate, setEmpOtRate] = useState(80000);
  const [empActive, setEmpActive] = useState(true);

  // Collaborator modal
  const [collabModalOpen, setCollabModalOpen] = useState(false);
  const [editingCollab, setEditingCollab] = useState<Collaborator | null>(null);
  const [collabName, setCollabName] = useState('');
  const [collabPhone, setCollabPhone] = useState('');
  const [expandedCollaboratorId, setExpandedCollaboratorId] = useState<number | null>(null);

  const monthDays = useMemo(
    () => getMonthDays(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );
  const weeks = useMemo(
    () => getWeeksInMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const safeWeekIdx = Math.min(selectedWeekIndex, Math.max(0, weeks.length - 1));
  const displayedDays = viewMode === 'WEEK' ? weeks[safeWeekIdx]?.days ?? [] : monthDays;

  const activeEmployees = useMemo(
    () => db.employees.filter((e) => e.is_active),
    [db.employees]
  );

  const attendanceMap = useMemo(() => {
    const map = new Map<string, (typeof db.attendances)[number]>();
    for (const a of db.attendances) {
      map.set(`${a.employee_id}_${a.work_date}`, a);
    }
    return map;
  }, [db.attendances]);

  const monthCalculations = useMemo(() => {
    return db.employees.map((emp) =>
      calculateEmployeeMonthPayroll(emp, db.attendances, selectedYear, selectedMonth)
    );
  }, [db.employees, db.attendances, selectedYear, selectedMonth]);

  const changeMonth = (delta: number) => {
    let m = selectedMonth + delta;
    let y = selectedYear;
    if (m < 1) {
      m = 12;
      y -= 1;
    } else if (m > 12) {
      m = 1;
      y += 1;
    }
    setSelectedYear(y);
    setSelectedMonth(m);
    setSelectedWeekIndex(0);
  };

  const handleCellClick = (emp: Employee, dateISO: string) => {
    const existing = attendanceMap.get(`${emp.id}_${dateISO}`);
    if (clickMode === 'DETAIL') {
      setDayTargetEmp(emp);
      setDayTargetDate(dateISO);
      setDayStatus(existing?.status ?? 'FULL');
      setDayOtHours(existing?.overtime_hours ?? 0);
      setDayNote(existing?.note ?? '');
      setDayModalOpen(true);
      return;
    }

    const currentStatus = existing?.status ?? null;
    const idx = STATUS_CYCLE.indexOf(currentStatus);
    const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    if (nextStatus === null) {
      removeAttendance(emp.id, dateISO);
    } else {
      upsertAttendance({
        employee_id: emp.id,
        work_date: dateISO,
        status: nextStatus,
      });
    }
  };

  const openDayDetailDirect = (e: React.MouseEvent, emp: Employee, dateISO: string) => {
    e.stopPropagation();
    const existing = attendanceMap.get(`${emp.id}_${dateISO}`);
    setDayTargetEmp(emp);
    setDayTargetDate(dateISO);
    setDayStatus(existing?.status ?? 'FULL');
    setDayOtHours(existing?.overtime_hours ?? 0);
    setDayNote(existing?.note ?? '');
    setDayModalOpen(true);
  };

  const saveDayDetail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dayTargetEmp) return;
    upsertAttendance({
      employee_id: dayTargetEmp.id,
      work_date: dayTargetDate,
      status: dayStatus,
      overtime_hours: dayOtHours,
      note: dayNote.trim() || null,
    });
    setDayModalOpen(false);
    showToast(`Đã lưu chấm công ngày ${formatDateVN(dayTargetDate)}.`);
  };

  // Payroll rows for selected month
  const monthPayrolls = useMemo(() => {
    const saved = db.payrolls.filter(
      (p) => p.year === selectedYear && p.month === selectedMonth
    );
    return activeEmployees.map((emp) => {
      const existing = saved.find((p) => p.employee_id === emp.id);
      const live = calculateEmployeeMonthPayroll(emp, db.attendances, selectedYear, selectedMonth);
      return {
        employee: emp,
        saved: existing ?? null,
        live,
      };
    });
  }, [db.payrolls, db.attendances, activeEmployees, selectedYear, selectedMonth]);

  const payrollTotals = useMemo(() => {
    let totalBase = 0;
    let totalOt = 0;
    let totalNet = 0;
    let paidCount = 0;
    for (const row of monthPayrolls) {
      const base = row.saved ? row.saved.base_salary_amount : row.live.baseSalaryAmount;
      const ot = row.saved ? row.saved.overtime_amount : row.live.overtimeAmount;
      const net = row.saved ? row.saved.total_salary : row.live.totalSalary;
      totalBase += base;
      totalOt += ot;
      totalNet += net;
      if (row.saved?.is_paid) paidCount++;
    }
    return { totalBase, totalOt, totalNet, paidCount };
  }, [monthPayrolls]);

  // Employee modal handlers
  const openEmpModal = (emp?: Employee) => {
    setEditingEmp(emp ?? null);
    if (emp) {
      setEmpName(emp.full_name);
      setEmpRole(emp.role_title ?? '');
      setEmpPhone(emp.phone ?? '');
      setEmpBaseSalary(emp.base_salary);
      setEmpStdDays(emp.standard_work_days);
      setEmpOtRate(emp.overtime_hourly_rate);
      setEmpActive(emp.is_active);
    } else {
      setEmpName('');
      setEmpRole('');
      setEmpPhone('');
      setEmpBaseSalary(12000000);
      setEmpStdDays(26);
      setEmpOtRate(85000);
      setEmpActive(true);
    }
    setEmpModalOpen(true);
  };

  const saveEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!empName.trim()) return;
    const payload = {
      full_name: empName.trim(),
      role_title: empRole.trim() || undefined,
      phone: empPhone.trim() || null,
      base_salary: empBaseSalary,
      standard_work_days: empStdDays > 0 ? empStdDays : 26,
      overtime_hourly_rate: empOtRate,
      is_active: empActive,
    };
    if (editingEmp) {
      updateEmployee(editingEmp.id, payload);
    } else {
      addEmployee(payload);
    }
    setEmpModalOpen(false);
  };

  // Collaborator modal handlers
  const openCollabModal = (collab?: Collaborator) => {
    setEditingCollab(collab ?? null);
    if (collab) {
      setCollabName(collab.full_name);
      setCollabPhone(collab.phone ?? '');
    } else {
      setCollabName('');
      setCollabPhone('');
    }
    setCollabModalOpen(true);
  };

  const saveCollaborator = (e: React.FormEvent) => {
    e.preventDefault();
    if (!collabName.trim()) return;
    if (editingCollab) {
      updateCollaborator(editingCollab.id, {
        full_name: collabName.trim(),
        phone: collabPhone.trim() || null,
      });
    } else {
      addCollaborator({
        full_name: collabName.trim(),
        phone: collabPhone.trim() || null,
      });
    }
    setCollabModalOpen(false);
  };

  const handleDeleteCollaborator = (collab: Collaborator) => {
    const res = deleteCollaborator(collab.id);
    if (res.ok) {
      setExpandedCollaboratorId((id) => (id === collab.id ? null : id));
    } else if (res.error) {
      showToast(res.error, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Nhân sự, Chấm công & Lương
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Tích công nhanh theo tuần hoặc toàn tháng, tự động quy đổi lương cứng, tăng ca và quản lý danh bạ CTV.
        </p>
      </div>

      {/* Sub-tabs */}
      <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
        {(
          [
            { to: '/nhan-su/cham-cong', label: 'Bảng chấm công' },
            { to: '/nhan-su/bang-luong', label: 'Bảng lương' },
            { to: '/nhan-su/nhan-vien', label: `Nhân viên (${db.employees.length})` },
            { to: '/nhan-su/ctv', label: `Danh sách CTV (${db.collaborators.length})` },
          ] as const
        ).map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            className={({ isActive }) =>
              `pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                isActive
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      {/* TAB 1: BẢNG CHẤM CÔNG */}
      {activeTab === 'ATTENDANCE' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Month switcher */}
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1">
                <button
                  type="button"
                  onClick={() => changeMonth(-1)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2.5 text-sm font-semibold text-slate-800 tabular-nums">
                  Tháng {String(selectedMonth).padStart(2, '0')} / {selectedYear}
                </span>
                <button
                  type="button"
                  onClick={() => changeMonth(1)}
                  className="p-1 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* View mode: Week vs Month */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('WEEK')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    viewMode === 'WEEK'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Theo tuần (T2–CN)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('MONTH')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    viewMode === 'MONTH'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Toàn tháng
                </button>
              </div>

              {/* Click interaction mode */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setClickMode('CYCLE')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    clickMode === 'CYCLE'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tích nhanh công
                </button>
                <button
                  type="button"
                  onClick={() => setClickMode('DETAIL')}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    clickMode === 'DETAIL'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Nhập tăng ca (OT)</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                finalizeMonthPayroll(selectedYear, selectedMonth);
                navigate('/nhan-su/bang-luong');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs transition-colors cursor-pointer"
            >
              <span>Tính lương tháng</span>
            </button>
          </div>

          {/* Week selector + Legend */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            {viewMode === 'WEEK' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                {weeks.map((wk, i) => (
                  <button
                    key={wk.weekNumber}
                    type="button"
                    onClick={() => setSelectedWeekIndex(i)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                      safeWeekIdx === i
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {wk.label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Đang hiển thị toàn bộ {monthDays.length} ngày trong tháng {selectedMonth}/{selectedYear}.
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-emerald-100/80 text-emerald-800 font-medium border border-emerald-200">
                1: Đủ công
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-sky-100/80 text-sky-800 font-medium border border-sky-200">
                0.5: Nửa công
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-amber-100/80 text-amber-800 font-medium border border-amber-200">
                P: Nghỉ phép
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-rose-100/80 text-rose-700 font-medium border border-rose-200">
                K: Không lương
              </span>
            </div>
          </div>

          {/* Attendance Grid */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold text-slate-500">
                    <th className="py-3.5 px-4 sticky left-0 bg-slate-50 z-10 min-w-[180px] border-r border-slate-100">
                      Nhân sự
                    </th>
                    {displayedDays.map((d) => (
                      <th
                        key={d.dateISO}
                        className={`py-2.5 px-1.5 text-center ${
                          viewMode === 'WEEK' ? 'min-w-[78px]' : 'min-w-[44px]'
                        } ${d.isWeekend ? 'bg-slate-100/60 text-slate-400' : ''}`}
                      >
                        <div className="text-[11px] font-medium">{d.weekdayLabel}</div>
                        <div className="text-xs font-bold text-slate-800 tabular-nums">
                          {String(d.day).padStart(2, '0')}
                        </div>
                      </th>
                    ))}
                    <th className="py-3.5 px-3 text-right whitespace-nowrap border-l border-slate-100">
                      Tổng công
                    </th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Tăng ca</th>
                    <th className="py-3.5 px-4 text-right whitespace-nowrap">Lương tạm tính</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {activeEmployees.map((emp) => {
                    const calc = monthCalculations.find((c) => c.employee.id === emp.id);
                    return (
                      <tr key={emp.id} className="hover:bg-slate-50/40">
                        <td className="py-3 px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
                          <div className="font-semibold text-slate-900">{emp.full_name}</div>
                          {emp.role_title && (
                            <div className="text-[11px] text-slate-400">{emp.role_title}</div>
                          )}
                        </td>

                        {displayedDays.map((d) => {
                          const record = attendanceMap.get(`${emp.id}_${d.dateISO}`);
                          const meta = getStatusMeta(record?.status);
                          const hasOt = (record?.overtime_hours ?? 0) > 0;

                          return (
                            <td
                              key={d.dateISO}
                              className={`p-1.5 text-center ${d.isWeekend ? 'bg-slate-50/60' : ''}`}
                            >
                              <div className="relative group inline-flex items-center justify-center">
                                <button
                                  type="button"
                                  onClick={() => handleCellClick(emp, d.dateISO)}
                                  title={`${emp.full_name} (${d.weekdayLabel} ${String(d.day).padStart(2, '0')}/${selectedMonth}): ${meta.label}${
                                    hasOt ? ` • OT ${record?.overtime_hours}h` : ''
                                  }`}
                                  className={`relative border rounded-xl font-bold transition-all cursor-pointer select-none flex items-center justify-center ${
                                    viewMode === 'WEEK'
                                      ? 'w-14 h-10 text-xs'
                                      : 'w-9 h-8 text-[11px]'
                                  } ${meta.cellCls}`}
                                >
                                  <span>{meta.short}</span>
                                  {hasOt && (
                                    <span className="absolute -top-1.5 -right-1.5 px-1 py-0.2 rounded-full bg-indigo-600 text-white text-[9px] font-bold leading-tight shadow-xs">
                                      +{record?.overtime_hours}h
                                    </span>
                                  )}
                                </button>

                                {viewMode === 'WEEK' && clickMode === 'CYCLE' && (
                                  <button
                                    type="button"
                                    onClick={(e) => openDayDetailDirect(e, emp, d.dateISO)}
                                    title="Nhập giờ tăng ca / ghi chú"
                                    className="opacity-0 group-hover:opacity-100 transition-opacity absolute -bottom-1.5 right-0 p-0.5 rounded-md bg-white border border-slate-200 text-slate-500 hover:text-blue-600 shadow-xs cursor-pointer"
                                  >
                                    <Clock className="w-2.5 h-2.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          );
                        })}

                        <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums border-l border-slate-100">
                          {calc?.totalWorkDays ?? 0}
                        </td>
                        <td className="py-3 px-3 text-right font-medium text-indigo-700 tabular-nums">
                          {calc?.totalOvertimeHours ? `${calc.totalOvertimeHours}h` : '0h'}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatVND(calc?.totalSalary ?? 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            Mẹo: Bấm trực tiếp vào ô ngày để xoay vòng nhanh (1 → 0.5 → P → K → Trống), hoặc chuyển sang chế độ “Nhập tăng ca (OT)” để ghi giờ làm thêm & ghi chú cho từng ngày.
          </p>
        </div>
      )}

      {/* TAB 2: BẢNG LƯƠNG */}
      {activeTab === 'PAYROLL' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 self-start">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                className="p-1 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-sm font-semibold text-slate-800 tabular-nums">
                Bảng lương Tháng {String(selectedMonth).padStart(2, '0')} / {selectedYear}
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                className="p-1 rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => finalizeMonthPayroll(selectedYear, selectedMonth)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                Đồng bộ từ chấm công
              </button>
              <button
                type="button"
                onClick={() => {
                  finalizeMonthPayroll(selectedYear, selectedMonth);
                  markAllMonthPayrollsPaid(selectedYear, selectedMonth);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Đánh dấu đã trả tất cả</span>
              </button>
            </div>
          </div>

          {/* Payroll KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Tổng quỹ lương tháng</div>
              <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatVND(payrollTotals.totalNet)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Lương cứng theo công</div>
              <div className="text-xl font-bold text-slate-900 tabular-nums mt-1">
                {formatVND(payrollTotals.totalBase)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Tổng tiền tăng ca</div>
              <div className="text-xl font-bold text-indigo-700 tabular-nums mt-1">
                {formatVND(payrollTotals.totalOt)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
              <div className="text-xs font-medium text-slate-500">Tiến độ chi trả</div>
              <div className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
                {payrollTotals.paidCount} / {monthPayrolls.length} nhân sự
              </div>
            </div>
          </div>

          {/* Payroll Table */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Nhân viên</th>
                    <th className="py-3.5 px-4 text-right">Lương cơ bản</th>
                    <th className="py-3.5 px-4 text-right">Công thực tế</th>
                    <th className="py-3.5 px-4 text-right">Tăng ca (giờ)</th>
                    <th className="py-3.5 px-4 text-right">Lương theo công</th>
                    <th className="py-3.5 px-4 text-right">Tiền tăng ca</th>
                    <th className="py-3.5 px-4 text-right">Thực nhận</th>
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {monthPayrolls.map(({ employee, saved, live }) => {
                    const workDays = saved ? saved.total_work_days : live.totalWorkDays;
                    const otHours = saved ? saved.total_overtime_hours : live.totalOvertimeHours;
                    const baseAmt = saved ? saved.base_salary_amount : live.baseSalaryAmount;
                    const otAmt = saved ? saved.overtime_amount : live.overtimeAmount;
                    const totalAmt = saved ? saved.total_salary : live.totalSalary;
                    const isPaid = saved?.is_paid ?? false;

                    return (
                      <tr key={employee.id} className="hover:bg-slate-50/70">
                        <td className="py-4 px-5">
                          <div className="font-semibold text-slate-900">{employee.full_name}</div>
                          {employee.role_title && (
                            <div className="text-xs text-slate-400">{employee.role_title}</div>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right text-slate-600 tabular-nums">
                          {formatVND(employee.base_salary)}
                        </td>
                        <td className="py-4 px-4 text-right font-semibold text-slate-800 tabular-nums">
                          {workDays} / {employee.standard_work_days}
                        </td>
                        <td className="py-4 px-4 text-right text-indigo-700 font-medium tabular-nums">
                          {otHours}h
                        </td>
                        <td className="py-4 px-4 text-right text-slate-800 tabular-nums">
                          {formatVND(baseAmt)}
                        </td>
                        <td className="py-4 px-4 text-right text-slate-800 tabular-nums">
                          {formatVND(otAmt)}
                        </td>
                        <td className="py-4 px-4 text-right font-bold text-slate-900 tabular-nums">
                          {formatVND(totalAmt)}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap">
                          {isPaid ? (
                            <div>
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                                Đã chi trả
                              </span>
                              {saved?.paid_at && (
                                <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                                  {formatDateVN(saved.paid_at)}
                                </div>
                              )}
                            </div>
                          ) : saved ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200">
                              Chờ chi trả
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                              Tạm tính
                            </span>
                          )}
                        </td>
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {saved ? (
                            <button
                              type="button"
                              onClick={() => togglePayrollPaid(saved.id)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                                isPaid
                                  ? 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {isPaid ? 'Hoàn tác' : 'Xác nhận đã trả'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => finalizeMonthPayroll(selectedYear, selectedMonth)}
                              className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              Chốt lương
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: NHÂN VIÊN NỘI BỘ */}
      {activeTab === 'EMPLOYEES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">
              Danh sách nhân sự nội bộ (quy mô dưới 10 người) kèm mức lương cứng & đơn giá tăng ca.
            </p>
            <button
              type="button"
              onClick={() => openEmpModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm nhân viên</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Họ và tên</th>
                    <th className="py-3.5 px-4">Số điện thoại</th>
                    <th className="py-3.5 px-4 text-right">Lương cứng / tháng</th>
                    <th className="py-3.5 px-4 text-right">Công chuẩn</th>
                    <th className="py-3.5 px-4 text-right">Đơn giá OT / giờ</th>
                    <th className="py-3.5 px-4">Trạng thái</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {db.employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-900">{emp.full_name}</div>
                        {emp.role_title && (
                          <div className="text-xs text-slate-500">{emp.role_title}</div>
                        )}
                      </td>
                      <td className="py-4 px-4 text-slate-600 tabular-nums">
                        {emp.phone || '—'}
                      </td>
                      <td className="py-4 px-4 text-right font-semibold text-slate-900 tabular-nums">
                        {formatVND(emp.base_salary)}
                      </td>
                      <td className="py-4 px-4 text-right text-slate-700 tabular-nums">
                        {emp.standard_work_days} ngày
                      </td>
                      <td className="py-4 px-4 text-right text-slate-700 tabular-nums">
                        {formatVND(emp.overtime_hourly_rate)}
                      </td>
                      <td className="py-4 px-4">
                        {emp.is_active ? (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                            Đang làm việc
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">
                            Đã nghỉ
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEmpModal(emp)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            title="Sửa"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteEmployee(emp.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            title="Xóa"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: DANH SÁCH CTV */}
      {activeTab === 'COLLABORATORS' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">
              Chọn một CTV để xem các công trình họ tham gia.
            </p>
            <button
              type="button"
              onClick={() => openCollabModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Thêm CTV</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Tên cộng tác viên</th>
                    <th className="py-3.5 px-4">Số điện thoại</th>
                    <th className="py-3.5 px-4 text-right">Công trình tham gia</th>
                    <th className="py-3.5 px-4 text-right">Tổng chi phí đã giao</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {db.collaborators.map((collab) => {
                    const entries = db.project_design_ctvs.filter(
                      (c) => c.collaborator_id === collab.id
                    );
                    const projectIds = new Set(entries.map((entry) => entry.project_id));
                    const projects = db.projects.filter((project) => projectIds.has(project.id));
                    const totalPaid = entries.reduce((sum, e) => sum + e.amount, 0);
                    const isExpanded = expandedCollaboratorId === collab.id;
                    const projectsRowId = `collaborator-projects-${collab.id}`;

                    return (
                      <React.Fragment key={collab.id}>
                        <tr
                          className="cursor-pointer hover:bg-slate-50/70"
                          onClick={() => setExpandedCollaboratorId((id) => (id === collab.id ? null : collab.id))}
                        >
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={isExpanded ? projectsRowId : undefined}
                              className="inline-flex items-center gap-2 rounded-sm text-left font-semibold text-slate-900 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-blue-500 cursor-pointer"
                            >
                              <ChevronDown
                                aria-hidden="true"
                                className={`size-4 shrink-0 text-slate-500 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                              />
                              {collab.full_name}
                            </button>
                          </td>
                          <td className="py-4 px-4 text-slate-600 tabular-nums">
                            {collab.phone || '—'}
                          </td>
                          <td className="py-4 px-4 text-right text-slate-700 tabular-nums">
                            {projects.length} công trình
                          </td>
                          <td className="py-4 px-4 text-right font-semibold text-slate-900 tabular-nums">
                            {formatVND(totalPaid)}
                          </td>
                          <td className="py-4 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Sửa CTV ${collab.full_name}`}
                                onClick={() => openCollabModal(collab)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Xóa CTV ${collab.full_name}`}
                                onClick={() => handleDeleteCollaborator(collab)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr id={projectsRowId}>
                            <td colSpan={5} className="bg-slate-50/80 px-5 py-3">
                              {projects.length ? (
                                <ul className="ml-2 space-y-1 border-l border-slate-200 pl-3">
                                  {projects.map((project) => (
                                    <li key={project.id}>
                                      <Link
                                        to={`/cong-trinh/${project.id}?tab=DESIGN`}
                                        className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 font-medium text-blue-700 hover:bg-blue-50 hover:underline focus-visible:outline-2 focus-visible:outline-blue-500"
                                      >
                                        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0" />
                                        {project.name}
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              ) : (
                                <p className="pl-5 text-slate-500">Chưa tham gia công trình nào.</p>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Day Detail Modal (Status + OT + Note) */}
      <Modal
        open={dayModalOpen}
        onClose={() => setDayModalOpen(false)}
        title={`Chấm công chi tiết — ${dayTargetEmp?.full_name ?? ''}`}
        subtitle={`Ngày ${formatDateVN(dayTargetDate)}`}
        maxWidth="sm"
      >
        <form onSubmit={saveDayDetail} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Trạng thái ngày công
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'FULL', label: '1 công (Đủ)' },
                  { id: 'HALF', label: '0.5 công (Nửa buổi)' },
                  { id: 'PAID_LEAVE', label: 'Nghỉ phép (P)' },
                  { id: 'UNPAID_LEAVE', label: 'Không lương (K)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDayStatus(opt.id)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left cursor-pointer ${
                    dayStatus === opt.id
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Số giờ tăng ca (OT)
            </label>
            <input
              type="number"
              min={0}
              max={16}
              step={0.5}
              value={dayOtHours}
              onChange={(e) => setDayOtHours(parseFloat(e.target.value) || 0)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
            <input
              type="text"
              value={dayNote}
              onChange={(e) => setDayNote(e.target.value)}
              placeholder="Ví dụ: Tăng ca bàn giao hồ sơ..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                if (dayTargetEmp) {
                  removeAttendance(dayTargetEmp.id, dayTargetDate);
                  setDayModalOpen(false);
                }
              }}
              className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              Xóa chấm công ngày này
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setDayModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Lưu lại
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Employee Modal */}
      <Modal
        open={empModalOpen}
        onClose={() => setEmpModalOpen(false)}
        title={editingEmp ? 'Cập nhật hồ sơ nhân viên' : 'Thêm nhân viên nội bộ'}
        maxWidth="2xl"
      >
        <form onSubmit={saveEmployee} className="modal-form space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Họ và tên <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={empName}
                onChange={(e) => setEmpName(e.target.value)}
                placeholder="Ví dụ: Nguyễn Văn An"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Vị trí / Chức danh</label>
              <input
                type="text"
                value={empRole}
                onChange={(e) => setEmpRole(e.target.value)}
                placeholder="KTS, Giám sát, Họa viên..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="text"
                value={empPhone}
                onChange={(e) => setEmpPhone(e.target.value)}
                placeholder="090x xxx xxx"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Lương cứng / tháng <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={empBaseSalary} onChange={setEmpBaseSalary} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số ngày công chuẩn
              </label>
              <input
                type="number"
                min={1}
                max={31}
                step={0.5}
                value={empStdDays}
                onChange={(e) => setEmpStdDays(parseFloat(e.target.value) || 26)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Đơn giá tăng ca / giờ
              </label>
              <CurrencyInput value={empOtRate} onChange={setEmpOtRate} />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={empActive}
                  onChange={(e) => setEmpActive(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Đang còn làm việc</span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEmpModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu hồ sơ
            </button>
          </div>
        </form>
      </Modal>

      {/* Collaborator Modal */}
      <Modal
        open={collabModalOpen}
        onClose={() => setCollabModalOpen(false)}
        title={editingCollab ? 'Cập nhật CTV' : 'Thêm cộng tác viên (CTV)'}
        subtitle="Lưu ngắn gọn tên và số điện thoại theo nghiệp vụ thiết kế."
        maxWidth="sm"
      >
        <form onSubmit={saveCollaborator} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tên CTV <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={collabName}
              onChange={(e) => setCollabName(e.target.value)}
              placeholder="Ví dụ: KTS. Phạm Quốc Bảo"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
            <input
              type="text"
              value={collabPhone}
              onChange={(e) => setCollabPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCollabModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu CTV
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
