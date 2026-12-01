

export type ProductVariant = {
  id?: string;
  /** Value of the first variant field (usually size); kept for lists and search. */
  size: string;
  color: string;
  sku: string;
  barcode?: string;
  /** In rupees. TODO(api): sent as priceMinor = price × 100. */
  priceMinor: number;
  /** "Original" price shown struck through; must be above price. TODO(api): compareAtMinor. */
  compareAtMinor?: number | null;
  /** TODO(api): stockOnHand. */
  stockOnHand: number;
  /** Values of the category's variant fields, by field code (e.g. { size: "M" }). */
  options?: Record<string, string>;
};

/** Value of one category field (Product details). */
export type AttributeValue = string | number | boolean | string[];

/** Needed only before a product can ship abroad. */
export type ProductCustoms = {
  hsCode?: string;
  fibreContent?: string;
  /** ISO country code, e.g. "PK". */
  countryOfOrigin?: string;
  /** In rupees. TODO(api): declaredValueMinor = × 100. */
  declaredValue?: number | null;
};

/**
 * Search engine fields. Empty meta fields fall back on the storefront to
 * "<name> by <seller>" and the first 155 characters of the description.
 */
export type ProductSeo = {
  /**
   * Storefront URL: /products/<slug>. Read-only: the backend makes it from
   * seller + name on create (adding -2, -3… if taken) and keeps it when the
   * product is renamed.
   */
  slug: string;
  metaTitle?: string;
  metaDescription?: string;
};

/** The slug is never sent; the backend owns it. */
type SaveSeo = Omit<ProductSeo, "slug">;


export type ProductsFilter = {
  status?: ProductStatus;
  sellerId?: string;
  categoryId?: string;
};

export type SaveProductDto = SaveSeo & {
  name: string;
  sellerId?: string 
  brandId?: string | null;
  categoryId: string;
  description: string;
  material?: string;
  care?: string;
  dispatchMinDays?: number | 0;
  dispatchMaxDays?: number | 0;
  attributes?: Record<string, AttributeValue>;
  // variants: ProductVariant[];
  // images: string[];
  imageKeys?: string[];
  sizeChartId?: string | null;
  publish?:boolean;
  // customs?: ProductCustoms | null;
  /** DRAFT = "Save draft" (publish: false); APPROVED = "Save & publish", live at once (publish: true). */
  // status: Extract<ProductStatus, "DRAFT" | "APPROVED">;
};


// update-product.dto.ts


export type ProductResponse = {
  status: boolean;
  message: string;
  data?: { id: string };
};

export type GetProductsResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: {
    data: Product[];
    meta: {
      page: number;
      limit: number;
      total: number;
    };
    counts?: ProductCounts;
  };
};

export type Product = {
  id: string;
  name: string;
  brand?: string | null;
  sellerId: string;
  sellerName?: string;
      material?: string;
      care:string;
metaTitle:string;
metaDescription:string;
  attributes?: Record<string, AttributeValue>;
  category: ProductListCategory;
  dispatchMinDays:number | 0;
  dispatchMaxDays:number | 0
  currency:string;
  createdByStaffId? : string | null;
  sizeChart:ProductSizeChart;
  variants: ProductVariant[];
  stock: number;
  addedBy: ProductAddedBy;
  status: ProductStatus;
  submittedAt?: string;
  updatedAt?: string;
  createdAt?: string;
  description?: string;
  images: string[];
  rejectionReason?: string | null;
  slug?:string | null;
  publish:boolean;
};

export type ProductCounts = {
  DRAFT: number;
  SUBMITTED: number;
  APPROVED: number;
  REJECTED: number;
  ARCHIVED: number;
  ALL: number;
};


export type ProductStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "ARCHIVED";

export type ProductAddedBy = "SELLER" | "VENDOR" | "STAFF";

export type ProductListCategory = {
  id: string;
  name: string;
  path?: string;
};
export type CreateProductResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: {
    id: string;
    slug?: string;
    status?: ProductStatus;
  };
};
export type ProductSizeChart = {
  id: string;
  brandId?: string | null;
  name: string;
  unit: "IN" | "CM" | string;
  columns: string[];
  rows: string[][];
  createdAt?: string;
  updatedAt?: string;
};

export type getOneProductResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: Product;
};



export type UpdateProductDto = Partial<SaveProductDto>;
