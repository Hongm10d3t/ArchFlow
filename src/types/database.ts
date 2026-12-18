export interface User {
  id: number;
  username: string;
  password_hash: string; // Stored plain/mocked in prototype for quick verification & password reset
  full_name: string;
  is_active: boolean;
  created_by: number | null;
  created_at: string;
}

export interface Employee {
  id: number;
  full_name: string;
  phone: string | null;
  role_title?: string; // Optional UI hint for demo clarity (e.g., Kiến trúc sư, Giám sát)
  base_salary: number;
  standard_work_days: number;
  overtime_hourly_rate: number;
  is_active: boolean;
  created_at: string;
}

export type AttendanceStatus = 'FULL' | 'HALF' | 'PAID_LEAVE' | 'UNPAID_LEAVE';

export interface Attendance {
  id: number;
  employee_id: number;
  work_date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  overtime_hours: number;
  note: string | null;
}

export interface Payroll {
  id: number;
  employee_id: number;
  month: number; // 1-12
  year: number;
  total_work_days: number;
  total_overtime_hours: number;
  base_salary_amount: number;
  overtime_amount: number;
  total_salary: number;
  is_paid: boolean;
  paid_at: string | null;
}

export interface Collaborator {
  id: number;
  full_name: string;
  phone: string | null;
  created_at: string;
}

export type ProjectType = 'DESIGN_ONLY' | 'FULL_PACKAGE';
export type ProjectStatus = 'IN_PROGRESS' | 'HANDED_OVER_DEBT' | 'COMPLETED';

export interface Project {
  id: number;
  name: string;
  project_type: ProjectType;
  client_name: string | null;
  client_phone: string | null;
  start_date: string | null; // YYYY-MM-DD
  status: ProjectStatus;
  design_contract_value: number | null;
  construction_contract_value: number | null;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export type PaymentScope = 'DESIGN' | 'CONSTRUCTION' | 'EXTRA';

export interface ProjectPayment {
  id: number;
  project_id: number;
  scope: PaymentScope;
  installment_name: string | null;
  percentage: number | null;
  amount: number;
  payment_date: string; // YYYY-MM-DD
  note: string | null;
}

export interface ProjectDesignCtv {
  id: number;
  project_id: number;
  collaborator_id: number;
  amount: number;
  payment_date: string | null;
  note: string | null;
}

export interface MaterialItem {
  name: string;
  unit: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

export interface ProjectMaterial {
  id: number;
  project_id: number;
  category_name: string;
  items: MaterialItem[];
  total_amount: number;
  expense_date: string | null;
  note: string | null;
}

export type LaborRateUnit = 'WORK_DAY' | 'AREA_M2';

export interface ProjectLaborRate {
  rate_unit: LaborRateUnit;
  quantity: number;
  unit_price: number;
}

export interface ProjectLaborDetails {
  project_id: number;
  task_name: string;
  expense_date: string | null;
  note: string | null;
}

export type ProjectLabor = ProjectLaborDetails & {
  id: number;
  amount: number;
} & (ProjectLaborRate | { rate_unit: null; quantity: null; unit_price: null });

export type ExtraScope = 'DESIGN' | 'CONSTRUCTION';
export type ExtraEntryType = 'REVENUE_INCREASE' | 'REVENUE_DECREASE' | 'COST';

export interface ProjectExtra {
  id: number;
  project_id: number;
  scope: ExtraScope;
  entry_type: ExtraEntryType;
  title: string;
  amount: number;
  occurred_date: string | null;
  note: string | null;
}

export interface AppDatabase {
  users: User[];
  employees: Employee[];
  attendances: Attendance[];
  payrolls: Payroll[];
  collaborators: Collaborator[];
  projects: Project[];
  project_payments: ProjectPayment[];
  project_design_ctvs: ProjectDesignCtv[];
  project_materials: ProjectMaterial[];
  project_labors: ProjectLabor[];
  project_extras: ProjectExtra[];
}
