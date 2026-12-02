import { Collection, CollectionRequest } from "./collections.types";

// Used only with NEXT_PUBLIC_AUTH_BYPASS=true (no backend).
const base = { image: null, imageKey: null, metaTitle: null, metaDescription: null, sortOrder: 0 };

export const COLLECTIONS_MOCK: Collection[] = [
  { ...base, id: "col-1", name: "Winter Edit", slug: "winter-edit", description: "Warm layers for the cold months", isActive: true, market: "PK", requestedBySellerId: null, productCount: 42, createdAt: "2026-11-20T10:00:00.000Z", updatedAt: "2026-11-28T09:12:00.000Z" },
  { ...base, id: "col-2", name: "Eid Festive", slug: "eid-festive", description: null, isActive: true, market: "PK", requestedBySellerId: "s-1", productCount: 18, sortOrder: 1, createdAt: "2026-11-18T10:00:00.000Z", updatedAt: "2026-11-25T09:12:00.000Z" },
  { ...base, id: "col-3", name: "Bridal", slug: "bridal", description: "Wedding season pieces", isActive: true, market: "PK", requestedBySellerId: null, productCount: 27, sortOrder: 2, createdAt: "2026-11-10T10:00:00.000Z", updatedAt: "2026-11-21T09:12:00.000Z" },
  { ...base, id: "col-4", name: "Holiday Gifts", slug: "holiday-gifts", description: null, isActive: false, market: "US", requestedBySellerId: null, productCount: 0, createdAt: "2026-11-15T10:00:00.000Z", updatedAt: "2026-11-15T10:00:00.000Z" },
];

export const COLLECTION_REQUESTS_MOCK: CollectionRequest[] = [
  { id: "req-1", name: "Bridal Couture", description: "Shaadi season ke liye", status: "PENDING", rejectionReason: null, productIds: ["p-1", "p-2", "p-3", "p-4"], productCount: 4, collection: null, seller: { id: "s-1", name: "Ayesha Studio" }, market: "PK", createdAt: "2026-12-02T08:30:00.000Z", decidedAt: null },
  { id: "req-2", name: "Kids Eid", description: null, status: "PENDING", rejectionReason: null, productIds: ["p-5", "p-6"], productCount: 7, collection: null, seller: { id: "s-2", name: "Little Threads" }, market: "PK", createdAt: "2026-12-01T08:30:00.000Z", decidedAt: null },
  { id: "req-3", name: "Eid Festive", description: null, status: "APPROVED", rejectionReason: null, productIds: [], productCount: 5, collection: { id: "col-2", name: "Eid Festive", slug: "eid-festive" }, seller: { id: "s-1", name: "Ayesha Studio" }, market: "PK", createdAt: "2026-11-18T08:30:00.000Z", decidedAt: "2026-11-18T12:00:00.000Z" },
  { id: "req-4", name: "Bridal Wear", description: null, status: "REJECTED", rejectionReason: "\"Bridal\" collection pehle se hai, us mein products daal dein.", productIds: [], productCount: 3, collection: null, seller: { id: "s-3", name: "Noor Atelier" }, market: "PK", createdAt: "2026-11-22T08:30:00.000Z", decidedAt: "2026-11-23T12:00:00.000Z" },
];
