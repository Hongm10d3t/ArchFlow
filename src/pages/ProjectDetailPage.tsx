import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Edit3,
  Info,
  Package,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Wrench,
} from 'lucide-react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MaterialCategoryModal } from '../components/projects/MaterialCategoryModal';
import { ProjectFinancialSidebar } from '../components/projects/ProjectFinancialSidebar';
import {
  CurrencyInput,
  Modal,
  ProjectStatusBadge,
  ProjectTypeBadge,
} from '../components/ui';
import { useApp } from '../context/AppContext';
import { LABOR_TASK_PRESETS } from '../data/mockData';
import type {
  ExtraEntryType,
  ExtraScope,
  LaborRateUnit,
  PaymentScope,
  ProjectDesignCtv,
  ProjectExtra,
  ProjectLabor,
  ProjectMaterial,
  ProjectPayment,
  ProjectStatus,
} from '../types/database';
import { calculateLaborAmount, calculateProjectFinancials } from '../utils/calculations';
import { formatDateVN, formatVND, getTodayISO } from '../utils/format';

type DetailTab = 'DESIGN' | 'CONSTRUCTION' | 'EXTRAS';

const LABOR_UNIT_LABELS: Record<LaborRateUnit, string> = { WORK_DAY: 'công', AREA_M2: 'm²' };

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = Number(id);
  const {
    db,
    updateProject,
    deleteProject,
    addPayment,
    updatePayment,
    deletePayment,
    addCollaborator,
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
    showToast,
  } = useApp();

  const project = db.projects.find((p) => p.id === projectId);

  const tabParam = searchParams.get('tab');
  const activeTab: DetailTab =
    tabParam === 'CONSTRUCTION' || tabParam === 'EXTRAS' || tabParam === 'DESIGN'
      ? tabParam
      : 'DESIGN';
  const setActiveTab = (tab: DetailTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };
  const [expandedMaterialIds, setExpandedMaterialIds] = useState<number[]>([]);

  // Edit project info modal
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editClientName, setEditClientName] = useState('');
  const [editClientPhone, setEditClientPhone] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editDesignVal, setEditDesignVal] = useState(0);
  const [editConstVal, setEditConstVal] = useState(0);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);

  // Payment modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<ProjectPayment | null>(null);
  const [payScope, setPayScope] = useState<PaymentScope>('DESIGN');
  const [payName, setPayName] = useState('');
  const [payPercent, setPayPercent] = useState<string>('');
  const [payAmount, setPayAmount] = useState(0);
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payNote, setPayNote] = useState('');

  // CTV modal
  const [ctvModalOpen, setCtvModalOpen] = useState(false);
  const [editingCtv, setEditingCtv] = useState<ProjectDesignCtv | null>(null);
  const [ctvCollabId, setCtvCollabId] = useState<number>(0);
  const [ctvAmount, setCtvAmount] = useState(0);
  const [ctvDate, setCtvDate] = useState(getTodayISO());
  const [ctvNote, setCtvNote] = useState('');
  const [quickNewCtvOpen, setQuickNewCtvOpen] = useState(false);
  const [quickCtvName, setQuickCtvName] = useState('');
  const [quickCtvPhone, setQuickCtvPhone] = useState('');

  // Material modal
  const [materialModalOpen, setMaterialModalOpen] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<ProjectMaterial | null>(null);

  // Labor modal
  const [laborModalOpen, setLaborModalOpen] = useState(false);
  const [editingLabor, setEditingLabor] = useState<ProjectLabor | null>(null);
  const [laborTaskName, setLaborTaskName] = useState('');
  const [laborRateUnit, setLaborRateUnit] = useState<LaborRateUnit | ''>('AREA_M2');
  const [laborQuantity, setLaborQuantity] = useState('');
  const [laborUnitPrice, setLaborUnitPrice] = useState(0);
  const [laborDate, setLaborDate] = useState(getTodayISO());
  const [laborNote, setLaborNote] = useState('');

  // Extra modal
  const [extraModalOpen, setExtraModalOpen] = useState(false);
  const [editingExtra, setEditingExtra] = useState<ProjectExtra | null>(null);
  const [extraScope, setExtraScope] = useState<ExtraScope>('CONSTRUCTION');
  const [extraType, setExtraType] = useState<ExtraEntryType>('REVENUE_INCREASE');
  const [extraTitle, setExtraTitle] = useState('');
  const [extraAmount, setExtraAmount] = useState(0);
  const [extraDate, setExtraDate] = useState(getTodayISO());
  const [extraNote, setExtraNote] = useState('');

  const summary = useMemo(() => {
    if (!project) return null;
    return calculateProjectFinancials(
      project,
      db.project_payments,
      db.project_design_ctvs,
      db.project_materials,
      db.project_labors,
      db.project_extras
    );
  }, [
    project,
    db.project_payments,
    db.project_design_ctvs,
    db.project_materials,
    db.project_labors,
    db.project_extras,
  ]);

  if (!project || !summary) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center">
        <p className="text-slate-700 font-medium">Không tìm thấy hồ sơ công trình.</p>
        <button
          type="button"
          onClick={() => navigate('/cong-trinh')}
          className="mt-4 px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-medium cursor-pointer"
        >
          Quay lại danh sách
        </button>
      </div>
    );
  }

  const isFullPackage = project.project_type === 'FULL_PACKAGE';
  const designPayments = db.project_payments.filter(
    (p) => p.project_id === project.id && p.scope === 'DESIGN'
  );
  const constructionPayments = db.project_payments.filter(
    (p) => p.project_id === project.id && p.scope === 'CONSTRUCTION'
  );
  const extraPayments = db.project_payments.filter(
    (p) => p.project_id === project.id && p.scope === 'EXTRA'
  );
  const designCtvs = db.project_design_ctvs.filter((c) => c.project_id === project.id);
  const materials = db.project_materials.filter((m) => m.project_id === project.id);
  const labors = db.project_labors.filter((l) => l.project_id === project.id);
  const extras = db.project_extras.filter((e) => e.project_id === project.id);

  // Handlers
  const openEditProject = () => {
    setEditName(project.name);
    setEditClientName(project.client_name ?? '');
    setEditClientPhone(project.client_phone ?? '');
    setEditStartDate(project.start_date ?? '');
    setEditDesignVal(project.design_contract_value ?? 0);
    setEditConstVal(project.construction_contract_value ?? 0);
    setEditProjectOpen(true);
  };

  const saveEditProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    updateProject(project.id, {
      name: editName.trim(),
      client_name: editClientName.trim() || null,
      client_phone: editClientPhone.trim() || null,
      start_date: editStartDate || null,
      design_contract_value: editDesignVal > 0 ? editDesignVal : null,
      construction_contract_value: isFullPackage && editConstVal > 0 ? editConstVal : null,
    });
    showToast('Đã cập nhật thông tin công trình.');
    setEditProjectOpen(false);
  };

  const openPaymentModal = (scope: PaymentScope, existing?: ProjectPayment) => {
    setPayScope(scope);
    setEditingPayment(existing ?? null);
    if (existing) {
      setPayName(existing.installment_name ?? '');
      setPayPercent(existing.percentage !== null ? String(existing.percentage) : '');
      setPayAmount(existing.amount);
      setPayDate(existing.payment_date);
      setPayNote(existing.note ?? '');
    } else {
      const count =
        scope === 'DESIGN'
          ? designPayments.length
          : scope === 'CONSTRUCTION'
            ? constructionPayments.length
            : extraPayments.length;
      setPayName(
        scope === 'EXTRA' ? `Thu phát sinh đợt ${count + 1}` : `Đợt ${count + 1}`
      );
      setPayPercent('');
      setPayAmount(0);
      setPayDate(getTodayISO());
      setPayNote('');
    }
    setPaymentModalOpen(true);
  };

  const handlePayPercentChange = (raw: string) => {
    setPayPercent(raw);
    const pct = parseFloat(raw);
    const baseContract =
      payScope === 'CONSTRUCTION'
        ? project.construction_contract_value ?? 0
        : project.design_contract_value ?? 0;
    if (!Number.isNaN(pct) && baseContract > 0) {
      setPayAmount(Math.round((baseContract * pct) / 100));
    }
  };

  const handlePayAmountChange = (val: number) => {
    setPayAmount(val);
    const baseContract =
      payScope === 'CONSTRUCTION'
        ? project.construction_contract_value ?? 0
        : project.design_contract_value ?? 0;
    if (baseContract > 0 && val > 0) {
      const pct = Math.round((val / baseContract) * 1000) / 10;
      setPayPercent(String(pct));
    }
  };

  const savePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (payAmount <= 0) {
      showToast('Số tiền tạm ứng cần lớn hơn 0.', 'error');
      return;
    }
    const parsedPct = payPercent.trim() !== '' ? parseFloat(payPercent) : null;
    const payload = {
      project_id: project.id,
      scope: payScope,
      installment_name: payName.trim() || null,
      percentage: parsedPct !== null && !Number.isNaN(parsedPct) ? parsedPct : null,
      amount: payAmount,
      payment_date: payDate || getTodayISO(),
      note: payNote.trim() || null,
    };
    if (editingPayment) {
      updatePayment(editingPayment.id, payload);
    } else {
      addPayment(payload);
    }
    setPaymentModalOpen(false);
  };

  const openCtvModal = (existing?: ProjectDesignCtv) => {
    setEditingCtv(existing ?? null);
    setQuickNewCtvOpen(false);
    setQuickCtvName('');
    setQuickCtvPhone('');
    if (existing) {
      setCtvCollabId(existing.collaborator_id);
      setCtvAmount(existing.amount);
      setCtvDate(existing.payment_date ?? getTodayISO());
      setCtvNote(existing.note ?? '');
    } else {
      setCtvCollabId(db.collaborators[0]?.id ?? 0);
      setCtvAmount(0);
      setCtvDate(getTodayISO());
      setCtvNote('');
    }
    setCtvModalOpen(true);
  };

  const handleCreateQuickCtv = () => {
    if (!quickCtvName.trim()) {
      showToast('Vui lòng nhập tên CTV.', 'error');
      return;
    }
    const created = addCollaborator({ full_name: quickCtvName, phone: quickCtvPhone || null });
    setCtvCollabId(created.id);
    setQuickNewCtvOpen(false);
    setQuickCtvName('');
    setQuickCtvPhone('');
  };

  const saveCtv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ctvCollabId) {
      showToast('Vui lòng chọn hoặc tạo mới một CTV.', 'error');
      return;
    }
    const payload = {
      project_id: project.id,
      collaborator_id: ctvCollabId,
      amount: ctvAmount,
      payment_date: ctvDate || null,
      note: ctvNote.trim() || null,
    };
    if (editingCtv) {
      updateProjectDesignCtv(editingCtv.id, payload);
    } else {
      addProjectDesignCtv(payload);
    }
    setCtvModalOpen(false);
  };

  const quantityText = laborQuantity.trim().replace(',', '.');
  const quantity = /^(?:\d{1,10}(?:\.\d{0,2})?|\.\d{1,2})$/.test(quantityText)
    ? Number(quantityText)
    : 0;
  const laborRate = laborRateUnit
    ? { rate_unit: laborRateUnit, quantity, unit_price: laborUnitPrice }
    : null;
  const laborAmount = laborRate ? calculateLaborAmount(laborRate) : editingLabor?.amount;
  const laborByDay = laborRateUnit === 'WORK_DAY';

  const openLaborModal = (existing?: ProjectLabor) => {
    setEditingLabor(existing ?? null);
    setLaborTaskName(existing?.task_name ?? '');
    setLaborRateUnit(existing ? existing.rate_unit ?? '' : 'AREA_M2');
    setLaborQuantity(existing?.quantity?.toLocaleString('vi-VN', { useGrouping: false }) ?? '');
    setLaborUnitPrice(existing?.unit_price ?? 0);
    setLaborDate(existing ? existing.expense_date ?? '' : getTodayISO());
    setLaborNote(existing?.note ?? '');
    setLaborModalOpen(true);
  };

  const saveLabor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!laborTaskName.trim()) {
      showToast('Vui lòng nhập tên đầu việc.', 'error');
      return;
    }
    if (laborRate && quantity <= 0) {
      showToast('Nhập số lượng lớn hơn 0, tối đa 10 chữ số nguyên và 2 chữ số thập phân.', 'error');
      return;
    }
    const details = {
      project_id: project.id,
      task_name: laborTaskName.trim(),
      expense_date: laborDate || null,
      note: laborNote.trim() || null,
    };
    const saved = editingLabor
      ? updateProjectLabor(editingLabor.id, details, laborRate)
      : laborRate && addProjectLabor(details, laborRate);
    if (!saved) {
      showToast('Kiểm tra đơn giá. Thành tiền phải từ 1 ₫ đến 999.999.999.999.999 ₫.', 'error');
      return;
    }
    setLaborModalOpen(false);
  };

  const openExtraModal = (existing?: ProjectExtra) => {
    setEditingExtra(existing ?? null);
    if (existing) {
      setExtraScope(existing.scope);
      setExtraType(existing.entry_type);
      setExtraTitle(existing.title);
      setExtraAmount(existing.amount);
      setExtraDate(existing.occurred_date ?? getTodayISO());
      setExtraNote(existing.note ?? '');
    } else {
      setExtraScope(isFullPackage ? 'CONSTRUCTION' : 'DESIGN');
      setExtraType('REVENUE_INCREASE');
      setExtraTitle('');
      setExtraAmount(0);
      setExtraDate(getTodayISO());
      setExtraNote('');
    }
    setExtraModalOpen(true);
  };

  const saveExtra = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extraTitle.trim() || extraAmount <= 0) {
      showToast('Vui lòng nhập nội dung và số tiền phát sinh.', 'error');
      return;
    }
    const payload = {
      project_id: project.id,
      scope: isFullPackage ? extraScope : 'DESIGN',
      entry_type: extraType,
      title: extraTitle.trim(),
      amount: extraAmount,
      occurred_date: extraDate || null,
      note: extraNote.trim() || null,
    };
    if (editingExtra) {
      updateProjectExtra(editingExtra.id, payload);
    } else {
      addProjectExtra(payload);
    }
    setExtraModalOpen(false);
  };

  const toggleMaterialExpand = (id: number) => {
    setExpandedMaterialIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const currentTab: DetailTab =
    !isFullPackage && activeTab === 'CONSTRUCTION' ? 'DESIGN' : activeTab;

  return (
    <div className="space-y-4">
      {/* Breadcrumb & Back */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/cong-trinh')}
          className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-4 shrink-0" />
          <span className="shrink-0">Công trình</span>
          <span className="text-slate-300">/</span>
          <span className="text-slate-800 font-semibold truncate max-w-[260px] sm:max-w-md">
            {project.name}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openEditProject}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Sửa thông tin</span>
          </button>
          <button
            type="button"
            onClick={() => setDeleteProjectOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-white text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Xóa</span>
          </button>
        </div>
      </div>

      {/* Project Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="min-w-0 space-y-2 [overflow-wrap:anywhere]">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{project.name}</h1>
              <ProjectTypeBadge type={project.project_type} />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
              <span>
                Khách hàng:{' '}
                <strong className="font-medium text-slate-800">
                  {project.client_name || 'Chưa cập nhật'}
                </strong>
              </span>
              {project.client_phone && (
                <span className="inline-flex items-center gap-1 text-slate-700 tabular-nums">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  {project.client_phone}
                </span>
              )}
              <span>
                Khởi công:{' '}
                <strong className="font-medium text-slate-800 tabular-nums">
                  {formatDateVN(project.start_date)}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex max-w-full flex-wrap items-center gap-2.5 self-start md:self-center">
            <ProjectStatusBadge status={project.status} />
            <select
              value={project.status}
              onChange={(e) => {
                updateProject(project.id, { status: e.target.value as ProjectStatus });
                showToast('Đã cập nhật trạng thái công trình.');
              }}
              aria-label="Đổi trạng thái công trình"
              className="max-w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
            >
              <option value="IN_PROGRESS">Đang thực hiện</option>
              <option value="HANDED_OVER_DEBT">Đã bàn giao – còn công nợ</option>
              <option value="COMPLETED">Hoàn thành</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2-Column Main Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_clamp(20rem,25vw,26rem)] gap-4 items-start">
        {/* Left Column: Detailed Operations */}
        <div className="min-w-0 space-y-4">
          {/* Tabs */}
          <div className="border-b border-slate-200 flex items-center gap-6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('DESIGN')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                currentTab === 'DESIGN'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Phần Thiết kế
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {designPayments.length + designCtvs.length}
              </span>
            </button>

            {isFullPackage && (
              <button
                type="button"
                onClick={() => setActiveTab('CONSTRUCTION')}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  currentTab === 'CONSTRUCTION'
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                Phần Thi công
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {constructionPayments.length + materials.length + labors.length}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setActiveTab('EXTRAS')}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                currentTab === 'EXTRAS'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Mục Phát sinh
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {extras.length}
              </span>
            </button>
          </div>

          {/* TAB 1: DESIGN */}
          {currentTab === 'DESIGN' && (
            <div className="space-y-5">
              {/* Contract Value Bar */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Giá trị hợp đồng thiết kế
                  </div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {project.design_contract_value
                      ? formatVND(project.design_contract_value)
                      : 'Chưa chốt giá trị'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openEditProject}
                  className="self-start sm:self-center px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cập nhật giá trị thiết kế
                </button>
              </div>

              {/* Design Payments */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Các đợt tạm ứng thiết kế
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Đã thu:{' '}
                      <strong className="text-slate-800 tabular-nums">
                        {formatVND(summary.design.paid)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPaymentModal('DESIGN')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm đợt</span>
                  </button>
                </div>

                {designPayments.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa có đợt tạm ứng thiết kế nào. Bấm “+ Thêm đợt” để ghi nhận.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {designPayments.map((p) => (
                      <div
                        key={p.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900">
                            {p.installment_name || 'Đợt thanh toán'}
                            {p.percentage !== null && (
                              <span className="ml-2 text-xs font-medium text-slate-500">
                                ({p.percentage}%)
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="tabular-nums">Ngày thu: {formatDateVN(p.payment_date)}</span>
                            {p.note && <span>• {p.note}</span>}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="font-bold text-sm text-slate-900 tabular-nums">
                            {formatVND(p.amount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openPaymentModal('DESIGN', p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              title="Sửa"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePayment(p.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              title="Xóa"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Design CTVs */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Cộng tác viên (CTV) thiết kế
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tổng chi phí CTV:{' '}
                      <strong className="text-slate-800 tabular-nums">
                        {formatVND(summary.design.ctvCost)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCtvModal()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Thêm CTV</span>
                  </button>
                </div>

                {designCtvs.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa có CTV nào tham gia phần thiết kế công trình này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {designCtvs.map((item) => {
                      const collab = db.collaborators.find((c) => c.id === item.collaborator_id);
                      return (
                        <div
                          key={item.id}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                        >
                          <div>
                            <div className="font-semibold text-sm text-slate-900">
                              {collab?.full_name ?? 'CTV không xác định'}
                              {collab?.phone && (
                                <span className="ml-2 text-xs font-normal text-slate-500 tabular-nums">
                                  ({collab.phone})
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                              {item.payment_date && (
                                <span className="tabular-nums">
                                  Ngày chi: {formatDateVN(item.payment_date)}
                                </span>
                              )}
                              {item.note && <span>• {item.note}</span>}
                            </div>
                          </div>
                          <div className="flex items-center justify-between sm:justify-end gap-3">
                            <span className="font-bold text-sm text-slate-900 tabular-nums">
                              {formatVND(item.amount)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openCtvModal(item)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                                title="Sửa"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteProjectDesignCtv(item.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                title="Xóa"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CONSTRUCTION (FULL_PACKAGE) */}
          {currentTab === 'CONSTRUCTION' && isFullPackage && (
            <div className="space-y-5">
              {/* Base Construction Contract */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Giá trị hợp đồng thi công gốc
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      Giữ nguyên khi có phát sinh
                    </span>
                  </div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    {project.construction_contract_value
                      ? formatVND(project.construction_contract_value)
                      : 'Chưa chốt hợp đồng gốc'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={openEditProject}
                  className="self-start sm:self-center px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cập nhật hợp đồng gốc
                </button>
              </div>

              {/* Construction Payments */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Các đợt tạm ứng thi công
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hỗ trợ nhập theo % hợp đồng hoặc số tiền trực tiếp
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openPaymentModal('CONSTRUCTION')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm đợt</span>
                  </button>
                </div>

                {constructionPayments.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa có đợt tạm ứng thi công nào.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {constructionPayments.map((p) => (
                      <div
                        key={p.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900 flex items-center gap-2">
                            <span>{p.installment_name || 'Đợt tạm ứng'}</span>
                            {p.percentage !== null && (
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 tabular-nums">
                                {p.percentage}%
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                            <span className="tabular-nums">Ngày thu: {formatDateVN(p.payment_date)}</span>
                            {p.note && <span>• {p.note}</span>}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="font-bold text-sm text-slate-900 tabular-nums">
                            {formatVND(p.amount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openPaymentModal('CONSTRUCTION', p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePayment(p.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Materials by Category */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Vật liệu theo hạng mục
                      </h3>
                      <p className="text-xs text-slate-500">
                        Tổng tiền vật liệu:{' '}
                        <strong className="text-slate-800 tabular-nums">
                          {formatVND(summary.construction?.materialCost ?? 0)}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMaterial(null);
                      setMaterialModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm hạng mục</span>
                  </button>
                </div>

                {materials.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa có hạng mục vật liệu nào. Bấm “+ Thêm hạng mục” để nhập bảng vật tư.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {materials.map((mat) => {
                      const expanded = expandedMaterialIds.includes(mat.id);
                      return (
                        <div key={mat.id} className="p-4 sm:px-5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleMaterialExpand(mat.id)}
                              className="flex items-center gap-2.5 text-left cursor-pointer group"
                            >
                              {expanded ? (
                                <ChevronUp className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
                              )}
                              <div>
                                <div className="font-semibold text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                                  {mat.category_name}
                                  <span className="ml-2 text-xs font-normal text-slate-400">
                                    ({mat.items.length} vật tư)
                                  </span>
                                </div>
                                <div className="text-xs text-slate-500">
                                  {mat.expense_date && (
                                    <span className="tabular-nums">
                                      Ngày nhập: {formatDateVN(mat.expense_date)}
                                    </span>
                                  )}
                                  {mat.note && <span className="ml-2">• {mat.note}</span>}
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center justify-between sm:justify-end gap-3 pl-6 sm:pl-0">
                              <span className="font-bold text-sm text-slate-900 tabular-nums">
                                {formatVND(mat.total_amount)}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMaterial(mat);
                                    setMaterialModalOpen(true);
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  Sửa chi tiết
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProjectMaterial(mat.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>

                          {expanded && (
                            <div className="mt-3 ml-6 border border-slate-200/80 rounded-xl overflow-x-auto bg-slate-50/40">
                              <table className="w-full text-left border-collapse text-xs min-w-[500px]">
                                <thead>
                                  <tr className="border-b border-slate-200/80 text-slate-500 bg-slate-100/60">
                                    <th className="py-2 px-3 font-semibold">Tên vật liệu</th>
                                    <th className="py-2 px-2 font-semibold">ĐVT</th>
                                    <th className="py-2 px-2 font-semibold text-right">SL</th>
                                    <th className="py-2 px-3 font-semibold text-right">Đơn giá</th>
                                    <th className="py-2 px-3 font-semibold text-right">Thành tiền</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200/60">
                                  {mat.items.map((it, idx) => (
                                    <tr key={idx}>
                                      <td className="py-2 px-3 font-medium text-slate-800">
                                        {it.name}
                                      </td>
                                      <td className="py-2 px-2 text-slate-600">{it.unit}</td>
                                      <td className="py-2 px-2 text-right tabular-nums text-slate-700">
                                        {it.quantity}
                                      </td>
                                      <td className="py-2 px-3 text-right tabular-nums text-slate-600">
                                        {formatVND(it.unit_price)}
                                      </td>
                                      <td className="py-2 px-3 text-right font-semibold tabular-nums text-slate-900">
                                        {formatVND(it.total_price)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Outsourced Labor */}
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-slate-100 text-slate-700">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">Nhân công thuê ngoài</h3>
                      <p className="text-xs text-slate-500">
                        Tổng tiền nhân công:{' '}
                        <strong className="text-slate-800 tabular-nums">
                          {formatVND(summary.construction?.laborCost ?? 0)}
                        </strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openLaborModal()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm đầu việc</span>
                  </button>
                </div>

                {labors.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa ghi nhận chi phí nhân công thuê ngoài nào.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {labors.map((lb) => (
                      <div
                        key={lb.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                      >
                        <div>
                          <div className="font-semibold text-sm text-slate-900">{lb.task_name}</div>
                          <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-2">
                            {lb.rate_unit ? (
                              <span className="tabular-nums">
                                {lb.quantity.toLocaleString('vi-VN')} {LABOR_UNIT_LABELS[lb.rate_unit]}
                                {' × '}{formatVND(lb.unit_price)}/{LABOR_UNIT_LABELS[lb.rate_unit]}
                              </span>
                            ) : (
                              <span>Khoản chi cũ</span>
                            )}
                            {lb.expense_date && (
                              <span className="tabular-nums">
                                Ngày chi: {formatDateVN(lb.expense_date)}
                              </span>
                            )}
                            {lb.note && <span>• {lb.note}</span>}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3">
                          <span className="font-bold text-sm text-slate-900 tabular-nums">
                            {formatVND(lb.amount)}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openLaborModal(lb)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              aria-label={`Sửa chi phí ${lb.task_name}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProjectLabor(lb.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              aria-label={`Xóa chi phí ${lb.task_name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: EXTRAS */}
          {currentTab === 'EXTRAS' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-blue-50/70 border border-blue-200/70 p-4 flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-700">
                  <p className="font-semibold text-slate-900">
                    Tách bạch hoàn toàn khỏi hợp đồng gốc
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Mục Phát sinh ghi nhận riêng các khoản thu tăng, giảm trừ hợp đồng và chi phí phát sinh tại công trình (vận chuyển, bốc xếp, hoa hồng...). Giá trị hợp đồng gốc luôn được giữ nguyên.
                  </p>
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Danh sách Phát sinh thu / chi</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Phân loại theo mục Thiết kế hoặc Thi công
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openExtraModal()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm phát sinh</span>
                  </button>
                </div>

                {extras.length === 0 ? (
                  <div className="p-6 text-center text-sm text-slate-400">
                    Chưa có khoản phát sinh nào trên công trình này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {extras.map((ex) => {
                      const badge =
                        ex.entry_type === 'REVENUE_INCREASE'
                          ? { label: 'Thu tăng (+)', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                          : ex.entry_type === 'REVENUE_DECREASE'
                            ? { label: 'Giảm trừ (−)', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                            : { label: 'Chi phí gốc', cls: 'bg-slate-100 text-slate-700 border-slate-200' };

                      return (
                        <div
                          key={ex.id}
                          className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                                {badge.label}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                {ex.scope === 'DESIGN' ? 'Thiết kế' : 'Thi công'}
                              </span>
                              <span className="font-semibold text-sm text-slate-900">{ex.title}</span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-2">
                              {ex.occurred_date && (
                                <span className="tabular-nums">Ngày: {formatDateVN(ex.occurred_date)}</span>
                              )}
                              {ex.note && <span>• {ex.note}</span>}
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-3">
                            <span
                              className={`font-bold text-sm tabular-nums ${
                                ex.entry_type === 'REVENUE_INCREASE'
                                  ? 'text-emerald-700'
                                  : ex.entry_type === 'REVENUE_DECREASE'
                                    ? 'text-amber-700'
                                    : 'text-slate-900'
                              }`}
                            >
                              {ex.entry_type === 'REVENUE_DECREASE' ? '−' : ''}
                              {formatVND(ex.amount)}
                            </span>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openExtraModal(ex)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteProjectExtra(ex.id)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Extra Revenue Payments */}
              {isFullPackage && (
                <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-slate-900">
                        Các đợt thu tiền riêng cho phần Phát sinh
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ghi nhận tách biệt nếu khách thanh toán riêng cho hạng mục phát sinh
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPaymentModal('EXTRA')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Ghi nhận thu PS</span>
                    </button>
                  </div>

                  {extraPayments.length === 0 ? (
                    <div className="p-5 text-center text-xs text-slate-400">
                      Chưa có đợt thu riêng cho phần phát sinh.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {extraPayments.map((p) => (
                        <div
                          key={p.id}
                          className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70"
                        >
                          <div>
                            <div className="font-semibold text-sm text-slate-900">
                              {p.installment_name || 'Thu phát sinh'}
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              Ngày thu: {formatDateVN(p.payment_date)}
                              {p.note ? ` • ${p.note}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-emerald-700 tabular-nums">
                              {formatVND(p.amount)}
                            </span>
                            <button
                              type="button"
                              onClick={() => openPaymentModal('EXTRA', p)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deletePayment(p.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Real-time Financial Control Sidebar */}
        <div className="min-w-0">
          <ProjectFinancialSidebar project={project} summary={summary} />
        </div>
      </div>

      {/* MODALS */}
      {/* 1. Edit Project Modal */}
      <Modal
        open={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        title="Cập nhật thông tin công trình"
        maxWidth="2xl"
      >
        <form onSubmit={saveEditProject} className="modal-form space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Tên công trình <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tên bên giao việc
              </label>
              <input
                type="text"
                value={editClientName}
                onChange={(e) => setEditClientName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Số điện thoại</label>
              <input
                type="text"
                value={editClientPhone}
                onChange={(e) => setEditClientPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ngày bắt đầu làm
            </label>
            <input
              type="date"
              value={editStartDate}
              onChange={(e) => setEditStartDate(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Giá trị Thiết kế
            </label>
            <CurrencyInput value={editDesignVal} onChange={setEditDesignVal} />
          </div>
          {isFullPackage && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Giá trị hợp đồng Thi công gốc
              </label>
              <CurrencyInput value={editConstVal} onChange={setEditConstVal} />
            </div>
          )}
          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditProjectOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu thay đổi
            </button>
          </div>
        </form>
      </Modal>

      {/* 2. Delete Project Confirmation */}
      <Modal
        open={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        title="Xác nhận xóa công trình"
        maxWidth="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Bạn có chắc chắn muốn xóa hồ sơ <strong>{project.name}</strong>? Toàn bộ các đợt tạm ứng, vật liệu, nhân công và phát sinh thuộc công trình này sẽ bị xóa.
          </p>
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setDeleteProjectOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={() => {
                deleteProject(project.id);
                navigate('/cong-trinh');
              }}
              className="px-4 py-2 rounded-xl bg-rose-600 text-sm font-semibold text-white hover:bg-rose-700 cursor-pointer"
            >
              Xóa công trình
            </button>
          </div>
        </div>
      </Modal>

      {/* 3. Payment Modal */}
      <Modal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        title={
          editingPayment
            ? 'Cập nhật đợt thanh toán'
            : payScope === 'DESIGN'
              ? 'Thêm đợt tạm ứng Thiết kế'
              : payScope === 'CONSTRUCTION'
                ? 'Thêm đợt tạm ứng Thi công'
                : 'Ghi nhận thu Phát sinh'
        }
        maxWidth="xl"
      >
        <form onSubmit={savePayment} className="modal-form space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Tên đợt</label>
            <input
              type="text"
              value={payName}
              onChange={(e) => setPayName(e.target.value)}
              placeholder="Ví dụ: Đợt 1 — Ký hợp đồng"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {payScope !== 'EXTRA' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Tỷ lệ % (tùy chọn)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min={0}
                    max={100}
                    value={payPercent}
                    onChange={(e) => handlePayPercentChange(e.target.value)}
                    placeholder="vd: 30"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 pr-8 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                    %
                  </span>
                </div>
              </div>
            )}
            <div className={payScope === 'EXTRA' ? 'sm:col-span-2' : ''}>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số tiền thực thu <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={payAmount} onChange={handlePayAmountChange} required />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Ngày tạm ứng <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={payDate}
                onChange={(e) => setPayDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="CK / Tiền mặt..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPaymentModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu đợt thanh toán
            </button>
          </div>
        </form>
      </Modal>

      {/* 4. Design CTV Modal (with inline quick-create CTV) */}
      <Modal
        open={ctvModalOpen}
        onClose={() => setCtvModalOpen(false)}
        title={editingCtv ? 'Cập nhật chi phí CTV' : 'Thêm CTV tham gia thiết kế'}
        maxWidth="2xl"
      >
        <form onSubmit={saveCtv} className="modal-form space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-slate-700">
                Chọn CTV <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setQuickNewCtvOpen((v) => !v)}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                {quickNewCtvOpen ? 'Đóng tạo nhanh' : '+ Tạo CTV mới tại chỗ'}
              </button>
            </div>

            {quickNewCtvOpen ? (
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="text-xs font-semibold text-slate-700">Thêm CTV mới vào danh bạ</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={quickCtvName}
                    onChange={(e) => setQuickCtvName(e.target.value)}
                    placeholder="Tên CTV (vd: KTS. Hoàng Minh)"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={quickCtvPhone}
                    onChange={(e) => setQuickCtvPhone(e.target.value)}
                    placeholder="Số điện thoại"
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleCreateQuickCtv}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Lưu & chọn CTV này
                </button>
              </div>
            ) : (
              <select
                value={ctvCollabId}
                onChange={(e) => setCtvCollabId(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value={0}>-- Chọn cộng tác viên --</option>
                {db.collaborators.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số tiền chi trả CTV <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={ctvAmount} onChange={setCtvAmount} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ngày chi trả</label>
              <input
                type="date"
                value={ctvDate}
                onChange={(e) => setCtvDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ghi chú phần việc
            </label>
            <input
              type="text"
              value={ctvNote}
              onChange={(e) => setCtvNote(e.target.value)}
              placeholder="Ví dụ: Dựng 3D mặt tiền, triển khai kết cấu..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setCtvModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu chi phí CTV
            </button>
          </div>
        </form>
      </Modal>

      {/* 5. Material Category Modal */}
      <MaterialCategoryModal
        open={materialModalOpen}
        onClose={() => setMaterialModalOpen(false)}
        projectId={project.id}
        editingMaterial={editingMaterial}
        onSave={(data, existingId) => {
          if (existingId) {
            updateProjectMaterial(existingId, data);
          } else {
            addProjectMaterial(data);
          }
        }}
      />

      {/* 6. Labor Modal */}
      <Modal
        open={laborModalOpen}
        onClose={() => setLaborModalOpen(false)}
        title={editingLabor ? 'Cập nhật nhân công thuê ngoài' : 'Thêm đầu việc nhân công thuê ngoài'}
        maxWidth="2xl"
      >
        <form onSubmit={saveLabor} className="modal-form space-y-4 sm:space-y-5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Gợi ý đầu việc nhanh
            </label>
            <div className="flex flex-wrap gap-2">
              {LABOR_TASK_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLaborTaskName(preset)}
                  className={`px-3 py-1.5 rounded-full text-sm font-medium border cursor-pointer ${
                    laborTaskName === preset
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="labor-task-name" className="block text-sm font-medium text-slate-700 mb-1">
                Tên đầu việc nhân công <span className="text-rose-500">*</span>
              </label>
              <input
                id="labor-task-name"
                type="text"
                required
                value={laborTaskName}
                onChange={(e) => setLaborTaskName(e.target.value)}
                placeholder="Chọn gợi ý hoặc tự nhập"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="labor-rate-unit" className="block text-sm font-medium text-slate-700 mb-1">
                Cách tính chi phí
              </label>
              <select
                id="labor-rate-unit"
                value={laborRateUnit}
                onChange={(e) => setLaborRateUnit(e.target.value as LaborRateUnit | '')}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                {editingLabor?.rate_unit === null && <option value="">Giữ số tiền đã ghi</option>}
                <option value="WORK_DAY">Theo ngày công</option>
                <option value="AREA_M2">Theo diện tích thi công (m²)</option>
              </select>
            </div>
          </div>

          {laborRateUnit && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="labor-quantity" className="block text-sm font-medium text-slate-700 mb-1">
                  {laborByDay ? 'Số ngày công' : 'Diện tích thi công (m²)'} <span className="text-rose-500">*</span>
                </label>
                <input
                  id="labor-quantity"
                  type="text"
                  inputMode="decimal"
                  required
                  value={laborQuantity}
                  onChange={(e) => setLaborQuantity(e.target.value)}
                  placeholder={laborByDay ? 'Ví dụ 2,5' : 'Ví dụ 35,5'}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm tabular-nums focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="labor-unit-price" className="block text-sm font-medium text-slate-700 mb-1">
                  {laborByDay ? 'Đơn giá mỗi công' : 'Đơn giá mỗi m²'} <span className="text-rose-500">*</span>
                </label>
                <CurrencyInput id="labor-unit-price" value={laborUnitPrice} onChange={setLaborUnitPrice} required />
              </div>
            </div>
          )}

          <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <span className="text-sm font-medium text-slate-600">Thành tiền</span>
            <output className="text-right text-base font-bold text-slate-900 tabular-nums sm:text-lg">
              {laborAmount == null ? '—' : formatVND(laborAmount)}
            </output>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <div>
              <label htmlFor="labor-expense-date" className="block text-sm font-medium text-slate-700 mb-1">Ngày chi</label>
              <input
                id="labor-expense-date"
                type="date"
                value={laborDate}
                onChange={(e) => setLaborDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="labor-note" className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
              <input
                id="labor-note"
                type="text"
                value={laborNote}
                onChange={(e) => setLaborNote(e.target.value)}
                placeholder="Ghi chú đội thợ, giai đoạn..."
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setLaborModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu chi phí nhân công
            </button>
          </div>
        </form>
      </Modal>

      {/* 7. Extra Modal */}
      <Modal
        open={extraModalOpen}
        onClose={() => setExtraModalOpen(false)}
        title={editingExtra ? 'Cập nhật khoản phát sinh' : 'Thêm khoản phát sinh'}
        subtitle="Không làm thay đổi giá trị hợp đồng gốc."
        maxWidth="xl"
      >
        <form onSubmit={saveExtra} className="modal-form space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {isFullPackage && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mục áp dụng</label>
                <select
                  value={extraScope}
                  onChange={(e) => setExtraScope(e.target.value as ExtraScope)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
                >
                  <option value="CONSTRUCTION">Thi công</option>
                  <option value="DESIGN">Thiết kế</option>
                </select>
              </div>
            )}
            <div className={isFullPackage ? '' : 'sm:col-span-2'}>
              <label className="block text-sm font-medium text-slate-700 mb-1">Loại phát sinh</label>
              <select
                value={extraType}
                onChange={(e) => setExtraType(e.target.value as ExtraEntryType)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              >
                <option value="REVENUE_INCREASE">Phát sinh thu tăng (+)</option>
                <option value="REVENUE_DECREASE">Giảm trừ hợp đồng (−)</option>
                <option value="COST">Chi phí gốc phát sinh (vận chuyển, bốc xếp...)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Nội dung phát sinh <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={extraTitle}
              onChange={(e) => setExtraTitle(e.target.value)}
              placeholder="Ví dụ: Vận chuyển vật tư vào hẻm nhỏ, Làm thêm vách kính..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Số tiền <span className="text-rose-500">*</span>
              </label>
              <CurrencyInput value={extraAmount} onChange={setExtraAmount} required />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Ngày phát sinh</label>
              <input
                type="date"
                value={extraDate}
                onChange={(e) => setExtraDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Ghi chú</label>
            <input
              type="text"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="Chi tiết bổ sung (nếu có)"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setExtraModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-700 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              Lưu phát sinh
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
