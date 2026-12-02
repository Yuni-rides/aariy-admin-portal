export type Market = "PK" | "US";

/** Aariy collection. Only staff create these; vendors add their products to them. */
export type Collection = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  imageKey: string | null;
  isActive: boolean;
  sortOrder: number;
  metaTitle: string | null;
  metaDescription: string | null;
  market: Market;
  /** Vendor whose request created this collection, or null. */
  requestedBySellerId: string | null;
  /** All products in it except archived ones (drafts and in-review included). */
  productCount: number;
  createdAt: string;
  updatedAt: string;
};

export type CollectionsFilter = {
  page?: number;
  limit?: number;
  market?: Market;
  isActive?: boolean;
  search?: string;
};

/** POST /admin/collections. On PATCH send only what changed (market cannot change). */
export type SaveCollectionDto = {
  market?: Market;
  name?: string;
  slug?: string;
  description?: string;
  /** null removes the image. */
  imageKey?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string;
  metaDescription?: string;
};

export type CollectionRequestStatus = "PENDING" | "APPROVED" | "REJECTED";

export type CollectionRequest = {
  id: string;
  name: string;
  description: string | null;
  status: CollectionRequestStatus;
  rejectionReason: string | null;
  productIds: string[];
  productCount: number;
  /** Set once approved. */
  collection: { id: string; name: string; slug: string } | null;
  seller: { id: string; name: string };
  /** TODO(api): not in the response yet; used to limit "add to existing" to the vendor's market. */
  market?: Market;
  createdAt: string;
  decidedAt: string | null;
};

export type CollectionRequestsFilter = {
  status?: CollectionRequestStatus;
  sellerId?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export type RequestCounts = Record<CollectionRequestStatus, number>;

/** Approve body: create a new collection (fields optional, request values used), or add to an existing one. */
export type ApproveRequestDto =
  | { collectionId: string }
  | Omit<SaveCollectionDto, "market" | "metaTitle" | "metaDescription">;

export type PageMeta = { page: number; limit: number; total: number };

/** Every response comes as { status, code, message, data }. */
export type ApiResponse<T> = { status: boolean; code: string; message: string; data: T };
