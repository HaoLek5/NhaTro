# Tiến độ Dự án (Project Progress Tracker)

> File này là **nguồn sự thật duy nhất** để cả Người kiểm duyệt và Nhà phát triển nắm nhanh dự án đang ở đâu, vừa hoàn thành gì và bước tiếp theo là gì.

## Trạng thái tổng quan

- **Chặng hiện tại:** `Chặng 5 — Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0`
- **Trạng thái:** `🔵 Đang triển khai Chặng 5 (Chặng 4 đã duyệt & đẩy GitHub)`
- **GitHub Remote:** `https://github.com/HaoLek5/NhaTro.git`
- **Cập nhật lần cuối:** `2026-12-24`

---

## Bảng theo dõi các Chặng

| Chặng | Tên chặng | Trạng thái | GitHub Push |
| :--- | :--- | :--- | :--- |
| **Chặng 0** | Chốt Tài liệu, Tech Stack, Kiến trúc & Kế hoạch | 🟢 Đã duyệt | Đã push (`e789676`) |
| **Chặng 1** | Foundation: Scaffold Next.js, Prisma (10 bảng), Auth & App Shell | 🟢 Đã duyệt | Đã push (`6255a16`) |
| **Chặng 2** | Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out) | 🟢 Đã duyệt | Đã push (`1007b12`) |
| **Chặng 3** | Chốt Điện/Nước, Lập Hoá đơn, Cổng `/hd/[slug]` + VietQR & Copy Zalo | 🟢 Đã duyệt | Đã push (`410fc03`) |
| **Chặng 4** | Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan | 🟢 Đã duyệt | Đã push |
| **Chặng 5** | Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0 | 🔵 Đang làm | Chưa |

*Chú thích: ⚪ Chưa bắt đầu · 🔵 Đang làm · 🟡 Chờ duyệt · 🟢 Đã duyệt & Đã push*

---

## Chi tiết Chặng 4 (Chờ Người kiểm duyệt nghiệm thu)

### Đã hoàn thành
- [x] Nghiệp vụ **Thu tiền (`payments`)** chạy trong `prisma.$transaction`: ghi nhận trả đủ / trả 1 phần, tự động cập nhật `paidAmount` và trạng thái hoá đơn (`unpaid` → `partial` → `paid`), hỗ trợ **Huỷ phiếu thu** hoàn lại công nợ.
- [x] Tích hợp form **Ghi tiền khách trả** & **Lịch sử thanh toán** trực tiếp ngay trong trang Chi tiết Hoá đơn (`/app/hoa-don/[id]`).
- [x] Trang **Sổ Thu chi (`/app/thu-chi`)**: lọc theo tháng, 4 KPI (`Thu`, `Chi`, `Thu − Chi`, `Còn nợ`), danh sách `Phòng cần thu` (1 bấm mở modal thu tiền), modal `+ Thu tiền` & `- Ghi chi`, và sổ giao dịch hợp nhất (huỷ phiếu thu / xoá khoản chi).
- [x] Trang **Báo cáo Tổng quan (`/app/bao-cao`)**: 6 KPI tài chính & lấp đầy, bảng hiệu quả theo từng nhà (gồm dòng chi chung), danh sách phòng chưa đóng đủ và hợp đồng sắp hết hạn trong 30 ngày.

### Checklist Người kiểm duyệt
- [ ] Mở 1 hoá đơn (`/app/hoa-don/[id]`), thử ghi nhận trả 1 phần → kiểm tra trạng thái đổi sang `Trả một phần` và số tiền trên mã VietQR tự giảm theo số còn thiếu; thử huỷ phiếu thu xem công nợ có hoàn lại chính xác không.
- [ ] Vào `/app/thu-chi`: thử bấm `+ Thu tiền` và `- Ghi chi` 1 khoản sửa chữa.
- [ ] Vào `/app/bao-cao`: đối chiếu số liệu Lấp đầy, Đã thu, Còn nợ, Chi phí và Lời/Lỗ.

---

## Nhật ký Mốc đã hoàn thành (Changelog)

- `2026-12-23`: Chốt Chặng 1 — Foundation Next.js 15, Prisma 10 bảng, Auth, Onboarding xưng hô, App Shell & Cài đặt VietQR; push lên GitHub.
- `2026-12-23`: Chốt Chặng 0 — hoàn thiện bộ tài liệu MVP, nguyên tắc UI/UX bám sát MONA House, thiết kế CSDL 10 bảng, kiến trúc và lộ trình 6 chặng; khởi tạo Git & push lên GitHub.
