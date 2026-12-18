# Kế hoạch Thiết lập Prototype — Hệ thống ArchFlow

## 1. Mục tiêu & Ngữ cảnh dự án

### Mục tiêu của bản Prototype
* Xây dựng một ứng dụng web tương tác đầy đủ (**UI động, không cần backend thật**) mô phỏng toàn bộ nghiệp vụ của hệ thống quản lý thiết kế và thi công **ArchiFlow**.
* Giúp khách hàng **trực tiếp đăng nhập, bấm thử, thêm/sửa/xóa dữ liệu thực tế** trên đường link deploy sẵn ở **Vercel**, từ đó phản hồi, tinh chỉnh trải nghiệm và khai thác thêm yêu cầu mới trước khi phát triển backend chính thức.

### Tài liệu đầu vào có sẵn trong workspace (`archflow_frontend/`)
Coding Agent cần đọc toàn bộ các tệp sau trước khi bắt đầu khởi tạo code:
* `phan_tich_yeu_cau.md` — Bối cảnh bài toán, phạm vi người dùng và 10 điểm nghiệp vụ đã chốt với khách hàng.
* `mo_ta_chuc_nang_du_an.md` — Đặc tả chi tiết 4 module chức năng.
* `thiet_ke_co_so_du_lieu.md` — Cấu trúc 11 bảng dữ liệu (lưu ý phương án lưu danh sách vật liệu chi tiết trong cột `items` dạng JSON kèm `total_amount` ở bảng `project_materials`).
* `template_UI/image1.png` → `template_UI/image4.png` — 4 ảnh giao diện mẫu tham khảo trực tiếp cho phong cách thiết kế, bố cục thoáng và cách tổ chức thông tin.

---

## 2. Kiến trúc kỹ thuật cho Prototype (Tối ưu deploy Vercel)

* **Framework:** **React + TypeScript + Vite**
* **Styling & Icon:** **Tailwind CSS** + **Lucide React** (icon nét mảnh, đồng bộ phong cách tối giản kiến trúc).
* **Lưu trữ dữ liệu giả lập (Client-side Persistence):**
  * Dùng **React Context / Zustand** kết hợp **`localStorage`** với cấu trúc TypeScript bám sát 11 bảng trong `thiet_ke_co_so_du_lieu.md`.
  * Mọi thao tác của khách hàng (tạo công trình, thêm đợt tạm ứng, nhập bảng vật liệu JSON, chấm công, tạo tài khoản...) được lưu tức thì trên trình duyệt, tải lại trang (`F5`) không bị mất.
  * Tích hợp một nút nhỏ **"Khôi phục dữ liệu mẫu"** (Reset Demo Data) trong góc menu tài khoản để dễ dàng đưa hệ thống về trạng thái ban đầu sau khi khách hàng nhập thử.
* **Cấu hình định tuyến trên Vercel:** Thêm tệp `vercel.json` ở thư mục gốc (`rewrites` toàn bộ route về `/index.html` nếu dùng Vite SPA) để đảm bảo tải lại trang ở bất kỳ đường dẫn nào cũng không bị lỗi `404`.

---

## 3. Đề xuất quy mô & Kịch bản Mock Data

Dữ liệu mẫu phải mang tính thực tế của một studio kiến trúc nhỏ tại Việt Nam (đơn vị tiền tệ **VNĐ**, tên dự án và nhân sự quen thuộc), đủ phủ kín mọi trạng thái và trường hợp biên để khách hàng kiểm chứng ngay mà không bị quá tải.

| Thực thể / Bảng | Số lượng đề xuất | Mục đích demo & Kịch bản phủ kín |
| :--- | :--- | :--- |
| **Tài khoản (`users`)** | 2 tài khoản | 1 tài khoản chủ doanh nghiệp (`admin` / `123456`, có nút điền nhanh trên màn hình đăng nhập) và 1 tài khoản phụ đang hoạt động để demo danh sách tài khoản nội bộ. |
| **Nhân viên (`employees`)** | 6 nhân viên | Đại diện quy mô studio < 10 người (kiến trúc sư, họa viên, giám sát công trình, hành chính) với mức lương cứng và đơn giá tăng ca khác nhau. |
| **Chấm công (`attendances`)** | 2 tháng (tháng trước + tháng hiện tại) | Tháng trước đầy đủ dữ liệu để xem lịch sử; tháng hiện tại có đủ 4 trạng thái (`1 công`, `0.5 công`, `Nghỉ phép`, `Không lương`) và giờ tăng ca để khách hàng bấm thử. |
| **Bảng lương (`payrolls`)** | 1 kỳ đã chốt (tháng trước) + 1 kỳ tạm tính (tháng hiện tại) | Cho thấy luồng tính lương tự động từ chấm công, trạng thái đã chi trả và đối chiếu quỹ lương tháng trên Tổng quan. |
| **CTV thiết kế (`collaborators`)** | 5 CTV | Lưu tên và SĐT để demo chọn nhanh CTV có sẵn và thử tạo mới CTV ngay trong công trình. |
| **Công trình (`projects`)** | 6 công trình | **2 công trình Chỉ thiết kế** (1 Đang thực hiện, 1 Hoàn thành) và **4 công trình Trọn gói** (2 Đang thực hiện, 1 Đã bàn giao – còn công nợ, 1 Hoàn thành). |
| **Đợt tạm ứng (`project_payments`)** | 2–3 đợt / công trình | Phân rõ `scope` (`DESIGN`, `CONSTRUCTION`, `EXTRA`), có ngày tháng và % tạm ứng rõ ràng. |
| **Hạng mục vật liệu (`project_materials`)** | 3–4 hạng mục / công trình trọn gói | Ví dụ: *Phần thô*, *Điện nước*, *Hoàn thiện*; mỗi hạng mục chứa **3–5 dòng vật liệu chi tiết trong mảng JSON `items`** (`name`, `unit`, `quantity`, `unit_price`, `total_price`) và `total_amount` khớp tổng. |
| **Nhân công thuê ngoài (`project_labors`)** | 2–3 đầu việc / công trình trọn gói | Dữ liệu mẫu có dòng theo ngày công, dòng theo m² và một khoản chi cũ chỉ có thành tiền để thử luồng chuyển đổi. |
| **Phát sinh (`project_extras`)** | 2–3 khoản / công trình trọn gói | Phủ đủ 3 loại: `REVENUE_INCREASE` (thêm hạng mục), `REVENUE_DECREASE` (giảm trừ), `COST` (vận chuyển, bốc xếp, hoa hồng) để chứng minh không làm đổi hợp đồng gốc. |

---

## 4. Phạm vi chức năng cần demo đầy đủ (4 Module)

### Module 1: Xác thực & Quản lý Tài khoản
* **Đăng nhập nội bộ:** Giao diện tối giản, không có nút tự đăng ký công khai; bổ sung nút **"Dùng tài khoản demo"** để khách hàng vào trải nghiệm trong 1 chạm.
* **Quản lý tài khoản:** Xem danh sách tài khoản, tạo thêm tài khoản nội bộ mới (tên đăng nhập, họ tên, mật khẩu), đổi mật khẩu hoặc bật/khóa trạng thái hoạt động.

### Module 2: Quản lý Công trình (Trọng tâm demo)
* **Danh sách công trình:** Hiển thị thoáng theo từng dòng (tối đa 3 điểm nhìn: Tên & khách hàng / Thanh tiến độ thu tiền / Trạng thái công nợ), lọc nhanh theo *Tất cả*, *Chỉ thiết kế*, *Trọn gói*, *Còn công nợ* và ô tìm kiếm.
* **Khởi tạo linh hoạt:** Modal/Form tạo mới chỉ yêu cầu *Tên công trình* và *Hình thức* (*Chỉ thiết kế* hoặc *Trọn gói*); các trường khác (giá trị hợp đồng, bên giao việc, ngày bắt đầu) đều cho phép để trống và bổ sung sau.
* **Chi tiết công trình (Bố cục 2 cột):**
  * **Cột trái (Thao tác theo từng mục):**
    * Với công trình **Trọn gói**, tách rõ 2 cụm/tab **Mục Thiết kế** (giống hệt công trình *Chỉ thiết kế*: giá trị thiết kế, các đợt tạm ứng, chọn/tạo mới CTV + nhập thẳng chi phí) và **Mục Thi công** (giá trị hợp đồng gốc, các đợt tạm ứng theo % hoặc số tiền, bảng hạng mục vật liệu, bảng nhân công thuê ngoài) kèm mục **Phát sinh** tách riêng.
    * **Form nhập vật liệu theo hạng mục:** Khi bấm thêm/sửa vật liệu của 1 hạng mục, hiển thị form nhập theo từng hàng gồm `Tên vật liệu | Đơn vị tính | Số lượng | Đơn giá | Tổng giá` (tự động nhân `Số lượng × Đơn giá`, tự động cộng `total_amount` cho hạng mục và lưu mảng JSON `items`). Có sẵn các nút gợi ý nhanh hạng mục/đầu việc trên giao diện (chọn hoặc gõ tay).
    * **Form nhập chi phí nhân công** có hai lựa chọn theo ngày công hoặc theo m², với m² là mặc định. Người dùng nhập số lượng (tối đa hai chữ số thập phân) và đơn giá để xem thành tiền ngay. Khoản chi cũ có thể giữ số tiền đã ghi khi sửa thông tin hoặc chuyển sang một trong hai cách tính.
  * **Cột phải (Tóm tắt tài chính cố định):** Cập nhật theo thời gian thực ngay khi người dùng thêm/sửa dữ liệu, hiển thị rõ 3 khối số liệu: **Riêng mục Thiết kế**, **Riêng mục Thi công** (nếu là Trọn gói) và **Tổng toàn gói** (Giá trị, Đã thu, Tiền gốc bỏ ra, Công nợ còn lại, Lợi nhuận tạm tính).

### Module 3: Quản lý Nhân sự, Chấm công & Lương
* **Bảng chấm công theo tuần:** Chia theo từng tuần (`T2 – CN`) với ô nút bấm rộng rãi để tránh nhồi 31 cột nhỏ; bấm trực tiếp vào từng ô để xoay vòng nhanh `1 công → 0.5 công → Nghỉ phép (P) → Không lương (K)` và nhập nhanh giờ tăng ca ngay trên dòng.
* **Bảng lương tháng:** Tự động tổng hợp công thực tế + giờ tăng ca thành lương tháng; cho phép bấm *Chốt lương / Đánh dấu đã trả* và chuyển đổi xem lịch sử các tháng trước.
* **Hồ sơ nhân viên & Danh sách CTV:** Thêm/sửa/xóa nhân viên (lương cứng, công chuẩn, đơn giá OT) và quản lý danh sách CTV (*tên + SĐT*).

### Module 4: Tổng quan & Thống kê
* **Số liệu trọng tâm:** Đặt nổi bật *Lợi nhuận thực tế theo kỳ* (Tháng / Quý / Năm), kèm 3 chỉ số phân tách: *Thực thu*, *Tiền gốc công trình*, *Quỹ lương nội bộ*.
* **Danh sách hành động nhanh:** Hiển thị các công trình *Đã bàn giao – còn công nợ* kèm nút **"Ghi nhận thu"** cho phép thêm ngay 1 đợt thanh toán mới.
* **Tổng hợp công trình:** Thống kê nhanh số lượng công trình theo hình thức và trạng thái, kèm 1 biểu đồ thu – chi tối giản đơn sắc.
