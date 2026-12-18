import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Banknote,
  Building2,
  Calendar,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { CurrencyInput, Modal, ProjectStatusBadge } from '../components/ui';
import { useApp } from '../context/AppContext';
import type { PaymentScope, Project } from '../types/database';
import {
  calculateEmployeeMonthPayroll,
  calculateProjectFinancials,
} from '../utils/calculations';
import { formatShortVND, formatVND, getTodayISO } from '../utils/format';

type PeriodKey =
  | '2026-12'
  | '2026-11'
  | '2026-10'
  | '2026-Q4'
  | '2026-Q3'
  | '2026-ALL';

const PERIOD_OPTIONS: { key: PeriodKey; label: string; months: number[] }[] = [
  { key: '2026-12', label: 'Tháng 12 / 2026', months: [12] },
  { key: '2026-11', label: 'Tháng 11 / 2026', months: [11] },
  { key: '2026-10', label: 'Tháng 10 / 2026', months: [10] },
  { key: '2026-Q4', label: 'Quý 4 / 2026', months: [10, 11, 12] },
  { key: '2026-Q3', label: 'Quý 3 / 2026', months: [7, 8, 9] },
  { key: '2026-ALL', label: 'Cả năm 2026', months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
];

function getYearMonth(dateStr: string | null | undefined): { year: number; month: number } | null {
  if (!dateStr) return null;
  const parts = dateStr.split('T')[0].split('-');
  if (parts.length < 2) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  if (!year || !month) return null;
  return { year, month };
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { db, addPayment, showToast } = useApp();
  const [periodKey, setPeriodKey] = useState<PeriodKey>('2026-12');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);

  // Quick collect payment modal
  const [quickPayProject, setQuickPayProject] = useState<Project | null>(null);
  const [qpScope, setQpScope] = useState<PaymentScope>('CONSTRUCTION');
  const [qpName, setQpName] = useState('');
  const [qpAmount, setQpAmount] = useState(0);
  const [qpDate, setQpDate] = useState(getTodayISO());
  const [qpNote, setQpNote] = useState('');

  const activePeriod = PERIOD_OPTIONS.find((p) => p.key === periodKey) ?? PERIOD_OPTIONS[0];

  // Calculate revenue, base cost, payroll for a given set of months in 2026
  const computePeriodMetrics = (months: number[]) => {
    const inPeriod = (dateStr: string | null | undefined) => {
      const ym = getYearMonth(dateStr);
      return ym !== null && ym.year === 2026 && months.includes(ym.month);
    };

    const revenue = db.project_payments
      .filter((p) => inPeriod(p.payment_date))
      .reduce((s, p) => s + p.amount, 0);

    const ctvCost = db.project_design_ctvs
      .filter((c) => inPeriod(c.payment_date))
      .reduce((s, c) => s + c.amount, 0);

    const matCost = db.project_materials
      .filter((m) => inPeriod(m.expense_date))
      .reduce((s, m) => s + m.total_amount, 0);

    const laborCost = db.project_labors
      .filter((l) => inPeriod(l.expense_date))
      .reduce((s, l) => s + l.amount, 0);

    const extraCost = db.project_extras
      .filter((e) => e.entry_type === 'COST' && inPeriod(e.occurred_date))
      .reduce((s, e) => s + e.amount, 0);

    const baseCost = ctvCost + matCost + laborCost + extraCost;

    // Payroll fund in those months (prefer saved payroll snapshot, else compute from attendances)
    let payrollCost = 0;
    for (const m of months) {
      const saved = db.payrolls.filter((p) => p.year === 2026 && p.month === m);
      if (saved.length > 0) {
        payrollCost += saved.reduce((s, p) => s + p.total_salary, 0);
      } else {
        for (const emp of db.employees.filter((e) => e.is_active)) {
          payrollCost += calculateEmployeeMonthPayroll(emp, db.attendances, 2026, m).totalSalary;
        }
      }
    }

    const projectProfit = revenue - baseCost;
    const companyNetProfit = projectProfit - payrollCost;

    return { revenue, baseCost, payrollCost, projectProfit, companyNetProfit };
  };

  const currentMetrics = useMemo(
    () => computePeriodMetrics(activePeriod.months),
    [db, activePeriod]
  );

  // 6-month chart data (T7 -> T12 / 2026)
  const chartData = useMemo(() => {
    const months = [7, 8, 9, 10, 11, 12];
    const items = months.map((m) => {
      const mData = computePeriodMetrics([m]);
      return {
        month: m,
        label: `T${m}`,
        revenue: mData.revenue,
        baseCost: mData.baseCost,
      };
    });
    const maxVal = Math.max(
      100_000_000,
      ...items.flatMap((i) => [i.revenue, i.baseCost])
    );
    return { items, maxVal };
  }, [db]);

  // Project summaries & debts
  const projectSummaries = useMemo(() => {
    return db.projects.map((project) => ({
      project,
      summary: calculateProjectFinancials(
        project,
        db.project_payments,
        db.project_design_ctvs,
        db.project_materials,
        db.project_labors,
        db.project_extras
      ),
    }));
  }, [db]);

  const totalOutstandingDebt = useMemo(() => {
    return projectSummaries.reduce((sum, item) => sum + Math.max(0, item.summary.totalDebt), 0);
  }, [projectSummaries]);

  const debtProjects = useMemo(() => {
    // Prioritize HANDED_OVER_DEBT first, then other projects with positive debt
    return projectSummaries
      .filter((item) => item.project.status === 'HANDED_OVER_DEBT' || item.summary.totalDebt > 0)
      .sort((a, b) => {
        if (
          a.project.status === 'HANDED_OVER_DEBT' &&
          b.project.status !== 'HANDED_OVER_DEBT'
        ) {
          return -1;
        }
        if (
          b.project.status === 'HANDED_OVER_DEBT' &&
          a.project.status !== 'HANDED_OVER_DEBT'
        ) {
          return 1;
        }
        return b.summary.totalDebt - a.summary.totalDebt;
      });
  }, [projectSummaries]);

  const projectCounts = useMemo(() => {
    const total = db.projects.length;
    const designOnly = db.projects.filter((p) => p.project_type === 'DESIGN_ONLY').length;
    const fullPackage = db.projects.filter((p) => p.project_type === 'FULL_PACKAGE').length;
    const inProgress = db.projects.filter((p) => p.status === 'IN_PROGRESS').length;
    const handedOverDebt = db.projects.filter((p) => p.status === 'HANDED_OVER_DEBT').length;
    const completed = db.projects.filter((p) => p.status === 'COMPLETED').length;
    return { total, designOnly, fullPackage, inProgress, handedOverDebt, completed };
  }, [db.projects]);

  const openQuickPayment = (project: Project, remainingDebt: number) => {
    setQuickPayProject(project);
    setQpScope(project.project_type === 'FULL_PACKAGE' ? 'CONSTRUCTION' : 'DESIGN');
    setQpName('Thu công nợ bổ sung');
    setQpAmount(Math.max(0, remainingDebt));
    setQpDate(getTodayISO());
    setQpNote('');
  };

  const handleSaveQuickPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickPayProject || qpAmount <= 0) {
      showToast('Vui lòng nhập số tiền hợp lệ.', 'error');
      return;
    }
    addPayment({
      project_id: quickPayProject.id,
      scope: quickPayProject.project_type === 'DESIGN_ONLY' ? 'DESIGN' : qpScope,
      installment_name: qpName.trim() || 'Thu công nợ',
      percentage: null,
      amount: qpAmount,
      payment_date: qpDate || getTodayISO(),
      note: qpNote.trim() || null,
    });
    setQuickPayProject(null);
  };

  return (
    <div className="space-y-5">
      {/* Header + Period Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tổng quan</h1>
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 shadow-2xs">
            <Calendar className="w-4 h-4 text-slate-400" />
            <select
              value={periodKey}
              onChange={(e) => setPeriodKey(e.target.value as PeriodKey)}
              className="text-sm font-medium text-slate-700 bg-transparent focus:outline-none cursor-pointer"
            >
              {PERIOD_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Tổng công nợ chưa thu toàn công ty:{' '}
          <strong className="text-amber-700 text-sm tabular-nums">
            {formatVND(totalOutstandingDebt)}
          </strong>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Highlighted Net Profit Card */}
        <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-md shadow-slate-900/10">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Lợi nhuận ròng công ty</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            className={`text-2xl font-bold tabular-nums mt-2 ${
              currentMetrics.companyNetProfit >= 0 ? 'text-white' : 'text-rose-300'
            }`}
          >
            {formatVND(currentMetrics.companyNetProfit)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5 tabular-nums">
            LN công trình: {formatShortVND(currentMetrics.projectProfit)} − Lương:{' '}
            {formatShortVND(currentMetrics.payrollCost)}
          </div>
        </div>

        {/* Revenue */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Doanh thu thực thu</span>
            <Banknote className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatVND(currentMetrics.revenue)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5">
            Tổng các đợt tạm ứng nhận trong kỳ
          </div>
        </div>

        {/* Base Cost */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tiền gốc công trình</span>
            <Wallet className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatVND(currentMetrics.baseCost)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1.5">
            CTV + Vật liệu + Nhân công + Phát sinh chi
          </div>
        </div>

        {/* Payroll Fund */}
        <button
          type="button"
          onClick={() => navigate('/nhan-su/bang-luong')}
          className="text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:border-slate-300 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Quỹ lương nhân sự</span>
            <Users className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-2">
            {formatVND(currentMetrics.payrollCost)}
          </div>
          <div className="text-[11px] text-blue-600 font-medium mt-1.5 inline-flex items-center gap-1">
            <span>Xem chi tiết bảng lương</span>
            <ArrowUpRight className="w-3 h-3" />
          </div>
        </button>
      </div>

      {/* Chart and project summary alongside debt actions */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_clamp(21rem,30vw,29rem)] gap-4">
        <div className="min-w-0 space-y-4">
          {/* Monochrome Minimalist Bar Chart (6 months T7-T12) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Biểu đồ Thu – Chi công trình (6 tháng cuối năm 2026)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Di chuột vào từng tháng để xem chi tiết doanh thu thực thu và tiền gốc bỏ ra
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#1E293B]" />
                  Doanh thu
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1]" />
                  Chi phí gốc
                </span>
              </div>
            </div>

            <div className="relative grid h-64 grid-cols-6 gap-1.5 border-b border-slate-100 pt-6 pb-2 sm:gap-4">
              {/* Subtle horizontal gridlines */}
              <div className="pointer-events-none absolute inset-x-0 top-6 bottom-2 flex flex-col justify-between">
                {[0, 1, 2, 3].map((line) => (
                  <div key={line} className="border-t border-slate-100 w-full" />
                ))}
              </div>

              {chartData.items.map((item, index) => {
                const revH = Math.max(4, Math.round((item.revenue / chartData.maxVal) * 100));
                const costH = Math.max(4, Math.round((item.baseCost / chartData.maxVal) * 100));
                const isHovered = hoveredMonth === item.month;

                return (
                  <div
                    key={item.month}
                    onMouseEnter={() => setHoveredMonth(item.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    className="relative flex h-full min-w-0 flex-col items-center justify-end group cursor-pointer"
                  >
                    {/* Tooltip */}
                    {isHovered && (
                      <div className={`absolute -top-2 z-20 -translate-y-full bg-slate-900 text-white rounded-xl px-3 py-2 text-[11px] shadow-lg whitespace-nowrap pointer-events-none ${
                        index === 0 ? 'left-0' : index === chartData.items.length - 1 ? 'right-0' : ''
                      }`}>
                        <div className="font-semibold text-slate-300 mb-1">
                          Tháng {item.month}/2026
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-slate-300">Thu:</span>
                          <span className="font-semibold">{formatShortVND(item.revenue)}</span>
                        </div>
                        <div className="flex justify-between gap-4 tabular-nums">
                          <span className="text-slate-300">Gốc:</span>
                          <span className="font-semibold">{formatShortVND(item.baseCost)}</span>
                        </div>
                      </div>
                    )}

                    <div className="z-10 flex h-full w-full items-end justify-center gap-1 px-0.5 sm:gap-1.5 sm:px-1">
                      <div
                        className="w-4 sm:w-6 rounded-t-md bg-[#1E293B] group-hover:bg-blue-600 transition-all duration-300"
                        style={{ height: `${revH}%` }}
                      />
                      <div
                        className="w-4 sm:w-6 rounded-t-md bg-[#CBD5E1] group-hover:bg-slate-400 transition-all duration-300"
                        style={{ height: `${costH}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-6 gap-1.5 pt-2.5 text-xs font-semibold text-slate-500 sm:gap-4">
              {chartData.items.map((item) => (
                <div key={item.month} className="text-center">
                  {item.label}
                </div>
              ))}
            </div>
          </div>

          {/* Project Distribution Summary */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 text-slate-500" />
                <h2 className="text-base font-bold text-slate-900">
                  Tổng hợp công trình ({projectCounts.total})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Xem tất cả →
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?type=DESIGN_ONLY')}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-left hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500">Chỉ thiết kế</div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {projectCounts.designOnly}
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?type=FULL_PACKAGE')}
                className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-left hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <div className="text-[11px] font-medium text-slate-500">Trọn gói</div>
                <div className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                  {projectCounts.fullPackage}
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?status=IN_PROGRESS')}
                className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/70 text-left hover:bg-sky-100/70 transition-colors cursor-pointer"
              >
                <div className="text-[11px] font-medium text-sky-700">Đang thực hiện</div>
                <div className="text-lg font-bold text-sky-900 tabular-nums mt-0.5">
                  {projectCounts.inProgress}
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?status=HANDED_OVER_DEBT')}
                className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 text-left hover:bg-amber-100/70 transition-colors cursor-pointer"
              >
                <div className="text-[11px] font-medium text-amber-800">Còn công nợ</div>
                <div className="text-lg font-bold text-amber-900 tabular-nums mt-0.5">
                  {projectCounts.handedOverDebt}
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?status=COMPLETED')}
                className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-left hover:bg-emerald-100/70 transition-colors cursor-pointer col-span-2 sm:col-span-1"
              >
                <div className="text-[11px] font-medium text-emerald-700">Hoàn thành</div>
                <div className="text-lg font-bold text-emerald-900 tabular-nums mt-0.5">
                  {projectCounts.completed}
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Debt collection actions */}
        <div className="min-w-0">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Công trình còn công nợ</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Ưu tiên công trình đã bàn giao nhưng chưa thu hết tiền
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cong-trinh?status=HAS_DEBT')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Lọc nợ →
              </button>
            </div>

            {debtProjects.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Tuyệt vời! Hiện không có công trình nào còn công nợ.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {debtProjects.map(({ project, summary }) => (
                  <div key={project.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/cong-trinh/${project.id}`)}
                        className="text-left group cursor-pointer"
                      >
                        <div className="font-semibold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                          {project.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {project.client_name || 'Chưa rõ khách hàng'}
                          {project.client_phone ? ` • ${project.client_phone}` : ''}
                        </div>
                      </button>

                      <div className="text-right shrink-0">
                        <div className="font-bold text-sm text-amber-700 tabular-nums">
                          {formatVND(summary.totalDebt)}
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          Đã thu {summary.collectionPercent}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <ProjectStatusBadge status={project.status} />
                      <button
                        type="button"
                        onClick={() => openQuickPayment(project, summary.totalDebt)}
                        className="px-3 py-1 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-blue-600 transition-colors cursor-pointer"
                      >
                        + Ghi nhận thu
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Collect Payment Modal */}
      <Modal
        open={Boolean(quickPayProject)}
        onClose={() => setQuickPayProject(null)}
        title={`Ghi nhận thu — ${quickPayProject?.name ?? ''}`}
        subtitle="Thêm nhanh 1 đợt thanh toán mới vào hồ sơ công trình."
        maxWidth="xl"
      >
        <form onSubmit={handleSaveQuickPayment} className="modal-form space-y-4">
          {quickPayProject?.project_type === 'FULL_PACKAGE' && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Thu cho mục nào
              </label>
              <select
                value={qpScope}
                onChange={(e) => setQpScope(e.target.value as PaymentScope)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="CONSTRUCTION">Phần Thi công</option>
                <option value="DESIGN">Phần Thiết kế</option>
                <option value="EXTRA">Phần Phát sinh</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tên đợt thu</label>
            <input
              type="text"
              value={qpName}
              onChange={(e) => setQpName(e.target.value)}
              placeholder="Ví dụ: Quyết toán công nợ còn lại"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số tiền thu <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={qpAmount} onChange={setQpAmount} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Ngày thu tiền <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={qpDate}
                onChange={(e) => setQpDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
            <input
              type="text"
              value={qpNote}
              onChange={(e) => setQpNote(e.target.value)}
              placeholder="Chuyển khoản / Tiền mặt..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setQuickPayProject(null)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu đợt thu
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
