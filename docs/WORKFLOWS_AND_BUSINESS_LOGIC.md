# Tổng hợp Chi tiết Các Luồng Hoạt động & Nghiệp vụ — NhaTro

> Tài liệu này tổng hợp đầy đủ **8 luồng nghiệp vụ chính**, quy tắc tính toán, trạng thái dữ liệu và cách các phân hệ liên kết với nhau trong phiên bản hiện tại của dự án **NhaTro** (gồm **MVP v1.0 + Phase 2A + Phase 2B**, 16 bảng CSDL và 26 routes).

---

## 0. Bức tranh Tổng thể Vòng đời Vận hành

```mermaid
flowchart LR
    A["1. Thiết lập Nhà & Phòng\n(Đơn giá, Tài sản, Số điện đầu)"] --> B["2. Tìm khách & Giữ chỗ\n(/cho-thue -> /lich-hen -> Giữ chỗ)"]
    B --> C["3. Nhận phòng & Hợp đồng\n(Check-in 2 bước -> Ký điện tử)"]
    C --> D["4. Chốt Điện/Nước cuối kỳ\n(/nha/[id]/dien-nuoc)"]
    D --> E["5. Lập Hoá đơn + VietQR\n(/hoa-don -> /hd/[slug])"]
    E --> F["6. Nhắc Zalo & Thu tiền\n(Thủ công hoặc SePay Webhook)"]
    F --> G["7. Thu chi & Báo cáo\n(/thu-chi & /bao-cao)"]
    E -.-> H["Khách báo hỏng\n(/hd/[slug] -> /su-co)"]
```

---

## 1. Luồng Xác thực, Onboarding & Cài đặt Thanh toán

### Các màn hình & route liên quan
- `/register`, `/login`, `/onboarding/profile`, `/app/cai-dat`, `/api/auth/clear-session`

### Cách hoạt động
1. **Đăng ký & Đăng nhập**:
   - Mật khẩu được băm bằng `bcryptjs` (`salt = 10`).
   - Phiên đăng nhập lưu trong cookie `nhatro_session` ký bằng JWT `HS256` (`jose`), cờ `httpOnly`, `sameSite: lax`, thời hạn 30 ngày.
   - `src/middleware.ts` bảo vệ mọi route bắt đầu bằng `/app/*` và `/onboarding/*`.
   - Nếu cookie còn tồn tại nhưng user không còn trong CSDL (ví dụ sau khi reset DB), `requireUser()` tự chuyển hướng sang `GET /api/auth/clear-session` để xoá sạch cookie cũ và đưa về `/login` (tránh vòng lặp redirect).
2. **Onboarding cá nhân hoá (`/onboarding/profile`)**:
   - Tài khoản mới (`onboardingCompleted = false`) được dẫn qua bước chọn `Tên gọi ngắn`, `Xưng hô (Anh/Chị)` và `Họ tên đầy đủ` (in trên hợp đồng/hoá đơn).
   - Có banner **xem trước câu chào trực tiếp** giống MONA House; lưu xong đổi `onboardingCompleted = true` và vào `/app/nha`.
3. **Cài đặt VietQR & SePay (`/app/cai-dat`)**:
   - **Tab Thông tin chủ nhà**: Sửa tên gọi, xưng hô, họ tên đầy đủ, SĐT/Zalo.
   - **Tab Tài khoản NH & VietQR**: Chọn ngân hàng, nhập STK và tên chủ TK (tự chuẩn hoá **in hoa không dấu** bằng `normalizeAccountName`), hiển thị ngay **ảnh mã VietQR xem trước** (`img.vietqr.io`) để quét thử.
   - **Cấu hình SePay Webhook**: Hiển thị Webhook URL (`<APP_URL>/api/sepay/webhook`), nút `Tạo mã ngẫu nhiên` sinh `sepayApiKey` duy nhất và lưu vào bảng `users`.

---

## 2. Luồng Quản lý Nhà trọ, Phòng & Tài sản phòng

### Các màn hình & route liên quan
- `/app/nha`, `/app/nha/them`, `/app/nha/[id]/sua`, Slide-over Chi tiết phòng

### Nghiệp vụ chi tiết
1. **Cấu hình cấp Nhà (`properties`)**:
   - Khai báo tên nhà, địa chỉ, ghi chú nội bộ và bộ **đơn giá dịch vụ mặc định**: Điện (đ/kWh), Nước theo 3 chế độ (`Khoán/phòng`, `Theo người`, `Theo khối m³`), Internet, Rác, Phí dịch vụ, Giữ xe máy (đ/chiếc), và **Hạn đóng tiền** (`0` = cuối tháng, hoặc `Ngày 1..28`).
   - **Xoá nhà an toàn**: Chỉ cho soft-delete (`deleted_at = NOW()`) khi nhà **không còn phòng nào đang thuê**.
2. **Quản lý Phòng theo tầng (`rooms`)**:
   - Hỗ trợ **Tạo nhanh nhiều phòng theo tầng** (từ tầng, số tầng, số phòng/tầng, tiền tố mã, giá mặc định — có preview danh sách mã trước khi tạo) hoặc **Tự gõ 1 phòng**.
   - **5 màu trạng thái phòng chuẩn MONA House** trên lưới `/app/nha`:
     - 🟢 **Đã trả**: Phòng đang thuê và hoá đơn kỳ hiện tại có `status = paid`.
     - 🟡 **Chờ thu**: Hoá đơn kỳ hiện tại `unpaid` hoặc `partial`.
     - 🔴 **Quá hạn**: Hoá đơn kỳ hiện tại `overdue`.
     - 🔵 **Chưa lập HĐ**: Phòng đang thuê nhưng chưa lập hoá đơn kỳ hiện tại.
     - ⚪ **Trống** (hoặc hiển thị nhãn cam **Đang giữ chỗ**) · ⚫ **Bảo trì**.
   - **Chỉ số điện / nước ban đầu (`initial_elec`, `initial_water`)**: Mỗi phòng lưu mốc đầu kỳ để tháng đầu tiên không bị tính từ `0`.
3. **Tài sản cố định của phòng (`room_assets`)**:
   - Quản lý ngay trong tab **Tài sản** của Slide-over phòng với **16 món gợi ý nhanh** (Máy lạnh, Remote, Máy nước nóng, Tủ lạnh, Giường, Nệm, Chìa khoá phòng...).
   - Danh sách này tự động được trộn vào **Điều 6 của Hợp đồng thuê** để đối chiếu khi trả phòng.

---

## 3. Luồng Tìm khách Công khai, Lịch hẹn & Đặt cọc Giữ chỗ

### Các màn hình & route liên quan
- `/app/phong/[id]/cho-thue`, `/cho-thue/[slug]` (công khai), `/app/lich-hen`, tab `Giữ chỗ` trong Slide-over phòng

### Cách hoạt động
1. **Đăng phòng tìm khách (`/app/phong/[id]/cho-thue`)**:
   - Chủ bật công tắc công khai, chọn `slug` thân thiện (vd `phong-202-abc123`), diện tích, số người ở tối đa, tiền cọc, 13 tiện ích nổi bật, link Google Maps và SĐT liên hệ.
   - Giá phòng và đơn giá điện/nước trên trang công khai **tự đồng bộ** từ `rooms` và `properties`.
2. **Khách xem phòng & Đặt lịch hẹn (`/cho-thue/[slug]` → `/app/lich-hen`)**:
   - Khách mở link chia sẻ trên Facebook/Zalo (không cần đăng nhập), xem đủ thông số/chi phí và điền form **Đặt lịch hẹn xem phòng** (`Họ tên`, `SĐT`, `Thời gian hẹn`, `Ghi chú`).
   - Lịch hẹn đổ ngay về `/app/lich-hen` với trạng thái `pending`; chủ nhà bấm `Xác nhận` → `Đã xem xong` (hoặc `Huỷ`).
3. **Đặt cọc giữ chỗ (`room_reservations`)**:
   - Sau khi xem phòng, nếu khách cọc giữ phòng trống, chủ vào Slide-over phòng → tab **Giữ chỗ** ghi nhận người cọc, SĐT, số tiền cọc, ngày nhận và ngày hẹn vào ở.
   - Thẻ phòng trên `/app/nha` hiện nhãn **`Đang giữ chỗ · <Tên khách>`**. Khi khách chính thức nhận phòng (Check-in), phiếu giữ chỗ tự động chuyển sang `converted`.

---

## 4. Luồng Vòng đời Khách thuê (Nhận phòng, Chuyển phòng & Trả phòng)

### Các màn hình & route liên quan
- Slide-over Chi tiết phòng trên `/app/nha`, danh sách khách tại `/app/khach-thue`

### Cách hoạt động
1. **Nhận khách vào ở — Check-in 2 bước (`checkInTenantAction`)**:
   - **Bước 1**: Nhập hồ sơ khách (`Họ tên *`, `SĐT/Zalo`, `Số CCCD`, `Ghi chú riêng`).
   - **Bước 2**: Nhập thông tin thuê (`Ngày vào ở *`, `Hạn hợp đồng` có preset 6 tháng / 1 năm / 2 năm / Không hạn, `Tiền phòng`, `Tiền cọc` có preset 0 / 1 / 2 tháng, `Số người ở`, `Số xe máy`, **`Số điện/nước bàn giao`**, và **Ghi đè phí riêng** cho Internet/Rác/Dịch vụ — để trống = kế thừa nhà, nhập `0` = miễn phí).
   - Chạy trong `prisma.$transaction`: tạo `Tenant` + tạo `Lease (active)` + cập nhật `Room (occupied, initialElec, initialWater)` + đánh dấu `RoomReservation (converted)`.
2. **Chuyển phòng (`transferRoomAction`)**:
   - Chọn 1 phòng đang `vacant` trong cùng nhà, ngày chuyển và giá phòng mới.
   - Trong 1 transaction: đóng `Lease` cũ (`moved_out`), trả phòng cũ về `vacant`, mở `Lease` mới ở phòng đích (giữ nguyên tiền cọc, số người, số xe, hạn HĐ & ghi đè dịch vụ), đổi phòng đích sang `occupied`.
3. **Cho rời phòng — Check-out (`checkOutTenantAction`)**:
   - Chọn ngày rời thực tế → đóng `Lease (moved_out)` và trả `Room` về `vacant` trong transaction.
   - Toàn bộ lịch sử hoá đơn & phiếu thu cũ được giữ nguyên để đối chiếu kế toán.

---

## 5. Luồng Hợp đồng Thuê & Ký Điện tử (HTML5 Canvas + CCCD)

### Các màn hình & route liên quan
- `/app/hop-dong`, `/app/hop-dong/[id]`, `/ky-hop-dong/[token]` (công khai)

### Cách hoạt động
1. **Lập hợp đồng (`/app/hop-dong`)**:
   - Chọn phòng đang thuê → hệ thống tự động trộn 8 mục hợp đồng chuẩn (Bên A, Bên B, Phòng & thời hạn, Giá thuê & cọc, Điện nước, **Danh mục tài sản phòng**, Trách nhiệm hai bên, Thoả thuận bổ sung) và sinh **Mã xác thực 12 ký tự** (`XXXX XXXX XXXX`).
2. **2 luồng ký kết linh hoạt trên `/app/hop-dong/[id]`**:
   - **Luồng Ký điện tử**:
     1. Chủ nhà ký tay trực tiếp trên khung **HTML5 Canvas** (hỗ trợ chuột & cảm ứng) → bấm `Ký Bên A & Tạo link gửi khách`.
     2. Trạng thái chuyển `draft` → `pending_signature`, sinh link công khai `/ky-hop-dong/[token]` có hiệu lực **7 ngày**.
     3. Khách mở link, nhập **4 số cuối CCCD** để xác thực (nếu hồ sơ có lưu CCCD), đọc toàn văn + chữ ký Bên A, rồi ký tay Bên B trên canvas → trạng thái chuyển **`signed`**!
   - **Luồng Ký giấy**: Bấm `In / Lưu PDF` in ra ký tay → bấm `Hai bên đã ký giấy` để chuyển thẳng sang **`signed`**.

---

## 6. Luồng Chốt Điện/Nước & Lập Hoá đơn Gộp hàng tháng

### Các màn hình & route liên quan
- `/app/nha/[id]/dien-nuoc`, `/app/hoa-don`, `/app/hoa-don/[id]`

### Quy tắc tính toán lõi (`src/lib/calculations.ts`)
1. **Chốt chỉ số hàng loạt (`/app/nha/[id]/dien-nuoc`)**:
   - Liệt kê tất cả phòng nhóm theo tầng cho kỳ `YYYY-MM`.
   - `Số cũ` tự động lấy từ `số mới` của kỳ trước; nếu là tháng đầu tiên, tự động lấy từ **`rooms.initial_elec` / `rooms.initial_water`**.
   - Validate chặt `số mới >= số cũ`, hiển thị ngay tiêu thụ (`kWh` / `m³`) và thành tiền ước tính.
   - Hỗ trợ 2 nút: `Chỉ lưu chỉ số` hoặc **`Lưu & Lập hoá đơn kỳ này`** (tự bỏ qua các phòng đã lập hoá đơn kỳ đó để tránh trùng).
2. **Công thức sinh dòng hoá đơn gộp (`buildInvoiceDraftItems`)**:
   - **Tiền phòng**: Nếu khách vào ở giữa tháng của kỳ đang lập (`moveInDay > 1`), tự tính proration:
     $$\text{Tiền phòng} = \text{round}_{1000}\left(\text{monthlyRent} \times \frac{\text{tổng ngày tháng} - \text{ngày vào} + 1}{\text{tổng ngày tháng}}\right)$$
     Ngược lại thu đủ tháng.
   - **Tiền điện**: $(\text{elecNew} - \text{elecOld}) \times \text{elecPrice}$.
   - **Tiền nước** theo 3 chế độ của nhà:
     - `fixed`: `waterPrice`
     - `per_person`: `occupantsCount × waterPrice`
     - `per_m3`: `(waterNew - waterOld) × waterPrice`
   - **Dịch vụ cố định**: Lấy từ `lease.serviceOverrides` nếu có, ngược lại kế thừa `properties` (`internetFee`, `trashFee`, `serviceFee`).
   - **Giữ xe máy**: `motorbikeCount × motorbikeFee`.
   - **Mã chuyển khoản**: Tự sinh chuẩn `P<MÃ_PHÒNG>-T<THÁNG>` (vd `P101-T12`).
3. **Chỉnh sửa linh hoạt (`/app/hoa-don/[id]`)**:
   - Cho phép bấm `Sửa hoá đơn` để thêm phụ phí / giảm trừ, sửa số lượng/đơn giá hoặc xoá dòng trực tiếp; hệ thống tự tính lại `totalAmount` và trạng thái hoá đơn.

---

## 7. Luồng Cổng Hoá đơn Công khai (`/hd/[slug]`), Nhắc Zalo & Báo Sự cố

### Các màn hình & route liên quan
- `/hd/[slug]` (công khai), `/app/nhac-zalo`, `/app/su-co`

### Cách hoạt động
1. **Cổng khách thuê (`/hd/[slug]`)**:
   - Không cần đăng nhập, tối ưu giao diện mobile cho trình duyệt trong Zalo.
   - Hiển thị chi tiết khoản thu, tổng cộng, đã trả, **còn thiếu**, hạn trả, **mã VietQR** điền sẵn đúng số tiền còn thiếu & `transferCode`, nút `In / Lưu PDF`.
   - Nếu chủ gửi nhầm link, có nút **`Đổi link`** trong `/app/hoa-don/[id]` để thu hồi slug cũ.
2. **Nhắc Zalo hàng loạt (`/app/nhac-zalo`)**:
   - Gom toàn bộ phòng còn nợ trong kỳ (`unpaid`, `partial`, `overdue`).
   - Bấm **`Chép tin gửi Zalo`** sẽ copy sẵn tin nhắn đầy đủ (tên khách, phòng, tổng/còn thiếu, hạn trả, STK, nội dung CK, link `/hd/[slug]`) và tự động lưu mốc thời gian `zalo_reminded_at` (`Đã nhắc lúc...`). Hỗ trợ nút **`Chép tất cả`**.
3. **Quản lý Sự cố (`/app/su-co`)**:
   - Khách bấm **`Báo hư hỏng / Sự cố phòng`** ngay dưới hoá đơn `/hd/[slug]` → tạo bản ghi `Issue (reportedSource = tenant_portal, status = open)` đổ thẳng vào `/app/su-co`.
   - Chủ cũng có thể tự bấm `+ Ghi sự cố` nội bộ, theo dõi trên 2 tab `Chưa xong` / `Đã xong` và bấm `Đánh dấu xong` / `Mở lại`.

---

## 8. Luồng Thu tiền, SePay Webhook, Sổ Thu Chi & Báo cáo Tổng quan

### Các màn hình & route liên quan
- `/app/hoa-don/[id]`, `/api/sepay/webhook`, `/app/thu-chi`, `/app/bao-cao`

### Cách hoạt động
1. **Thu tiền thủ công (trong `/app/hoa-don/[id]` hoặc `/app/thu-chi`)**:
   - Ghi nhận phiếu thu (`payments`) gắn vào `invoice_id` (hỗ trợ **trả 1 phần** hoặc **trả đủ**).
   - Chạy trong `prisma.$transaction`: tạo phiếu thu → cộng tổng các phiếu `completed` của hoá đơn → cập nhật `invoices.paidAmount` và suy ra trạng thái mới (`paid` / `partial` / `overdue` / `unpaid`).
   - Khi trả 1 phần, **số tiền trên mã VietQR ở `/hd/[slug]` tự động giảm xuống đúng phần còn thiếu**.
   - **Huỷ phiếu thu**: Đổi `payment.status = cancelled` và tự hoàn lại công nợ cho hoá đơn trong cùng transaction.
2. **Đối soát tự động qua SePay Webhook (`POST /api/sepay/webhook`)**:
   - Xác thực header `Authorization: Apikey <sepayApiKey>` để định danh đúng chủ nhà (`owner_id`).
   - Bỏ qua giao dịch tiền ra (`transferType !== "in"`).
   - **Chống trùng (Idempotency)**: Kiểm tra `payments.external_tx_id` (`sepay_<id>`). Nếu đã xử lý thì trả về `{ ok: true, duplicate: true }`, tuyệt đối không cộng tiền 2 lần.
   - Khớp `content` chuyển khoản với `transferCode` của các hoá đơn chưa trả đủ (chuẩn hoá bỏ dấu gạch ngang & khoảng trắng, ưu tiên mã dài trước để tránh khớp nhầm `P101` với `P1010`).
   - Ghi phiếu thu `source = "sepay_webhook"` và cập nhật trạng thái hoá đơn trong transaction.
3. **Sổ Thu chi (`/app/thu-chi`) & Báo cáo Tổng quan (`/app/bao-cao`)**:
   - `/app/thu-chi`: Theo dõi 4 KPI tháng (`Thu`, `Chi`, `Thu − Chi`, `Còn nợ`), danh sách `Phòng cần thu` (1 chạm mở modal thu tiền), modal `+ Thu tiền` / `- Ghi chi` (`expenses` gắn theo nhà hoặc chi chung) và sổ giao dịch hợp nhất.
   - `/app/bao-cao`: 6 KPI tổng hợp (`Tỷ lệ lấp đầy`, `Doanh thu lập`, `Đã thu & % thu`, `Còn nợ`, `Chi phí vận hành`, `Lời / Lỗ`), bảng hiệu quả theo từng nhà, danh sách **Phòng chưa đóng đủ** và danh sách **Hợp đồng sắp hết hạn trong 30 ngày**.

---

## 9. Quy tắc Bảo mật, Toàn vẹn Dữ liệu & Kiểm thử

| Hạng mục | Cơ chế áp dụng trong hệ thống |
| :--- | :--- |
| **Cô lập dữ liệu (Multi-tenant)** | 100% truy vấn và Server Actions đều lấy `ownerId` từ JWT session (không tin ID từ client) và lọc `where: { ownerId }` |
| **Toàn vẹn tài chính** | Mọi thao tác đa bảng (Nhận khách, Chuyển phòng, Trả phòng, Ghi/Huỷ phiếu thu, SePay Webhook) đều chạy trong `prisma.$transaction` |
| **Bảo toàn lịch sử** | Không dùng `ON DELETE CASCADE` từ Nhà/Phòng/Khách xuống Hoá đơn/Phiếu thu; Nhà & Phòng dùng soft-delete (`deleted_at`) |
| **Bảo vệ cổng công khai** | `/hd/[slug]`, `/ky-hop-dong/[token]`, `/cho-thue/[slug]` chỉ trả đúng dữ liệu của slug/token; Ký HĐ điện tử có hạn 7 ngày + xác thực 4 số cuối CCCD |
| **Kiểm thử tự động (Vitest)** | 18 unit tests xanh (`tests/calculations.test.ts`, `tests/vietqr.test.ts`, `tests/sepay.test.ts`, `tests/contracts.test.ts`) |
