# NhaTro — Hệ thống Quản lý Nhà trọ (MVP)

Ứng dụng web quản lý nhà trọ, phòng cho thuê tối giản theo chuẩn nghiệp vụ thực tế tại Việt Nam (lấy cảm hứng từ khảo sát MONA House): quản lý nhà/phòng, khách thuê, chốt điện nước, xuất hoá đơn kèm **VietQR**, cổng xem hoá đơn cho khách không cần đăng nhập và báo cáo thu chi cơ bản.

- **Kho mã nguồn (GitHub):** https://github.com/HaoLek5/NhaTro.git
- **Trạng thái hiện tại:** Xem chi tiết tại [`PROGRESS.md`](./PROGRESS.md)

---

## Bản đồ Tài liệu Dự án

| Tài liệu | Mục đích | Dành cho |
| :--- | :--- | :--- |
| [`PROGRESS.md`](./PROGRESS.md) | Theo dõi tiến độ thời gian thực: đang ở chặng nào, đã xong gì, cần duyệt gì | Cả hai (đọc đầu tiên) |
| [`docs/MVP_SPEC.md`](./docs/MVP_SPEC.md) | Đặc tả nghiệp vụ MVP đã chốt, quy tắc tính toán và phạm vi Phase 2–3 | Reviewer & Dev |
| [`docs/WORKFLOWS_AND_BUSINESS_LOGIC.md`](./docs/WORKFLOWS_AND_BUSINESS_LOGIC.md) | **Tổng hợp chi tiết toàn bộ 8 luồng hoạt động & nghiệp vụ thực tế (MVP + Phase 2A + 2B)** | Reviewer & Dev |
| [`docs/DATABASE.md`](./docs/DATABASE.md) | Sơ đồ ERD và đặc tả chi tiết 10 bảng CSDL cốt lõi | Dev & Reviewer |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Tech stack, kiến trúc hệ thống, cấu trúc thư mục & quy ước Git | Dev & Reviewer |
| [`docs/ROADMAP.md`](./docs/ROADMAP.md) | Kế hoạch 6 chặng phát triển và tiêu chí nghiệm thu từng chặng | Reviewer & Dev |

---

## Tech Stack đề xuất (MVP)

- **Framework:** Next.js 15 (App Router) + TypeScript (strict)
- **UI:** Tailwind CSS v4 + shadcn/ui + Lucide Icons
- **Database & ORM:** PostgreSQL + Prisma ORM
- **Auth:** Email/Password (`bcryptjs`) + Signed `httpOnly` Session Cookie (`jose`)
- **Validation:** Zod + React Hook Form
- **Thanh toán QR:** VietQR Quick Link (`img.vietqr.io`)
- **Package Manager & Test:** `pnpm` + Vitest + ESLint

---

## Hướng dẫn Chạy Local

1. **Cài đặt dependencies:**
   ```bash
   pnpm install
   ```
2. **Cấu hình biến môi trường:** Sao chép `.env.example` thành `.env` và điền `DATABASE_URL` (dùng PostgreSQL sẵn có trên máy hoặc chạy `docker compose up -d` để bật PostgreSQL 16 trên cổng `5433`).
3. **Đồng bộ CSDL & tạo dữ liệu mẫu:**
   ```bash
   pnpm db:push
   pnpm db:seed
   ```
   *(Tài khoản demo sau khi seed: `demo@nhatro.vn` / `123456`)*
4. **Chạy ứng dụng:**
   ```bash
   pnpm dev
   ```
   Mở http://localhost:3000.

## Kiểm thử & Chất lượng mã nguồn

```bash
pnpm test       # Chạy bộ Unit Test (Vitest) cho tính tiền điện/nước, proration & VietQR
pnpm typecheck  # Kiểm tra TypeScript strict
pnpm lint       # Kiểm tra ESLint
pnpm build      # Kiểm tra bản build production
```

## Hướng dẫn Deploy Production (Vercel + Neon/Supabase)

1. Tạo PostgreSQL database trên **Neon** hoặc **Supabase** và lấy chuỗi kết nối `DATABASE_URL`.
2. Import kho GitHub `HaoLek5/NhaTro` vào **Vercel**.
3. Khai báo 3 biến môi trường trên Vercel:
   - `DATABASE_URL`: chuỗi kết nối PostgreSQL production
   - `SESSION_SECRET`: chuỗi ngẫu nhiên bảo mật (>= 32 ký tự)
   - `NEXT_PUBLIC_APP_URL`: tên miền ứng dụng (vd `https://nhatro.vercel.app`)
4. Chạy `pnpm prisma db push` vào DB production và bấm **Deploy**.

---

## Quy trình Làm việc & Nghiệm thu

1. Dự án được chia thành **6 chặng** ([`docs/ROADMAP.md`](./docs/ROADMAP.md)).
2. **Nhà phát triển (AI)** triển khai từng chặng, tự kiểm tra build/test và cập nhật [`PROGRESS.md`](./PROGRESS.md).
3. **Người kiểm duyệt (Owner)** kiểm tra kết quả dựa trên **Tiêu chí nghiệm thu (Acceptance Criteria)** của chặng.
4. Khi người kiểm duyệt xác nhận đạt yêu cầu, tiến hành commit & đẩy mã nguồn lên `https://github.com/HaoLek5/NhaTro.git` trước khi sang chặng kế tiếp.
