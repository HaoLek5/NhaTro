export interface SepayWebhookPayload {
  id?: number | string;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  content?: string;
  transferType?: "in" | "out" | string;
  transferAmount?: number | string;
  referenceCode?: string;
}

export function extractSepayApiKey(authHeader: string | null): string | null {
  if (!authHeader) return null;
  const trimmed = authHeader.trim();
  const match = trimmed.match(/^(?:Apikey|Bearer)\s+(.+)$/i);
  return match?.[1]?.trim() || null;
}

function normalizeCode(input: string): string {
  return input.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
}

export function findMatchingInvoice<
  T extends { id: string; transferCode: string },
>(content: string, candidates: T[]): T | null {
  if (!content.trim()) return null;
  const normalizedContent = normalizeCode(content);

  // Ưu tiên khớp mã dài trước để tránh khớp nhầm tiền tố ngắn
  const sorted = [...candidates].sort(
    (a, b) => b.transferCode.length - a.transferCode.length
  );

  for (const inv of sorted) {
    const target = normalizeCode(inv.transferCode);
    if (target.length >= 3 && normalizedContent.includes(target)) {
      return inv;
    }
  }
  return null;
}
