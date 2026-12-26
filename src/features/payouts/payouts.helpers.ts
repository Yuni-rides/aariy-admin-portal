import type { StatusTone } from "@/components/ui/StatusBadge";
import { PayoutBlock, StatementMonth, VendorStatement } from "./payouts.types";

/** "PKR 1,250.50" or "PKR 1,250": a balance is paid to the paisa. */
export const formatMoney = (amount: number) =>
  `${amount < 0 ? "− " : ""}PKR ${Math.abs(amount).toLocaleString("en-PK", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

export const payoutBlockLabelMap: Record<PayoutBlock, string> = {
  SELLER_SUSPENDED: "Vendor not approved",
  TAX_ID_MISSING: "NTN not verified",
  BANK_NOT_VERIFIED: "Bank account not verified",
};

export const statementStatusMap: Record<VendorStatement["status"], { label: string; tone: StatusTone }> = {
  DRAFT: { label: "Draft", tone: "warning" },
  IN_REVIEW: { label: "In review", tone: "info" },
  ON_HOLD: { label: "On hold", tone: "warning" },
  ISSUED: { label: "Issued", tone: "success" },
  SUPERSEDED: { label: "Replaced", tone: "neutral" },
};

const MONTHS_SHOWN = 12;

/** The last finished months, newest first. A running month can still change, so it has no statement yet. */
export const finishedMonths = (now = new Date()): StatementMonth[] => {
  const [year, month] = now.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }).split("-").map(Number);
  return Array.from({ length: MONTHS_SHOWN }, (_, i) => {
    const d = new Date(Date.UTC(year, month - 2 - i, 1));
    return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
  });
};

/** "November 2026" */
export const monthLabel = ({ year, month }: StatementMonth) =>
  new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
