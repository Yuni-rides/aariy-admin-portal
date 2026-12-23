"use client";
import { maskPhone } from "@/lib/mask";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Download, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { toast } from "@/hooks/useToast";
import { downloadCsv, formatPKR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useOrdersStore } from "../orders.store";
import { OrderTab } from "../orders.types";
import {
  ORDER_TABS,

  formatOrderTime,
  // orderStatusLabelMap,
  // orderStatusToneMap,
  // parcelSummary,
} from "../orders.helpers";
import { Skeleton } from "@/components/ui/Skeleton";
import { OrderDetail } from "./OrderDetail";
// import { OrderDetail } from "./OrderDetail";

const PAGE_SIZE = 10;


export default function OrdersPage() {
  const {
    orders,
    total,
    limit,
    loading,

    fetchOrders,
orderDetail, detailLoading, detailError, fetchOrderDetail, clearOrderDetail
  } = useOrdersStore();

  // Deep link from the dashboard: /orders?order=ARY-1042 opens that order.
  const linkedOrder = useSearchParams().get("order");

  const [tab, setTab] = useState<OrderTab>(linkedOrder ? "ALL" : "EXPIRED");
  const [search, setSearch] = useState(linkedOrder ?? "");
  const [page, setPage] = useState(1);
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string | null>(linkedOrder);

  // Any filter change starts again from the first page.
  useEffect(() => {
    setPage(1);
  }, [tab, search]);

  useEffect(() => {
    const t = setTimeout(() => fetchOrders(page, PAGE_SIZE, { tab }, search), 250);
    return () => clearTimeout(t);
  }, [page, tab, search, fetchOrders]);

  // Keep the detail on a row that is visible in the current view.
  useEffect(() => {
    if (!orders.some((o) => o.orderNumber === selectedOrderNumber)) {
      setSelectedOrderNumber(orders[0]?.orderNumber ?? null);
    }
  }, [orders, selectedOrderNumber]);

  const selected = orders.find((o) => o.orderNumber === selectedOrderNumber);



  useEffect(() => {
  if (!selectedOrderNumber) return;
  fetchOrderDetail(selectedOrderNumber);
  return () => clearOrderDetail();
}, [selectedOrderNumber, fetchOrderDetail, clearOrderDetail]);



  const handleExport = () => {
    // downloadCsv(
    //   "aariy-orders.csv",
    //   ["Order", "Placed", "Buyer", "Phone", "City", "Payment", "Parcels", "Total (PKR)", "Status"],
    //   orders.map((o) => [
    //     o.orderNumber,
    //     formatOrderTime(o.placedAt),
    //     o.buyerName,
    //     maskPhone(o.contactPhone),
    //     o.address.city,
    //     o.paymentMethod,
    //     o.suborders.length,
    //     o.total,
    //     orderStatusLabelMap[o.status],
    //   ]),
    // );
  };

  const listTitle = ORDER_TABS.find((t) => t.value === tab)?.label ?? "Orders";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Orders</h1>
        <Button
          variant="secondary"
          className="min-h-11 cursor-pointer rounded-[10px]"
          onClick={handleExport}
          disabled={orders.length === 0}
        >
          <Download /> Export CSV
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist">
        {ORDER_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => setTab(t.value)}
            className={cn(
              "min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-sm font-medium",
              tab === t.value
                ? "border-foreground bg-foreground text-white"
                : "border-input bg-white hover:bg-muted",
            )}
          >
            {t.label}
            {t.value}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(300px,380px)_1fr]">
        {/* List */}
        <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
          <h2 className="text-[15px] font-semibold">{listTitle}</h2>
          <div>
            <Label htmlFor="order-search" className="sr-only">
              Search orders
            </Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="order-search"
                className="h-11 rounded-[10px] bg-white pl-9"
                placeholder="Order no, buyer or phone"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>

          {loading && orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Loading...</p>
          ) : orders.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">No orders in this view</p>
          ) : (
            <ul className="flex flex-col">
              {orders.map((o) => {
                const active = o.orderNumber === selectedOrderNumber;
                return (
                  <li key={o.orderNumber} className="border-t first:border-t-0">
                    <div
                      role="button"
                      tabIndex={0}
                      aria-pressed={active}
                      className={cn(
                        "flex cursor-pointer items-center gap-3 rounded-[10px] px-2.5 py-3",
                        active ? "bg-accent" : "hover:bg-muted",
                      )}
                      onClick={() => setSelectedOrderNumber(o.orderNumber)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedOrderNumber(o.orderNumber);
                        }
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{o.orderNumber}</p>
                        <p className="truncate text-[13px] text-muted-foreground">
                          {o.paymentMethod} · 
                          {/* {formatPKR(o.presentmentCurrency)} */}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                        {formatOrderTime(o.placedAt)}
                        </p>
                      </div>
                
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Pagination page={page} total={total} limit={limit} onPageChange={setPage} />
        </Card>

{detailLoading ? (
  <Card className="flex flex-col gap-3 rounded-2xl p-[18px] shadow-none">
    <Skeleton className="h-6 w-1/3" />
    <Skeleton className="h-24 w-full" />
  </Card>
) : detailError ? (
  <Card className="border-destructive/30 p-4 text-sm text-destructive shadow-none">
    {detailError}
  </Card>
) : orderDetail ? (
  <OrderDetail order={orderDetail} />
) : (
  <Card className="rounded-2xl p-8 text-center text-sm text-muted-foreground shadow-none">
    Select an order to see its parcels and activity.
  </Card>
)}
      </div>
    </div>
  );
}
