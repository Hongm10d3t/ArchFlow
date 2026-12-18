# Phân tích Yêu cầu — Website Quản lý Thiết kế & Thi công

## 1. Mục tiêu dự án

- Xây dựng hệ thống web nội bộ quản lý công trình thiết kế và thi công cho công ty kiến trúc quy mô nhỏ.
- Giảm thiểu các thao tác quản lý thủ công, phức tạp khi sử dụng Excel; hướng đến giao diện tinh gọn, trực quan và dễ sử dụng.

## 2. Phạm vi & Người dùng hệ thống

- **Mô hình vận hành:** Hệ thống nội bộ với số lượng người dùng ít; ở phiên bản hiện tại, phần lớn thao tác do **chủ doanh nghiệp** trực tiếp thực hiện và có toàn quyền sử dụng các chức năng.
- **Xác thực & Quản lý tài khoản:**. Không mở chức năng tự đăng ký công khai; người dùng sau khi đăng nhập vào hệ thống bằng tài khoản được cấp có thể **tạo thêm tài khoản khác** khi cần mở rộng người sử dụng.

## 3. Yêu cầu sơ bộ từ khách hàng

1. **Bảng chấm công & nhân sự:** Quản lý danh sách nhân viên nội bộ, chấm công và quản lý lương nhân viên.
2. **Quản lý công trình thiết kế:** Theo dõi tên công trình, bên giao việc thiết kế, số tiền thiết kế theo từng giai đoạn tạm ứng, danh sách cộng tác viên (CTV) tham gia và chi phí trả CTV trên mỗi công trình.
3. **Quản lý công trình thi công:** Theo dõi số tiền nhập vật liệu theo từng hạng mục vật liệu, số tiền tổng hợp đồng, số tiền tạm ứng theo % công trình trên mỗi đợt tạm ứng và tiền nhân công thuê ngoài trên mỗi công trình.
4. **Kiểm soát thu – chi công trình:** Kiểm soát số tiền gốc bỏ ra trên từng công trình và số tiền thực nhận khi hoàn thành công trình.
5. **Mốc thời gian rõ ràng:** Mỗi công trình thiết kế hoặc thi công cần ghi nhận rõ ngày bắt đầu làm và ngày tháng của từng đợt tạm ứng.
6. **Thống kê tổng hợp:** Thống kê theo các chiều cần thiết như lương nhân viên, tình trạng công trình, doanh thu và lợi nhuận.

## 4. Kết quả làm rõ yêu cầu sau khi trao đổi với khách hàng

| STT | Hạng mục làm rõ                              | Nội dung đã thống nhất                                                                                                                                                                                                                       |
| :-- | :------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Hình thức nhận dự án                         | Công ty chỉ có 2 hình thức: **Chỉ thiết kế** và **Trọn gói (Thiết kế + Thi công)** trong cùng một công trình.                                                                                                                                |
| 2   | Cách quản lý công trình trọn gói             | Quản lý chung trong **1 hồ sơ công trình** duy nhất (bao gồm cả phần thiết kế và phần thi công bên trong).                                                                                                                                   |
| 3   | Trạng thái công trình cần theo dõi thêm      | Theo dõi thêm trạng thái **Đã bàn giao nhưng chưa thu hết tiền (Còn công nợ)** bên cạnh các mốc ngày bắt đầu và ngày tạm ứng.                                                                                                                |
| 4   | Thông tin CTV và bên giao việc thiết kế      | Chỉ cần lưu **tên** và **số điện thoại**.                                                                                                                                                                                                    |
| 5   | Phạm vi dữ liệu công trình thiết kế          | Gồm tên công trình, bên giao việc, các đợt tạm ứng và chi phí CTV; **không cần** thêm trường thông tin khác.                                                                                                                                 |
| 6   | Xử lý phát sinh tăng/giảm khi thi công       | **Tách riêng mục "Phát sinh"** để thu/chi riêng, **giữ nguyên giá trị hợp đồng gốc**.                                                                                                                                                        |
| 7   | Phạm vi dữ liệu công trình thi công          | Gồm hạng mục vật liệu, nhân công thuê ngoài, các đợt tạm ứng và mục phát sinh; **không cần** thêm trường thông tin khác.                                                                                                                     |
| 8   | Cấu thành "Số tiền gốc bỏ ra" của công trình | Bao gồm 4 khoản: chi phí trả CTV thiết kế, tiền nhập vật liệu thi công, tiền thuê nhân công thi công, và chi phí phát sinh khác tại công trình (vận chuyển, bốc xếp, hoa hồng...). Không gộp lương nhân viên nội bộ vào tiền gốc công trình. |
| 9   | Cơ cấu lương nhân viên nội bộ                | Gồm **lương cứng theo số ngày công thực tế trong tháng** và **tăng ca / làm thêm giờ**.                                                                                                                                                      |
| 10  | Hình thức chấm công nhân viên                | Tích chọn từng ngày công (**1 công**, **0.5 công**, **nghỉ phép**, **nghỉ không lương**) trực tiếp trên bảng tháng.                                                                                                                          |
| 11  | Cách tính chi phí nhân công thuê ngoài       | Mỗi đầu việc tính theo **ngày công** hoặc **diện tích thi công (m²)**. Mặc định theo m². Thành tiền bằng số lượng nhân đơn giá và được làm tròn đến đồng. |

## 5. Định hướng phân chia module hệ thống

Do công ty chỉ có 2 hình thức là _Chỉ thiết kế_ và _Trọn gói_, hai module công trình ban đầu được gộp lại thành một module thống nhất là **Quản lý công trình**. Tổng thể hệ thống gồm **4 module**:

1. **Xác thực & Quản lý tài khoản**
2. **Quản lý nhân sự, chấm công & lương**
3. **Quản lý công trình (Thiết kế & Trọn gói)**
4. **Thống kê & Báo cáo**
