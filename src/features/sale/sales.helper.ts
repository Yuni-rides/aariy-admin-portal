import { StatusTone } from "@/components/ui/StatusBadge";
import { Sale, SaleState } from "./sales.types";

export type SaleTab = SaleState | "ALL";

/** The API allows 1 to 90. */
export const MIN_DISCOUNT = 1;
export const MAX_DISCOUNT = 90;

export const saleStateMap: Record<SaleState, { label: string; tone: StatusTone }> = {
  LIVE: { label: "Live", tone: "success" },
  UPCOMING: { label: "Upcoming", tone: "info" },
  ENDED: { label: "Ended", tone: "neutral" },
  OFF: { label: "Off", tone: "danger" },
};

export const SALES_TABS: { value: SaleTab; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "LIVE", label: "Live" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "ENDED", label: "Ended" },
  { value: "OFF", label: "Off" },
];

const count = (n: number, one: string, many: string) => (n ? [`${n} ${n === 1 ? one : many}`] : []);

/** "Everything" or "2 brands, 1 category". */
export const coversText = (s: Sale) =>
  s.appliesTo === "ALL"
    ? "Everything"
    : [
        ...count(s.brandIds.length, "brand", "brands"),
        ...count(s.categoryIds.length, "category", "categories"),
        ...count(s.productIds.length, "product", "products"),
      ].join(", ");

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/** ISO → the value a datetime-local input needs, in this computer's time. */
export const toDateTimeLocal = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
