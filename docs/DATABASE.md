# Thiết kế Cơ sở Dữ liệu — MVP (10 Bảng)

- **Hệ quản trị CSDL:** PostgreSQL 16+
- **ORM:** Prisma ORM
- **Quy ước chung:**
  - Khóa chính: `UUID` (`@default(uuid())`).
  - Tiền tệ VNĐ: `NUMERIC(14, 0)` (hoặc `BigInt` / `Decimal` không phần thập phân để tránh sai số dấu phẩy động).
  - Thời gian: `TIMESTAMPTZ` (UTC trong DB, hiển thị `Asia/Ho_Chi_Minh` ở UI).
  - Cô lập dữ liệu: Mọi truy vấn dữ liệu nghiệp vụ bắt buộc lọc theo `owner_id` của phiên đăng nhập.

---

## 1. Sơ đồ Thực thể Liên kết (ERD)

```mermaid
erDiagram
    users ||--o{ properties : "owns"
    properties ||--o{ rooms : "contains"
    properties ||--o{ expenses : "incurs"
    rooms ||--o{ leases : "rented_via"
    tenants ||--o{ leases : "rents"
    rooms ||--o{ meter_readings : "records"
    leases ||--o{ invoices : "billed_by"
    meter_readings ||--o| invoices : "attached_to"
    invoices ||--o{ invoice_items : "contains"
    invoices ||--o{ payments : "paid_by"
```

---

## 2. Đặc tả chi tiết 10 Bảng

### 1. `users` — Chủ nhà & Cấu hình VietQR
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `email` | `VARCHAR(255)` | UNIQUE, NOT NULL |
| `password_hash` | `TEXT` | NOT NULL (bcrypt) |
| `full_name` | `VARCHAR(150)` | NOT NULL (in trên hoá đơn) |
| `display_name` | `VARCHAR(100)` | Tên gọi ngắn (onboarding cá nhân hoá) |
| `salutation` | `VARCHAR(16)` | `anh` \| `chi` (xưng hô giao diện) |
| `phone` | `VARCHAR(20)` | SĐT / Zalo |
| `bank_code` | `VARCHAR(20)` | Mã ngân hàng VietQR (vd `VCB`, `MB`, `ACB`) |
| `bank_account_number` | `VARCHAR(50)` | Số tài khoản nhận tiền |
| `bank_account_name` | `VARCHAR(150)` | Tên chủ tài khoản (in hoa không dấu) |
| `onboarding_completed` | `BOOLEAN` | DEFAULT `false` (đã qua bước xưng hô) |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 2. `properties` — Nhà trọ / Tòa nhà
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `owner_id` | `UUID` | FK → `users(id)` |
| `name` | `VARCHAR(150)` | NOT NULL |
| `address` | `TEXT` | |
| `elec_price` | `NUMERIC(12,0)` | DEFAULT `3500` (đ/kWh) |
| `water_mode` | `VARCHAR(16)` | `fixed` \| `per_person` \| `per_m3`, DEFAULT `per_person` |
| `water_price` | `NUMERIC(12,0)` | DEFAULT `100000` |
| `internet_fee` | `NUMERIC(12,0)` | DEFAULT `0` |
| `trash_fee` | `NUMERIC(12,0)` | DEFAULT `0` |
| `service_fee` | `NUMERIC(12,0)` | DEFAULT `0` |
| `motorbike_fee` | `NUMERIC(12,0)` | DEFAULT `0` |
| `due_day` | `SMALLINT` | `0` = cuối tháng, `1..28` = ngày hàng tháng, DEFAULT `5` |
| `note` | `TEXT` | |
| `deleted_at` | `TIMESTAMPTZ` | Soft-delete |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 3. `rooms` — Phòng
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `property_id` | `UUID` | FK → `properties(id)` |
| `code` | `VARCHAR(50)` | NOT NULL, UNIQUE `(property_id, code)` khi `deleted_at IS NULL` |
| `floor` | `SMALLINT` | DEFAULT `1` |
| `base_rent` | `NUMERIC(14,0)` | NOT NULL |
| `status` | `VARCHAR(20)` | `vacant` \| `occupied` \| `maintenance`, DEFAULT `vacant` |
| `note` | `TEXT` | |
| `deleted_at` | `TIMESTAMPTZ` | Soft-delete |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 4. `tenants` — Khách thuê
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `owner_id` | `UUID` | FK → `users(id)` |
| `full_name` | `VARCHAR(150)` | NOT NULL |
| `phone` | `VARCHAR(20)` | |
| `cccd_number` | `VARCHAR(20)` | |
| `note` | `TEXT` | |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 5. `leases` — Phiên thuê phòng
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `room_id` | `UUID` | FK → `rooms(id)` |
| `tenant_id` | `UUID` | FK → `tenants(id)` |
| `move_in_date` | `DATE` | NOT NULL |
| `contract_end_date` | `DATE` | NULLABLE |
| `move_out_date` | `DATE` | NULLABLE |
| `monthly_rent` | `NUMERIC(14,0)` | NOT NULL |
| `deposit_amount` | `NUMERIC(14,0)` | DEFAULT `0` |
| `occupants_count` | `SMALLINT` | DEFAULT `1` |
| `motorbike_count` | `SMALLINT` | DEFAULT `0` |
| `service_overrides` | `JSONB` | Ghi đè phí dịch vụ riêng (vd `{"internet_fee": 0}`) |
| `status` | `VARCHAR(20)` | `active` \| `moved_out`, DEFAULT `active` |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 6. `meter_readings` — Chốt chỉ số Điện / Nước
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `room_id` | `UUID` | FK → `rooms(id)` |
| `period` | `CHAR(7)` | `YYYY-MM`, UNIQUE `(room_id, period)` |
| `elec_old`, `elec_new` | `NUMERIC(12,2)` | DEFAULT `0` |
| `water_old`, `water_new` | `NUMERIC(12,2)` | DEFAULT `0` |
| `recorded_at` | `TIMESTAMPTZ` | DEFAULT `NOW()` |

### 7. `invoices` — Hoá đơn kỳ
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `owner_id` | `UUID` | FK → `users(id)` |
| `property_id` | `UUID` | FK → `properties(id)` |
| `room_id` | `UUID` | FK → `rooms(id)` |
| `lease_id` | `UUID` | FK → `leases(id)` |
| `meter_reading_id` | `UUID` | FK → `meter_readings(id)`, NULLABLE |
| `period` | `CHAR(7)` | `YYYY-MM` |
| `transfer_code` | `VARCHAR(50)` | Nội dung chuyển khoản VietQR (vd `P101-T12`) |
| `public_slug` | `VARCHAR(64)` | UNIQUE, đường dẫn `/hd/[slug]` |
| `due_date` | `DATE` | NOT NULL |
| `total_amount` | `NUMERIC(14,0)` | DEFAULT `0` |
| `paid_amount` | `NUMERIC(14,0)` | DEFAULT `0` |
| `status` | `VARCHAR(20)` | `unpaid` \| `partial` \| `overdue` \| `paid` \| `cancelled` |
| `note` | `TEXT` | |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | |

### 8. `invoice_items` — Dòng chi tiết hoá đơn
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `invoice_id` | `UUID` | FK → `invoices(id)` ON DELETE CASCADE |
| `item_type` | `VARCHAR(24)` | `rent` \| `elec` \| `water` \| `service` \| `parking` \| `surcharge` |
| `label` | `VARCHAR(200)` | NOT NULL |
| `quantity` | `NUMERIC(10,2)` | DEFAULT `1` |
| `unit_price` | `NUMERIC(14,0)` | NOT NULL |
| `amount` | `NUMERIC(14,0)` | NOT NULL |
| `sort_order` | `SMALLINT` | DEFAULT `0` |

### 9. `payments` — Phiếu thu tiền
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `owner_id` | `UUID` | FK → `users(id)` |
| `invoice_id` | `UUID` | FK → `invoices(id)` |
| `amount` | `NUMERIC(14,0)` | NOT NULL (`> 0`) |
| `paid_at` | `TIMESTAMPTZ` | DEFAULT `NOW()` |
| `method` | `VARCHAR(20)` | `cash` \| `bank_transfer` \| `qr` \| `other` |
| `note` | `TEXT` | |
| `status` | `VARCHAR(20)` | `completed` \| `cancelled`, DEFAULT `completed` |
| `created_at` | `TIMESTAMPTZ` | |

### 10. `expenses` — Khoản chi vận hành
| Cột | Kiểu | Ràng buộc / Ghi chú |
| :--- | :--- | :--- |
| `id` | `UUID` | PK |
| `owner_id` | `UUID` | FK → `users(id)` |
| `property_id` | `UUID` | FK → `properties(id)`, NULLABLE (chi chung) |
| `room_id` | `UUID` | FK → `rooms(id)`, NULLABLE |
| `description` | `VARCHAR(255)` | NOT NULL |
| `amount` | `NUMERIC(14,0)` | NOT NULL (`> 0`) |
| `expense_date` | `DATE` | NOT NULL |
| `created_at` | `TIMESTAMPTZ` | |

---

## 3. Chỉ mục (Indexes) & Ràng buộc Toàn vẹn

- `rooms`: Index `(property_id, status)` phục vụ lọc nhanh màn hình quản lý phòng.
- `leases`: Index `(room_id, status)` — đảm bảo mỗi phòng chỉ có tối đa 1 `lease` đang `active` tại một thời điểm.
- `invoices`: Index `(owner_id, period, status)` phục vụ Dashboard & danh sách công nợ; `UNIQUE (public_slug)`.
- `payments`: Index `(invoice_id, status)` để tính lại `invoices.paid_amount` nhanh khi thêm/huỷ phiếu thu trong cùng DB transaction.
- `expenses`: Index `(owner_id, expense_date)` phục vụ báo cáo thu chi theo tháng.
- **Bảo toàn dữ liệu lịch sử**: Không dùng `ON DELETE CASCADE` từ `properties`, `rooms`, `tenants`, `leases` sang `invoices`/`payments`.
