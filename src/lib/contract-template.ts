import crypto from "crypto";
import { formatVnd } from "@/lib/format";

export function generateVerificationCode(): string {
  const hex = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `${hex.slice(0, 4)} ${hex.slice(4, 8)} ${hex.slice(8, 12)}`;
}

export function verifyTenantCccdLast4(
  storedCccd: string | null | undefined,
  inputLast4: string
): boolean {
  const cleanStored = (storedCccd ?? "").replace(/\D/g, "");
  if (cleanStored.length < 4) return true; // Nếu chủ chưa nhập CCCD cho khách thì không chặn
  const cleanInput = inputLast4.replace(/\D/g, "");
  return cleanInput.length === 4 && cleanStored.endsWith(cleanInput);
}

export function renderContractText(params: {
  ownerName: string;
  ownerPhone?: string | null;
  tenantName: string;
  tenantPhone?: string | null;
  tenantCccd?: string | null;
  propertyName: string;
  propertyAddress?: string | null;
  roomCode: string;
  floor: number;
  startDate: string;
  endDate?: string | null;
  agreedRent: number;
  agreedDeposit: number;
  elecPrice: number;
  waterDesc: string;
  dueDay: number;
  assets: { name: string; quantity: number; condition: string }[];
  extraTerms?: string | null;
}): string {
  const dueText =
    params.dueDay === 0
      ? "ngày cuối cùng hằng tháng"
      : `ngày ${params.dueDay} hằng tháng`;

  const assetLines =
    params.assets.length > 0
      ? params.assets
          .map((a, idx) => `   ${idx + 1}. ${a.name} (SL: ${a.quantity}) — Tình trạng: ${a.condition}`)
          .join("\n")
      : "   (Không có tài sản bàn giao riêng)";

  const sections = [
    "CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM\nĐộc lập - Tự do - Hạnh phúc\n---",
    "HỢP ĐỒNG THUÊ PHÒNG TRỌ",
    `1. BÊN CHO THUÊ (BÊN A)\n- Họ và tên: ${params.ownerName}\n- Số điện thoại: ${params.ownerPhone || "Chưa cập nhật"}`,
    `2. BÊN THUÊ (BÊN B)\n- Họ và tên: ${params.tenantName}\n- Số điện thoại: ${params.tenantPhone || "Chưa cập nhật"}\n- Số CCCD/CMND: ${params.tenantCccd || "Chưa cập nhật"}`,
    `3. ĐỐI TƯỢNG & THỜI HẠN THUÊ\n- Cơ sở: ${params.propertyName}${params.propertyAddress ? ` (${params.propertyAddress})` : ""}\n- Phòng thuê: Phòng ${params.roomCode} (Tầng ${params.floor})\n- Ngày bắt đầu: ${params.startDate}\n- Ngày kết thúc: ${params.endDate || "Không xác định thời hạn"}`,
    `4. GIÁ THUÊ, TIỀN CỌC & THANH TOÁN\n- Giá thuê phòng: ${formatVnd(params.agreedRent)} / tháng\n- Tiền đặt cọc: ${formatVnd(params.agreedDeposit)} (hoàn trả khi kết thúc hợp đồng đúng hạn và bàn giao nguyên trạng phòng)\n- Hạn thanh toán: ${dueText}`,
    `5. CHI PHÍ ĐIỆN, NƯỚC & DỊCH VỤ\n- Điện sinh hoạt: ${formatVnd(params.elecPrice)} / kWh\n- Nước sinh hoạt: ${params.waterDesc}`,
    `6. DANH MỤC TÀI SẢN BÀN GIAO\n${assetLines}`,
    `7. TRÁCH NHIỆM HAI BÊN\n- Bên A đảm bảo quyền sử dụng phòng ổn định và phối hợp sửa chữa hư hỏng hạ tầng.\n- Bên B sử dụng phòng đúng mục đích, giữ gìn vệ sinh, an ninh trật tự, tuân thủ quy định PCCC và thanh toán đúng hạn.`,
  ];

  if (params.extraTerms?.trim()) {
    sections.push(`8. THOẢ THUẬN BỔ SUNG\n${params.extraTerms.trim()}`);
  }

  return sections.join("\n\n");
}
