import { env } from "@/core/env/env";
import { slugify } from "@/lib/format";
import { CollectionRequestStatus, Market } from "./collections.types";

export const MARKETS: Market[] = ["PK", "US"];

export const NAME_MIN = 2;
export const NAME_MAX = 120;
export const DESCRIPTION_MAX = 2000;
export const META_TITLE_MAX = 70;
export const META_DESCRIPTION_MAX = 160;
export const SORT_ORDER_MAX = 100000;
export const REJECT_REASON_MIN = 5;
export const REJECT_REASON_MAX = 1000;

/** Same rule as the backend: lowercase letters, numbers and single hyphens. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const collectionSlug = (name: string) => slugify(name).replace(/-+/g, "-").replace(/^-+|-+$/g, "");

export const REQUEST_TABS: { value: CollectionRequestStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Pulls the backend message out of an axios error so it can go straight into a toast. */
export const apiError = (e: unknown, fallback: string) => {
  const err = e as { response?: { data?: { message?: string | string[] } }; message?: string };
  const msg = err?.response?.data?.message;
  return (Array.isArray(msg) ? msg[0] : msg) || err?.message || fallback;
};

/** 422 means another admin already decided the request. */
export const isAlreadyDecided = (e: unknown) =>
  (e as { response?: { status?: number } })?.response?.status === 422;

/** Full image URL: NEXT_PUBLIC_MEDIA_BASE_URL + imageKey (falls back to a full `image` URL if the API sends one). */
export const mediaUrl = (key?: string | null, url?: string | null) => {
  if (url && /^https?:\/\//.test(url)) return url;
  const k = key || url;
  if (!k) return null;
  if (/^(https?:|blob:|data:)/.test(k)) return k;
  return `${String(env.NEXT_PUBLIC_MEDIA_BASE_URL).replace(/\/+$/, "")}/${k.replace(/^\/+/, "")}`;
};
