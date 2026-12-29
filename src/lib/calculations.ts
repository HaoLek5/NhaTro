import { formatPeriodLabel, formatVnd } from "@/lib/format";

export type WaterMode = "fixed" | "per_person" | "per_m3";
export type BillingMode = "advance_rent" | "same_period";

export interface DraftInvoiceItem {
  itemType: "rent" | "elec" | "water" | "service" | "parking" | "surcharge";
  label: string;
  quantity: number;
  unitPrice: number;
  amount: number;
  sortOrder: number;
}

export function getDaysInPeriod(period: string): number {
  const [y, m] = period.split("-").map(Number);
  if (!y || !m) return 30;
  return new Date(y, m, 0).getDate();
}

export function getPreviousPeriod(period: string): string {
  const [y, m] = period.split("-").map(Number);
  if (!y || !m) return period;
  const prev = new Date(y, m - 2, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

export function getNextPeriod(period: string): string {
  const [y, m] = period.split("-").map(Number);
  if (!y || !m) return period;
  const next = new Date(y, m, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

export function computeDueDate(
  period: string,
  dueDay: number,
  billingMode: BillingMode = "same_period"
): Date {
  const targetPeriod =
    billingMode === "advance_rent" ? getNextPeriod(period) : period;
  const [y, m] = targetPeriod.split("-").map(Number);
  const daysInMonth = getDaysInPeriod(targetPeriod);
  const day =
    dueDay === 0 ? daysInMonth : Math.min(Math.max(dueDay, 1), daysInMonth);
  return new Date(Date.UTC(y, m - 1, day));
}

export function buildTransferCode(roomCode: string, period: string): string {
  const cleanRoom = roomCode.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const [, month] = period.split("-");
  return `P${cleanRoom}-T${month || "01"}`;
}

export function calculateRentItem(params: {
  monthlyRent: number;
  moveInDate: Date;
  period: string;
  billingMode?: BillingMode;
}): DraftInvoiceItem {
  const {
    monthlyRent,
    moveInDate,
    period,
    billingMode = "same_period",
  } = params;
  const [year, month] = period.split("-").map(Number);
  const totalDays = getDaysInPeriod(period);

  const moveInYear = moveInDate.getFullYear();
  const moveInMonth = moveInDate.getMonth() + 1;
  const moveInDay = moveInDate.getDate();

  if (moveInYear === year && moveInMonth === month && moveInDay > 1) {
    const daysStayed = Math.max(1, totalDays - moveInDay + 1);
    const raw = (monthlyRent * daysStayed) / totalDays;
    const rounded = Math.round(raw / 1000) * 1000;
    return {
      itemType: "rent",
      label: `Tiền phòng (${daysStayed}/${totalDays} ngày)`,
      quantity: 1,
      unitPrice: rounded,
      amount: rounded,
      sortOrder: 1,
    };
  }

  const rentPeriod =
    billingMode === "advance_rent" ? getNextPeriod(period) : period;

  return {
    itemType: "rent",
    label: `Tiền phòng ${formatPeriodLabel(rentPeriod)}`,
    quantity: 1,
    unitPrice: monthlyRent,
    amount: monthlyRent,
    sortOrder: 1,
  };
}

export function buildInvoiceDraftItems(params: {
  period: string;
  billingMode?: BillingMode;
  moveInDate: Date;
  monthlyRent: number;
  occupantsCount: number;
  motorbikeCount: number;
  serviceOverrides?: Record<string, number> | null;
  propertyFees: {
    elecPrice: number;
    waterMode: WaterMode;
    waterPrice: number;
    internetFee: number;
    trashFee: number;
    serviceFee: number;
    motorbikeFee: number;
  };
  meter?: {
    elecOld: number;
    elecNew: number;
    waterOld: number;
    waterNew: number;
  } | null;
}): DraftInvoiceItem[] {
  const {
    period,
    billingMode = "same_period",
    moveInDate,
    monthlyRent,
    occupantsCount,
    motorbikeCount,
    serviceOverrides,
    propertyFees,
    meter,
  } = params;

  const items: DraftInvoiceItem[] = [];
  let sort = 1;

  // 1. Tiền phòng
  const rentItem = calculateRentItem({
    monthlyRent,
    moveInDate,
    period,
    billingMode,
  });
  items.push({ ...rentItem, sortOrder: sort++ });

  // 2. Tiền điện
  if (meter) {
    const elecUsage = Math.max(0, Number((meter.elecNew - meter.elecOld).toFixed(2)));
    const elecAmount = Math.round(elecUsage * propertyFees.elecPrice);
    if (elecUsage > 0 || propertyFees.elecPrice > 0) {
      items.push({
        itemType: "elec",
        label: `Điện (${meter.elecOld} → ${meter.elecNew} = ${elecUsage} kWh)`,
        quantity: elecUsage,
        unitPrice: propertyFees.elecPrice,
        amount: elecAmount,
        sortOrder: sort++,
      });
    }
  }

  // 3. Tiền nước (3 chế độ)
  if (propertyFees.waterPrice > 0) {
    if (propertyFees.waterMode === "fixed") {
      items.push({
        itemType: "water",
        label: "Nước sinh hoạt (Khoán/phòng)",
        quantity: 1,
        unitPrice: propertyFees.waterPrice,
        amount: propertyFees.waterPrice,
        sortOrder: sort++,
      });
    } else if (propertyFees.waterMode === "per_person") {
      const qty = Math.max(1, occupantsCount);
      items.push({
        itemType: "water",
        label: `Nước sinh hoạt (${qty} người)`,
        quantity: qty,
        unitPrice: propertyFees.waterPrice,
        amount: qty * propertyFees.waterPrice,
        sortOrder: sort++,
      });
    } else if (propertyFees.waterMode === "per_m3" && meter) {
      const waterUsage = Math.max(
        0,
        Number((meter.waterNew - meter.waterOld).toFixed(2))
      );
      items.push({
        itemType: "water",
        label: `Nước (${meter.waterOld} → ${meter.waterNew} = ${waterUsage} m³)`,
        quantity: waterUsage,
        unitPrice: propertyFees.waterPrice,
        amount: Math.round(waterUsage * propertyFees.waterPrice),
        sortOrder: sort++,
      });
    }
  }

  // 4. Dịch vụ cố định (có hỗ trợ ghi đè theo khách)
  const overrides = serviceOverrides ?? {};
  const internetFee = overrides.internetFee ?? propertyFees.internetFee;
  const trashFee = overrides.trashFee ?? propertyFees.trashFee;
  const serviceFee = overrides.serviceFee ?? propertyFees.serviceFee;

  if (internetFee > 0) {
    items.push({
      itemType: "service",
      label: "Internet / Wifi",
      quantity: 1,
      unitPrice: internetFee,
      amount: internetFee,
      sortOrder: sort++,
    });
  }
  if (trashFee > 0) {
    items.push({
      itemType: "service",
      label: "Rác vệ sinh",
      quantity: 1,
      unitPrice: trashFee,
      amount: trashFee,
      sortOrder: sort++,
    });
  }
  if (serviceFee > 0) {
    items.push({
      itemType: "service",
      label: "Phí dịch vụ chung",
      quantity: 1,
      unitPrice: serviceFee,
      amount: serviceFee,
      sortOrder: sort++,
    });
  }

  // 5. Giữ xe máy
  if (motorbikeCount > 0 && propertyFees.motorbikeFee > 0) {
    items.push({
      itemType: "parking",
      label: `Giữ xe máy (${motorbikeCount} xe)`,
      quantity: motorbikeCount,
      unitPrice: propertyFees.motorbikeFee,
      amount: motorbikeCount * propertyFees.motorbikeFee,
      sortOrder: sort++,
    });
  }

  return items;
}

export function deriveInvoiceStatus(params: {
  totalAmount: number;
  paidAmount: number;
  dueDate: Date;
  currentStatus?: string;
  now?: Date;
}): "unpaid" | "partial" | "overdue" | "paid" | "cancelled" {
  if (params.currentStatus === "cancelled") return "cancelled";
  if (params.totalAmount > 0 && params.paidAmount >= params.totalAmount) {
    return "paid";
  }
  if (params.paidAmount > 0 && params.paidAmount < params.totalAmount) {
    return "partial";
  }
  const now = params.now ?? new Date();
  const todayUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  );
  if (params.dueDate.getTime() < todayUtc.getTime()) {
    return "overdue";
  }
  return "unpaid";
}

export function buildZaloReminderMessage(params: {
  tenantName: string;
  roomCode: string;
  propertyName: string;
  period: string;
  totalAmount: number;
  paidAmount: number;
  dueDate: string;
  transferCode: string;
  publicUrl: string;
  bankInfo?: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
  } | null;
}): string {
  const remaining = Math.max(0, params.totalAmount - params.paidAmount);
  const lines = [
    `Chào ${params.tenantName}, gửi bạn hoá đơn Phòng ${params.roomCode} (${params.propertyName}) kỳ ${formatPeriodLabel(params.period)}:`,
    `• Tổng cộng: ${formatVnd(params.totalAmount)}`,
  ];

  if (params.paidAmount > 0) {
    lines.push(`• Đã thanh toán: ${formatVnd(params.paidAmount)}`);
    lines.push(`• Còn thiếu: ${formatVnd(remaining)}`);
  }

  lines.push(`• Hạn thanh toán: ${params.dueDate}`);

  if (params.bankInfo) {
    lines.push(
      `• Chuyển khoản: ${params.bankInfo.bankCode} - ${params.bankInfo.accountNumber} (${params.bankInfo.accountName})`
    );
    lines.push(`• Nội dung CK: ${params.transferCode}`);
  }

  lines.push(`Xem chi tiết & quét mã QR tại: ${params.publicUrl}`);
  return lines.join("\n");
}

export function calculatePropertyNetProfit(params: {
  collected: number;
  operatingExpense: number;
  isSubleased: boolean;
  masterLandlordRent: number;
}): { subleaseCost: number; netProfit: number } {
  const subleaseCost = params.isSubleased
    ? Math.max(0, Math.round(params.masterLandlordRent))
    : 0;
  return {
    subleaseCost,
    netProfit: params.collected - params.operatingExpense - subleaseCost,
  };
}

export function allocateDepositToInvoices(
  depositAmount: number,
  unpaidInvoices: { id: string; remaining: number }[]
): {
  allocations: { invoiceId: string; amount: number }[];
  totalAllocated: number;
  remainingDepositToRefund: number;
  remainingUnpaidDebt: number;
} {
  let availableDeposit = Math.max(0, Math.round(depositAmount));
  const allocations: { invoiceId: string; amount: number }[] = [];
  let totalAllocated = 0;
  let totalDebt = 0;

  for (const inv of unpaidInvoices) {
    const rem = Math.max(0, Math.round(inv.remaining));
    totalDebt += rem;
    if (rem <= 0 || availableDeposit <= 0) continue;

    const applied = Math.min(availableDeposit, rem);
    allocations.push({ invoiceId: inv.id, amount: applied });
    availableDeposit -= applied;
    totalAllocated += applied;
  }

  return {
    allocations,
    totalAllocated,
    remainingDepositToRefund: availableDeposit,
    remainingUnpaidDebt: Math.max(0, totalDebt - totalAllocated),
  };
}
