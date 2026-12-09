export type SaleState = "DRAFT" | "SCHEDULED" | "LIVE" | "ENDED" | "PAUSED";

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
  market?: string;
};

export type SalesQuery = {
  state?: SaleState | string;
  page?: number;
  limit?: number;
  search?: string;
};

export type SalesPaginationMeta = {
  page: number;
  limit: number;
  total: number;
};

export type GetSalesResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: {
    data: Sale[];
    meta: SalesPaginationMeta;
  };
};

export type CreateSaleDto = {
  name: string;
  description?: string;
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

export type UpdateSaleDto = Partial<CreateSaleDto> & {
  isActive?: boolean;
};

export type SaveSaleResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: {
    id: string;
    slug?: string;
  };
};