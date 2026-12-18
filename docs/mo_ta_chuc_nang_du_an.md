# Mô tả Chức năng Dự án — Website Quản lý Thiết kế & Thi công

## Tổng quan kiến trúc module

| STT | Tên module                         | Phạm vi chức năng chính                                                                                                    |
| :-- | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------- |
| 1   | Xác thực & Quản lý tài khoản       | Đăng nhập hệ thống nội bộ và tạo thêm tài khoản người dùng từ bên trong hệ thống.                                          |
| 2   | Quản lý Nhân sự, Chấm công & Lương | Hồ sơ nhân viên nội bộ, chấm công bảng tháng, tính lương + tăng ca và danh sách CTV.                                       |
| 3   | Quản lý Công trình                 | Quản lý tập trung cả 2 hình thức (_Chỉ thiết kế_ và _Trọn gói_), theo dõi thu – chi, phát sinh và công nợ từng công trình. |
| 4   | Thống kê & Báo cáo                 | Tổng hợp công trình, công nợ, doanh thu, chi phí gốc, lợi nhuận và quỹ lương theo kỳ.                                      |

## Module 1: Xác thực & Quản lý Tài khoản

- **Đăng nhập hệ thống:** Yêu cầu tài khoản hợp lệ để truy cập toàn bộ dữ liệu nội bộ; không cung cấp màn hình tự đăng ký công khai.
- **Tạo thêm tài khoản nội bộ:** Người dùng sau khi đăng nhập có thể tạo thêm tài khoản mới cho nhân sự khác khi công ty mở rộng nhu cầu sử dụng.
- **Quản lý tài khoản cơ bản:** Xem danh sách tài khoản hiện có, đổi mật khẩu hoặc khóa/xóa tài khoản không còn sử dụng.

## Module 2: Quản lý Nhân sự, Chấm công & Lương

- **Quản lý nhân viên nội bộ:** Thêm, sửa, xóa hồ sơ nhân viên (quy mô dưới 10 người), thiết lập mức lương cứng theo ngày công và đơn giá tăng ca.
- **Bảng chấm công theo tháng:** Hiển thị dạng bảng ngày trong tháng cho toàn bộ nhân viên; chủ doanh nghiệp tích chọn nhanh từng ngày với 4 trạng thái (`1 công`, `0.5 công`, `Nghỉ phép`, `Nghỉ không lương`) và ghi nhận số giờ/ngày tăng ca.
- **Tính lương & lưu lịch sử bảng lương:** Tự động tổng hợp số ngày công thực tế và phần tăng ca để tính lương tháng cho từng nhân viên, lưu lại lịch sử bảng lương theo từng tháng.
- **Quản lý danh sách CTV (Cộng tác viên):** Lưu ngắn gọn **tên** và **số điện thoại**; hỗ trợ chọn nhanh hoặc tạo mới CTV ngay trong lúc nhập chi phí cho công trình thiết kế.

## Module 3: Quản lý Công trình (Gộp Thiết kế & Thi công)

### Nguyên tắc chung

- **Hỗ trợ 2 hình thức trong cùng một module:** Khi tạo hồ sơ công trình, người dùng chọn **Chỉ thiết kế** hoặc **Trọn gói (Thiết kế + Thi công)**.
- **Chỉnh sửa và bổ sung linh hoạt:** Toàn bộ các mục đi kèm hồ sơ công trình (các đợt tạm ứng, CTV, vật liệu, nhân công, phát sinh...) đều **không cố định số lượng**, **không bắt buộc nhập đầy đủ ngay khi khởi tạo** và có thể chỉnh sửa, bổ sung thêm bất cứ lúc nào trong quá trình triển khai.

### Thông tin chung của hồ sơ công trình

- Quản lý tên công trình, hình thức công trình (_Chỉ thiết kế_ / _Trọn gói_), ngày bắt đầu làm, thông tin bên giao việc (**tên và số điện thoại**).
- Quản lý trạng thái công trình: _Đang thực hiện_, _Đã bàn giao – còn công nợ_, _Hoàn thành_.

### Phần Thiết kế (có ở cả 2 hình thức)

- **Giá trị & các đợt tạm ứng thiết kế:** Nhập giá trị thiết kế và thêm/sửa linh hoạt từng đợt tạm ứng (số tiền + ngày tạm ứng).
- **CTV tham gia thiết kế:** Chọn CTV từ danh sách quản lý (hoặc tạo mới nhanh tại chỗ) và nhập trực tiếp số tiền chi trả cho từng CTV.

### Phần Thi công (hiển thị với công trình Trọn gói)

- **Hợp đồng gốc & các đợt tạm ứng:** Ghi nhận **giá trị hợp đồng thi công gốc** và thêm/sửa linh hoạt từng đợt tạm ứng (theo % hoặc số tiền + ngày tạm ứng).
- **Bảng nhập vật liệu:** Ghi nhận chi phí vật liệu theo từng hạng mục dưới dạng bảng; giao diện cung cấp sẵn các hạng mục gợi ý để nhập nhanh, mục chưa có cho phép gõ tay trực tiếp.
- **Bảng nhân công thuê ngoài** cho phép chọn đầu việc từ gợi ý hoặc nhập tên trực tiếp. Chọn tính **theo ngày công** hoặc **theo diện tích thi công (m²)**, mặc định theo m² khi thêm mới. Nhập số lượng và đơn giá để xem thành tiền, làm tròn đến đồng. Danh sách hiển thị số lượng, đơn giá và thành tiền để tiện đối chiếu. Khoản chi cũ dùng số tiền đã ghi cho đến khi người dùng chuyển sang cách tính theo đơn vị.
- **Mục Phát sinh (tách riêng):** Ghi nhận riêng các khoản thu/chi phát sinh tăng giảm và chi phí phát sinh tại công trình (vận chuyển, bốc xếp, hoa hồng...) mà **không làm thay đổi giá trị hợp đồng gốc**.

### Kiểm soát tài chính ngay trên từng công trình

- **Tổng tiền gốc bỏ ra** = Chi phí trả CTV thiết kế + Tiền nhập vật liệu thi công + Tiền thuê nhân công thi công + Chi phí phát sinh khác tại công trình.
- **Tổng tiền đã thu** = Tổng các đợt tạm ứng đã nhận (cả thiết kế, thi công và phần thu phát sinh nếu có).
- **Công nợ còn lại & Lợi nhuận công trình:** Tự động đối chiếu số tiền còn phải thu và chênh lệch giữa số tiền nhận được với tổng tiền gốc bỏ ra.
- **Lưu ý:** Nếu là công trình trọn gói thì bên trong chứa 2 mục thiết kế và thi công riêng (mục thiết kế gồm các thông tin như gói chỉ thiết kế). Thu chi của 2 mục này được tách riêng nhưng có thêm thông tin tổng hợp của cả gói bên dưới

## Module 4: Thống kê & Báo cáo

- **Thống kê công trình & công nợ:** Tổng hợp số lượng công trình theo hình thức (_Chỉ thiết kế_ / _Trọn gói_) và theo trạng thái; lọc nhanh các công trình đã bàn giao nhưng chưa thu hết tiền.
- **Thống kê doanh thu, chi phí & lợi nhuận:** Tổng hợp tiền gốc bỏ ra, số tiền thu về và lợi nhuận theo từng công trình và theo thời gian (tháng / quý / năm).
- **Thống kê quỹ lương nhân sự:** Tổng hợp tổng chi phí lương cứng và tăng ca của nhân viên nội bộ theo tháng để đối chiếu với kết quả kinh doanh chung của công ty.
