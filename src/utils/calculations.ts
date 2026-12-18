import type {
  Attendance,
  AttendanceStatus,
  Employee,
  Project,
  ProjectDesignCtv,
  ProjectExtra,
  ProjectLabor,
  ProjectMaterial,
  ProjectPayment,
  ProjectLaborRate,
} from '../types/database';

const MAX_LABOR_AMOUNT = 999_999_999_999_999;

export function calculateLaborAmount({ quantity, unit_price }: ProjectLaborRate): number | null {
  const hundredths = Math.round(quantity * 100);
  if (
    hundredths <= 0 || hundredths > 999_999_999_999 || quantity !== hundredths / 100 ||
    !Number.isInteger(unit_price) || unit_price <= 0 || unit_price > MAX_LABOR_AMOUNT
  ) {
    return null;
  }

  // Multiply in hundredths of a đồng to round half up without floating-point errors.
  const amount = (BigInt(hundredths) * BigInt(unit_price) + 50n) / 100n;
  return amount > 0n && amount <= BigInt(MAX_LABOR_AMOUNT) ? Number(amount) : null;
}

export interface ScopeFinancials {
  contractValue: number;
  extraRevenueIncrease: number;
  extraRevenueDecrease: number;
  totalValue: number; // Giá trị mục (gồm phát sinh thu tăng/giảm)
  paid: number;
  debt: number;
  baseCost: number;
  profit: number;
  // Cost breakdown
  ctvCost: number;
  materialCost: number;
  laborCost: number;
  extraCost: number;
}

export interface ProjectFinancialSummary {
  design: ScopeFinancials;
  construction: ScopeFinancials | null;
  totalContractValue: number; // Tổng giá trị công trình (gồm phát sinh)
  originalContractValue: number; // Hợp đồng gốc thuần (không tính phát sinh)
  totalPaid: number;
  totalDebt: number;
  totalBaseCost: number;
  totalProfit: number;
  collectionPercent: number;
}

export function calculateProjectFinancials(
  project: Project,
  payments: ProjectPayment[],
  designCtvs: ProjectDesignCtv[],
  materials: ProjectMaterial[],
  labors: ProjectLabor[],
  extras: ProjectExtra[]
): ProjectFinancialSummary {
  const pPayments = payments.filter((p) => p.project_id === project.id);
  const pCtvs = designCtvs.filter((c) => c.project_id === project.id);
  const pMaterials = materials.filter((m) => m.project_id === project.id);
  const pLabors = labors.filter((l) => l.project_id === project.id);
  const pExtras = extras.filter((e) => e.project_id === project.id);

  // 1. Design scope
  const designContract = project.design_contract_value ?? 0;
  const designExtraInc = pExtras
    .filter((e) => e.scope === 'DESIGN' && e.entry_type === 'REVENUE_INCREASE')
    .reduce((sum, e) => sum + e.amount, 0);
  const designExtraDec = pExtras
    .filter((e) => e.scope === 'DESIGN' && e.entry_type === 'REVENUE_DECREASE')
    .reduce((sum, e) => sum + e.amount, 0);
  const designTotalValue = Math.max(0, designContract + designExtraInc - designExtraDec);
  const designPaid = pPayments
    .filter((p) => p.scope === 'DESIGN')
    .reduce((sum, p) => sum + p.amount, 0);
  const designDebt = designTotalValue - designPaid;
  const designCtvCost = pCtvs.reduce((sum, c) => sum + c.amount, 0);
  const designExtraCost = pExtras
    .filter((e) => e.scope === 'DESIGN' && e.entry_type === 'COST')
    .reduce((sum, e) => sum + e.amount, 0);
  const designBaseCost = designCtvCost + designExtraCost;
  const designProfit = designPaid - designBaseCost;

  const design: ScopeFinancials = {
    contractValue: designContract,
    extraRevenueIncrease: designExtraInc,
    extraRevenueDecrease: designExtraDec,
    totalValue: designTotalValue,
    paid: designPaid,
    debt: designDebt,
    baseCost: designBaseCost,
    profit: designProfit,
    ctvCost: designCtvCost,
    materialCost: 0,
    laborCost: 0,
    extraCost: designExtraCost,
  };

  // 2. Construction scope (FULL_PACKAGE only)
  let construction: ScopeFinancials | null = null;
  if (project.project_type === 'FULL_PACKAGE') {
    const constContract = project.construction_contract_value ?? 0;
    const constExtraInc = pExtras
      .filter((e) => e.scope === 'CONSTRUCTION' && e.entry_type === 'REVENUE_INCREASE')
      .reduce((sum, e) => sum + e.amount, 0);
    const constExtraDec = pExtras
      .filter((e) => e.scope === 'CONSTRUCTION' && e.entry_type === 'REVENUE_DECREASE')
      .reduce((sum, e) => sum + e.amount, 0);
    const constTotalValue = Math.max(0, constContract + constExtraInc - constExtraDec);
    const constPaid = pPayments
      .filter((p) => p.scope === 'CONSTRUCTION' || p.scope === 'EXTRA')
      .reduce((sum, p) => sum + p.amount, 0);
    const constDebt = constTotalValue - constPaid;
    const materialCost = pMaterials.reduce((sum, m) => sum + m.total_amount, 0);
    const laborCost = pLabors.reduce((sum, l) => sum + l.amount, 0);
    const constExtraCost = pExtras
      .filter((e) => e.scope === 'CONSTRUCTION' && e.entry_type === 'COST')
      .reduce((sum, e) => sum + e.amount, 0);
    const constBaseCost = materialCost + laborCost + constExtraCost;
    const constProfit = constPaid - constBaseCost;

    construction = {
      contractValue: constContract,
      extraRevenueIncrease: constExtraInc,
      extraRevenueDecrease: constExtraDec,
      totalValue: constTotalValue,
      paid: constPaid,
      debt: constDebt,
      baseCost: constBaseCost,
      profit: constProfit,
      ctvCost: 0,
      materialCost,
      laborCost,
      extraCost: constExtraCost,
    };
  }

  // 3. Combined totals
  const originalContractValue =
    (project.design_contract_value ?? 0) +
    (project.project_type === 'FULL_PACKAGE' ? project.construction_contract_value ?? 0 : 0);
  const totalContractValue = design.totalValue + (construction ? construction.totalValue : 0);
  const totalPaid = pPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalDebt = totalContractValue - totalPaid;
  const totalBaseCost = design.baseCost + (construction ? construction.baseCost : 0);
  const totalProfit = totalPaid - totalBaseCost;
  const collectionPercent =
    totalContractValue > 0 ? Math.min(100, Math.round((totalPaid / totalContractValue) * 100)) : 0;

  return {
    design,
    construction,
    totalContractValue,
    originalContractValue,
    totalPaid,
    totalDebt,
    totalBaseCost,
    totalProfit,
    collectionPercent,
  };
}

export function getAttendanceWorkValue(status: AttendanceStatus): number {
  switch (status) {
    case 'FULL':
      return 1;
    case 'HALF':
      return 0.5;
    case 'PAID_LEAVE':
      return 1; // Nghỉ phép vẫn hưởng công theo thiết kế CSDL
    case 'UNPAID_LEAVE':
      return 0;
  }
}

export interface ComputedEmployeePayroll {
  employee: Employee;
  totalWorkDays: number;
  totalOvertimeHours: number;
  baseSalaryAmount: number;
  overtimeAmount: number;
  totalSalary: number;
  fullCount: number;
  halfCount: number;
  paidLeaveCount: number;
  unpaidLeaveCount: number;
}

export function calculateEmployeeMonthPayroll(
  employee: Employee,
  attendances: Attendance[],
  year: number,
  month: number
): ComputedEmployeePayroll {
  const prefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthRows = attendances.filter(
    (a) => a.employee_id === employee.id && a.work_date.startsWith(prefix)
  );

  let totalWorkDays = 0;
  let totalOvertimeHours = 0;
  let fullCount = 0;
  let halfCount = 0;
  let paidLeaveCount = 0;
  let unpaidLeaveCount = 0;

  for (const row of monthRows) {
    totalWorkDays += getAttendanceWorkValue(row.status);
    totalOvertimeHours += row.overtime_hours || 0;
    if (row.status === 'FULL') fullCount++;
    else if (row.status === 'HALF') halfCount++;
    else if (row.status === 'PAID_LEAVE') paidLeaveCount++;
    else if (row.status === 'UNPAID_LEAVE') unpaidLeaveCount++;
  }

  const stdDays = employee.standard_work_days > 0 ? employee.standard_work_days : 26;
  const baseSalaryAmount = Math.round((employee.base_salary / stdDays) * totalWorkDays);
  const overtimeAmount = Math.round(totalOvertimeHours * employee.overtime_hourly_rate);
  const totalSalary = baseSalaryAmount + overtimeAmount;

  return {
    employee,
    totalWorkDays,
    totalOvertimeHours,
    baseSalaryAmount,
    overtimeAmount,
    totalSalary,
    fullCount,
    halfCount,
    paidLeaveCount,
    unpaidLeaveCount,
  };
}
