import type { OrderDetail, SubOrder, SubOrderStatus } from "@/features/orders/orders.types";
import { EarningLine, SellerEarnings, SellerPayout } from "./payouts.types";

/** Parcels that are on their way; counted as "in progress", not payable yet. */
const IN_PROGRESS: SubOrderStatus[] = [
  "PENDING_ACCEPTANCE",
  "ACCEPTED",
  "SHIPPED",
];

/** Formats sub-order lines into a readable summary string. */
const formatSubOrderItems = (subOrder: SubOrder): string =>
  subOrder.lines
    .map((line) => `${line.quantity}× ${line.productName}`)
    .join(", ");

/**
 * What a seller has earned and is owed. Only delivered/completed parcels are payable;
 * commission is taken on the item value (converted from minor units to PKR).
 */
export function computeSellerEarnings(
  sellerId: string,
  orders: OrderDetail[],
  payouts: SellerPayout[],
  rateBps: number,
): SellerEarnings {
  const lines: EarningLine[] = [];
  let inProgress = 0;

  for (const o of orders) {
    for (const s of o.subOrders) {
      if (s.sellerId !== sellerId) continue;

      const subtotal = s.itemsSubtotalMinor / 100;

      if (s.status === "DELIVERED" || s.status === "COMPLETED") {
        const commission = Math.round((subtotal * rateBps) / 10000);
        lines.push({
          orderNumber: o.orderNumber,
          suborderId: s.id,
          date: o.placedAt,
          items: formatSubOrderItems(s),
          subtotal,
          commission,
          net: subtotal - commission,
        });
      } else if (IN_PROGRESS.includes(s.status)) {
        inProgress += subtotal;
      }
    }
  }

  const sum = (f: (l: EarningLine) => number) => lines.reduce((t, l) => t + f(l), 0);
  const gross = sum((l) => l.subtotal);
  const commission = sum((l) => l.commission);
  const net = gross - commission;
  const paid = payouts
    .filter((p) => p.sellerId === sellerId)
    .reduce((t, p) => t + p.amount, 0);

  return {
    rateBps,
    lines: lines.sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    inProgress,
    gross,
    commission,
    net,
    paid,
    balance: net - paid,
  };
}

export const ibanLast4 = (iban?: string | null) =>
  iban ? iban.replace(/\s/g, "").slice(-4) : "";