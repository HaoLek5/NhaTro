import { describe, expect, it } from "vitest";
import { extractSepayApiKey, findMatchingInvoice } from "@/lib/sepay";

describe("sepay webhook helpers", () => {
  it("tách đúng API key từ header Apikey hoặc Bearer", () => {
    expect(extractSepayApiKey("Apikey nha_secret_123456")).toBe(
      "nha_secret_123456"
    );
    expect(extractSepayApiKey("Bearer my_token_999")).toBe("my_token_999");
    expect(extractSepayApiKey("Basic abc")).toBeNull();
    expect(extractSepayApiKey(null)).toBeNull();
  });

  it("khớp đúng mã chuyển khoản dù ngân hàng bỏ dấu gạch ngang hoặc viết thường", () => {
    const candidates = [
      { id: "inv-1", transferCode: "P101-T12" },
      { id: "inv-2", transferCode: "P102-T12" },
      { id: "inv-3", transferCode: "P1010-T12" },
    ];

    expect(
      findMatchingInvoice("MBVCB.99999 p101 t12 thanh toan tien phong", candidates)?.id
    ).toBe("inv-1");

    expect(
      findMatchingInvoice("CK P1010-T12", candidates)?.id
    ).toBe("inv-3");

    expect(
      findMatchingInvoice("Chuyen tien mua ca phe", candidates)
    ).toBeNull();
  });
});
