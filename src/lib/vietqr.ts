export interface BankOption {
  code: string;
  name: string;
  shortName: string;
}

export const VIETQR_BANKS: BankOption[] = [
  { code: "VCB", shortName: "Vietcombank", name: "Vietcombank (VCB)" },
  { code: "MB", shortName: "MB Bank", name: "MB Bank (Quân Đội)" },
  { code: "TCB", shortName: "Techcombank", name: "Techcombank (TCB)" },
  { code: "ACB", shortName: "ACB", name: "ACB (Á Châu)" },
  { code: "BIDV", shortName: "BIDV", name: "BIDV" },
  { code: "ICB", shortName: "VietinBank", name: "VietinBank (ICB)" },
  { code: "VPB", shortName: "VPBank", name: "VPBank" },
  { code: "TPB", shortName: "TPBank", name: "TPBank" },
  { code: "STB", shortName: "Sacombank", name: "Sacombank" },
  { code: "VIB", shortName: "VIB", name: "VIB (Quốc Tế)" },
  { code: "HDB", shortName: "HDBank", name: "HDBank" },
  { code: "SHB", shortName: "SHB", name: "SHB" },
  { code: "OCB", shortName: "OCB", name: "OCB (Phương Đông)" },
  { code: "MSB", shortName: "MSB", name: "MSB (Hàng Hải)" },
  { code: "EIB", shortName: "Eximbank", name: "Eximbank" },
  { code: "LPB", shortName: "LPBank", name: "LPBank" },
  { code: "VBA", shortName: "Agribank", name: "Agribank" },
];

export function buildVietQrUrl(params: {
  bankCode: string;
  accountNumber: string;
  accountName?: string | null;
  amount?: number;
  addInfo?: string;
}): string {
  const { bankCode, accountNumber, accountName, amount, addInfo } = params;
  const base = `https://img.vietqr.io/image/${encodeURIComponent(
    bankCode.trim()
  )}-${encodeURIComponent(accountNumber.trim())}-compact2.png`;

  const query = new URLSearchParams();
  if (amount && amount > 0) {
    query.set("amount", String(Math.round(amount)));
  }
  if (addInfo) {
    query.set("addInfo", addInfo);
  }
  if (accountName) {
    query.set("accountName", accountName.toUpperCase());
  }

  const qs = query.toString();
  return qs ? `${base}?${qs}` : base;
}

export function normalizeAccountName(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[^a-zA-Z0-9\s]/g, "")
    .trim()
    .toUpperCase();
}
