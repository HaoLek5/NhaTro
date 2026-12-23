# Đặc tả Nghiệp vụ MVP (Chốt Phạm vi)

Tài liệu này chốt chính thức phạm vi nghiệp vụ cho phiên bản **MVP v1.0** của hệ thống **NhaTro**, được tinh gọn từ khảo sát ứng dụng MONA House.

---

## 1. Mục tiêu của bản MVP

Tập trung giải quyết trọn vẹn **chu trình vận hành & thu tiền hàng tháng** của chủ nhà trọ nhỏ và vừa (1–50 phòng) với trải nghiệm nhanh, gọn, hỗ trợ tốt trên cả máy tính và điện thoại:

`Tạo Nhà & Phòng` → `Nhận khách vào ở` → `Chốt điện nước` → `Lập hoá đơn + VietQR` → `Gửi link qua Zalo` → `Ghi nhận thu tiền & Xem thu chi`

---

## 2. Phạm vi Tính năng MVP

### 2.1. Tài khoản Chủ nhà & Cấu hình VietQR
- Đăng ký, đăng nhập, đăng xuất (1 vai trò duy nhất: **Chủ nhà**).
- Cập nhật thông tin cá nhân (`Họ tên`, `SĐT/Zalo`) và thông tin **Tài khoản ngân hàng nhận tiền** (`Mã ngân hàng`, `Số tài khoản`, `Tên chủ tài khoản không dấu`) để tự động sinh mã **VietQR** trên mọi hoá đơn.

### 2.2. Quản lý Nhà trọ (`Properties`) & Phòng (`Rooms`)
- **Nhà trọ**:
  - Thông tin: `Tên nhà`, `Địa chỉ`, `Ghi chú nội bộ`.
  - Đơn giá dịch vụ mặc định cấp Nhà:
    - `Giá điện` (đ/kWh)
    - `Giá nước` theo 1 trong 3 chế độ: `Khoán` (đ/phòng/tháng), `Theo người` (đ/người/tháng), `Theo khối` (đ/m³)
    - `Internet` (đ/phòng), `Rác` (đ/phòng), `Phí dịch vụ` (đ/phòng), `Giữ xe máy` (đ/chiếc)
  - `Hạn đóng tiền`: `Cuối tháng` (`0`) hoặc `Ngày 1..28` hàng tháng.
- **Phòng**:
  - Tạo lẻ hoặc **tạo nhanh hàng loạt theo tầng** (vd: tầng 1 → `101, 102, 103`).
  - Trạng thái phòng: `Trống` (`vacant`), `Đang thuê` (`occupied`), `Bảo trì` (`maintenance`).
  - Bộ lọc nhanh theo Nhà và Trạng thái phòng.

### 2.3. Khách thuê (`Tenants`) & Lần thuê (`Leases`)
- **Nhận khách (Check-in)** tại phòng trống:
  - Thông tin khách: `Họ tên *`, `SĐT/Zalo`, `Số CCCD`, `Ghi chú`.
  - Thông tin thuê: `Ngày vào ở *`, `Ngày hết hạn hợp đồng` (preset: 6 tháng / 1 năm / Không hạn), `Giá thuê chốt/tháng`, `Tiền cọc đã nhận`, `Tổng số người ở` (dùng tính nước `Theo người`), `Số xe máy`.
  - Tuỳ chọn ghi đè đơn giá dịch vụ riêng cho khách (`service_overrides`, vd miễn phí internet = `0`).
  - Tự động chuyển trạng thái phòng sang `Đang thuê`.
- **Trả phòng (Check-out)**:
  - Ghi nhận `Ngày trả phòng`, đóng phiên thuê (`moved_out`), đưa phòng về trạng thái `Trống`.
  - Giữ nguyên toàn bộ lịch sử hoá đơn & thanh toán cũ của phiên thuê.

### 2.4. Chốt chỉ số Điện / Nước (`Meter Readings`)
- Chọn `Nhà` và `Kỳ (YYYY-MM)` để nhập hàng loạt chỉ số điện/nước cho các phòng đang thuê.
- Tự động nạp chỉ số mới của kỳ trước làm `Số cũ` của kỳ này.
- Kiểm tra hợp lệ: `Số mới >= Số cũ`.

### 2.5. Hoá đơn hàng tháng (`Invoices`) & Cổng khách thuê (`/hd/[slug]`)
- **Gộp 1 hoá đơn duy nhất / phòng / kỳ** gồm: Tiền phòng + Điện + Nước + Dịch vụ cố định + Giữ xe.
- **Quy tắc tính toán**:
  - `Tiền phòng`: Đủ tháng hoặc tính theo tỷ lệ ngày ở (`proration = số_ngày_ở / tổng_ngày_tháng`, làm tròn nghìn đồng) cho tháng vào/ra giữa tháng.
  - `Tiền điện`: `(elec_new - elec_old) × elec_price`.
  - `Tiền nước`:
    - `fixed`: `water_price`
    - `per_person`: `occupants_count × water_price`
    - `per_m3`: `(water_new - water_old) × water_price`
  - `Giữ xe`: `motorbike_count × motorbike_fee`.
- **Chỉnh sửa linh hoạt**: Cho phép thêm/sửa/xoá từng dòng khoản thu (`invoice_items`) trực tiếp trên hoá đơn (vd thêm phụ phí sửa khoá, giảm giá tháng đầu) và tự động tính lại `total_amount`.
- **Cổng xem hoá đơn công khai (`/hd/[slug]`)**:
  - Khách mở trực tiếp không cần đăng nhập (tối ưu hiển thị trên trình duyệt Zalo di động).
  - Hiển thị chi tiết các dòng khoản thu, tổng tiền, đã trả, còn thiếu, hạn thanh toán.
  - Tự động hiển thị **ảnh mã VietQR** (`img.vietqr.io`) điền sẵn STK, số tiền còn thiếu và nội dung chuyển khoản (`transfer_code`, vd `P101-T12`).
  - Nút **In / Lưu PDF**.
- **Nhắc nợ Zalo thủ công**: Nút **Sao chép tin nhắn** sinh sẵn nội dung mẫu gồm tên khách, phòng, tổng tiền, còn thiếu, hạn trả và link `/hd/[slug]` để chủ dán gửi Zalo trong 1 chạm.

### 2.6. Thu tiền (`Payments`), Sổ Chi (`Expenses`) & Báo cáo Tổng quan
- **Thu tiền**:
  - Ghi nhận phiếu thu gắn trực tiếp vào `invoice_id` (`Số tiền`, `Ngày thu`, `Hình thức`: Tiền mặt / Chuyển khoản / QR / Khác, `Ghi chú`).
  - Hỗ trợ **trả một phần** (`partial`) hoặc **trả đủ** (`paid`).
  - Cho phép **Huỷ phiếu thu** (tự động tính lại `paid_amount` và trạng thái hoá đơn).
  - Tự động hiển thị trạng thái `Quá hạn` (`overdue`) khi quá `due_date` mà chưa thanh toán đủ.
- **Sổ chi (`Expenses`)**:
  - Ghi nhận chi phí vận hành/sửa chữa theo Nhà, Phòng hoặc Chi chung (`Nội dung`, `Số tiền`, `Ngày chi`).
- **Dashboard Tổng quan**:
  - KPI tháng đang chọn: Tỷ lệ lấp đầy (`Đang thuê / Tổng phòng`), Tổng phải thu, Đã thu, Còn nợ, Tổng chi, Lời/lỗ (`Đã thu − Tổng chi`).
  - Danh sách hành động nhanh: Phòng chưa đóng tiền / quá hạn, Hợp đồng sắp hết hạn trong 30 ngày.

---

## 3. Nguyên tắc Giao diện & Trải nghiệm (UI/UX bám sát MONA House)

Dù phạm vi dữ liệu tinh gọn ở mức MVP, toàn bộ giao diện, luồng thao tác và cách diễn đạt tiếng Việt bắt buộc **bám sát MONA House nhất có thể**:

1. **Ngôn ngữ & Giọng điệu**: Tiếng Việt tự nhiên, gần gũi với chủ trọ (xưng hô cá nhân hoá `Anh`/`Chị` sau onboarding, nhãn nút rõ nghĩa như `Ghi điện / nước`, `Ghi tiền khách trả`, `Cho rời phòng`, `Sao chép tin`).
2. **Bố cục Điều hướng (App Shell)**:
   - Topbar gọn: Nút mở Drawer Menu, Logo, ô Tìm kiếm nhanh (tìm theo số phòng, tên khách, SĐT, mã chuyển khoản), Menu tài khoản (`Cài đặt`, `Đăng xuất`).
   - Drawer Menu bên trái gọn gàng gồm các phân hệ MVP (`Quản lý nhà`, `Thu chi`, `Báo cáo`, `Cài đặt`).
3. **Màn hình trung tâm — Quản lý Nhà & Phòng (`/nha`)**:
   - Thanh chọn kỳ (`Xem kỳ T12/2026`) + dải thống kê nhanh (số phòng đang thuê/trống, tỷ lệ lấp đầy %, đã thu, còn nợ).
   - Bộ lọc trạng thái (`Tất cả`, `Đang thuê`, `Trống`, `Gần hết hạn`) + lưới thẻ phòng nhóm theo tầng với **Legend màu trạng thái trực quan**: `Đã trả`, `Chờ thu`, `Quá hạn`, `Chưa lập HĐ`, `Trống`, `Bảo trì`.
   - Bấm vào từng phòng mở giao diện chi tiết trực tiếp (master-detail / panel) với đầy đủ thao tác nhanh: `Thêm khách` (form 2 bước), `Ghi điện / nước`, `Ghi tiền khách trả`, `Mở hoá đơn`, `Sửa phòng`, `Cho rời phòng`.
4. **Luồng Chốt điện/nước hàng loạt**: Hiển thị danh sách phòng theo tầng, tự điền sẵn số kỳ trước, nhập số mới hiển thị ngay sản lượng tiêu thụ và thành tiền ước tính trước khi bấm lưu lập hoá đơn.
5. **Hoá đơn & Cổng khách `/hd/[slug]`**:
   - Hiển thị mốc trạng thái trực quan (`Đã tạo hoá đơn` → `Chờ thanh toán` / `Trả một phần` → `Đã trả`).
   - Cho phép chỉnh sửa/thêm/xoá từng dòng khoản thu trực tiếp (inline).
   - Trang `/hd/[slug]` tối ưu tuyệt đối cho màn hình điện thoại mở từ Zalo: mã **VietQR** lớn, dễ quét, rõ số tiền còn thiếu, nội dung chuyển khoản và nút `In / Lưu PDF`.

---

## 4. Tính năng Hoãn sang Phase 2 & Phase 3 (Out of Scope MVP)

- **Phase 2**: Tích hợp Webhook **SePay** tự động đối soát QR, phân bổ thanh toán FIFO nhiều hoá đơn, Quản lý **Sự cố** (`/app/su-co`), Hợp đồng điện tử (ký canvas + CCCD) & Biên bản bàn giao tài sản, Trang đăng tin cho thuê công khai (`/cho-thue/[slug]`).
- **Phase 3**: Phân quyền nhân viên (**RBAC** 12 quyền), Phòng Dorm chia điện, Loại phòng 3 cấp, Mô hình Thuê lại (Sublease), Nhắc nợ tự động Zalo cá nhân / Zalo OA, Import Excel, Gói cước & Affiliate 20%, Audit Log.
