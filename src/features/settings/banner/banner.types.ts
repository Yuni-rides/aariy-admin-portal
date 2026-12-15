import { Product } from "@/features/products/products.types";
import { BRAND } from "zod";
export type EditStamp = { updatedBy: string; updatedAt: string };

export type BannerProductsParams = {
  brandId: string;
  search?: string;
  page?: number;
  limit?: number;
};


export type BannerKind = "PROMOTIONAL" | "BRAND";

export type CreateBannerDto =
  | {
    bannerType: "PROMOTIONAL";
    title: string;
    subtitle?: string;
    imageKey: string;
    linkType: "URL";
    productIds: string[];
    ctaLabel?: string;
    market: string;
  }
  | {
    bannerType?: "BRAND";
    title: string;
    subtitle?: string;
    imageKey: string;
    linkType: "BRAND";
    brandId: string;
    productIds: string[];
    ctaLabel?: string;
    sortOrder?: number;
    market: string;
  };
export type BannersListParams = {
  market?: string;
  page?: number;
  limit?: number;
};





// export type AdminBannerProduct = {
//   id: string;
//   name: string;
//   slug: string;
//   status: string;
//   image?: string | null;
//   path?: string;
// };

export type AdminBannerLink = {
  type: "URL" | "BRAND" | "CATEGORY" | "PRODUCT" | "COLLECTION" | "SALE" | string;
  target?: {
    name?: string;
    slug?: string;
    logo?: string | null;
    rating?: { average: number; count: number };
  } | null;
  url?: string | null;
  path?: string | null;
};

export type AdminBannerItem = {
  id: string;
  bannerType: "PROMOTIONAL" | "BRAND";
  title: string;
  subtitle?: string | null;
  image?: string | null;
  mobileImage?: string | null;
  ctaLabel?: string | null;
  link?: AdminBannerLink | null;
  products?: Product[];
  imageKey?: string | null;
  mobileImageKey?: string | null;
  brandId?: string | null;

  categoryId?: string | null;
  collectionId?: string | null;
  productId?: string | null;
  saleId?: string | null;
  productIds?: string[];
  sortOrder?: number;
  isActive: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
  live?: boolean;
  brand?: Brand
};



type Brand = {
  id: string;
  name: string,
  slug?: string,
  status?: string,
  logo?: string

}