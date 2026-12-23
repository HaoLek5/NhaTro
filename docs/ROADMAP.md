# Lộ trình Phát triển Theo Chặng (MVP Roadmap)

Dự án được chia thành **6 chặng độc lập** (Chặng 0 → Chặng 5). Kết thúc mỗi chặng, Nhà phát triển sẽ cập nhật [`PROGRESS.md`](../PROGRESS.md) và bàn giao để Người kiểm duyệt kiểm tra theo **Tiêu chí nghiệm thu (Acceptance Criteria)**. Chỉ khi đạt yêu cầu mới tiến hành commit & push lên `https://github.com/HaoLek5/NhaTro.git`.

---

## Chặng 0 — Chốt Tài liệu, Kiến trúc & Kế hoạch *(Hiện tại)*
- **Mục tiêu:** Thống nhất 100% phạm vi nghiệp vụ MVP, CSDL 10 bảng, Tech Stack, cấu trúc thư mục và kế hoạch kiểm duyệt trước khi viết code.
- **Deliverables:**
  - `README.md`, `PROGRESS.md`
  - `docs/MVP_SPEC.md`, `docs/DATABASE.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`
- **Tiêu chí nghiệm thu:**
  - Người kiểm duyệt đồng ý với phạm vi MVP, Tech Stack và lộ trình 6 chặng.
  - Khởi tạo Git local, gắn remote `https://github.com/HaoLek5/NhaTro.git` và đẩy commit đầu tiên.

---

## Chặng 1 — Foundation, CSDL & Xác thực
- **Mục tiêu:** Dựng bộ khung dự án chạy được hoàn chỉnh, kết nối PostgreSQL, có tài khoản đăng nhập và cấu hình VietQR.
- **Deliverables:**
  - Khởi tạo Next.js 15 + TypeScript + Tailwind CSS v4 + shadcn/ui + ESLint + Vitest.
  - `docker-compose.yml` (PostgreSQL 16) + `.env.example`.
  - `prisma/schema.prisma` đủ 10 bảng + migration đầu tiên + `prisma/seed.ts`.
  - Luồng Đăng ký, Đăng nhập, Đăng xuất (`httpOnly` session cookie) + Middleware bảo vệ route.
  - Khung giao diện chính (App Shell: Sidebar desktop + Bottom/Drawer nav mobile).
  - Trang Cài đặt (`/cai-dat`): cập nhật thông tin chủ nhà và STK ngân hàng (preview mã VietQR thử).
- **Tiêu chí nghiệm thu:**
  - Chạy `pnpm dev` mở được app, đăng ký/đăng nhập/đăng xuất hoạt động trơn tru.
  - Lưu được thông tin ngân hàng và hiển thị đúng ảnh mã VietQR xem trước.
  - `pnpm build` và kiểm tra TypeScript không có lỗi.

---

## Chặng 2 — Quản lý Nhà, Phòng, Khách thuê & Lần thuê
- **Mục tiêu:** Quản lý đầy đủ danh sách nhà trọ, sơ đồ phòng theo tầng và vòng đời khách vào/ra phòng.
- **Deliverables:**
  - CRUD Nhà trọ (`/nha`) với đầy đủ đơn giá điện, nước (3 chế độ), dịch vụ cố định, hạn đóng tiền.
  - CRUD Phòng theo tầng, hỗ trợ **tạo nhanh hàng loạt phòng**, bộ lọc trạng thái (`Trống`, `Đang thuê`, `Bảo trì`).
  - Luồng **Nhận khách (Check-in)**: tạo khách + phiên thuê (`leases`), tự động chuyển phòng sang `occupied`.
  - Luồng **Sửa thông tin thuê** (số người, số xe, giá thuê, ghi đè dịch vụ) và **Trả phòng (Check-out)** đưa phòng về `vacant`.
  - Danh sách khách thuê (`/khach-thue`) có tìm kiếm theo tên/SĐT/phòng.
- **Tiêu chí nghiệm thu:**
  - Tạo được 1 nhà trọ, tạo hàng loạt 5 phòng, nhận khách vào 3 phòng và trả 1 phòng đúng trạng thái.
  - Dữ liệu cô lập hoàn toàn theo tài khoản đăng nhập (`owner_id`).

---

## Chặng 3 — Chốt Điện/Nước, Hoá đơn & Cổng khách thuê (`/hd/[slug]`)
- **Mục tiêu:** Hoàn thành nghiệp vụ cốt lõi nhất — chốt chỉ số, tự động sinh hoá đơn, xem online qua VietQR và copy tin nhắn gửi Zalo.
- **Deliverables:**
  - Màn hình chốt điện/nước theo Nhà & Kỳ `YYYY-MM` (tự nạp số kỳ trước, validate `số mới >= số cũ`).
  - Tính năng **Lập hoá đơn kỳ** (lẻ từng phòng hoặc hàng loạt theo nhà): tự tính tiền phòng (có hỗ trợ proration), điện, nước (3 chế độ), dịch vụ, gửi xe.
  - Màn hình Chi tiết hoá đơn (`/hoa-don/[id]`): cho phép thêm/sửa/xoá từng dòng `invoice_items`, tự cập nhật tổng tiền.
  - **Cổng hoá đơn công khai (`/hd/[slug]`)**: không cần đăng nhập, hiển thị đẹp trên mobile, tích hợp **ảnh VietQR** điền sẵn số tiền còn thiếu + mã CK, nút In/Lưu PDF.
  - Nút **Sao chép tin nhắn nhắc tiền** gửi Zalo.
- **Tiêu chí nghiệm thu:**
  - Chốt điện nước → sinh hoá đơn đúng công thức cho cả 3 chế độ nước (`Khoán`, `Theo người`, `Theo khối`).
  - Mở link `/hd/[slug]` ở trình duyệt ẩn danh (không đăng nhập) hiển thị đầy đủ hoá đơn và mã QR quét được bằng app ngân hàng.

---

## Chặng 4 — Thu tiền, Sổ Chi & Báo cáo Dashboard
- **Mục tiêu:** Theo dõi dòng tiền thu/chi chính xác và cung cấp bức tranh tổng quan vận hành trên trang chủ.
- **Deliverables:**
  - Ghi nhận phiếu thu (`payments`) gắn vào hoá đơn: hỗ trợ trả một phần (`partial`), trả đủ (`paid`), và **Huỷ phiếu thu** hoàn lại công nợ.
  - Tự động đánh dấu/hiển thị hoá đơn `Quá hạn` (`overdue`).
  - Trang Sổ Thu Chi (`/thu-chi`): xem danh sách phiếu thu & CRUD khoản chi (`expenses`) theo nhà/phòng/chi chung.
  - Trang Dashboard Tổng quan (`/`): chọn kỳ tháng, hiển thị KPI (tỷ lệ lấp đầy, phải thu, đã thu, còn nợ, tổng chi, lời/lỗ), danh sách phòng chưa đóng tiền và hợp đồng sắp hết hạn trong 30 ngày.
- **Tiêu chí nghiệm thu:**
  - Ghi nhận trả 1 phần → trạng thái hoá đơn chuyển `partial`, số tiền trên VietQR tự giảm theo số còn thiếu; trả tiếp phần còn lại → chuyển `paid`; huỷ phiếu thu → tự hoàn công nợ.
  - Số liệu Dashboard khớp 100% với tổng hoá đơn, phiếu thu và khoản chi của tháng.

---

## Chặng 5 — Kiểm thử, Rà soát & Đóng gói MVP v1.0
- **Mục tiêu:** Đảm bảo chất lượng sản phẩm trước khi đưa vào sử dụng thực tế.
- **Deliverables:**
  - Bộ Unit Test (Vitest) cho toàn bộ `src/lib/calculations.ts` (điện/nước, proration, trạng thái thanh toán).
  - Rà soát bảo mật (auth, authorization theo `owner_id`, validate input), responsive trên màn hình điện thoại (375px), empty states & loading states.
  - Cập nhật `README.md` với hướng dẫn cài đặt, chạy local và deploy production (Vercel + Neon/Supabase).
- **Tiêu chí nghiệm thu:**
  - `pnpm test`, `pnpm lint`, `pnpm build` đều xanh 100%.
  - Người kiểm duyệt test end-to-end toàn bộ 6 bước nghiệp vụ MVP đạt yêu cầu → Tag & push `v1.0.0-mvp` lên GitHub.
