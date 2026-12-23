# Tiến độ Dự án (Project Progress Tracker)

> File này là **nguồn sự thật duy nhất** để cả Người kiểm duyệt và Nhà phát triển nắm nhanh dự án đang ở đâu, vừa hoàn thành gì và bước tiếp theo là gì.

## Trạng thái tổng quan

- **Chặng hiện tại:** `Chặng 2 — Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out)`
- **Trạng thái:** `🔵 Sẵn sàng triển khai Chặng 2 (Chặng 1 đã duyệt & đẩy GitHub)`
- **GitHub Remote:** `https://github.com/HaoLek5/NhaTro.git`
- **Cập nhật lần cuối:** `2026-12-23`

---

## Bảng theo dõi các Chặng

| Chặng | Tên chặng | Trạng thái | GitHub Push |
| :--- | :--- | :--- | :--- |
| **Chặng 0** | Chốt Tài liệu, Tech Stack, Kiến trúc & Kế hoạch | 🟢 Đã duyệt | Đã push (`e789676`) |
| **Chặng 1** | Foundation: Scaffold Next.js, Prisma (10 bảng), Auth & App Shell | 🟢 Đã duyệt | Đã push |
| **Chặng 2** | Quản lý Nhà, Phòng, Khách thuê & Lần thuê (Check-in / Check-out) | 🔵 Sẵn sàng | Chưa |
| **Chặng 3** | Chốt Điện/Nước, Lập Hoá đơn, Cổng `/hd/[slug]` + VietQR & Copy Zalo | ⚪ Chưa bắt đầu | Chưa |
| **Chặng 4** | Thu tiền, Sổ Chi & Báo cáo Dashboard Tổng quan | ⚪ Chưa bắt đầu | Chưa |
| **Chặng 5** | Unit Test, Rà soát Bảo mật/Mobile & Đóng gói MVP v1.0 | ⚪ Chưa bắt đầu | Chưa |

*Chú thích: ⚪ Chưa bắt đầu · 🔵 Đang làm / Sẵn sàng · 🟡 Chờ duyệt · 🟢 Đã duyệt & Đã push*

---

## Chi tiết Chặng 1 (Đã hoàn thành & Chốt)

- [x] Khởi tạo Next.js 15 (App Router) + TypeScript strict + Tailwind CSS v4 + Lucide Icons + ESLint + Vitest.
- [x] Tạo `docker-compose.yml` (PostgreSQL 16 trên cổng `5433`) & `.env.example`.
- [x] Thiết kế `prisma/schema.prisma` đầy đủ 10 bảng cốt lõi + `prisma/seed.ts` (tài khoản demo `demo@nhatro.vn` / `123456`).
- [x] Xây dựng xác thực Session Cookie (`jose` + `bcryptjs`, `httpOnly`) + `src/middleware.ts` bảo vệ route `/app/*` và `/onboarding/*`.
- [x] Xây dựng giao diện Đăng ký (`/register`), Đăng nhập (`/login`) và **Onboarding xưng hô kiểu MONA House** (`/onboarding/profile`).
- [x] Xây dựng **App Shell kiểu MONA House** và trang **Cài đặt (`/app/cai-dat`)** gồm 2 tab: Thông tin chủ nhà & Tài khoản NH có **xem trước mã VietQR trực tiếp**.
- [x] Kiểm thử kết nối PostgreSQL local (`nhatro_db`), chạy `pnpm db:push`, `pnpm db:seed`, `pnpm typecheck`, `pnpm build`, `pnpm lint` và Người kiểm duyệt đã chốt Chặng 1.

---

## Nhật ký Mốc đã hoàn thành (Changelog)

- `2026-12-23`: Chốt Chặng 1 — Foundation Next.js 15, Prisma 10 bảng, Auth, Onboarding xưng hô, App Shell & Cài đặt VietQR; push lên GitHub.
- `2026-12-23`: Chốt Chặng 0 — hoàn thiện bộ tài liệu MVP, nguyên tắc UI/UX bám sát MONA House, thiết kế CSDL 10 bảng, kiến trúc và lộ trình 6 chặng; khởi tạo Git & push lên GitHub.
