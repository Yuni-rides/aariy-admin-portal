"use client";

import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SensitiveValue } from "@/components/SensitiveValue";
import { formatPKR } from "@/lib/format";
import { formatOrderTime } from "../orders.helpers";
import type { OrderDetail as OrderDetailType } from "../orders.types";

type OrderDetailProps = {
  order: OrderDetailType;
};

const formatMinor = (minor: number) => formatPKR(minor / 100);

const statusTone = (status: string): "neutral" | "success" | "warning" | "danger" => {
  if (status === "CONFIRMED" || status === "DELIVERED" || status === "COMPLETED") return "success";
  if (status === "CANCELLED" || status === "REJECTED") return "danger";
  if (status === "PENDING_ACCEPTANCE" || status === "AWAITING_COD_CONFIRMATION") return "warning";
  return "neutral";
};

const statusLabel = (status: string) =>
  status
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

export function OrderDetail({ order }: OrderDetailProps) {
  const shippingAddress = [
    order.shipLine1,
    order.shipLine2,
    order.shipCityName,
    order.shipRegionCode,
    order.shipPostalCode,
    order.shipCountryCode,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div className="flex flex-col gap-4">
      {/* Summary */}
      <Card className="flex flex-col gap-2 rounded-2xl p-[18px] shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">
              {order.orderNumber} · {order.paymentMethod === "COD" ? "COD" : order.paymentMethod}
            </h2>
            <p className="text-sm text-muted-foreground">
              Buyer: {order.shipFullName} ·{" "}   |
{order.shipPhone} |
              {  order.buyerPhone || ""}   
| 
              {`Order ${order.orderNumber}`}  |  
              {/* <SensitiveValue
                value={order.shipPhone || order.buyerPhone || ""}
                kind="phone"
                label="buyer phone"
                target={`Order ${order.orderNumber}`}
                // renderRevealed={(v) => (
                //   <a href={`tel:${v.replace(/\s/g, "")}`} className="text-foreground hover:text-primary">
                //     {v}
                //   </a>
                // )}
              />{" "} */}
              · {order.shipCityName}
            </p>
          </div>
          <StatusBadge tone={statusTone(order.status)}>
            {statusLabel(order.status)}
          </StatusBadge>
        </div>

        <p className="text-[13px] text-muted-foreground">
          {order.status === "CANCELLED"
            ? `Cancelled ${formatOrderTime(order.cancelledAt)}${order.cancelReason ? `: ${order.cancelReason}` : ""}`
            : order.confirmedAt
              ? `Confirmed ${formatOrderTime(order.confirmedAt)}`
              : `Placed ${formatOrderTime(order.placedAt)}`}
        </p>

        <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
          <dt className="text-muted-foreground">Placed</dt>
          <dd>{formatOrderTime(order.placedAt)}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd>{order.buyerEmail}</dd>
          <dt className="text-muted-foreground">Deliver to</dt>
          <dd>{shippingAddress}</dd>
          <dt className="text-muted-foreground">Payment</dt>
          <dd>{order.paymentMethod === "COD" ? "Cash on delivery" : order.paymentMethod}</dd>
        </dl>
      </Card>

      {/* Sub-orders / Parcels */}
      <Card className="rounded-2xl p-[18px] shadow-none">
        <h3 className="mb-3 text-[15px] font-semibold">
          Parcels (one per brand, picked up separately)
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="px-2 py-2 font-medium">Brand</th>
                <th className="px-2 py-2 font-medium">Items</th>
                <th className="px-2 py-2 font-medium">Parcel total</th>
                <th className="px-2 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {order.subOrders.map((s) => (
                <tr key={s.id} className="border-t align-top">
                  <td className="px-2 py-3 font-medium">
                    <p>{s.brand?.name ?? "—"}</p>
                    <p className="text-xs font-normal text-muted-foreground">{s.subOrderNumber}</p>
                  </td>
                  <td className="px-2 py-3">
                    <ul className="flex flex-col gap-1">
                      {s.lines.map((line) => (
                        <li key={line.id}>
                          <span className="font-medium">{line.quantity}×</span> {line.productName}
                          <span className="text-xs text-muted-foreground">
                            {[line.size, line.color, line.sku].filter(Boolean).join(" · ")
                              ? ` (${[line.size, line.color, line.sku].filter(Boolean).join(" · ")})`
                              : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                    {s.rejectedReason && (
                      <p className="mt-1 text-xs text-destructive">{s.rejectedReason}</p>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2 py-3">{formatMinor(s.totalMinor)}</td>
                  <td className="px-2 py-3">
                    <StatusBadge tone={statusTone(s.status)}>
                      {statusLabel(s.status)}
                    </StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 border-t pt-3 text-sm">
          <dt className="text-muted-foreground">Items</dt>
          <dd className="text-right">{formatMinor(order.itemsSubtotalMinor)}</dd>
          <dt className="text-muted-foreground">Delivery</dt>
          <dd className="text-right">{formatMinor(order.deliveryTotalMinor)}</dd>
          {order.taxTotalMinor > 0 && (
            <>
              <dt className="text-muted-foreground">Tax</dt>
              <dd className="text-right">{formatMinor(order.taxTotalMinor)}</dd>
            </>
          )}
          <dt className="font-semibold">Order total</dt>
          <dd className="text-right font-semibold">{formatMinor(order.grandTotalMinor)}</dd>
        </dl>
      </Card>

      {/* Activity */}
      <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
        <h3 className="text-[15px] font-semibold">Activity</h3>
        {order.events.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No activity yet.</p>
        ) : (
          <ol className="flex flex-col gap-2.5 border-l pl-4">
            {[...order.events].reverse().map((e) => (
              <li key={e.id} className="relative text-sm">
                <span className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-primary" />
                <p>
                  {statusLabel(e.toStatus)}{" "}
                  <span className="text-muted-foreground">· {e.actorType}</span>
                </p>
                {e.reason && <p className="text-[13px] text-muted-foreground">{e.reason}</p>}
                <p className="text-xs text-muted-foreground">{formatOrderTime(e.createdAt)}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}