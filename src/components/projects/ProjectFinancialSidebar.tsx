import React from 'react';
import type { Project } from '../../types/database';
import type { ProjectFinancialSummary } from '../../utils/calculations';
import { formatVND } from '../../utils/format';

interface ProjectFinancialSidebarProps {
  project: Project;
  summary: ProjectFinancialSummary;
}

const FinanceRow: React.FC<{
  label: string;
  value: number;
  tone?: 'default' | 'muted' | 'positive' | 'warning' | 'danger';
  bold?: boolean;
}> = ({ label, value, tone = 'default', bold }) => {
  const color = {
    default: 'text-slate-900',
    muted: 'text-slate-600',
    positive: 'text-emerald-600',
    warning: 'text-amber-600',
    danger: 'text-rose-600',
  }[tone];

  return (
    <div className="flex items-center justify-between gap-2 text-sm py-1">
      <span className="text-slate-500">{label}</span>
      <span className={`tabular-nums ${bold ? 'font-bold' : 'font-semibold'} ${color}`}>
        {formatVND(value)}
      </span>
    </div>
  );
};

export const ProjectFinancialSidebar: React.FC<ProjectFinancialSidebarProps> = ({
  project,
  summary,
}) => {
  const isFullPackage = project.project_type === 'FULL_PACKAGE';

  return (
    <div className="space-y-4 xl:sticky xl:top-6">
      {/* Khối tổng hợp (Tổng gói hoặc Tổng Thiết kế) */}
      <div className="rounded-2xl bg-slate-900 text-white p-5 shadow-lg shadow-slate-900/10">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {isFullPackage ? 'Tổng toàn gói công trình' : 'Tổng tài chính thiết kế'}
          </span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-white/10 text-slate-200 tabular-nums">
            Thu {summary.collectionPercent}%
          </span>
        </div>

        <div className="mb-4">
          <div className="text-xs text-slate-400">Lợi nhuận tạm tính (Đã thu − Tiền gốc)</div>
          <div
            className={`text-2xl font-bold tabular-nums mt-0.5 ${
              summary.totalProfit >= 0 ? 'text-white' : 'text-rose-300'
            }`}
          >
            {formatVND(summary.totalProfit)}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden mb-4">
          <div
            className="h-full bg-blue-500 rounded-full transition-all duration-300"
            style={{ width: `${summary.collectionPercent}%` }}
          />
        </div>

        <div className="space-y-1.5 text-sm border-t border-white/10 pt-3">
          <div className="flex justify-between">
            <span className="text-slate-400">Tổng giá trị (gồm PS)</span>
            <span className="font-semibold tabular-nums">
              {formatVND(summary.totalContractValue)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Tổng đã thu</span>
            <span className="font-semibold text-sky-300 tabular-nums">
              {formatVND(summary.totalPaid)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Tổng tiền gốc bỏ ra</span>
            <span className="font-semibold text-slate-200 tabular-nums">
              {formatVND(summary.totalBaseCost)}
            </span>
          </div>
          <div className="flex justify-between pt-1.5 border-t border-white/10">
            <span className="text-slate-300 font-medium">Công nợ còn lại</span>
            <span
              className={`font-bold tabular-nums ${
                summary.totalDebt > 0 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {formatVND(summary.totalDebt)}
            </span>
          </div>
        </div>
      </div>

      {/* Khối riêng mục Thiết kế */}
      <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100">
          <h4 className="text-sm font-bold text-slate-900">Riêng mục Thiết kế</h4>
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
            Thiết kế
          </span>
        </div>
        <div className="space-y-0.5">
          <FinanceRow label="Giá trị thiết kế" value={summary.design.totalValue} />
          <FinanceRow label="Đã thu thiết kế" value={summary.design.paid} tone="positive" />
          <FinanceRow
            label="Còn phải thu"
            value={summary.design.debt}
            tone={summary.design.debt > 0 ? 'warning' : 'muted'}
          />
          <div className="my-2 border-t border-slate-100" />
          <FinanceRow label="Chi phí CTV" value={summary.design.ctvCost} tone="muted" />
          {summary.design.extraCost > 0 && (
            <FinanceRow label="Phát sinh chi (TK)" value={summary.design.extraCost} tone="muted" />
          )}
          <FinanceRow
            label="Lợi nhuận Thiết kế"
            value={summary.design.profit}
            tone={summary.design.profit >= 0 ? 'positive' : 'danger'}
            bold
          />
        </div>
      </div>

      {/* Khối riêng mục Thi công (nếu là Trọn gói) */}
      {isFullPackage && summary.construction && (
        <div className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-slate-100">
            <h4 className="text-sm font-bold text-slate-900">Riêng mục Thi công</h4>
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
              Thi công
            </span>
          </div>
          <div className="space-y-0.5">
            <FinanceRow label="Hợp đồng gốc" value={summary.construction.contractValue} />
            {(summary.construction.extraRevenueIncrease > 0 ||
              summary.construction.extraRevenueDecrease > 0) && (
              <FinanceRow
                label="Phát sinh thu (+/-)"
                value={
                  summary.construction.extraRevenueIncrease -
                  summary.construction.extraRevenueDecrease
                }
                tone="muted"
              />
            )}
            <FinanceRow
              label="Đã thu thi công"
              value={summary.construction.paid}
              tone="positive"
            />
            <FinanceRow
              label="Còn phải thu"
              value={summary.construction.debt}
              tone={summary.construction.debt > 0 ? 'warning' : 'muted'}
            />
            <div className="my-2 border-t border-slate-100" />
            <FinanceRow label="Vật liệu" value={summary.construction.materialCost} tone="muted" />
            <FinanceRow
              label="Nhân công thuê ngoài"
              value={summary.construction.laborCost}
              tone="muted"
            />
            <FinanceRow
              label="Chi phí phát sinh"
              value={summary.construction.extraCost}
              tone="muted"
            />
            <FinanceRow
              label="Tổng tiền gốc TC"
              value={summary.construction.baseCost}
              bold
            />
            <FinanceRow
              label="Lợi nhuận Thi công"
              value={summary.construction.profit}
              tone={summary.construction.profit >= 0 ? 'positive' : 'danger'}
              bold
            />
          </div>
        </div>
      )}
    </div>
  );
};
