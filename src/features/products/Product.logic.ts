/**
 * Product form: everything that is NOT screen code.
 *
 * - The shape of the form (FormState, FormVariant)
 * - Empty starting values
 * - Turning the API product into form values (toFormImages)
 * - Checking the form (validateForm, getChecklist)
 * - Turning the form into the body we send to the API (buildProductDto)
 *
 * The page imports these, so the page file only has to deal with the UI.
 */
import type { Category, CategoryField } from "@/features/categories/categories.types";
import type { AttributeValue, ProductSizeChart, SaveProductDto } from "./products.types";
import {
  MAX_DISPATCH_DAYS,
  MAX_VARIANTS,
  META_DESCRIPTION_MAX,
  META_TITLE_MAX,
  MIN_PUBLISH_IMAGES,
  SKU_PATTERN,
  newVariantId,
  toMinor,
  toMinorOrNull,
} from "./products.helpers";
import type { FormImage } from "./components/ProductPhotosCard";

// ─────────────────────────────────────────────────────────────
// 1. Form shape
// ─────────────────────────────────────────────────────────────

/** One row in the Variants table. Numbers stay strings while typing; we convert on save. */
export type FormVariant = {
  /** Only used by React to tell rows apart. Every row must have a different id. */
  id: string;
  /** Values for the category's variant fields, e.g. { size: "M", colour: "Red" }. */
  options: Record<string, string>;
  size: string;
  colour: string;
  sku: string;
  barcode: string;
  price: string;
  compareAtPrice: string;
  stock: string;
};

export type FormState = {
  sellerId: string;
  name: string;
  categoryId: string;
  description: string;
  material: string;
  care: string;
  dispatchMin: string;
  dispatchMax: string;
  attributes: Record<string, AttributeValue>;
  variants: FormVariant[];
  images: FormImage[];
  sizeChartId: string;
  /** The chart saved on the product, so it still shows if the brand's chart list doesn't include it. */
  productSizeChart: ProductSizeChart;
  metaTitle: string;
  metaDescription: string;
    collectionIds: string[];   // ← nayi

      showSizeChart: boolean;

};

/** The category's fields, split into "details" (one value per product) and "variant" (one per row). */
export type FieldGroups = {
  detailFields: CategoryField[];
  variantFields: CategoryField[];
};

// ─────────────────────────────────────────────────────────────
// 2. Empty values
// ─────────────────────────────────────────────────────────────

/** A new blank row. newVariantId() gives each row its own id. */
export const emptyVariant = (): FormVariant => ({
  id: newVariantId(),
  options: {},
  size: "",
  colour: "",
  sku: "",
  barcode: "",
  price: "",
  compareAtPrice: "",
  stock: "",
});

export const EMPTY_SIZE_CHART: ProductSizeChart = {
  id: "",
  brandId: undefined,
  name: "",
  unit: "",
  columns: [],
  rows: [],
  createdAt: undefined,
  updatedAt: undefined,
};

export const EMPTY_FORM: FormState = {
  sellerId: "",
  name: "",
  categoryId: "",
  description: "",
  material: "",
  care: "",
  dispatchMin: "",
  dispatchMax: "",
  attributes: {},
  variants: [emptyVariant()],
  images: [],
  sizeChartId: "",
  productSizeChart: EMPTY_SIZE_CHART,
  metaTitle: "",
  metaDescription: "",
    collectionIds: [] ,  // ← nayi
    showSizeChart:false
};

// ─────────────────────────────────────────────────────────────
// 3. Small helpers
// ─────────────────────────────────────────────────────────────

/** "" → NaN (so empty never counts as 0), otherwise the number. */
export const toNumber = (v: string) => (v.trim() === "" ? NaN : Number(v));

/** "" → null, otherwise the number. Used when building the API body. */
const toNumberOrNull = (v: string) => (v.trim() === "" ? null : Number(v));

/** True when an attribute has no real value. */
export const isBlank = (v: AttributeValue | undefined) =>
  v === undefined || v === "" || (Array.isArray(v) && v.length === 0) || (typeof v === "number" && Number.isNaN(v));

/**
 * The API may send images as plain strings or as { url, key, position } objects.
 * This turns either into { url, key } in the right order.
 */
export function toFormImages(images: unknown): FormImage[] {
  if (!Array.isArray(images)) return [];
  return [...images]
    .sort((a: any, b: any) => (a?.position ?? 0) - (b?.position ?? 0))
    .map((item: any): FormImage =>
      typeof item === "string"
        ? { url: item, key: item }
        : { url: item?.url ?? item?.key ?? "", key: typeof item?.key === "string" ? item.key : undefined },
    )
    .filter((img) => Boolean(img.url));
}

/** The first variant field (e.g. Size) is also saved as the row's "size". */
const variantSize = (v: FormVariant, variantFields: CategoryField[]) =>
  variantFields.length ? v.options[variantFields[0].code] ?? "" : v.size.trim();

/** Does this row miss a required size / variant value? */
const rowMissingVariantValue = (v: FormVariant, variantFields: CategoryField[]) =>
  variantFields.length
    ? variantFields.some((f) => f.isRequired !== false && !v.options[f.code]?.trim())
    : !v.size.trim();

// ─────────────────────────────────────────────────────────────
// 4. Checks
// ─────────────────────────────────────────────────────────────

/** Is anything required for publishing still empty? Drives the "Required details filled" tick. */
export function hasMissingRequiredDetails(form: FormState, { detailFields, variantFields }: FieldGroups) {
  return (
    !form.sellerId ||
    !form.name.trim() ||
    !form.categoryId ||
    !form.description.trim() ||
    form.dispatchMin === "" ||
    form.dispatchMax === "" ||
    detailFields.some((f) => f.isRequired && isBlank(form.attributes[f.code])) ||
    form.variants.some((v) => !v.sku.trim() || v.stock === "" || rowMissingVariantValue(v, variantFields))
  );
}

const priceOk = (v: FormVariant) => toNumber(v.price) > 0;

/** The "Before publishing" list on the right side. */
export function getChecklist(form: FormState, groups: FieldGroups, showSizeChart: boolean) {
  return [
    { label: `${MIN_PUBLISH_IMAGES} or more photos`, done: form.images.length >= MIN_PUBLISH_IMAGES },
    ...(showSizeChart
      ? [{ label: "Size chart chosen", done: Boolean(form.sizeChartId) }]
      : []),

    { label: "A price on every variant", done: form.variants.length > 0 && form.variants.every(priceOk) },
    { label: "Required details filled", done: !hasMissingRequiredDetails(form, groups) },
  ];
}

/**
 * Returns { fieldName: "error message" }. Empty object = no problems.
 *
 * Draft (publish = false): only format checks, so a half-filled product can still be saved.
 * Publish (publish = true): format checks + everything required must be filled.
 */
export function validateForm(form: FormState, groups: FieldGroups, publish: boolean): Record<string, string> {
  const { detailFields, variantFields } = groups;
  const e: Record<string, string> = {};

  // Always needed, even for a draft
  if (!form.sellerId) e.sellerId = "Choose a seller";
  if (!form.name.trim()) e.name = "Product name is required";

  // Dispatch days
  const min = toNumber(form.dispatchMin);
  const max = toNumber(form.dispatchMax);
  const badDay = (n: number) => !Number.isInteger(n) || n < 0 || n > MAX_DISPATCH_DAYS;
  if ((form.dispatchMin !== "" && badDay(min)) || (form.dispatchMax !== "" && badDay(max))) {
    e.dispatch = `Use whole days from 0 to ${MAX_DISPATCH_DAYS}`;
  } else if (form.dispatchMin !== "" && form.dispatchMax !== "" && max < min) {
    e.dispatch = `"To" can't be less than "From"`;
  }

  // Variants: only the first problem is shown
  const skus = form.variants.map((v) => v.sku.trim().toLowerCase()).filter(Boolean);
  if (form.variants.length > MAX_VARIANTS) {
    e.variants = `Up to ${MAX_VARIANTS} variants`;
  } else if (form.variants.some((v) => v.sku.trim() && !SKU_PATTERN.test(v.sku.trim()))) {
    e.variants = "SKU can only use letters, digits, . - and _";
  } else if (new Set(skus).size !== skus.length) {
    e.variants = "Each SKU must be different";
  } else if (form.variants.some((v) => v.price !== "" && !priceOk(v))) {
    e.variants = "Price must be above 0";
  } else if (form.variants.some((v) => v.compareAtPrice !== "" && !(toNumber(v.compareAtPrice) > toNumber(v.price)))) {
    e.variants = "Original price must be higher than the price";
  } else if (
    form.variants.some((v) => v.stock !== "" && !(Number.isInteger(toNumber(v.stock)) && toNumber(v.stock) >= 0))
  ) {
    e.variants = "Stock must be a whole number, 0 or more";
  }

  // SEO lengths
  if (form.metaTitle.trim().length > META_TITLE_MAX) e.metaTitle = `Keep it to ${META_TITLE_MAX} characters`;
  if (form.metaDescription.trim().length > META_DESCRIPTION_MAX)
    e.metaDescription = `Keep it to ${META_DESCRIPTION_MAX} characters`;

  if (!publish) return e;

  // Extra checks for "Save & publish"
  if (!form.categoryId) e.categoryId = "Choose a last-level category";
  if (!form.description.trim()) e.description = "Description is required";
  if (!e.dispatch && (form.dispatchMin === "" || form.dispatchMax === "")) e.dispatch = "Enter both days";

  for (const f of detailFields) {
    if (f.isRequired && isBlank(form.attributes[f.code])) e[`attr:${f.code}`] = "Required";
  }

  if (!e.variants) {
    if (form.variants.length === 0) {
      e.variants = "Add at least one variant";
    } else if (form.variants.some((v) => !priceOk(v) || !v.sku.trim() || v.stock === "")) {
      e.variants = "Every variant needs a SKU, a price and stock";
    } else if (!variantFields.length && form.variants.some((v) => !v.size.trim())) {
      e.variants = "Every variant needs a size";
    } else if (variantFields.length && form.variants.some((v) => variantFields.some((f) => !v.options[f.code]))) {
      e.variants = `Choose ${variantFields.map((f) => f.name.toLowerCase()).join(" and ")} for every variant`;
    }
  }

  if (form.images.length < MIN_PUBLISH_IMAGES) e.images = `Add at least ${MIN_PUBLISH_IMAGES} photos to publish`;



  if(form.showSizeChart===true)
  if (!form.sizeChartId) e.sizeChartId = "Choose or create a size chart to publish";

  return e;
}

// ─────────────────────────────────────────────────────────────
// 5. Form → API body
// ─────────────────────────────────────────────────────────────

/** Builds the body for both create and update. */
export type UpdateProductDto = Omit<SaveProductDto, "publish">;

function buildBaseProductPayload(
  form: FormState,
  { detailFields, variantFields }: FieldGroups,
  brandId: string | null,
) {
  
  return {
    brandId,
    name: form.name.trim(),
    categoryId: form.categoryId,
    description: form.description.trim(),
    material: form.material.trim() || undefined,
    care: form.care.trim() || undefined,
    dispatchMinDays: toNumberOrNull(form.dispatchMin) ?? 0,
    dispatchMaxDays: toNumberOrNull(form.dispatchMax) ?? 0,
    // Only send attributes that belong to the current category and have a value
    attributes: Object.fromEntries(
      Object.entries(form.attributes).filter(
        ([code, v]) => !isBlank(v) && detailFields.some((f) => f.code === code),
      ),
    ),
 variants: form.variants.map((v) => {
  const priceMinor = toMinor(v.price);
  const rawCompareAtMinor = toMinorOrNull(v.compareAtPrice);

  // compareAtMinor tabhi bhejein jab woh priceMinor se zyada ho
  const compareAtMinor =
    rawCompareAtMinor !== null && rawCompareAtMinor > priceMinor
      ? rawCompareAtMinor
      : null;

  return {
    size: variantSize(v, variantFields),
    color: v.colour.trim(),
    options: variantFields.length ? v.options : undefined,
    sku: v.sku.trim(),
    barcode: v.barcode.trim() || undefined,
    priceMinor,
    compareAtMinor,
    stockOnHand: toNumber(v.stock) || 0,
  };
}),
    // Images without a key (e.g. local previews in test mode) can't be saved, so skip them
    imageKeys: form.images.map((i) => i.key).filter((k): k is string => Boolean(k)),
    sizeChartId: form.sizeChartId || null,
    metaTitle: form.metaTitle.trim() || undefined,
    metaDescription: form.metaDescription.trim() || undefined,
    collectionIds: form.collectionIds,
  };
}

export function buildCreateProductDto(
  form: FormState,
  fields: FieldGroups,
  brandId: string | null,
  publish: boolean,
): SaveProductDto {
  return {
    ...buildBaseProductPayload(form, fields, brandId),
    publish,
  };
}

export function buildUpdateProductDto(
  form: FormState,
  fields: FieldGroups,
  brandId: string | null,
): UpdateProductDto {
  return buildBaseProductPayload(form, fields, brandId);
}