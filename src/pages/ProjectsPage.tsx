import React, { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CurrencyInput,
  Modal,
  ProjectStatusBadge,
  ProjectTypeBadge,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import type { ProjectStatus, ProjectType } from '../types/database';
import { calculateProjectFinancials } from '../utils/calculations';
import { formatDateVN, formatShortVND, formatVND, getTodayISO } from '../utils/format';

export const ProjectsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { db, addProject } = useApp();
  const [search, setSearch] = useState('');

  const typeParam = searchParams.get('type');
  const statusParam = searchParams.get('status');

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
      if (q) {
        const matchName = project.name.toLowerCase().includes(q);
        const matchClient = (project.client_name ?? '').toLowerCase().includes(q);
        const matchPhone = (project.client_phone ?? '').toLowerCase().includes(q);
        if (!matchName && !matchClient && !matchPhone) return false;
      }
      return true;
    });
  }, [enrichedProjects, search, typeFilter, statusFilter]);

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quản lý Công trình</h1>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi tập trung hồ sơ Chỉ thiết kế và Trọn gói, tiến độ tạm ứng và công nợ.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 shadow-sm transition-colors cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm công trình</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-3.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Search */}
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên công trình, khách hàng, SĐT..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 pl-9 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          {/* Type segmented tabs */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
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
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${typeFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Status filter */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'ALL' | 'HAS_DEBT' | ProjectStatus)
            }
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="IN_PROGRESS">Đang thực hiện</option>
            <option value="HANDED_OVER_DEBT">Đã bàn giao – còn công nợ</option>
            <option value="COMPLETED">Hoàn thành</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <p className="text-sm font-medium text-slate-700">
              Không tìm thấy công trình nào phù hợp bộ lọc.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Thử đổi từ khóa tìm kiếm hoặc bấm “Tạo công trình” để thêm mới.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-5">Tên công trình</th>
                  <th className="py-3.5 px-4">Hình thức</th>
                  <th className="py-3.5 px-4">Bên giao việc</th>
                  <th className="py-3.5 px-4">Ngày bắt đầu</th>
                  <th className="py-3.5 px-4 min-w-[200px]">Đã thu / Tổng giá trị</th>
                  <th className="py-3.5 px-4 text-right">Tiền gốc bỏ ra</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map(({ project, summary }) => (
                  <tr
                    key={project.id}
                    onClick={() => navigate(`/cong-trinh/${project.id}`)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-4 px-5">
                      <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {project.name}
                      </div>
                      {summary.totalDebt > 0 && (
                        <div className="text-xs text-amber-700 font-medium mt-0.5 tabular-nums">
                          Còn nợ: {formatVND(summary.totalDebt)}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <ProjectTypeBadge type={project.project_type} />
                    </td>
                    <td className="py-4 px-4">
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
                    <td className="py-4 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                      {formatDateVN(project.start_date)}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {formatShortVND(summary.totalPaid)}
                        </span>
                        <span className="text-slate-400">
                          / {summary.totalContractValue > 0 ? formatShortVND(summary.totalContractValue) : 'Chưa chốt'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${summary.collectionPercent >= 100 ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                          style={{ width: `${summary.collectionPercent}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-4 px-4 text-right font-semibold text-slate-800 tabular-nums whitespace-nowrap">
                      {formatShortVND(summary.totalBaseCost)}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <ProjectStatusBadge status={project.status} />
                    </td>
                    <td className="py-4 px-3 text-right">
                      <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors inline" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Project Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tạo hồ sơ công trình mới"
        subtitle="Chỉ cần nhập tên và hình thức công trình; các thông tin hợp đồng có thể bổ sung dần sau."
        maxWidth="lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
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
