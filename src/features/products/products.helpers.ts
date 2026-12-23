import type { StatusTone } from "@/components/ui/StatusBadge";
import { slugify } from "@/lib/format";
import { Product, ProductStatus } from "./products.types";

export const productStatusLabelMap: Record<ProductStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  ARCHIVED: "Archived",
};

export const productStatusToneMap: Record<ProductStatus, StatusTone> = {
  DRAFT: "warning",
  SUBMITTED: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  ARCHIVED: "success", // StatusTone ke mutabiq adjust kar sakte hain
};

export const PRODUCT_TABS: { value: ProductStatus | "ALL"; label: string }[] = [
    { value: "ALL", label: "All" },

  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "DRAFT", label: "Draft" },
    { value: "SUBMITTED", label: "Submitted" },

];

type ProductPriceInput = {
  variants?: Product["variants"] | number;
  price?: number | null;
};

type ProductSummaryInput = {
  variants?: Product["variants"] | number;
  sizeChartId?: string | null;
  images?: string[] | null;
};
/** Lowest variant price, which is what the storefront shows as "from". */
export const getProductPrice = (p: ProductPriceInput): number => {
  if (Array.isArray(p.variants)) {
    const prices = p.variants
      .map((v) => v.priceMinor)
      .filter((price): price is number => typeof price === "number");
    return prices.length ? Math.min(...prices) : 0;
  }
  return typeof p.price === "number" ? p.price : 0;
};

export const getProductSummary = (p: ProductSummaryInput): string => {
  const variantCount = Array.isArray(p.variants)
    ? p.variants.length
    : typeof p.variants === "number"
      ? p.variants
      : 0;

  const imageCount = Array.isArray(p.images) ? p.images.length : 0;

  const parts = [
    `${variantCount} variant${variantCount === 1 ? "" : "s"}`,
    p.sizeChartId ? "size chart added" : "no size chart",
    `${imageCount} image${imageCount === 1 ? "" : "s"}`,
  ];

  return parts.join(" · ");
};

/** Photos: at least MIN to publish, at most MAX. */
export const MIN_PUBLISH_IMAGES = 3;
export const MAX_PRODUCT_IMAGES = 12;
export const MAX_VARIANTS = 60;
export const MAX_DISPATCH_DAYS = 60;
/** SKU: letters, digits, dot, dash and underscore; unique for the seller. */
export const SKU_PATTERN = /^[A-Za-z0-9._-]+$/;

export const newVariantId = () =>
  `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

// ── Search engine (SEO) fields ────────────────────────────────────────────

/** Where products live on the storefront; used for the search preview. */
export const STOREFRONT_ORIGIN = "https://www.aariee.com";

/** Roughly what Google shows before cutting the text off with "…". */
export const META_TITLE_MAX = 70;
export const META_DESCRIPTION_MAX = 160;

export const PRODUCT_SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** e.g. "Kapra Co" + "Space print night suit" → "kapra-co-space-print-night-suit". */
export const productSlug = (sellerName: string, name: string) =>
  slugify(`${sellerName} ${name}`).replace(/^-+|-+$/g, "");

export const productUrl = (slug: string) =>
  `${STOREFRONT_ORIGIN}/products/${slug}`;

/** What the storefront uses when the meta title is left empty. */
export const defaultMetaTitle = (name: string, sellerName: string) =>
  name.trim()
    ? sellerName
      ? `${name.trim()} by ${sellerName}`
      : name.trim()
    : "";

/** What the storefront uses when the meta description is left empty. */
export const defaultMetaDescription = (description: string) =>
  description.replace(/\s+/g, " ").trim().slice(0, META_DESCRIPTION_MAX);

/** Cuts text the way a search result would, so the preview looks real. */
export const truncateForPreview = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;









//pricing to pkr
export const toMinor = (val: string | number | null | undefined): number => {
  if (val === null || val === undefined || String(val).trim() === "") return 0;
  const num = Number(String(val).replace(/,/g, "").trim());
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * 100);
};

export const toMinorOrNull = (
  val: string | number | null | undefined,
): number | null => {
  if (val === null || val === undefined || String(val).trim() === "") return null;
  const num = Number(String(val).replace(/,/g, "").trim());
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100);
}; 


//get function
/** Paisa from the API → rupees as text, for an input box. 145000 or "145000" → "1450", null → "". */

export const minorToInput = (m?: number | string | null) => {
  if (m === null || m === undefined || m === "") return "";
  const n = Number(m);
  return Number.isFinite(n) ? String(n / 100) : "";
};
/** Paisa from the API → rupees as a number, for showing prices. 145000 → 1450. */
export const fromMinor = (m?: number | string | null) => {
  if (m === null || m === undefined || m === "") return undefined;
  const n = Number(m);
  return Number.isFinite(n) ? n / 100 : undefined;
};