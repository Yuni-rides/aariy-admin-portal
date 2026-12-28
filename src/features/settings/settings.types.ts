import { Product } from "../products/products.types";

export type SettingsTab = "STORE_INFO" | "POLICIES" | "PAGES" | "FOOTER" | "HOME_BANNER";

export type PageStatus = "DRAFT" | "PUBLISHED";

export type StorefrontPage = {
  id: string;
  title: string;
  /** The end of the address, e.g. "size-guide". Fixed for built-in pages. */
  slug: string;
  /** Where the page is on the storefront, e.g. "/policies/privacy" or "/pages/size-guide". */
  path: string;
  /** Markdown written or pasted by staff. Legal text comes from counsel. */
  content: string;
  metaTitle: string;
  metaDescription: string;
  status: PageStatus;
  /** Saved changes that shoppers do not see until the page is published again. */
  hasUnpublishedChanges: boolean;
  /** System pages (policies, contact) are linked from checkout and the footer, so they can't be deleted. */
  isSystem: boolean;
  /** null: still the text the website started with. */
  updatedBy: string | null;
  updatedAt: string;
  publishedAt?: string | null;
};

export type SavePageDto = Pick<
  StorefrontPage,
  "title" | "slug" | "content" | "metaTitle" | "metaDescription"
>;


export type Policies = {
  /** Days after delivery a buyer can request a return. 0 = no returns. */
  returnWindowDays: number;
  /** Hours an unconfirmed COD order holds stock before it is cancelled. */
  confirmationTimeoutHours: number;
};

/** One brand slide in the home page hero carousel. */
export type BannerSlide = {
  id: string;
  sellerId: string;
  /** Large lifestyle image behind the slide. Required before the slide can go live. */
  heroImageUrl: string | null;
  /** Up to 4 products shown on the right. Empty = the brand's newest approved products. */
  productIds: string[];
  /** YYYY-MM-DD; optional schedule window. */
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
};

export type HomeBanner = {
  /** Fill empty spots (up to 3) with approved brands running a sale. */
  autoFillSales: boolean;
  rotateSeconds: number;
  /** Brands picked by staff, in display order. */
  slides: BannerSlide[];
};

/** Who changed a settings section last; every change is also in the audit log. */
export type EditStamp = { updatedBy: string; updatedAt: string };

export type SettingsResponse = {
  status: boolean;
  message: string;
  data?: {
    storeInfo: StoreInfo;
    policies: Policies;
    pages: StorefrontPage[];
    homeBanner: HomeBanner;
  };
};




export type FooterLink = { label: string; url: string };
export type FooterGroup = { title: string; links: FooterLink[] };

/** PATCH /admin/site-settings from the Footer tab. The columns replace the old ones. */
export type FooterPayload = { footerText: string | null; footerGroups: FooterGroup[] };

//new
export type StoreInfo = {
  name: string;
  legalName: string | null;
  tagline: string | null;
  description: string | null;
  contact: {
    email: string | null;
    phone: string | null;
    whatsapp: string | null;
    address: string | null;
  };
  social: {
    tiktok: string | null;
    facebook: string | null;
    instagram: string | null;
  };
  footer: {
    text: string | null;
    copyright: string | null;
    /** Link columns, in the order they show. */
    groups: FooterGroup[];
  };
  logoUrl: string | null;
  faviconUrl: string | null;
  updatedAt?: string;
  locale? :string | null;
  market: {
    country: string | null,
    currency: string | null,
    language: string | null,
},
};
// export type SiteSettingsApiDto = {
//   name: string;
//   legalName: string | null;
//   tagline: string | null;
//   description: string | null;
//   locale:string | null,
// market: {
//     country: string | null,
//     currency: string | null,
//     language: string | null,
// },

//   contact: {
//     email: string | null;
//     phone: string | null;
//     whatsapp: string | null;
//     address: string | null;
//   };
//   social: {
//     tiktok: string | null;
//     facebook: string | null;
//     instagram: string | null;
//   };
//   footer: {
//     text: string | null;
//     copyright: string | null;
//   };
//   logoUrl: string | null;
//   faviconUrl: string | null;
//   updatedAt?: string;
// };

export type SiteSettingsResponse = {
  status: boolean;
  code: string;
  message: string;
  data: StoreInfo;
};

export type UpdateSiteSettingsPayload = {
  name:string | null;
  email: string | null;
  phone: string | null;
    tagline?: string | null;
  description?: string | null;
  whatsapp: string | null;
  address: string | null;
  legalName: string | null;
  social: {
    instagram: string | null;
    facebook: string | null;
    tiktok: string | null;
  };
  copyrightText: string | null;

  locale?:string | null,
market: {
    country?: string | null,
    currency?: string | null,
    language?: string | null,
},
};

type ApiResponse<T> = { status: boolean; code: string; message: string; data: T };
export type PageListResponse = ApiResponse<{
  data: StorefrontPage[];
  meta: { page: number; limit: number; total: number };
}>;
export type PageResponse = ApiResponse<StorefrontPage>;
/** Only what changed. `status` publishes the page or takes it off the storefront. */
export type PagePayload = Partial<SavePageDto> & { status?: PageStatus };
