# Tiến độ Dự án (Project Progress Tracker)

> File này là **nguồn sự thật duy nhất** để cả Người kiểm duyệt và Nhà phát triển nắm nhanh dự án đang ở đâu, vừa hoàn thành gì và bước tiếp theo là gì.

## Trạng thái tổng quan

- **Chặng hiện tại:** `🎉 Hoàn thành Chặng 8 (Phase 3A) — Đang rà soát nghiệp vụ`
- **Trạng thái:** `🟢 Đã duyệt & Đã đẩy GitHub`
- **GitHub Remote:** `https://github.com/HaoLek5/NhaTro.git`
- **Cập nhật lần cuối:** `2026-12-29`

---

## Bảng theo dõi các Chặng

| Chặng | Tên chặng | Trạng thái | GitHub Push |
| :--- | :--- | :--- | :--- |
| **Chặng 0** | Chốt Tài liệu, Tech Stack, Kiến trúc & Kế hoạch | 🟢 Đã duyệt | Đã push (`e789676`) |
| **Chặng 1** | Foundation: Scaffold Next.js, Prisma (10 bảng), Auth & App Shell | 🟢 Đã duyệt | Đã push (`6255a16`) |
| **Chặng 2** | Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out) | 🟢 Đã duyệt | Đã push (`1007b12`) |
| **Chặng 3** | Chốt Điện/Nước, Lập Hoá đơn, Cổng `/hd/[slug]` + VietQR & Copy Zalo | 🟢 Đã duyệt | Đã push (`410fc03`) |
| **Chặng 4** | Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan | 🟢 Đã duyệt | Đã push (`26e7624`) |
| **Chặng 5** | Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0 | 🟢 Đã duyệt | Đã push (`v1.0.0-mvp`) |
| **Chặng 6** | **Phase 2A**: SePay Webhook, Sự cố, Chỉ số đầu kỳ & Nhắc Zalo hàng loạt | 🟢 Đã duyệt | Đã push (`435372d`) |
| **Chặng 7** | **Phase 2B**: Hợp đồng Ký điện tử, Tài sản, Giữ chỗ, Chuyển phòng & Cho thuê | 🟢 Đã duyệt | Đã push (`0baae6c`) |
| **Chặng 8** | **Phase 3A**: Thuê lại (Sublease), Cảnh báo rời phòng/Khách bùng & 2 kiểu tính kỳ | 🟢 Đã duyệt | Đã push |

*Chú thích: ⚪ Chưa bắt đầu · 🔵 Đang làm · 🟡 Chờ duyệt · 🟢 Đã duyệt & Đã push*

---

## Nhật ký Mốc đã hoàn thành (Changelog)

- `2026-12-29`: **Chốt Chặng 8 (Phase 3A)** — Mô hình Thuê lại (Sublease) tự động trừ tiền chủ gốc vào Lời/Lỗ thực (`/app/bao-cao`), Popup cảnh báo công nợ khi Cho rời phòng + Cấn trừ tiền cọc FIFO + Quyết toán Khách bùng/bỏ trốn, Tuỳ chọn 2 kiểu tính kỳ hoá đơn (`Thu đầu tháng` vs `Thu cuối tháng`) và 22/22 Unit Tests xanh.

- `2026-12-29`: **Chốt Chặng 7 (Phase 2B)** — Hợp đồng thuê & Ký điện tử Canvas + xác thực 4 số cuối CCCD (`/app/hop-dong`, `/ky-hop-dong/[token]`), Tài sản phòng (`room_assets`), Đặt cọc giữ chỗ (`room_reservations`), Chuyển phòng, Trang cho thuê công khai (`/cho-thue/[slug]`), Lịch hẹn xem phòng (`/app/lich-hen`), 18/18 Unit Tests và tài liệu tổng hợp `docs/WORKFLOWS_AND_BUSINESS_LOGIC.md`.

- `2026-12-24`: **Chốt Chặng 6 (Phase 2A)** — SePay Webhook tự động đối soát (`/api/sepay/webhook`), Quản lý Sự cố (`/app/su-co` + báo hỏng từ `/hd/[slug]`), Nhắc Zalo hàng loạt (`/app/nhac-zalo`), Chỉ số điện/nước ban đầu & gần nhất trên từng phòng, và fix tự động dọn cookie phiên cũ (`/api/auth/clear-session`).

- `2026-12-24`: **Release `v1.0.0-mvp`** — Chốt Chặng 5 (13/13 Unit Tests Vitest, 5 màu trạng thái phòng chuẩn MONA House, loading/error states, hướng dẫn deploy Vercel + Neon/Supabase).
- `2026-12-24`: Chốt Chặng 4 (`26e7624`) — Thu tiền transaction, Sổ Thu chi (`/app/thu-chi`) & Báo cáo Tổng quan (`/app/bao-cao`).
- `2026-12-23`: Chốt Chặng 3 (`410fc03`) — Ghi điện/nước hàng loạt, Hoá đơn, Copy tin Zalo & Cổng khách `/hd/[slug]` + VietQR.
- `2026-12-23`: Chốt Chặng 2 (`1007b12`) — Quản lý Nhà, Phòng theo tầng, Nhận khách 2 bước, Trả phòng & Khách thuê.
- `2026-12-23`: Chốt Chặng 1 (`6255a16`) — Foundation Next.js 15, Prisma 10 bảng, Auth, Onboarding xưng hô, App Shell & Cài đặt VietQR.
- `2026-12-23`: Chốt Chặng 0 (`e789676`) — Bộ tài liệu MVP, nguyên tắc UI/UX bám sát MONA House, CSDL 10 bảng, kiến trúc & lộ trình 6 chặng.
