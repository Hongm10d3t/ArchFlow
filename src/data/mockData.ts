import type {
  AppDatabase,
  Attendance,
  AttendanceStatus,
  Payroll,
  ProjectLabor,
} from '../types/database';
import { calculateEmployeeMonthPayroll } from '../utils/calculations';

export const MATERIAL_CATEGORY_PRESETS = [
  'Trần',
  'Tường',
  'Sàn',
  'Đồ rời',
];

export const LABOR_TASK_PRESETS = [
  'Thợ xây tô',
  'Thợ điện nước',
  'Thợ sơn bả',
  'Thợ ốp lát',
  'Thợ trần thạch cao',
  'Thợ mộc & Lắp đặt nội thất',
];

function buildAttendancesForMonth(
  year: number,
  month: number,
  maxDay: number,
  employeeIds: number[]
): Attendance[] {
  const result: Attendance[] = [];
  let idCounter = year * 10000 + month * 100;

  for (const empId of employeeIds) {
    for (let day = 1; day <= maxDay; day++) {
      const dt = new Date(year, month - 1, day);
      const jsDay = dt.getDay(); // 0 = Sunday
      if (jsDay === 0) continue; // Chủ nhật nghỉ

      const dateISO = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      let status: AttendanceStatus = 'FULL';
      let overtime_hours = 0;
      let note: string | null = null;

      // Tạo dữ liệu đa dạng, thực tế phủ đủ 4 trạng thái + tăng ca
      const seed = (empId * 13 + day * 7 + month * 3) % 29;
      if (seed === 2) {
        status = 'HALF';
        note = 'Làm nửa buổi';
      } else if (seed === 5) {
        status = 'PAID_LEAVE';
        note = 'Nghỉ phép năm';
      } else if (seed === 9) {
        status = 'UNPAID_LEAVE';
        note = 'Nghỉ việc riêng';
      } else {
        status = 'FULL';
        if (seed === 1 || seed === 14) {
          overtime_hours = 2;
          note = 'Tăng ca hoàn thiện hồ sơ';
        } else if (seed === 19) {
          overtime_hours = 1.5;
          note = 'Kiểm tra tiến độ công trình';
        }
      }

      // Đảm bảo tháng 12 có đủ 4 trạng thái rõ rệt trong những ngày đầu để dễ thử nghiệm
      if (month === 12) {
        if (empId === 1 && day === 4) {
          status = 'FULL';
          overtime_hours = 2;
          note = 'Chốt bản vẽ thi công';
        } else if (empId === 2 && day === 3) {
          status = 'HALF';
          overtime_hours = 0;
          note = 'Xin về sớm buổi chiều';
        } else if (empId === 3 && day === 5) {
          status = 'PAID_LEAVE';
          overtime_hours = 0;
          note = 'Nghỉ phép có lương';
        } else if (empId === 4 && day === 2) {
          status = 'UNPAID_LEAVE';
          overtime_hours = 0;
          note = 'Nghỉ không lương';
        }
      }

      idCounter++;
      result.push({
        id: idCounter,
        employee_id: empId,
        work_date: dateISO,
        status,
        overtime_hours,
        note,
      });
    }
  }
  return result;
}

export function createInitialDatabase(): AppDatabase {
  const users = [
    {
      id: 1,
      username: 'giangvu',
      password_hash: '123456',
      full_name: 'Vũ Đình Giang',
      is_active: true,
      created_by: null,
      created_at: '2026-01-05T08:00:00Z',
    },
  ];

  const employees = [
    {
      id: 1,
      full_name: 'Nguyễn Văn An',
      phone: '0903112233',
      role_title: 'KTS Chủ trì',
      base_salary: 18000000,
      standard_work_days: 26,
      overtime_hourly_rate: 120000,
      is_active: true,
      created_at: '2026-01-10T08:00:00Z',
    },
    {
      id: 2,
      full_name: 'Trần Thị Bình',
      phone: '0904223344',
      role_title: 'KTS Thiết kế',
      base_salary: 14500000,
      standard_work_days: 26,
      overtime_hourly_rate: 95000,
      is_active: true,
      created_at: '2026-01-15T08:00:00Z',
    },
    {
      id: 3,
      full_name: 'Lê Hoàng Long',
      phone: '0905334455',
      role_title: 'Kỹ sư Giám sát',
      base_salary: 15000000,
      standard_work_days: 26,
      overtime_hourly_rate: 100000,
      is_active: true,
      created_at: '2026-02-01T08:00:00Z',
    },
    {
      id: 4,
      full_name: 'Phạm Minh Đức',
      phone: '0906445566',
      role_title: 'Họa viên 3D',
      base_salary: 12500000,
      standard_work_days: 26,
      overtime_hourly_rate: 85000,
      is_active: true,
      created_at: '2026-02-20T08:00:00Z',
    },
    {
      id: 5,
      full_name: 'Vũ Thị Thảo',
      phone: '0907556677',
      role_title: 'Thiết kế Nội thất',
      base_salary: 13500000,
      standard_work_days: 26,
      overtime_hourly_rate: 90000,
      is_active: true,
      created_at: '2026-03-05T08:00:00Z',
    },
    {
      id: 6,
      full_name: 'Đỗ Anh Tuấn',
      phone: '0908667788',
      role_title: 'Hành chính & Vật tư',
      base_salary: 10500000,
      standard_work_days: 26,
      overtime_hourly_rate: 70000,
      is_active: true,
      created_at: '2026-04-01T08:00:00Z',
    },
  ];

  const empIds = employees.map((e) => e.id);
  const novAttendances = buildAttendancesForMonth(2026, 11, 30, empIds);
  const decAttendances = buildAttendancesForMonth(2026, 12, 12, empIds);
  const attendances = [...novAttendances, ...decAttendances];

  // Chốt bảng lương tháng 11/2026 (đã trả) và tháng 12/2026 (tạm tính chưa trả)
  const payrolls: Payroll[] = [];
  let pId = 1;
  for (const emp of employees) {
    const novCalc = calculateEmployeeMonthPayroll(emp, attendances, 2026, 11);
    payrolls.push({
      id: pId++,
      employee_id: emp.id,
      month: 11,
      year: 2026,
      total_work_days: novCalc.totalWorkDays,
      total_overtime_hours: novCalc.totalOvertimeHours,
      base_salary_amount: novCalc.baseSalaryAmount,
      overtime_amount: novCalc.overtimeAmount,
      total_salary: novCalc.totalSalary,
      is_paid: true,
      paid_at: '2026-12-03',
    });

    const decCalc = calculateEmployeeMonthPayroll(emp, attendances, 2026, 12);
    payrolls.push({
      id: pId++,
      employee_id: emp.id,
      month: 12,
      year: 2026,
      total_work_days: decCalc.totalWorkDays,
      total_overtime_hours: decCalc.totalOvertimeHours,
      base_salary_amount: decCalc.baseSalaryAmount,
      overtime_amount: decCalc.overtimeAmount,
      total_salary: decCalc.totalSalary,
      is_paid: false,
      paid_at: null,
    });
  }

  const collaborators = [
    { id: 1, full_name: 'KTS. Phạm Quốc Bảo', phone: '0912111222', created_at: '2026-02-10T08:00:00Z' },
    { id: 2, full_name: 'KTS. Nguyễn Lan Anh', phone: '0913222333', created_at: '2026-03-14T08:00:00Z' },
    { id: 3, full_name: 'KS. Trịnh Văn Dũng (Kết cấu)', phone: '0914333444', created_at: '2026-04-02T08:00:00Z' },
    { id: 4, full_name: 'Hoàng Hải Đăng (Render 3D)', phone: '0915444555', created_at: '2026-05-18T08:00:00Z' },
    { id: 5, full_name: 'KS. Ngô Minh Trí (MEP)', phone: '0916555666', created_at: '2026-06-09T08:00:00Z' },
  ];

  const projects = [
    {
      id: 1,
      name: 'Biệt thự phố Thảo Điền',
      project_type: 'FULL_PACKAGE' as const,
      client_name: 'Nguyễn Văn Hùng',
      client_phone: '0901234567',
      start_date: '2026-08-12',
      status: 'IN_PROGRESS' as const,
      design_contract_value: 120000000,
      construction_contract_value: 1450000000,
      created_by: 1,
      created_at: '2026-08-12T08:30:00Z',
      updated_at: '2026-12-02T14:20:00Z',
    },
    {
      id: 2,
      name: 'Nhà phố 4 tầng — Anh Hải',
      project_type: 'FULL_PACKAGE' as const,
      client_name: 'Phạm Hồng Hải',
      client_phone: '0912345678',
      start_date: '2026-10-20',
      status: 'IN_PROGRESS' as const,
      design_contract_value: 85000000,
      construction_contract_value: 1200000000,
      created_by: 1,
      created_at: '2026-10-20T09:00:00Z',
      updated_at: '2026-12-01T16:10:00Z',
    },
    {
      id: 3,
      name: 'Nhà vườn sinh thái — Chú Sơn',
      project_type: 'FULL_PACKAGE' as const,
      client_name: 'Nguyễn Hồng Sơn',
      client_phone: '0945678901',
      start_date: '2026-07-15',
      status: 'HANDED_OVER_DEBT' as const,
      design_contract_value: 95000000,
      construction_contract_value: 1650000000,
      created_by: 1,
      created_at: '2026-07-15T10:00:00Z',
      updated_at: '2026-11-28T11:45:00Z',
    },
    {
      id: 4,
      name: 'Cải tạo Văn phòng TechHub',
      project_type: 'FULL_PACKAGE' as const,
      client_name: 'Công ty CP TechHub',
      client_phone: '0938777888',
      start_date: '2026-07-02',
      status: 'COMPLETED' as const,
      design_contract_value: 60000000,
      construction_contract_value: 780000000,
      created_by: 1,
      created_at: '2026-07-02T08:00:00Z',
      updated_at: '2026-10-25T17:00:00Z',
    },
    {
      id: 5,
      name: 'Căn hộ Penthouse Vinhomes — Chị Lan',
      project_type: 'DESIGN_ONLY' as const,
      client_name: 'Trần Thị Lan',
      client_phone: '0987654321',
      start_date: '2026-09-05',
      status: 'COMPLETED' as const,
      design_contract_value: 180000000,
      construction_contract_value: null,
      created_by: 1,
      created_at: '2026-09-05T13:15:00Z',
      updated_at: '2026-11-18T15:00:00Z',
    },
    {
      id: 6,
      name: 'Showroom Nội thất Bắc Ninh',
      project_type: 'DESIGN_ONLY' as const,
      client_name: 'Lê Văn Nam',
      client_phone: '0934567890',
      start_date: '2026-11-10',
      status: 'IN_PROGRESS' as const,
      design_contract_value: 110000000,
      construction_contract_value: null,
      created_by: 1,
      created_at: '2026-11-10T09:40:00Z',
      updated_at: '2026-12-03T10:30:00Z',
    },
  ];

  const project_payments = [
    // Project 1: Biệt thự Thảo Điền
    { id: 1, project_id: 1, scope: 'DESIGN' as const, installment_name: 'Đợt 1 — Tạm ứng thiết kế', percentage: 50, amount: 60000000, payment_date: '2026-08-14', note: 'Chuyển khoản Vietcombank' },
    { id: 2, project_id: 1, scope: 'DESIGN' as const, installment_name: 'Đợt 2 — Bàn giao hồ sơ KT', percentage: 50, amount: 60000000, payment_date: '2026-09-20', note: 'Đã tất toán phần thiết kế' },
    { id: 3, project_id: 1, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 1 — Khởi công phần thô', percentage: 30, amount: 435000000, payment_date: '2026-10-05', note: '30% hợp đồng thi công' },
    { id: 4, project_id: 1, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 2 — Hoàn thành sàn tầng 2', percentage: 35, amount: 507500000, payment_date: '2026-12-01', note: '35% hợp đồng thi công' },

    // Project 2: Nhà phố 4 tầng
    { id: 5, project_id: 2, scope: 'DESIGN' as const, installment_name: 'Đợt 1 — Ký hợp đồng thiết kế', percentage: 60, amount: 51000000, payment_date: '2026-10-22', note: null },
    { id: 6, project_id: 2, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 1 — Đặt cọc thi công móng', percentage: 30, amount: 360000000, payment_date: '2026-11-15', note: '30% giá trị thi công' },
    { id: 7, project_id: 2, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 2 — Đổ sàn tầng 1', percentage: 25, amount: 300000000, payment_date: '2026-12-03', note: null },

    // Project 3: Nhà vườn Chú Sơn (Đã bàn giao - còn công nợ)
    { id: 8, project_id: 3, scope: 'DESIGN' as const, installment_name: 'Trọn gói thiết kế', percentage: 100, amount: 95000000, payment_date: '2026-07-28', note: null },
    { id: 9, project_id: 3, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 1 — Khởi công', percentage: 40, amount: 660000000, payment_date: '2026-08-05', note: null },
    { id: 10, project_id: 3, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 2 — Hoàn thiện phần thô', percentage: 30, amount: 495000000, payment_date: '2026-09-25', note: null },
    { id: 11, project_id: 3, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 3 — Khi bàn giao nhà', percentage: 20, amount: 345000000, payment_date: '2026-11-20', note: 'Còn giữ lại công nợ quyết toán' },

    // Project 4: TechHub (Completed)
    { id: 12, project_id: 4, scope: 'DESIGN' as const, installment_name: 'Thanh toán thiết kế', percentage: 100, amount: 60000000, payment_date: '2026-07-10', note: null },
    { id: 13, project_id: 4, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 1 — Tạm ứng 50%', percentage: 50, amount: 390000000, payment_date: '2026-08-02', note: null },
    { id: 14, project_id: 4, scope: 'CONSTRUCTION' as const, installment_name: 'Đợt 2 — Nghiệm thu bàn giao', percentage: 50, amount: 390000000, payment_date: '2026-10-18', note: 'Quyết toán xong' },
    { id: 15, project_id: 4, scope: 'EXTRA' as const, installment_name: 'Thu phát sinh vách kính', percentage: null, amount: 45000000, payment_date: '2026-10-24', note: 'Thu đủ phần phát sinh' },

    // Project 5: Penthouse Vinhomes (Design Only - Completed)
    { id: 16, project_id: 5, scope: 'DESIGN' as const, installment_name: 'Đợt 1 — Khởi tạo concept', percentage: 40, amount: 72000000, payment_date: '2026-09-07', note: null },
    { id: 17, project_id: 5, scope: 'DESIGN' as const, installment_name: 'Đợt 2 — Duyệt phối cảnh 3D', percentage: 40, amount: 72000000, payment_date: '2026-10-12', note: null },
    { id: 18, project_id: 5, scope: 'DESIGN' as const, installment_name: 'Đợt 3 — Bàn giao hồ sơ thi công', percentage: 20, amount: 36000000, payment_date: '2026-11-16', note: null },

    // Project 6: Showroom Bắc Ninh (Design Only - In Progress)
    { id: 19, project_id: 6, scope: 'DESIGN' as const, installment_name: 'Đợt 1 — Tạm ứng ký HĐ', percentage: 50, amount: 55000000, payment_date: '2026-11-12', note: null },
    { id: 20, project_id: 6, scope: 'DESIGN' as const, installment_name: 'Đợt 2 — Chốt mặt bằng & 3D', percentage: 25, amount: 27500000, payment_date: '2026-12-02', note: null },
  ];

  const project_design_ctvs = [
    { id: 1, project_id: 1, collaborator_id: 1, amount: 22000000, payment_date: '2026-09-22', note: 'Triển khai kiến trúc mặt bằng' },
    { id: 2, project_id: 1, collaborator_id: 3, amount: 12000000, payment_date: '2026-09-25', note: 'Tính toán kết cấu thép & móng' },
    { id: 3, project_id: 2, collaborator_id: 4, amount: 14000000, payment_date: '2026-11-02', note: 'Render 3D mặt tiền & nội thất' },
    { id: 4, project_id: 3, collaborator_id: 2, amount: 18000000, payment_date: '2026-08-01', note: 'Thiết kế cảnh quan sân vườn' },
    { id: 5, project_id: 4, collaborator_id: 5, amount: 9500000, payment_date: '2026-07-20', note: 'Hồ sơ điện nhẹ & điều hòa' },
    { id: 6, project_id: 5, collaborator_id: 2, amount: 28000000, payment_date: '2026-10-20', note: 'Phối cảnh nội thất Penthouse' },
    { id: 7, project_id: 5, collaborator_id: 4, amount: 16000000, payment_date: '2026-11-10', note: 'Diễn họa 3D 12 view' },
    { id: 8, project_id: 6, collaborator_id: 1, amount: 19000000, payment_date: '2026-11-28', note: 'Concept showroom trưng bày' },
  ];

  const project_materials = [
    // Project 1
    {
      id: 1,
      project_id: 1,
      category_name: 'Phần thô',
      items: [
        { name: 'Xi măng Hà Tiên PC40', unit: 'bao', quantity: 220, unit_price: 92000, total_price: 20240000 },
        { name: 'Thép Việt Nhật Ø10 - Ø18', unit: 'tấn', quantity: 4.5, unit_price: 16800000, total_price: 75600000 },
        { name: 'Cát bê tông & cát xây', unit: 'm3', quantity: 65, unit_price: 360000, total_price: 23400000 },
        { name: 'Gạch ống Tuynel 4 lỗ', unit: 'viên', quantity: 28000, unit_price: 1450, total_price: 40600000 },
      ],
      total_amount: 159840000,
      expense_date: '2026-10-12',
      note: 'Vật tư đợt 1 & 2 phần thô',
    },
    {
      id: 2,
      project_id: 1,
      category_name: 'Điện nước (MEP)',
      items: [
        { name: 'Dây điện Cadivi 2.5mm & 4.0mm', unit: 'cuộn', quantity: 35, unit_price: 980000, total_price: 34300000 },
        { name: 'Ống nhựa Bình Minh Ø27 - Ø114', unit: 'bộ', quantity: 1, unit_price: 28500000, total_price: 28500000 },
        { name: 'Tủ điện tổng & CB Schneider', unit: 'bộ', quantity: 3, unit_price: 4200000, total_price: 12600000 },
      ],
      total_amount: 75400000,
      expense_date: '2026-11-18',
      note: 'Hệ thống âm tường toàn nhà',
    },
    {
      id: 3,
      project_id: 1,
      category_name: 'Hoàn thiện',
      items: [
        { name: 'Gạch ốp lát Granite 80x80', unit: 'm2', quantity: 240, unit_price: 420000, total_price: 100800000 },
        { name: 'Sơn nội ngoại thất Dulux', unit: 'thùng', quantity: 26, unit_price: 2450000, total_price: 63700000 },
        { name: 'Thiết bị vệ sinh Toto', unit: 'phòng', quantity: 4, unit_price: 18500000, total_price: 74000000 },
      ],
      total_amount: 238500000,
      expense_date: '2026-12-02',
      note: 'Nhập gạch & thiết bị hoàn thiện',
    },

    // Project 2
    {
      id: 4,
      project_id: 2,
      category_name: 'Phần thô',
      items: [
        { name: 'Bê tông tươi M250', unit: 'm3', quantity: 72, unit_price: 1350000, total_price: 97200000 },
        { name: 'Thép Hòa Phát các loại', unit: 'tấn', quantity: 5.2, unit_price: 16200000, total_price: 84240000 },
        { name: 'Đá 1x2 & cát vàng', unit: 'm3', quantity: 40, unit_price: 410000, total_price: 16400000 },
      ],
      total_amount: 197840000,
      expense_date: '2026-11-20',
      note: 'Vật liệu móng & sàn tầng 1',
    },
    {
      id: 5,
      project_id: 2,
      category_name: 'Điện nước (MEP)',
      items: [
        { name: 'Ống luồn dây Sino & phụ kiện', unit: 'lô', quantity: 1, unit_price: 18500000, total_price: 18500000 },
        { name: 'Ống cấp thoát nước Tiền Phong', unit: 'lô', quantity: 1, unit_price: 24000000, total_price: 24000000 },
      ],
      total_amount: 42500000,
      expense_date: '2026-12-02',
      note: null,
    },

    // Project 3 (Nhà vườn Chú Sơn)
    {
      id: 6,
      project_id: 3,
      category_name: 'Phần thô',
      items: [
        { name: 'Xi măng, cát, đá, gạch xây', unit: 'gói', quantity: 1, unit_price: 285000000, total_price: 285000000 },
        { name: 'Thép xây dựng & vì kèo mái ngói', unit: 'gói', quantity: 1, unit_price: 192000000, total_price: 192000000 },
      ],
      total_amount: 477000000,
      expense_date: '2026-08-25',
      note: null,
    },
    {
      id: 7,
      project_id: 3,
      category_name: 'Hoàn thiện',
      items: [
        { name: 'Ngói màu Nhật Bản & phụ kiện', unit: 'm2', quantity: 260, unit_price: 340000, total_price: 88400000 },
        { name: 'Cửa gỗ Lim & nhôm Xingfa', unit: 'bộ', quantity: 14, unit_price: 11500000, total_price: 161000000 },
        { name: 'Gạch lát sân & nội thất', unit: 'm2', quantity: 310, unit_price: 380000, total_price: 117800000 },
      ],
      total_amount: 367200000,
      expense_date: '2026-10-15',
      note: null,
    },

    // Project 4 (TechHub)
    {
      id: 8,
      project_id: 4,
      category_name: 'Nội thất gỗ & Vách ngăn',
      items: [
        { name: 'Gỗ MDF An Cường chống ẩm', unit: 'tấm', quantity: 95, unit_price: 1150000, total_price: 109250000 },
        { name: 'Khung nhôm kính cường lực 10mm', unit: 'm2', quantity: 110, unit_price: 1250000, total_price: 137500000 },
        { name: 'Thảm văn phòng & đèn LED panel', unit: 'lô', quantity: 1, unit_price: 68000000, total_price: 68000000 },
      ],
      total_amount: 314750000,
      expense_date: '2026-09-10',
      note: null,
    },
  ];

  const project_labors: ProjectLabor[] = [
    // Project 1
    { id: 1, project_id: 1, task_name: 'Thợ xây tô', rate_unit: 'AREA_M2', quantity: 1000, unit_price: 185000, amount: 185000000, expense_date: '2026-10-28', note: 'Khoán nhân công phần thô đợt 1' },
    { id: 2, project_id: 1, task_name: 'Thợ điện nước', rate_unit: 'WORK_DAY', quantity: 120, unit_price: 450000, amount: 54000000, expense_date: '2026-11-22', note: 'Đi âm điện nước toàn bộ' },
    { id: 3, project_id: 1, task_name: 'Thợ ốp lát', rate_unit: null, quantity: null, unit_price: null, amount: 48000000, expense_date: '2026-12-03', note: 'Tạm ứng nhân công ốp lát' },

    // Project 2
    { id: 4, project_id: 2, task_name: 'Thợ xây tô', rate_unit: 'AREA_M2', quantity: 800, unit_price: 175000, amount: 140000000, expense_date: '2026-11-28', note: 'Nhân công móng & tầng 1' },
    { id: 5, project_id: 2, task_name: 'Thợ điện nước', rate_unit: 'WORK_DAY', quantity: 62.5, unit_price: 512000, amount: 32000000, expense_date: '2026-12-02', note: null },

    // Project 3
    { id: 6, project_id: 3, task_name: 'Thợ xây tô', rate_unit: 'AREA_M2', quantity: 1300, unit_price: 200000, amount: 260000000, expense_date: '2026-09-18', note: null },
    { id: 7, project_id: 3, task_name: 'Thợ sơn bả', rate_unit: 'AREA_M2', quantity: 480, unit_price: 150000, amount: 72000000, expense_date: '2026-11-04', note: null },
    { id: 8, project_id: 3, task_name: 'Thợ điện nước', rate_unit: 'WORK_DAY', quantity: 136, unit_price: 500000, amount: 68000000, expense_date: '2026-10-20', note: null },

    // Project 4
    { id: 9, project_id: 4, task_name: 'Thợ mộc & Lắp đặt nội thất', rate_unit: 'AREA_M2', quantity: 500, unit_price: 270000, amount: 135000000, expense_date: '2026-09-25', note: null },
    { id: 10, project_id: 4, task_name: 'Thợ trần thạch cao', rate_unit: 'WORK_DAY', quantity: 84, unit_price: 500000, amount: 42000000, expense_date: '2026-08-28', note: null },
  ];

  const project_extras = [
    // Project 1: đủ 3 loại để khách hàng kiểm chứng tách bạch khỏi HĐ gốc
    {
      id: 1,
      project_id: 1,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'REVENUE_INCREASE' as const,
      title: 'Phát sinh làm thêm lam gỗ trang trí mặt tiền',
      amount: 65000000,
      occurred_date: '2026-11-15',
      note: 'Chủ nhà yêu cầu bổ sung, không đổi HĐ gốc',
    },
    {
      id: 2,
      project_id: 1,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'REVENUE_DECREASE' as const,
      title: 'Giảm trừ hạng mục cổng sắt (chủ nhà tự đặt)',
      amount: 25000000,
      occurred_date: '2026-11-20',
      note: null,
    },
    {
      id: 3,
      project_id: 1,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'COST' as const,
      title: 'Chi phí vận chuyển, cẩu vật tư & bốc xếp hẻm nhỏ',
      amount: 18500000,
      occurred_date: '2026-11-26',
      note: 'Tính vào tiền gốc bỏ ra công trình',
    },

    // Project 2
    {
      id: 4,
      project_id: 2,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'COST' as const,
      title: 'Thuê xe ben chở xà bần & ép cừ tràm bổ sung',
      amount: 14000000,
      occurred_date: '2026-11-18',
      note: null,
    },

    // Project 3 (Nhà vườn Chú Sơn)
    {
      id: 5,
      project_id: 3,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'REVENUE_INCREASE' as const,
      title: 'Bổ sung chòi nghỉ sân vườn & hệ thống tưới tự động',
      amount: 85000000,
      occurred_date: '2026-10-30',
      note: 'Cộng vào giá trị cần thu khi quyết toán',
    },
    {
      id: 6,
      project_id: 3,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'COST' as const,
      title: 'Chi phí hoa hồng giới thiệu & vận chuyển ngoại thành',
      amount: 22000000,
      occurred_date: '2026-11-12',
      note: null,
    },

    // Project 4 (TechHub)
    {
      id: 7,
      project_id: 4,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'REVENUE_INCREASE' as const,
      title: 'Thêm vách kính phòng họp VIP',
      amount: 45000000,
      occurred_date: '2026-10-10',
      note: null,
    },
    {
      id: 8,
      project_id: 4,
      scope: 'CONSTRUCTION' as const,
      entry_type: 'COST' as const,
      title: 'Vận chuyển ngoài giờ hành chính tòa nhà',
      amount: 8500000,
      occurred_date: '2026-10-12',
      note: null,
    },

    // Project 5 (Design Only)
    {
      id: 9,
      project_id: 5,
      scope: 'DESIGN' as const,
      entry_type: 'COST' as const,
      title: 'In ấn hồ sơ bản vẽ khổ A1 & đóng quyển 3 bộ',
      amount: 2800000,
      occurred_date: '2026-11-15',
      note: null,
    },
  ];

  return {
    users,
    employees,
    attendances,
    payrolls,
    collaborators,
    projects,
    project_payments,
    project_design_ctvs,
    project_materials,
    project_labors,
    project_extras,
  };
}
