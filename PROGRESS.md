# Tiến độ Dự án (Project Progress Tracker)

> File này là **nguồn sự thật duy nhất** để cả Người kiểm duyệt và Nhà phát triển nắm nhanh dự án đang ở đâu, vừa hoàn thành gì và bước tiếp theo là gì.

## Trạng thái tổng quan

- **Chặng hiện tại:** `Chặng 4 — Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan`
- **Trạng thái:** `🔵 Đang triển khai Chặng 4 (Chặng 3 đã duyệt & đẩy GitHub)`
- **GitHub Remote:** `https://github.com/HaoLek5/NhaTro.git`
- **Cập nhật lần cuối:** `2026-12-23`

---

## Bảng theo dõi các Chặng

| Chặng | Tên chặng | Trạng thái | GitHub Push |
| :--- | :--- | :--- | :--- |
| **Chặng 0** | Chốt Tài liệu, Tech Stack, Kiến trúc & Kế hoạch | 🟢 Đã duyệt | Đã push (`e789676`) |
| **Chặng 1** | Foundation: Scaffold Next.js, Prisma (10 bảng), Auth & App Shell | 🟢 Đã duyệt | Đã push (`6255a16`) |
| **Chặng 2** | Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out) | 🟢 Đã duyệt | Đã push (`1007b12`) |
| **Chặng 3** | Chốt Điện/Nước, Lập Hoá đơn, Cổng `/hd/[slug]` + VietQR & Copy Zalo | 🟢 Đã duyệt | Đã push |
| **Chặng 4** | Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan | 🔵 Đang làm | Chưa |
| **Chặng 5** | Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0 | ⚪ Chưa bắt đầu | Chưa |

*Chú thích: ⚪ Chưa bắt đầu · 🔵 Đang làm · 🟡 Chờ duyệt · 🟢 Đã duyệt & Đã push*

---

## Chi tiết Chặng 3 (Chờ Người kiểm duyệt nghiệm thu)

### Đã hoàn thành
- [x] Động cơ tính tiền thuần khiết `src/lib/calculations.ts`: tính tiền phòng (có proration cho khách vào giữa tháng làm tròn nghìn đồng), điện, nước 3 chế độ (`Khoán` / `Theo người` / `Theo khối`), dịch vụ ghi đè, giữ xe, mã CK (`P101-T12`) và mẫu tin nhắn nhắc Zalo.
- [x] Màn hình **Ghi điện / nước hàng loạt theo tầng** (`/app/nha/[id]/dien-nuoc`): tự nạp số kỳ trước, tính tiêu thụ & thành tiền trực tiếp, hỗ trợ `Chỉ lưu chỉ số` hoặc `Lưu & Lập hoá đơn kỳ này`.
- [x] Danh sách **Hoá đơn (`/app/hoa-don`)** theo kỳ & bộ lọc trạng thái + nút lập/mở nhanh hoá đơn ngay trong Slide-over chi tiết phòng ở `/app/nha`.
- [x] Chi tiết **Hoá đơn (`/app/hoa-don/[id]`)** chuẩn MONA House: mốc trạng thái 3 bước, sửa/thêm/xoá dòng khoản thu inline, nút **Sao chép tin Zalo**, **In / Lưu PDF**, quản lý link khách (`Chép link`, `Mở xem`, `Đổi link`) và khung **VietQR**.
- [x] **Cổng hoá đơn công khai (`/hd/[slug]`)**: mở trực tiếp không cần đăng nhập, tối ưu mobile Zalo, hiển thị chi tiết khoản thu, mã **VietQR** điền sẵn số tiền & nội dung CK, nút In/Lưu PDF.

### Checklist Người kiểm duyệt
- [ ] Vào `/app/nha` → bấm `Ghi điện / nước`, nhập chỉ số mới cho `P.101`, `P.102`, `P.201` → bấm `Lưu & Lập hoá đơn`.
- [ ] Mở chi tiết 1 hoá đơn (`/app/hoa-don/[id]`): thử `Sửa hoá đơn` thêm phụ phí, bấm `Sao chép tin Zalo`.
- [ ] Bấm `Mở xem` để kiểm tra cổng khách thuê `/hd/[slug]` và mã **VietQR**.

---

## Nhật ký Mốc đã hoàn thành (Changelog)

- `2026-12-23`: Chốt Chặng 1 — Foundation Next.js 15, Prisma 10 bảng, Auth, Onboarding xưng hô, App Shell & Cài đặt VietQR; push lên GitHub.
- `2026-12-23`: Chốt Chặng 0 — hoàn thiện bộ tài liệu MVP, nguyên tắc UI/UX bám sát MONA House, thiết kế CSDL 10 bảng, kiến trúc và lộ trình 6 chặng; khởi tạo Git & push lên GitHub.
