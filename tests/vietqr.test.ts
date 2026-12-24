import { describe, expect, it } from "vitest";
import { buildVietQrUrl, normalizeAccountName } from "@/lib/vietqr";

describe("vietqr helpers", () => {
  it("chuẩn hoá tên chủ tài khoản tiếng Việt sang in hoa không dấu", () => {
    expect(normalizeAccountName("Nguyễn Văn Đạt")).toBe("NGUYEN VAN DAT");
    expect(normalizeAccountName("  trần thị hằng  ")).toBe("TRAN THI HANG");
  });

  it("dựng URL VietQR chứa đủ mã ngân hàng, STK, số tiền và nội dung CK", () => {
    const url = buildVietQrUrl({
      bankCode: "MB",
      accountNumber: "0901234567",
      accountName: "NGUYEN VAN MINH",
      amount: 3500000,
      addInfo: "P101-T12",
    });

    expect(url).toContain("https://img.vietqr.io/image/MB-0901234567-compact2.png");
    expect(url).toContain("amount=3500000");
    expect(url).toContain("addInfo=P101-T12");
    expect(url).toContain("accountName=NGUYEN+VAN+MINH");
  });
});
