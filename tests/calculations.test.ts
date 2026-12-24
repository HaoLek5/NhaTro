import { describe, expect, it } from "vitest";
import {
  buildInvoiceDraftItems,
  buildTransferCode,
  buildZaloReminderMessage,
  calculateRentItem,
  computeDueDate,
  deriveInvoiceStatus,
  getDaysInPeriod,
  getPreviousPeriod,
} from "@/lib/calculations";

describe("calculations — kỳ & ngày hạn", () => {
  it("tính đúng số ngày trong tháng (gồm tháng 2 năm thường & nhuận)", () => {
    expect(getDaysInPeriod("2026-02")).toBe(28);
    expect(getDaysInPeriod("2024-02")).toBe(29);
    expect(getDaysInPeriod("2026-12")).toBe(31);
    expect(getDaysInPeriod("2026-04")).toBe(30);
  });

  it("tính đúng kỳ trước kể cả chuyển năm", () => {
    expect(getPreviousPeriod("2026-12")).toBe("2026-11");
    expect(getPreviousPeriod("2026-01")).toBe("2025-12");
  });

  it("tính đúng hạn đóng tiền (cuối tháng = 0 hoặc ngày cố định)", () => {
    expect(computeDueDate("2026-02", 0).toISOString().slice(0, 10)).toBe(
      "2026-02-28"
    );
    expect(computeDueDate("2026-12", 5).toISOString().slice(0, 10)).toBe(
      "2026-12-05"
    );
  });

  it("tạo mã chuyển khoản chuẩn in hoa không dấu", () => {
    expect(buildTransferCode("101", "2026-12")).toBe("P101-T12");
    expect(buildTransferCode("a-202", "2026-05")).toBe("PA202-T05");
  });
});

describe("calculations — tiền phòng & proration", () => {
  it("thu đủ tháng khi khách vào từ các tháng trước", () => {
    const item = calculateRentItem({
      monthlyRent: 3500000,
      moveInDate: new Date("2026-06-15"),
      period: "2026-12",
    });
    expect(item.amount).toBe(3500000);
    expect(item.label).toBe("Tiền phòng T12/2026");
  });

  it("tính proration làm tròn nghìn đồng khi khách vào giữa tháng", () => {
    const item = calculateRentItem({
      monthlyRent: 3500000,
      moveInDate: new Date("2026-12-23"),
      period: "2026-12",
    });
    // 23..31 = 9 ngày / 31 ngày -> 3.500.000 * 9 / 31 = 1.016.129 -> làm tròn 1.016.000
    expect(item.amount).toBe(1016000);
    expect(item.label).toBe("Tiền phòng (9/31 ngày)");
  });
});

describe("calculations — sinh dòng hoá đơn theo 3 chế độ nước & ghi đè phí", () => {
  const baseFees = {
    elecPrice: 3500,
    waterPrice: 100000,
    internetFee: 100000,
    trashFee: 30000,
    serviceFee: 50000,
    motorbikeFee: 100000,
  };

  it("tính đúng chế độ nước Theo người + ghi đè miễn phí Internet", () => {
    const items = buildInvoiceDraftItems({
      period: "2026-12",
      moveInDate: new Date("2026-01-01"),
      monthlyRent: 3500000,
      occupantsCount: 2,
      motorbikeCount: 1,
      serviceOverrides: { internetFee: 0 },
      propertyFees: { ...baseFees, waterMode: "per_person" },
      meter: { elecOld: 100, elecNew: 150, waterOld: 0, waterNew: 0 },
    });

    const byType = Object.fromEntries(items.map((i) => [i.itemType, i]));
    expect(byType.rent.amount).toBe(3500000);
    expect(byType.elec.amount).toBe(50 * 3500);
    expect(byType.water.amount).toBe(2 * 100000);
    expect(byType.parking.amount).toBe(100000);
    // Internet = 0 nên không xuất hiện
    expect(items.some((i) => i.label.includes("Internet"))).toBe(false);
  });

  it("tính đúng chế độ nước Khoán / phòng", () => {
    const items = buildInvoiceDraftItems({
      period: "2026-12",
      moveInDate: new Date("2026-01-01"),
      monthlyRent: 3000000,
      occupantsCount: 3,
      motorbikeCount: 0,
      propertyFees: { ...baseFees, waterMode: "fixed", waterPrice: 150000 },
      meter: null,
    });

    const water = items.find((i) => i.itemType === "water");
    expect(water?.amount).toBe(150000);
  });

  it("tính đúng chế độ nước Theo khối (m³)", () => {
    const items = buildInvoiceDraftItems({
      period: "2026-12",
      moveInDate: new Date("2026-01-01"),
      monthlyRent: 3000000,
      occupantsCount: 2,
      motorbikeCount: 0,
      propertyFees: { ...baseFees, waterMode: "per_m3", waterPrice: 20000 },
      meter: { elecOld: 0, elecNew: 10, waterOld: 12, waterNew: 20 },
    });

    const water = items.find((i) => i.itemType === "water");
    expect(water?.quantity).toBe(8);
    expect(water?.amount).toBe(160000);
  });
});

describe("calculations — trạng thái hoá đơn & tin nhắn Zalo", () => {
  it("suy ra đúng trạng thái paid / partial / overdue / unpaid / cancelled", () => {
    const now = new Date("2026-12-20T00:00:00Z");
    expect(
      deriveInvoiceStatus({
        totalAmount: 3500000,
        paidAmount: 3500000,
        dueDate: new Date("2026-12-05T00:00:00Z"),
        now,
      })
    ).toBe("paid");

    expect(
      deriveInvoiceStatus({
        totalAmount: 3500000,
        paidAmount: 1000000,
        dueDate: new Date("2026-12-05T00:00:00Z"),
        now,
      })
    ).toBe("partial");

    expect(
      deriveInvoiceStatus({
        totalAmount: 3500000,
        paidAmount: 0,
        dueDate: new Date("2026-12-05T00:00:00Z"),
        now,
      })
    ).toBe("overdue");

    expect(
      deriveInvoiceStatus({
        totalAmount: 3500000,
        paidAmount: 0,
        dueDate: new Date("2026-12-28T00:00:00Z"),
        now,
      })
    ).toBe("unpaid");

    expect(
      deriveInvoiceStatus({
        totalAmount: 3500000,
        paidAmount: 0,
        dueDate: new Date("2026-12-05T00:00:00Z"),
        currentStatus: "cancelled",
        now,
      })
    ).toBe("cancelled");
  });

  it("sinh tin nhắn nhắc Zalo đủ thông tin STK & link /hd", () => {
    const msg = buildZaloReminderMessage({
      tenantName: "Trần Thị Lan",
      roomCode: "101",
      propertyName: "Nhà trọ Sư Vạn Hạnh",
      period: "2026-12",
      totalAmount: 4000000,
      paidAmount: 1000000,
      dueDate: "05/12/2026",
      transferCode: "P101-T12",
      publicUrl: "https://example.com/hd/abc123",
      bankInfo: {
        bankCode: "MB",
        accountNumber: "0901234567",
        accountName: "NGUYEN VAN MINH",
      },
    });

    expect(msg).toContain("Phòng 101");
    expect(msg).toContain("P101-T12");
    expect(msg).toContain("https://example.com/hd/abc123");
    expect(msg).toContain("Còn thiếu");
  });
});
