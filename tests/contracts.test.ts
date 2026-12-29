import { describe, expect, it } from "vitest";
import {
  generateVerificationCode,
  renderContractText,
  verifyTenantCccdLast4,
} from "@/lib/contract-template";

describe("contract template & verification helpers", () => {
  it("tạo mã xác thực 12 ký tự dạng XXXX XXXX XXXX", () => {
    const code = generateVerificationCode();
    expect(code).toMatch(/^[0-9A-F]{4} [0-9A-F]{4} [0-9A-F]{4}$/);
  });

  it("xác thực đúng 4 số cuối CCCD (và cho qua nếu chưa lưu CCCD)", () => {
    expect(verifyTenantCccdLast4("079199001234", "1234")).toBe(true);
    expect(verifyTenantCccdLast4("079199001234", "9999")).toBe(false);
    expect(verifyTenantCccdLast4(null, "")).toBe(true);
  });

  it("trộn đầy đủ thông tin Bên A, Bên B, tài sản và thoả thuận thêm", () => {
    const text = renderContractText({
      ownerName: "Nguyễn Văn Minh",
      ownerPhone: "0901234567",
      tenantName: "Trần Thị Lan",
      tenantPhone: "0912345678",
      tenantCccd: "079199001234",
      propertyName: "Nhà trọ Sư Vạn Hạnh",
      roomCode: "101",
      floor: 1,
      startDate: "01/06/2026",
      endDate: "01/06/2027",
      agreedRent: 3500000,
      agreedDeposit: 3500000,
      elecPrice: 3500,
      waterDesc: "100.000đ/người/tháng",
      dueDay: 5,
      assets: [{ name: "Máy lạnh", quantity: 1, condition: "Mới" }],
      extraTerms: "Không nuôi thú cưng.",
    });

    expect(text).toContain("Nguyễn Văn Minh");
    expect(text).toContain("Trần Thị Lan");
    expect(text).toContain("Phòng 101");
    expect(text).toContain("Máy lạnh (SL: 1)");
    expect(text).toContain("Không nuôi thú cưng.");
  });
});
