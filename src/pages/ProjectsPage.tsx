import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, Plus, Search } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  CurrencyInput,
  Modal,
  ProjectStatusBadge,
  ProjectTypeBadge,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import type { ProjectStatus, ProjectType } from '../types/database';
import { calculateProjectFinancials, type ProjectFinancialSummary } from '../utils/calculations';
import { formatDateVN, formatShortVND, formatVND, getTodayISO } from '../utils/format';

function readDateFilter(value: string | null): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return '';
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
}

function ProjectCollection({ summary }: { summary: ProjectFinancialSummary }) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 text-xs tabular-nums">
        <span className="font-semibold text-slate-900">{formatShortVND(summary.totalPaid)}</span>
        <span className="text-slate-500">
          / {summary.totalContractValue > 0 ? formatShortVND(summary.totalContractValue) : 'Chưa chốt'}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        <div
          className={`h-full rounded-full ${summary.collectionPercent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'}`}
          style={{ width: `${summary.collectionPercent}%` }}
        />
      </div>
    </div>
  );
}

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { db, addProject } = useApp();
  const [search, setSearch] = useState('');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [draftStartFrom, setDraftStartFrom] = useState('');
  const [draftStartTo, setDraftStartTo] = useState('');

  const typeParam = searchParams.get('type');
  const statusParam = searchParams.get('status');
  const startFrom = readDateFilter(searchParams.get('startFrom'));
  const startTo = readDateFilter(searchParams.get('startTo'));
  const hasDateFilter = Boolean(startFrom || startTo);
  const invalidDateRange = Boolean(draftStartFrom && draftStartTo && draftStartFrom > draftStartTo);

  let dateFilterLabel = 'Ngày bắt đầu';
  if (startFrom && startFrom === startTo) dateFilterLabel = formatDateVN(startFrom);
  else if (startFrom && startTo) dateFilterLabel = `${formatDateVN(startFrom)} – ${formatDateVN(startTo)}`;
  else if (startFrom) dateFilterLabel = `Từ ${formatDateVN(startFrom)}`;
  else if (startTo) dateFilterLabel = `Đến ${formatDateVN(startTo)}`;

  const typeFilter: 'ALL' | ProjectType =
    typeParam === 'DESIGN_ONLY' || typeParam === 'FULL_PACKAGE' ? typeParam : 'ALL';
  const statusFilter: 'ALL' | 'HAS_DEBT' | ProjectStatus =
    statusParam === 'IN_PROGRESS' ||
      statusParam === 'HANDED_OVER_DEBT' ||
      statusParam === 'COMPLETED' ||
      statusParam === 'HAS_DEBT'
      ? statusParam
      : 'ALL';

  const setTypeFilter = (nextType: 'ALL' | ProjectType) => {
    const next = new URLSearchParams(searchParams);
    if (nextType === 'ALL') next.delete('type');
    else next.set('type', nextType);
    setSearchParams(next, { replace: true });
  };

  const setStatusFilter = (nextStatus: 'ALL' | 'HAS_DEBT' | ProjectStatus) => {
    const next = new URLSearchParams(searchParams);
    if (nextStatus === 'ALL') next.delete('status');
    else next.set('status', nextStatus);
    setSearchParams(next, { replace: true });
  };

  const openDateFilter = () => {
    setDraftStartFrom(startFrom);
    setDraftStartTo(startTo);
    setDateFilterOpen(true);
  };

  const applyDateFilter = (from: string, to: string) => {
    const next = new URLSearchParams(searchParams);
    if (from) next.set('startFrom', from);
    else next.delete('startFrom');
    if (to) next.set('startTo', to);
    else next.delete('startTo');
    setSearchParams(next, { replace: true });
    setDateFilterOpen(false);
  };

  // Create modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [projectType, setProjectType] = useState<ProjectType>('FULL_PACKAGE');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [designValue, setDesignValue] = useState<number>(0);
  const [constructionValue, setConstructionValue] = useState<number>(0);

  const enrichedProjects = useMemo(() => {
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
  }, [
    db.projects,
    db.project_payments,
    db.project_design_ctvs,
    db.project_materials,
    db.project_labors,
    db.project_extras,
  ]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedProjects.filter(({ project, summary }) => {
      if (typeFilter !== 'ALL' && project.project_type !== typeFilter) return false;
      if (statusFilter === 'HAS_DEBT') {
        if (summary.totalDebt <= 0) return false;
      } else if (statusFilter !== 'ALL' && project.status !== statusFilter) {
        return false;
      }
      if (startFrom || startTo) {
        const date = project.start_date;
        if (!date || (startFrom && date < startFrom) || (startTo && date > startTo)) return false;
      }
      if (q) {
        const matchName = project.name.toLowerCase().includes(q);
        const matchClient = (project.client_name ?? '').toLowerCase().includes(q);
        const matchPhone = (project.client_phone ?? '').toLowerCase().includes(q);
        if (!matchName && !matchClient && !matchPhone) return false;
      }
      return true;
    });
  }, [enrichedProjects, search, typeFilter, statusFilter, startFrom, startTo]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const created = addProject({
      name,
      project_type: projectType,
      client_name: clientName || null,
      client_phone: clientPhone || null,
      start_date: startDate || null,
      design_contract_value: designValue > 0 ? designValue : null,
      construction_contract_value:
        projectType === 'FULL_PACKAGE' && constructionValue > 0 ? constructionValue : null,
    });
    setName('');
    setClientName('');
    setClientPhone('');
    setDesignValue(0);
    setConstructionValue(0);
    setCreateOpen(false);
    navigate(`/cong-trinh/${created.id}`);
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h1 className="text-2xl sm:text-[28px] leading-tight font-bold tracking-tight text-slate-900">
          Quản lý Công trình
        </h1>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm công trình</span>
        </button>
      </header>

      <section aria-label="Danh sách công trình" className="rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5 border-b border-slate-200/80 px-3.5 py-3 sm:px-4">
          <div className="relative min-w-0 grow basis-full sm:max-w-sm sm:basis-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              aria-label="Tìm công trình, khách hàng hoặc số điện thoại"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm công trình, khách hàng, SĐT"
              className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50/60 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div role="group" aria-label="Hình thức công trình" className="inline-flex h-10 items-center rounded-lg bg-slate-100 p-1">
            {(
              [
                { id: 'ALL', label: 'Tất cả' },
                { id: 'DESIGN_ONLY', label: 'Chỉ thiết kế' },
                { id: 'FULL_PACKAGE', label: 'Trọn gói' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                aria-pressed={typeFilter === tab.id}
                onClick={() => setTypeFilter(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex w-full min-w-0 flex-wrap items-center gap-2.5 sm:w-auto">
            <select
              aria-label="Trạng thái công trình"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'HAS_DEBT' | ProjectStatus)
              }
              className="h-10 min-w-32 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer sm:flex-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="IN_PROGRESS">Đang thực hiện</option>
              <option value="HANDED_OVER_DEBT">Đã bàn giao – còn công nợ</option>
              <option value="COMPLETED">Hoàn thành</option>
              <option value="HAS_DEBT">Có công nợ</option>
            </select>
            <button
              type="button"
              aria-label={hasDateFilter ? `Lọc theo ngày bắt đầu, ${dateFilterLabel}` : 'Lọc theo ngày bắt đầu'}
              onClick={openDateFilter}
              className={`inline-flex h-10 max-w-full min-w-0 items-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                hasDateFilter
                  ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{dateFilterLabel}</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Không tìm thấy công trình nào phù hợp bộ lọc.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Thử đổi từ khóa tìm kiếm hoặc bộ lọc.
            </p>
          </div>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-b-2xl md:hidden">
              {filtered.map(({ project, summary }) => (
                <li key={project.id}>
                  <Link
                    to={`/cong-trinh/${project.id}`}
                    className="block space-y-3 px-3.5 py-4 hover:bg-slate-50/80 active:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-500"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-sm font-semibold text-slate-900 [overflow-wrap:anywhere]">{project.name}</h2>
                        <p className="mt-0.5 text-xs text-slate-500 [overflow-wrap:anywhere]">
                          {[project.client_name, project.client_phone, project.start_date && formatDateVN(project.start_date)].filter(Boolean).join(' · ') || 'Chưa bổ sung thông tin'}
                        </p>
                      </div>
                      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-400" />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProjectTypeBadge type={project.project_type} />
                      <ProjectStatusBadge status={project.status} />
                    </div>
                    <dl className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-5">
                      <div>
                        <dt className="mb-1 text-xs text-slate-500">Đã thu / Tổng giá trị</dt>
                        <dd><ProjectCollection summary={summary} /></dd>
                      </div>
                      <div className="text-right text-xs tabular-nums">
                        <dt className="mb-1 text-slate-500">Tiền gốc</dt>
                        <dd className="font-semibold text-slate-900">{formatShortVND(summary.totalBaseCost)}</dd>
                      </div>
                    </dl>
                    {summary.totalDebt > 0 && (
                      <p className="text-xs font-medium text-amber-700 tabular-nums">Còn nợ: {formatVND(summary.totalDebt)}</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>

            <div className="hidden overflow-x-auto rounded-b-2xl md:block">
              <table className="w-full min-w-[650px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200/80 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th scope="col" className="px-4 py-3 xl:w-[27%]">Tên công trình</th>
                    <th scope="col" className="hidden px-3 py-3 whitespace-nowrap xl:table-cell">Hình thức</th>
                    <th scope="col" className="hidden px-3 py-3 xl:table-cell xl:w-[15%]">Bên giao việc</th>
                    <th scope="col" className="hidden px-3 py-3 whitespace-nowrap xl:table-cell">Ngày bắt đầu</th>
                    <th scope="col" className="px-3 py-3 min-w-[150px] xl:w-[18%]">Đã thu / Tổng giá trị</th>
                    <th scope="col" className="px-3 py-3 text-right whitespace-nowrap">Tiền gốc</th>
                    <th scope="col" className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map(({ project, summary }) => (
                    <tr
                      key={project.id}
                      onClick={() => navigate(`/cong-trinh/${project.id}`)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/cong-trinh/${project.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="rounded-sm font-semibold text-slate-900 transition-colors group-hover:text-blue-600 focus-visible:outline-2 focus-visible:outline-blue-500 [overflow-wrap:anywhere]"
                        >
                          {project.name}
                        </Link>
                        <div className="mt-0.5 text-xs text-slate-500 xl:hidden [overflow-wrap:anywhere]">
                          {[
                            project.project_type === 'FULL_PACKAGE' ? 'Trọn gói' : 'Chỉ thiết kế',
                            project.client_name,
                            project.client_phone,
                            project.start_date && formatDateVN(project.start_date),
                          ].filter(Boolean).join(' · ')}
                        </div>
                        {summary.totalDebt > 0 && (
                          <div className="text-xs text-amber-700 font-medium mt-0.5 tabular-nums">
                            Còn nợ: {formatVND(summary.totalDebt)}
                          </div>
                        )}
                      </td>
                      <td className="hidden px-3 py-3.5 whitespace-nowrap xl:table-cell">
                        <ProjectTypeBadge type={project.project_type} />
                      </td>
                      <td className="hidden px-3 py-3.5 xl:table-cell [overflow-wrap:anywhere]">
                        {project.client_name ? (
                          <div>
                            <div className="font-medium text-slate-800">{project.client_name}</div>
                            {project.client_phone && (
                              <div className="text-xs text-slate-500 tabular-nums">
                                {project.client_phone}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">Chưa bổ sung</span>
                        )}
                      </td>
                      <td className="hidden px-3 py-3.5 text-slate-600 tabular-nums whitespace-nowrap xl:table-cell">
                        {formatDateVN(project.start_date)}
                      </td>
                      <td className="px-3 py-3.5">
                        <ProjectCollection summary={summary} />
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                        {formatShortVND(summary.totalBaseCost)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-between gap-2 [&>span>span]:shrink-0">
                          <ProjectStatusBadge status={project.status} />
                          <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-slate-400 transition-colors group-hover:text-slate-600" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <Modal
        open={dateFilterOpen}
        onClose={() => setDateFilterOpen(false)}
        title="Lọc theo ngày bắt đầu"
        subtitle="Chọn một mốc để lọc từ hoặc đến ngày đó. Chọn cùng một ngày ở cả hai ô để tìm đúng ngày."
        maxWidth="md"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!invalidDateRange) applyDateFilter(draftStartFrom, draftStartTo);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="project-start-from" className="mb-1.5 block text-sm font-medium text-slate-700">Từ ngày</label>
              <input
                id="project-start-from"
                type="date"
                value={draftStartFrom}
                max="9999-12-31"
                onChange={(e) => setDraftStartFrom(e.target.value)}
                autoFocus
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>
            <div>
              <label htmlFor="project-start-to" className="mb-1.5 block text-sm font-medium text-slate-700">Đến ngày</label>
              <input
                id="project-start-to"
                type="date"
                value={draftStartTo}
                max="9999-12-31"
                onChange={(e) => setDraftStartTo(e.target.value)}
                aria-invalid={invalidDateRange || undefined}
                aria-describedby={invalidDateRange ? 'project-start-range-error' : undefined}
                className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
              />
            </div>
          </div>
          {invalidDateRange && (
            <p id="project-start-range-error" role="alert" className="text-sm text-rose-700">
              Ngày kết thúc khoảng lọc phải bằng hoặc sau ngày bắt đầu.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
            {hasDateFilter && (
              <button
                type="button"
                onClick={() => applyDateFilter('', '')}
                className="mr-auto rounded-lg px-2 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Bỏ lọc ngày
              </button>
            )}
            <button
              type="button"
              onClick={() => setDateFilterOpen(false)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={invalidDateRange}
              className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Áp dụng
            </button>
          </div>
        </form>
      </Modal>

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo hồ sơ công trình mới"
        subtitle="Chỉ cần nhập tên và hình thức công trình; các thông tin hợp đồng có thể bổ sung dần sau."
        maxWidth="2xl"
      >
        <form onSubmit={handleCreate} className="modal-form space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Tên công trình <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Biệt thự hiện đại — Chị Mai"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Hình thức nhận dự án <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProjectType('DESIGN_ONLY')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${projectType === 'DESIGN_ONLY'
                  ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/15'
                  : 'border-slate-200 hover:bg-slate-50'
                  }`}
              >
                <div className="text-sm font-semibold text-slate-900">Chỉ thiết kế</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Tạm ứng thiết kế, CTV & phát sinh
                </div>
              </button>
              <button
                type="button"
                onClick={() => setProjectType('FULL_PACKAGE')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${projectType === 'FULL_PACKAGE'
                  ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/15'
                  : 'border-slate-200 hover:bg-slate-50'
                  }`}
              >
                <div className="text-sm font-semibold text-slate-900">Trọn gói (TK + TC)</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Gộp cả Thiết kế & Thi công trong 1 hồ sơ
                </div>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Thông tin tùy chọn (có thể để trống)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tên bên giao việc
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Tên khách hàng / chủ đầu tư"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Số điện thoại
                </label>
                <input
                  type="text"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Ngày bắt đầu làm
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Giá trị Thiết kế
              </label>
              <CurrencyInput
                value={designValue}
                onChange={setDesignValue}
                placeholder="Nhập sau nếu chưa chốt"
              />
            </div>

            {projectType === 'FULL_PACKAGE' && (
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Giá trị hợp đồng Thi công gốc
                </label>
                <CurrencyInput
                  value={constructionValue}
                  onChange={setConstructionValue}
                  placeholder="Nhập sau nếu chưa chốt"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Tạo công trình & Mở hồ sơ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
