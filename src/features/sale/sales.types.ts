/** What the API shows: OFF = switched off, whatever its dates. */
export type SaleState = "LIVE" | "UPCOMING" | "ENDED" | "OFF";

export type SaleAppliesTo = "ALL" | "SELECTED";

export type Sale = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  imageKey: string | null;
  discountPercent: number;
  startsAt: string;
  endsAt: string;
  appliesTo: SaleAppliesTo;
  brandIds: string[];
  categoryIds: string[];
  productIds: string[];
  isActive: boolean;
  state: SaleState;
  market: string | null;
};

/** One sale also names what it covers (GET /admin/sales/:id). */
export type SaleDetail = Sale & {
  brands: { id: string; name: string }[];
  categories: { id: string; name: string }[];
  products: { id: string; name: string; image: string | null; brand?: { name: string } }[];
};

export type SalesQuery = {
  state?: SaleState;
  page?: number;
  limit?: number;
  search?: string;
};

type ApiResponse<T> = { status: boolean; code: string; message: string; data?: T };

export type GetSalesResponse = ApiResponse<{
  data: Sale[];
  meta: { page: number; limit: number; total: number };
}>;

export type GetSaleResponse = ApiResponse<SaleDetail>;

export type CreateSaleDto = {
  name: string;
  description: string | null;
  discountPercent: number;
  appliesTo: SaleAppliesTo;
  brandIds?: string[];
  categoryIds?: string[];
  productIds?: string[];
  startsAt: string;
  endsAt: string;
  market?: string;
  imageKey?: string | null;
};

export type UpdateSaleDto = Partial<CreateSaleDto> & { isActive?: boolean };

export type SaveSaleResponse = ApiResponse<{ id: string; slug?: string }>;

/** Something picked for a sale: a brand, category or product. */
export type PickItem = { id: string; name: string; note?: string; image?: string | null };
