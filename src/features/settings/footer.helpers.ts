/** Same limits as the API (PATCH /admin/site-settings). */
export const MAX_FOOTER_COLUMNS = 4;
export const MAX_FOOTER_LINKS = 12;
export const FOOTER_TEXT_MAX = 500;

/** Storefront screens that are not written in Pages. */
export const STOREFRONT_SCREENS = [
  { label: "New In", url: "/collections/all" },
  { label: "All Brands", url: "/brands" },
  { label: "Sale", url: "/sale" },
  { label: "About Us", url: "/about" },
  { label: "Contact Us", url: "/contact" },
  { label: "Become a Seller", url: "/become-a-seller" },
  { label: "Track Order", url: "/account/orders" },
];

export const isFooterUrl = (url: string) =>
  /^(\/(?![/\\])[^\s\\]*|https?:\/\/[^\s]+|(mailto|tel):[^\s]+)$/i.test(url);

/** A copy of the list with one item moved by `by` places. */
export function move<T>(list: T[], from: number, by: number): T[] {
  const next = list.filter((_, i) => i !== from);
  next.splice(from + by, 0, list[from]);
  return next;
}
