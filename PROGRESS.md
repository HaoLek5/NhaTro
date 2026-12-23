# Tiến độ Dự án (Project Progress Tracker)

> File này là **nguồn sự thật duy nhất** để cả Người kiểm duyệt và Nhà phát triển nắm nhanh dự án đang ở đâu, vừa hoàn thành gì và bước tiếp theo là gì.

## Trạng thái tổng quan

- **Chặng hiện tại:** `Chặng 3 — Chốt Điện/Nước, Lập Hoá đơn, Cổng /hd/[slug] + VietQR & Copy Zalo`
- **Trạng thái:** `🔵 Đang triển khai Chặng 3 (Chặng 2 đã duyệt & đẩy GitHub)`
- **GitHub Remote:** `https://github.com/HaoLek5/NhaTro.git`
- **Cập nhật lần cuối:** `2026-12-23`

---

## Bảng theo dõi các Chặng

| Chặng | Tên chặng | Trạng thái | GitHub Push |
| :--- | :--- | :--- | :--- |
| **Chặng 0** | Chốt Tài liệu, Tech Stack, Kiến trúc & Kế hoạch | 🟢 Đã duyệt | Đã push (`e789676`) |
| **Chặng 1** | Foundation: Scaffold Next.js, Prisma (10 bảng), Auth & App Shell | 🟢 Đã duyệt | Đã push (`6255a16`) |
| **Chặng 2** | Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out) | 🟢 Đã duyệt | Đã push |
| **Chặng 3** | Chốt Điện/Nước, Lập Hoá đơn, Cổng `/hd/[slug]` + VietQR & Copy Zalo | 🔵 Đang làm | Chưa |
| **Chặng 4** | Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan | ⚪ Chưa bắt đầu | Chưa |
| **Chặng 5** | Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0 | ⚪ Chưa bắt đầu | Chưa |

*Chú thích: ⚪ Chưa bắt đầu · 🔵 Đang làm · 🟡 Chờ duyệt · 🟢 Đã duyệt & Đã push*

---

## Chi tiết Chặng 2 (Chờ Người kiểm duyệt nghiệm thu)

### Đã hoàn thành
- [x] CRUD **Nhà trọ** (`/app/nha/them`, `/app/nha/[id]/sua`) theo cấu trúc MONA House: thông tin nhà, giá điện, 3 chế độ nước (`Khoán` / `Theo người` / `Theo khối`), internet, rác, dịch vụ, gửi xe, hạn đóng tiền, xoá an toàn khi không có phòng đang thuê.
- [x] Màn hình **Quản lý nhà & phòng (`/app/nha`)**: thanh chuyển đổi nhà, KPI lấp đầy, bộ lọc trạng thái (`Tất cả`, `Đang thuê`, `Trống`, `Gần hết hạn`, `Bảo trì`), lưới phòng nhóm theo tầng với mã màu trạng thái trực quan.
- [x] Modal **Thêm phòng** 2 chế độ: **Tạo nhanh nhiều phòng theo tầng** (có preview mã phòng) và **Tự gõ 1 phòng**.
- [x] **Slide-over Chi tiết phòng kiểu MONA House**:
  - Phòng trống: Form **Thêm khách 2 bước** (preset hạn HĐ 6 tháng/1 năm/2 năm/Không hạn, preset tiền cọc, ghi đè phí riêng) và Sửa/Xoá phòng.
  - Phòng đang thuê: Xem thông tin khách & bảng phí kèm nhãn `Kế thừa nhà` / `Giá riêng`, Sửa khách & phí, Sửa phòng, **Cho rời phòng (Check-out)** bằng transaction.
- [x] Trang **Khách thuê (`/app/khach-thue`)**: danh sách khách đang ở & lịch sử, tìm kiếm theo tên/SĐT/CCCD/mã phòng, mở thẳng vào phòng tương ứng.

### Checklist Người kiểm duyệt
- [ ] Thử thêm nhà mới (`/app/nha/them`) và sửa đơn giá điện/nước.
- [ ] Bấm `+ Thêm phòng` → tạo nhanh nhiều phòng theo tầng.
- [ ] Bấm vào phòng trống → thử luồng **Thêm khách 2 bước** → xác nhận phòng đổi sang `Đang thuê`.
- [ ] Bấm vào phòng đang thuê → thử `Sửa khách & phí` và `Cho rời phòng`.
- [ ] Kiểm tra trang `/app/khach-thue` và tìm kiếm nhanh.

---

## Nhật ký Mốc đã hoàn thành (Changelog)

- `2026-12-23`: Chốt Chặng 1 — Foundation Next.js 15, Prisma 10 bảng, Auth, Onboarding xưng hô, App Shell & Cài đặt VietQR; push lên GitHub.
- `2026-12-23`: Chốt Chặng 0 — hoàn thiện bộ tài liệu MVP, nguyên tắc UI/UX bám sát MONA House, thiết kế CSDL 10 bảng, kiến trúc và lộ trình 6 chặng; khởi tạo Git & push lên GitHub.
