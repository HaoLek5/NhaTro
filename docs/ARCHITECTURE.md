# Kiến trúc Dự án, Tech Stack & Cấu trúc Thư mục

---

## 1. Đề xuất Tech Stack

| Thành phần | Công nghệ lựa chọn | Lý do lựa chọn cho MVP |
| :--- | :--- | :--- |
| **Core Framework** | **Next.js 15 (App Router)** + **TypeScript** | Full-stack trong 1 repo duy nhất; không cần tách BE/FE gây tốn thời gian đồng bộ type; SSR giúp trang hoá đơn công khai `/hd/[slug]` tải tức thì trên Zalo mobile |
| **Styling & UI** | **Tailwind CSS v4** + **shadcn/ui** + **Lucide Icons** | Giao diện sáng, tối giản bám sát phong cách MONA House, font tiếng Việt sắc nét (`Be Vietnam Pro` / `Inter`), responsive mobile-first |
| **Database** | **PostgreSQL 16** (local qua Docker Compose, production dùng Neon/Supabase/VPS) | Mạnh về transaction tài chính, `NUMERIC`, `JSONB` và mở rộng dễ lên Phase 2/3 |
| **ORM** | **Prisma ORM** | Schema khai báo rõ ràng dễ review, sinh TypeScript types tự động, quản lý migration an toàn |
| **Xác thực (Auth)** | **Custom Session Cookie (`jose` + `bcryptjs`)** | Gọn nhẹ, minh bạch 100%, không dính lỗi tương thích của các thư viện auth beta; bảo mật bằng `httpOnly`, `sameSite: lax` |
| **Validation & Form** | **Zod** + **React Hook Form** | Dùng chung schema validation giữa Form UI và Server Actions |
| **Mã QR Thanh toán** | **VietQR Quick Link** (`img.vietqr.io`) | Miễn phí, chuẩn Napas 247, điền sẵn số tiền & mã CK mà không cần tích hợp API ngân hàng |
| **Testing & Lint** | **Vitest** + **ESLint** + **Prettier** | Chạy nhanh, kiểm thử chặt các hàm tính tiền điện/nước, proration và công nợ |
| **Package Manager** | **pnpm** (`v12.x`) | Cài đặt nhanh, tiết kiệm ổ đĩa, đã sẵn sàng trên máy |

---

## 2. Kiến trúc Hệ thống (Modular Monolith)

Dự án áp dụng kiến trúc **Feature-based Modular Monolith** gồm 4 lớp rạch ròi:

```mermaid
flowchart TD
    UI["Presentation Layer\n(src/app Pages & Feature Components)"] --> Action["Application Layer\n(Server Actions / Route Handlers + Zod)"]
    Action --> Service["Domain / Service Layer\n(src/modules/*/service.ts + calculations.ts)"]
    Service --> DB["Infrastructure Layer\n(Prisma Client -> PostgreSQL)"]
```

### Nguyên tắc thiết kế bắt buộc
1. **Thin Routes / Thin Actions**: File trong `src/app/` chỉ làm nhiệm vụ kiểm tra session, gọi Service và render UI — không viết logic tính tiền hay query Prisma phức tạp trực tiếp trong React component.
2. **Pure Calculation Functions**: Toàn bộ công thức tính tiền điện, nước (`fixed`/`per_person`/`per_m3`), proration theo ngày ở, trạng thái hoá đơn nằm trong `src/lib/calculations.ts` (hàm thuần khiết, 100% có unit test).
3. **Tenant Isolation (Cô lập theo `owner_id`)**: Mọi hàm trong `service.ts` đều nhận `ownerId` từ session (không tin ID từ client gửi lên) và lọc `where: { ownerId }` trên mọi thao tác đọc/ghi/xoá.
4. **Transaction cho Tài chính**: Các thao tác như Nhận khách (tạo `lease` + đổi `room.status`), Ghi/Huỷ phiếu thu (cập nhật `payments` + tính lại `invoices.paid_amount` & `status`) bắt buộc chạy trong `prisma.$transaction`.

---

## 3. Kiến trúc Thư mục Dự án

```text
MonaHouse/
├── docs/                          # Bộ tài liệu đặc tả & thiết kế (.md)
│   ├── MVP_SPEC.md                # Đặc tả nghiệp vụ MVP đã chốt
│   ├── DATABASE.md                # Thiết kế 10 bảng CSDL & ERD
│   ├── ARCHITECTURE.md            # Tech stack, kiến trúc & cấu trúc thư mục
│   └── ROADMAP.md                 # Kế hoạch 6 chặng & tiêu chí nghiệm thu
├── prisma/
│   ├── schema.prisma              # Khai báo 10 bảng CSDL
│   ├── migrations/                # Lịch sử migration
│   └── seed.ts                    # Dữ liệu mẫu (1 chủ nhà, 1 nhà trọ, 5 phòng, 3 khách)
├── src/
│   ├── app/                       # Next.js App Router
│   │   ├── (auth)/                # Nhóm route đăng nhập / đăng ký
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (dashboard)/           # Nhóm route yêu cầu đăng nhập (có Sidebar/Topbar)
│   │   │   ├── layout.tsx         # App Shell + kiểm tra session
│   │   │   ├── page.tsx           # Dashboard Tổng quan
│   │   │   ├── nha/               # Quản lý Nhà, Phòng, Chốt điện nước
│   │   │   ├── khach-thue/        # Danh sách khách thuê
│   │   │   ├── hoa-don/           # Danh sách & chi tiết hoá đơn
│   │   │   ├── thu-chi/           # Sổ thu chi (Payments & Expenses)
│   │   │   └── cai-dat/           # Hồ sơ chủ nhà & Tài khoản VietQR
│   │   ├── hd/
│   │   │   └── [slug]/page.tsx    # Cổng hoá đơn công khai cho khách (VietQR + In PDF)
│   │   ├── layout.tsx             # Root layout (Font, Metadata, Toaster)
│   │   └── globals.css            # Tailwind CSS v4
│   ├── modules/                   # Nghiệp vụ chia theo domain
│   │   ├── auth/                  # actions.ts, schema.ts, service.ts
│   │   ├── properties/            # Quản lý Nhà
│   │   ├── rooms/                 # Quản lý Phòng
│   │   ├── leases/                # Khách thuê, Check-in, Check-out
│   │   ├── meters/                # Chốt chỉ số điện nước
│   │   ├── invoices/              # Sinh hoá đơn, chỉnh sửa dòng, mẫu tin Zalo
│   │   ├── payments/              # Ghi nhận & huỷ phiếu thu
│   │   ├── expenses/              # Quản lý khoản chi
│   │   └── dashboard/             # Tổng hợp KPI & cảnh báo
│   ├── components/
│   │   ├── ui/                    # shadcn/ui primitives (Button, Dialog, Table...)
│   │   └── layout/                # Sidebar, MobileNav, Header, PageHeader
│   └── lib/
│       ├── db.ts                  # Prisma Client singleton
│       ├── auth.ts                # Sign/Verify JWT session cookie, getCurrentUser()
│       ├── calculations.ts        # Hàm tính điện/nước/proration/công nợ thuần khiết
│       ├── vietqr.ts              # Helper tạo URL ảnh VietQR
│       ├── format.ts              # Format tiền VNĐ, ngày giờ Việt Nam
│       └── utils.ts               # cn() và tiện ích chung
├── tests/                         # Unit tests (Vitest)
│   └── calculations.test.ts
├── docker-compose.yml             # PostgreSQL 16 local cho phát triển
├── .env.example                   # Mẫu biến môi trường
├── PROGRESS.md                    # Bảng theo dõi tiến độ dự án
└── README.md                      # Cổng vào dự án
```

---

## 4. Quy ước Git & Đẩy mã nguồn lên GitHub

- **Remote:** `origin` → `https://github.com/HaoLek5/NhaTro.git`
- **Nhánh chính:** `main`
- **Quy tắc Push:** Chỉ `git push origin main` sau khi Người kiểm duyệt xác nhận đạt tiêu chí nghiệm thu của từng chặng.
- **Quy ước Commit Message (Conventional Commits):**
  - `docs(milestone-0): add MVP specification, database design, architecture and roadmap`
  - `feat(milestone-1): scaffold Next.js, Prisma 10-table schema, auth and app shell`
  - `feat(milestone-2): implement properties, rooms, tenants and lease lifecycle`
  - `feat(milestone-3): implement meter readings, invoices, public portal and VietQR`
  - `feat(milestone-4): implement payments, expenses and overview dashboard`
  - `test(milestone-5): add unit tests, security review and MVP v1.0 polish`
