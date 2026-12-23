// // // TEMPORARY: mock data until the products API is ready.
// // // Delete this file once products.api.ts is wired into the store.
// // import { Product, ProductVariant } from "./products.types";
// // import { productSlug } from "./products.helpers";

// // const variants = (prefix: string, price: number, colour: string): ProductVariant[] =>
// //   ["S", "M", "L"].map((size, i) => ({
// //     id: `${prefix}-${size}`,
// //     size,
// //     colour,
// //     sku: `${prefix}-${size}`,
// //     barcode: `896123450${String(i + 1).padStart(4, "0")}`,
// //     price,
// //     stock: [4, 1, 6][i],
// //   }));

// // /** Size chart ids from sizeCharts.mock.ts. */
// // const SIZE_CHART = "sc-kurta-regular";

// // type MockProduct = Omit<Product, "slug"> & { slug?: string };

// // const BASE: MockProduct[] = [
// //   {
// //     id: "p-1",
// //     name: "Embroidered lawn 3pc",
// //     metaTitle: "Maria B Embroidered Lawn 3 Piece Suit | Summer 2026",
// //     metaDescription:
// //       "Shop the Maria B embroidered lawn 3 piece suit with chiffon dupatta. Sizes S to L, cash on delivery across Pakistan.",
// //     sellerId: "maria-b",
// //     sellerName: "Maria B",
// //     categoryId: "kurta-set",
// //     categoryName: "Kurta set",
// //     description: "Three-piece lawn suit with embroidered neckline.",
// //     material: "Lawn",
// //     dispatchMinDays: 2,
// //     dispatchMaxDays: 4,
// //     variants: variants("MB-L3", 5000, "Teal"),
// //     images: ["", "", "", ""],
// //     sizeChartId: SIZE_CHART,
// //     addedBy: "SELLER",
// //     status: "SUBMITTED",
// //     createdAt: "2026-11-09T11:00:00Z",
// //   },
// //   {
// //     id: "p-2",
// //     name: "Chiffon maxi",
// //     sellerId: "noor-jahan",
// //     sellerName: "Noor Jahan",
// //     categoryId: "maxi",
// //     categoryName: "Maxi",
// //     description: "Flowing chiffon maxi with lining.",
// //     material: "Chiffon",
// //     dispatchMinDays: 3,
// //     dispatchMaxDays: 5,
// //     variants: variants("NJ-CM", 5700, "Blush"),
// //     images: ["", ""],
// //     sizeChartId: SIZE_CHART,
// //     addedBy: "SELLER",
// //     status: "SUBMITTED",
// //     createdAt: "2026-11-08T16:20:00Z",
// //   },
// //   {
// //     id: "p-3",
// //     name: "Printed pishwas",
// //     sellerId: "j-dot",
// //     sellerName: "J.",
// //     categoryId: "pishwas",
// //     categoryName: "Pishwas",
// //     description: "Printed pishwas with gota detailing.",
// //     material: "Cotton",
// //     dispatchMinDays: 2,
// //     dispatchMaxDays: 4,
// //     variants: variants("J-PP", 4200, "Mustard"),
// //     images: ["", "", ""],
// //     sizeChartId: null,
// //     addedBy: "STAFF",
// //     status: "APPROVED",
// //     createdAt: "2026-10-30T10:00:00Z",
// //   },
// //   {
// //     id: "p-4",
// //     name: "Cotton sharara",
// //     sellerId: "monanza",
// //     sellerName: "Monanza",
// //     categoryId: "sharara",
// //     categoryName: "Sharara",
// //     description: "Two-piece cotton sharara set.",
// //     material: "Cotton",
// //     dispatchMinDays: 4,
// //     dispatchMaxDays: 7,
// //     variants: variants("MZ-CS", 3900, "White"),
// //     images: [""],
// //     sizeChartId: null,
// //     addedBy: "SELLER",
// //     status: "REJECTED",
// //     rejectionReason: "Images are low resolution; size chart missing.",
// //     createdAt: "2026-10-25T09:30:00Z",
// //   },
// // ];

// // // Extra generated rows so pagination has something to page through.
// // const EXTRA_NAMES = [
// //   "Khaddar kurta", "Silk dupatta set", "Linen co-ord", "Velvet shawl suit",
// //   "Cambric shirt", "Organza kurta set", "Jacquard maxi", "Printed lawn 2pc",
// //   "Chikankari kurta", "Block print sharara", "Raw silk pishwas", "Net maxi",
// //   "Embroidered khaddar 3pc", "Cotton net kurta", "Grip silk co-ord", "Lawn maxi",
// //   "Mirror work pishwas", "Crinkle chiffon set", "Karandi suit", "Viscose kurta",
// // ];
// // const SELLERS = [
// //   ["maria-b", "Maria B", "MB"],
// //   ["noor-jahan", "Noor Jahan", "NJ"],
// //   ["j-dot", "J.", "J"],
// //   ["monanza", "Monanza", "MZ"],
// // ] as const;
// // const CATS = [
// //   ["kurta-set", "Kurta set"],
// //   ["maxi", "Maxi"],
// //   ["pishwas", "Pishwas"],
// //   ["sharara", "Sharara"],
// // ] as const;
// // const STATUSES = ["SUBMITTED", "APPROVED", "SUBMITTED", "REJECTED", "APPROVED"] as const;

// // BASE.push(
// //   ...EXTRA_NAMES.map((name, i): MockProduct => {
// //     const [sellerId, sellerName, code] = SELLERS[i % SELLERS.length];
// //     const [categoryId, categoryName] = CATS[i % CATS.length];
// //     const status = STATUSES[i % STATUSES.length];
// //     return {
// //       id: `p-x${i + 1}`,
// //       name,
// //       sellerId,
// //       sellerName,
// //       categoryId,
// //       categoryName,
// //       description: `${name}.`,
// //       material: "Cotton",
// //       dispatchMinDays: 2 + (i % 4),
// //       dispatchMaxDays: 5 + (i % 4),
// //       variants: variants(`${code}-X${i + 1}`, 3500 + (i % 7) * 400, "Assorted"),
// //       images: ["", ""],
// //       sizeChartId: i % 2 ? SIZE_CHART : null,
// //       addedBy: i % 6 === 0 ? "STAFF" : "SELLER",
// //       publish:true,
// //       rejectionReason: status === "REJECTED" ? "Images do not match the product title." : null,
// //       createdAt: new Date(Date.UTC(2026, 9, 28 - i)).toISOString(),
// //     };
// //   }),
// // );

// // // Approved products for the brands used on the home banner.
// // const BANNER_PRODUCTS: [string, string, string, number, string][] = [
// //   ["zarveen-couture", "Zarveen Couture", "Embroidered saree", 36500, "ZC-SAR"],
// //   ["zarveen-couture", "Zarveen Couture", "Organza gharara set", 18500, "ZC-GHR"],
// //   ["zarveen-couture", "Zarveen Couture", "Net anarkali", 42500, "ZC-ANR"],
// //   ["zarveen-couture", "Zarveen Couture", "Velvet kalidar", 39500, "ZC-KLD"],
// //   ["zarveen-couture", "Zarveen Couture", "Chiffon pishwas", 28500, "ZC-PSH"],
// //   ["noor-e-saba", "Noor-e-Saba", "Khaddar shawl suit", 9800, "NS-KSS"],
// //   ["noor-e-saba", "Noor-e-Saba", "Velvet co-ord", 12500, "NS-VCO"],
// //   ["noor-e-saba", "Noor-e-Saba", "Karandi 3pc", 8900, "NS-K3P"],
// //   ["noor-e-saba", "Noor-e-Saba", "Marina kurta", 6400, "NS-MRK"],
// // ];

// // BASE.push(
// //   ...BANNER_PRODUCTS.map(([sellerId, sellerName, name, price, code], i): MockProduct => ({
// //     id: `p-b${i + 1}`,
// //     name,
// //     sellerId,
// //     sellerName,
// //     categoryId: CATS[i % CATS.length][0],
// //     categoryName: CATS[i % CATS.length][1],
// //     description: `${name}.`,
// //     material: "Chiffon",
// //     dispatchMinDays: 5,
// //     dispatchMaxDays: 10,
// //     variants: variants(code, price, "Assorted"),
// //     images: [],
// //     sizeChartId: SIZE_CHART,
// //     addedBy: "SELLER",
// //     status: "APPROVED",
// //     rejectionReason: null,
// //     createdAt: new Date(Date.UTC(2026, 10, 1 + i)).toISOString(),
// //   })),
// // );

// // // Slugs follow the storefront pattern: /products/<seller>-<product name>.
// // export const PRODUCTS_MOCK: Product[] = BASE.map((p) => ({
// //   ...p,
// //   slug: p.slug ?? productSlug(p.sellerName, p.name),
// // }));



// import { Product } from "./products.types";

// export const MOCK_PRODUCTS: Product[] = [
//   {
//     id: "prod_01J8X9K2M4N6P8Q0R2S4T6V8",
//     name: "Embroidered Velvet Bridal Lehenga",
//     brand: "Zari & Co.",
//     sellerId: "seller_101",
//     sellerName: "Zari & Co. Atelier",
//     material: "100% Pure Silk Velvet with Zardozi Work",
//     care: "Dry clean only",
//     metaTitle: "Embroidered Velvet Bridal Lehenga | Zari & Co.",
//     metaDescription:
//       "Hand-embroidered silk velvet bridal lehenga with matching blouse and net dupatta.",
//     attributes: {
//       occasion: "Bridal",
//       fabricWeight: "Heavy",
//       dupattaIncluded: true,
//       embroideryType: "Hand Zardozi",
//     },
//     category: {
//       id: "cat_bridal_lehenga",
//       name: "Bridal Lehengas",
//       path: "Bridal / Lehengas / Bridal Lehengas",
//     },
//     dispatchMinDays: 7,
//     dispatchMaxDays: 14,
//     currency: "PKR",
//     createdByStaffId: null,
//     sizeChart: {
//         id: "sc_bridal_01",
//         name: "Bridal Couture Standard Chart",
//         unit: "in",
//         columns: [],
//         rows: []
//     },
//     variants: [
//       {
//           id: "var_01",
//           sku: "ZC-BL-CR-S",
//           priceMinor: 145000,
//           compareAtMinor: 165000,
//           stockOnHand: 4,
//           options: {
//               color: "Crimson",
//               size: "S",
//           },
//           size: "",
//           color: ""
//       },
 
//     ],
//     stock: 10,
//     addedBy: "SELLER",
//     status: "APPROVED",
//     submittedAt: "2026-11-20T10:15:00.000Z",
//     updatedAt: "2026-11-22T14:30:00.000Z",
//     createdAt: "2026-11-20T10:00:00.000Z",
//     description:
//       "Rich crimson bridal lehenga crafted with intricate antique gold hand embroidery and a scalloped organza dupatta.",
//     images: [
//       "https://cdn.example.com/products/bridal-lehenga-1.jpg",
//       "https://cdn.example.com/products/bridal-lehenga-2.jpg",
//       "https://cdn.example.com/products/bridal-lehenga-3.jpg",
//     ],
//     rejectionReason: null,
//     slug: "embroidered-velvet-bridal-lehenga",
//     publish: true,
//   },
  
//   {
//     id: "prod_01J8X9K2M4N6P8Q0R2S4T6X9",
//     name: "Block-Heel Embroidered Khussa",
//     brand: "Crafted Steps",
//     sellerId: "seller_101",
//     sellerName: "Zari & Co. Atelier",
//     material: "Genuine Leather Upper & Cushioned Sole",
//     care: "Wipe with a soft dry cloth; avoid water exposure",
//     metaTitle: "Block-Heel Embroidered Khussa | Crafted Steps",
//     metaDescription:
//       "Handcrafted leather khussa with subtle threadwork and cushioned footbed.",
//     attributes: {
//       heelHeight: "1.5 inch block",
//       closureType: "Slip-on",
//     },
//     category: {
//       id: "cat_khussa",
//       name: "Khussas",
//       path: "Women / Footwear / Khussas",
//     },
//     dispatchMinDays: 2,
//     dispatchMaxDays: 5,
//     currency: "PKR",
//     createdByStaffId: null,
//     sizeChart: {
//         id: "sc_shoes_01",
//         name: "Women Footwear EU/PK",
//         unit: "eu",
//         columns: [],
//         rows: []
//     },
//     variants: [
//       {
//           id: "var_04",
//           sku: "CS-KH-BG-38",
//           priceMinor: 5800,
//           compareAtMinor: null,
//           stockOnHand: 8,
//           options: {
//               color: "Beige",
//               size: "38",
//           },
//           size: "",
//           color: ""
//       },
//     ],
//     stock: 8,
//     addedBy: "SELLER",
//     status: "REJECTED",
//     submittedAt: "2026-11-28T16:10:00.000Z",
//     updatedAt: "2026-11-29T11:20:00.000Z",
//     createdAt: "2026-11-28T16:00:00.000Z",
//     description:
//       "Traditional handcrafted footwear designed for weddings and festive wear.",
//     images: [
//       "https://cdn.example.com/products/khussa-1.jpg",
//       "https://cdn.example.com/products/khussa-2.jpg",
//     ],
//     rejectionReason:
//       "At least 3 product photos are required before approval.",
//     slug: "block-heel-embroidered-khussa",
//     publish: false,
//   },
// ];