# Thiết kế Cơ sở Dữ liệu — Hệ thống ArchiFlow

## 1. Tổng quan kiến trúc dữ liệu

Cơ sở dữ liệu được thiết kế theo mô hình quan hệ (PostgreSQL / MySQL) gồm **11 bảng**, chia thành 3 nhóm nghiệp vụ cốt lõi:

- **Nhóm Tài khoản (1 bảng):** `users` — quản lý đăng nhập nội bộ và tạo thêm tài khoản từ bên trong hệ thống.
- **Nhóm Nhân sự & Lương (4 bảng):** `employees`, `attendances`, `payrolls`, `collaborators` — quản lý nhân viên nội bộ, chấm công ngày, lịch sử bảng lương tháng và danh sách CTV thiết kế.
- **Nhóm Công trình Thiết kế & Thi công (6 bảng):** `projects`, `project_payments`, `project_design_ctvs`, `project_materials`, `project_labors`, `project_extras` — quản lý tập trung cả 2 hình thức (_Chỉ thiết kế_ và _Trọn gói_), hỗ trợ hạch toán chi phí – doanh thu – lợi nhuận **riêng từng mục** và **tổng toàn gói**.

### Nguyên tắc thiết kế chính

- **Tách riêng 2 mục trong cùng 1 hồ sơ công trình trọn gói:** Bảng `projects` lưu chung thông tin hồ sơ gốc; các bảng chi tiết phân tách rõ dữ liệu phần Thiết kế (`project_design_ctvs`, `project_payments` với `scope = 'DESIGN'`) và phần Thi công (`project_materials`, `project_labors`, `project_payments` với `scope = 'CONSTRUCTION'`). Nhờ đó, phần Thiết kế của công trình _Trọn gói_ vận hành giống hệt công trình _Chỉ thiết kế_.
- **Linh hoạt khi nhập liệu:** Các trường giá trị hợp đồng và toàn bộ bảng con đều cho phép để trống khi khởi tạo công trình, người dùng có thể thêm/sửa/xóa dần theo tiến độ thực tế.
- **Không quản lý danh mục vật liệu/nhân công ở backend:** Hạng mục vật liệu và đầu việc nhân công được lưu trực tiếp dưới dạng chuỗi văn bản (`VARCHAR`), danh sách gợi ý nhanh được đặt ở frontend.

---

## 2. Chi tiết các bảng dữ liệu

### 2.1. Bảng `users`

Lưu tài khoản đăng nhập hệ thống nội bộ. Không có chức năng tự đăng ký; người dùng đã đăng nhập có thể tạo thêm tài khoản khác.

| Tên trường      | Kiểu dữ liệu   | Ràng buộc                   | Mô tả ngắn                                |
| :-------------- | :------------- | :-------------------------- | :---------------------------------------- |
| `id`            | `BIGINT`       | `PK, AUTO_INCREMENT`        | Mã định danh tài khoản                    |
| `username`      | `VARCHAR(50)`  | `UNIQUE, NOT NULL`          | Tên đăng nhập (hoặc email)                |
| `password_hash` | `VARCHAR(255)` | `NOT NULL`                  | Mật khẩu đã mã hóa                        |
| `full_name`     | `VARCHAR(100)` | `NOT NULL`                  | Họ và tên người dùng                      |
| `is_active`     | `BOOLEAN`      | `DEFAULT TRUE`              | Trạng thái hoạt động (bật/khóa tài khoản) |
| `created_by`    | `BIGINT`       | `FK -> users.id, NULL`      | Tài khoản đã tạo ra người dùng này        |
| `created_at`    | `TIMESTAMP`    | `DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo tài khoản                   |

### 2.2. Bảng `employees`

Lưu hồ sơ nhân viên nội bộ của công ty và thông số tính lương cứng, tăng ca.

| Tên trường             | Kiểu dữ liệu    | Ràng buộc                   | Mô tả ngắn                                           |
| :--------------------- | :-------------- | :-------------------------- | :--------------------------------------------------- |
| `id`                   | `BIGINT`        | `PK, AUTO_INCREMENT`        | Mã định danh nhân viên                               |
| `full_name`            | `VARCHAR(100)`  | `NOT NULL`                  | Họ và tên nhân viên                                  |
| `phone`                | `VARCHAR(20)`   | `NULL`                      | Số điện thoại liên hệ                                |
| `base_salary`          | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`       | Mức lương cứng cơ bản theo tháng (VNĐ)               |
| `standard_work_days`   | `DECIMAL(4,1)`  | `NOT NULL, DEFAULT 26`      | Số ngày công chuẩn trong tháng để quy đổi lương ngày |
| `overtime_hourly_rate` | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`       | Đơn giá tăng ca theo giờ (VNĐ/giờ)                   |
| `is_active`            | `BOOLEAN`       | `DEFAULT TRUE`              | Trạng thái còn làm việc hay đã nghỉ                  |
| `created_at`           | `TIMESTAMP`     | `DEFAULT CURRENT_TIMESTAMP` | Ngày tạo hồ sơ nhân viên                             |

### 2.3. Bảng `attendances`

Lưu dữ liệu chấm công từng ngày theo tháng và số giờ tăng ca của từng nhân viên nội bộ.

| Tên trường       | Kiểu dữ liệu   | Ràng buộc                      | Mô tả ngắn                                                                                                            |
| :--------------- | :------------- | :----------------------------- | :-------------------------------------------------------------------------------------------------------------------- |
| `id`             | `BIGINT`       | `PK, AUTO_INCREMENT`           | Mã bản ghi chấm công                                                                                                  |
| `employee_id`    | `BIGINT`       | `FK -> employees.id, NOT NULL` | Nhân viên được chấm công                                                                                              |
| `work_date`      | `DATE`         | `NOT NULL`                     | Ngày chấm công                                                                                                        |
| `status`         | `VARCHAR(20)`  | `NOT NULL`                     | Trạng thái ngày công: `FULL` (1 công), `HALF` (0.5 công), `PAID_LEAVE` (nghỉ phép), `UNPAID_LEAVE` (nghỉ không lương) |
| `overtime_hours` | `DECIMAL(4,1)` | `NOT NULL, DEFAULT 0`          | Số giờ tăng ca / làm thêm trong ngày                                                                                  |
| `note`           | `VARCHAR(255)` | `NULL`                         | Ghi chú ngắn (nếu có)                                                                                                 |

_Ràng buộc duy nhất:_ `UNIQUE (employee_id, work_date)` — mỗi nhân viên chỉ có 1 bản ghi chấm công cho mỗi ngày.

### 2.4. Bảng `payrolls`

Lưu kết quả chốt và lịch sử bảng lương hàng tháng của nhân viên nội bộ.

| Tên trường             | Kiểu dữ liệu    | Ràng buộc                      | Mô tả ngắn                                                               |
| :--------------------- | :-------------- | :----------------------------- | :----------------------------------------------------------------------- |
| `id`                   | `BIGINT`        | `PK, AUTO_INCREMENT`           | Mã bản ghi bảng lương                                                    |
| `employee_id`          | `BIGINT`        | `FK -> employees.id, NOT NULL` | Nhân viên nhận lương                                                     |
| `month`                | `TINYINT`       | `NOT NULL`                     | Tháng tính lương (1–12)                                                  |
| `year`                 | `SMALLINT`      | `NOT NULL`                     | Năm tính lương                                                           |
| `total_work_days`      | `DECIMAL(4,1)`  | `NOT NULL, DEFAULT 0`          | Tổng số ngày công hưởng lương thực tế (gồm `FULL`, `HALF`, `PAID_LEAVE`) |
| `total_overtime_hours` | `DECIMAL(5,1)`  | `NOT NULL, DEFAULT 0`          | Tổng số giờ tăng ca trong tháng                                          |
| `base_salary_amount`   | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`          | Tiền lương cứng tính theo ngày công thực tế                              |
| `overtime_amount`      | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`          | Tiền tăng ca / làm thêm giờ                                              |
| `total_salary`         | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`          | Tổng lương thực nhận (`base_salary_amount + overtime_amount`)            |
| `is_paid`              | `BOOLEAN`       | `DEFAULT FALSE`                | Trạng thái đã chi trả lương hay chưa                                     |
| `paid_at`              | `DATE`          | `NULL`                         | Ngày chi trả lương                                                       |

_Ràng buộc duy nhất:_ `UNIQUE (employee_id, month, year)` — mỗi nhân viên có 1 bảng lương chốt cho mỗi tháng.

### 2.5. Bảng `collaborators`

Lưu danh sách cộng tác viên (CTV) tham gia thiết kế để chọn nhanh khi lập công trình.

| Tên trường   | Kiểu dữ liệu   | Ràng buộc                   | Mô tả ngắn        |
| :----------- | :------------- | :-------------------------- | :---------------- |
| `id`         | `BIGINT`       | `PK, AUTO_INCREMENT`        | Mã định danh CTV  |
| `full_name`  | `VARCHAR(100)` | `NOT NULL`                  | Tên CTV           |
| `phone`      | `VARCHAR(20)`  | `NULL`                      | Số điện thoại CTV |
| `created_at` | `TIMESTAMP`    | `DEFAULT CURRENT_TIMESTAMP` | Thời điểm tạo CTV |

### 2.6. Bảng `projects`

Lưu hồ sơ gốc của mỗi công trình (dùng chung cho cả _Chỉ thiết kế_ và _Trọn gói_).

| Tên trường                    | Kiểu dữ liệu    | Ràng buộc                         | Mô tả ngắn                                                                                                           |
| :---------------------------- | :-------------- | :-------------------------------- | :------------------------------------------------------------------------------------------------------------------- |
| `id`                          | `BIGINT`        | `PK, AUTO_INCREMENT`              | Mã định danh công trình                                                                                              |
| `name`                        | `VARCHAR(200)`  | `NOT NULL`                        | Tên công trình                                                                                                       |
| `project_type`                | `VARCHAR(20)`   | `NOT NULL`                        | Hình thức công trình: `DESIGN_ONLY` (Chỉ thiết kế) hoặc `FULL_PACKAGE` (Trọn gói)                                    |
| `client_name`                 | `VARCHAR(100)`  | `NULL`                            | Tên bên giao việc / khách hàng                                                                                       |
| `client_phone`                | `VARCHAR(20)`   | `NULL`                            | Số điện thoại bên giao việc                                                                                          |
| `start_date`                  | `DATE`          | `NULL`                            | Ngày bắt đầu vào làm công trình                                                                                      |
| `status`                      | `VARCHAR(30)`   | `NOT NULL, DEFAULT 'IN_PROGRESS'` | Trạng thái: `IN_PROGRESS` (Đang thực hiện), `HANDED_OVER_DEBT` (Đã bàn giao – còn công nợ), `COMPLETED` (Hoàn thành) |
| `design_contract_value`       | `DECIMAL(15,0)` | `NULL`                            | Giá trị hợp đồng mục Thiết kế (không bắt nhập ngay khi tạo)                                                          |
| `construction_contract_value` | `DECIMAL(15,0)` | `NULL`                            | Giá trị hợp đồng gốc mục Thi công (chỉ dùng khi `FULL_PACKAGE`, giữ nguyên khi có phát sinh)                         |
| `created_by`                  | `BIGINT`        | `FK -> users.id, NULL`            | Tài khoản khởi tạo công trình                                                                                        |
| `created_at`                  | `TIMESTAMP`     | `DEFAULT CURRENT_TIMESTAMP`       | Thời điểm tạo hồ sơ                                                                                                  |
| `updated_at`                  | `TIMESTAMP`     | `DEFAULT CURRENT_TIMESTAMP`       | Thời điểm cập nhật gần nhất                                                                                          |

### 2.7. Bảng `project_payments`

Lưu các đợt tạm ứng / thanh toán khách hàng đóng cho công trình, tách rõ thuộc mục Thiết kế, Thi công hay Phát sinh.

| Tên trường         | Kiểu dữ liệu    | Ràng buộc                     | Mô tả ngắn                                                                           |
| :----------------- | :-------------- | :---------------------------- | :----------------------------------------------------------------------------------- |
| `id`               | `BIGINT`        | `PK, AUTO_INCREMENT`          | Mã đợt tạm ứng                                                                       |
| `project_id`       | `BIGINT`        | `FK -> projects.id, NOT NULL` | Công trình liên quan                                                                 |
| `scope`            | `VARCHAR(20)`   | `NOT NULL`                    | Mục áp dụng: `DESIGN` (Thiết kế), `CONSTRUCTION` (Thi công), `EXTRA` (Thu phát sinh) |
| `installment_name` | `VARCHAR(100)`  | `NULL`                        | Tên đợt (ví dụ: Đợt 1, Đợt 2, Quyết toán...)                                         |
| `percentage`       | `DECIMAL(5,2)`  | `NULL`                        | Tỷ lệ % tạm ứng trên hợp đồng (chủ yếu dùng cho mục Thi công)                        |
| `amount`           | `DECIMAL(15,0)` | `NOT NULL`                    | Số tiền thực thu của đợt tạm ứng (VNĐ)                                               |
| `payment_date`     | `DATE`          | `NOT NULL`                    | Ngày tháng nhận tạm ứng                                                              |
| `note`             | `VARCHAR(255)`  | `NULL`                        | Ghi chú thêm (nếu có)                                                                |

### 2.8. Bảng `project_design_ctvs`

Lưu danh sách CTV tham gia và chi phí chi trả trực tiếp cho từng CTV trong mục Thiết kế của công trình.

| Tên trường        | Kiểu dữ liệu    | Ràng buộc                          | Mô tả ngắn                                        |
| :---------------- | :-------------- | :--------------------------------- | :------------------------------------------------ |
| `id`              | `BIGINT`        | `PK, AUTO_INCREMENT`               | Mã bản ghi phân bổ CTV                            |
| `project_id`      | `BIGINT`        | `FK -> projects.id, NOT NULL`      | Công trình áp dụng                                |
| `collaborator_id` | `BIGINT`        | `FK -> collaborators.id, NOT NULL` | CTV tham gia thiết kế                             |
| `amount`          | `DECIMAL(15,0)` | `NOT NULL, DEFAULT 0`              | Số tiền chi trả cho CTV trên công trình này (VNĐ) |
| `payment_date`    | `DATE`          | `NULL`                             | Ngày chi trả cho CTV                              |
| `note`            | `VARCHAR(255)`  | `NULL`                             | Ghi chú phần việc CTV (nếu có)                    |

### 2.9. Bảng `project_materials`

Lưu chi phí nhập vật liệu theo từng hạng mục trong mục Thi công của công trình trọn gói.

| Tên trường      | Kiểu dữ liệu    | Ràng buộc                     | Mô tả ngắn                                                   |
| :-------------- | :-------------- | :---------------------------- | :----------------------------------------------------------- |
| `id`            | `BIGINT`        | `PK, AUTO_INCREMENT`          | Mã dòng chi phí vật liệu                                     |
| `project_id`    | `BIGINT`        | `FK -> projects.id, NOT NULL` | Công trình trọn gói liên quan                                |
| `category_name` | `VARCHAR(150)`  | `NOT NULL`                    | Tên hạng mục vật liệu (chọn từ gợi ý frontend hoặc nhập tay) |
| `amount`        | `DECIMAL(15,0)` | `NOT NULL`                    | Số tiền nhập vật liệu (VNĐ)                                  |
| `expense_date`  | `DATE`          | `NULL`                        | Ngày nhập / chi tiền vật liệu                                |
| `note`          | `VARCHAR(255)`  | `NULL`                        | Ghi chú thêm (nếu có)                                        |

### 2.10. Bảng `project_labors`

Lưu chi phí thuê nhân công theo từng đầu việc trong mục Thi công của công trình trọn gói.

| Tên trường     | Kiểu dữ liệu    | Ràng buộc                     | Mô tả ngắn                                                       |
| :------------- | :-------------- | :---------------------------- | :--------------------------------------------------------------- |
| `id`           | `BIGINT`        | `PK, AUTO_INCREMENT`          | Mã dòng chi phí nhân công                                        |
| `project_id`   | `BIGINT`        | `FK -> projects.id, NOT NULL` | Công trình trọn gói liên quan                                    |
| `task_name`    | `VARCHAR(150)`  | `NOT NULL`                    | Tên đầu việc nhân công thuê ngoài (gợi ý frontend hoặc nhập tay) |
| `amount`       | `DECIMAL(15,0)` | `NOT NULL`                    | Số tiền thuê nhân công (VNĐ)                                     |
| `expense_date` | `DATE`          | `NULL`                        | Ngày chi trả nhân công                                           |
| `note`         | `VARCHAR(255)`  | `NULL`                        | Ghi chú thêm (nếu có)                                            |

### 2.11. Bảng `project_extras`

Lưu riêng mục Phát sinh (phát sinh tăng/giảm giá trị hợp đồng và các chi phí phát sinh tại công trình như vận chuyển, bốc xếp, hoa hồng...), tách bạch hoàn toàn với hợp đồng gốc.

| Tên trường      | Kiểu dữ liệu    | Ràng buộc                     | Mô tả ngắn                                                                                                                                |
| :-------------- | :-------------- | :---------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------- |
| `id`            | `BIGINT`        | `PK, AUTO_INCREMENT`          | Mã khoản phát sinh                                                                                                                        |
| `project_id`    | `BIGINT`        | `FK -> projects.id, NOT NULL` | Công trình liên quan                                                                                                                      |
| `scope`         | `VARCHAR(20)`   | `NOT NULL`                    | Mục phát sinh: `DESIGN` (Thiết kế) hoặc `CONSTRUCTION` (Thi công)                                                                         |
| `entry_type`    | `VARCHAR(25)`   | `NOT NULL`                    | Phân loại: `REVENUE_INCREASE` (phát sinh thu tăng), `REVENUE_DECREASE` (giảm trừ hợp đồng), `COST` (chi phí gốc phát sinh tại công trình) |
| `title`         | `VARCHAR(200)`  | `NOT NULL`                    | Nội dung khoản phát sinh (vd: Vận chuyển vật liệu, Thêm vách ngăn...)                                                                     |
| `amount`        | `DECIMAL(15,0)` | `NOT NULL`                    | Số tiền phát sinh (VNĐ)                                                                                                                   |
| `occurred_date` | `DATE`          | `NULL`                        | Ngày phát sinh                                                                                                                            |
| `note`          | `VARCHAR(255)`  | `NULL`                        | Ghi chú chi tiết (nếu có)                                                                                                                 |

---

## 3. Quan hệ giữa các bảng

| Bảng cha (1)    | Bảng con (N)          | Khóa ngoại (FK)   | Quan hệ | Quy tắc xóa (`ON DELETE`) | Ý nghĩa nghiệp vụ                                                                                        |
| :-------------- | :-------------------- | :---------------- | :------ | :------------------------ | :------------------------------------------------------------------------------------------------------- |
| `users`         | `users`               | `created_by`      | `1 - N` | `SET NULL`                | Một tài khoản đã đăng nhập có thể tạo nhiều tài khoản nội bộ khác.                                       |
| `users`         | `projects`            | `created_by`      | `1 - N` | `SET NULL`                | Một tài khoản có thể khởi tạo nhiều hồ sơ công trình.                                                    |
| `employees`     | `attendances`         | `employee_id`     | `1 - N` | `CASCADE`                 | Một nhân viên có nhiều bản ghi chấm công theo từng ngày trong tháng.                                     |
| `employees`     | `payrolls`            | `employee_id`     | `1 - N` | `CASCADE`                 | Một nhân viên có nhiều bản ghi lịch sử lương theo từng tháng/năm.                                        |
| `projects`      | `project_payments`    | `project_id`      | `1 - N` | `CASCADE`                 | Một công trình có nhiều đợt tạm ứng (tách theo `scope`: Thiết kế, Thi công, Phát sinh).                  |
| `projects`      | `project_design_ctvs` | `project_id`      | `1 - N` | `CASCADE`                 | Một công trình có thể có nhiều CTV cùng tham gia phần thiết kế.                                          |
| `collaborators` | `project_design_ctvs` | `collaborator_id` | `1 - N` | `RESTRICT`                | Một CTV có thể tham gia nhiều công trình thiết kế khác nhau (không cho xóa CTV đang gắn với công trình). |
| `projects`      | `project_materials`   | `project_id`      | `1 - N` | `CASCADE`                 | Một công trình trọn gói có nhiều dòng nhập vật liệu cho phần thi công.                                   |
| `projects`      | `project_labors`      | `project_id`      | `1 - N` | `CASCADE`                 | Một công trình trọn gói có nhiều đầu việc thuê nhân công thi công.                                       |
| `projects`      | `project_extras`      | `project_id`      | `1 - N` | `CASCADE`                 | Một công trình có thể có nhiều khoản phát sinh thu/chi tách riêng khỏi hợp đồng gốc.                     |

_Lưu ý về quan hệ nhiều-nhiều (`N - N`):_ Bảng `project_design_ctvs` đóng vai trò bảng trung gian giữa `projects` và `collaborators`, giúp 1 công trình có nhiều CTV và 1 CTV tham gia nhiều công trình, đồng thời lưu kèm số tiền chi trả riêng cho từng lần tham gia.

---

## 4. Công thức tính chi phí, doanh thu & lợi nhuận (Theo từng mục & Tổng gói)

### Tính riêng mục Thiết kế

- **Giá trị mục Thiết kế:** `design_contract_value` + tổng `project_extras.amount` (`scope = 'DESIGN'`, `entry_type = 'REVENUE_INCREASE'`) − tổng `REVENUE_DECREASE` (nếu có).
- **Đã thu mục Thiết kế:** Tổng `project_payments.amount` có `scope = 'DESIGN'`.
- **Chi phí gốc mục Thiết kế:** Tổng `project_design_ctvs.amount` + tổng `project_extras.amount` (`scope = 'DESIGN'`, `entry_type = 'COST'`).
- **Lợi nhuận mục Thiết kế:** `Đã thu mục Thiết kế − Chi phí gốc mục Thiết kế`.

### Tính riêng mục Thi công (với công trình Trọn gói)

- **Giá trị mục Thi công (gồm phát sinh):** `construction_contract_value` + tổng `project_extras.amount` (`scope = 'CONSTRUCTION'`, `entry_type = 'REVENUE_INCREASE'`) − tổng `REVENUE_DECREASE`.
- **Đã thu mục Thi công:** Tổng `project_payments.amount` có `scope = 'CONSTRUCTION'` (cộng `scope = 'EXTRA'` nếu thu riêng phần phát sinh thi công).
- **Chi phí gốc mục Thi công:** Tổng `project_materials.amount` + tổng `project_labors.amount` + tổng `project_extras.amount` (`scope = 'CONSTRUCTION'`, `entry_type = 'COST'`).
- **Lợi nhuận mục Thi công:** `Đã thu mục Thi công − Chi phí gốc mục Thi công`.

### Tính tổng gói (Toàn công trình)

- **Tổng giá trị công trình:** `Giá trị mục Thiết kế + Giá trị mục Thi công`.
- **Tổng đã thu:** Tổng toàn bộ `project_payments.amount` của công trình.
- **Tổng công nợ còn phải thu:** `Tổng giá trị công trình − Tổng đã thu`.
- **Tổng tiền gốc bỏ ra:** `Chi phí gốc mục Thiết kế + Chi phí gốc mục Thi công`.
- **Lợi nhuận tổng gói:** `Tổng đã thu − Tổng tiền gốc bỏ ra`.

### Đối chiếu lợi nhuận toàn công ty theo kỳ

- **Lợi nhuận toàn công ty (tháng/năm):** Tổng `Lợi nhuận tổng gói` của các công trình trong kỳ − Tổng `payrolls.total_salary` (quỹ lương nhân viên nội bộ trong kỳ).
