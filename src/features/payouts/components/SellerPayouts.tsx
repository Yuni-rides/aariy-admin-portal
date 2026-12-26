"use client";

import { useEffect, useState } from "react";
import { Banknote } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { cn } from "@/lib/utils";
import { formatDay } from "@/features/tiers/tiers.helpers";
import { formatMoney, payoutBlockLabelMap } from "../payouts.helpers";
import { usePayoutsStore } from "../payouts.store";
import type { VendorPayout } from "../payouts.types";
import { RecordTransferDialog } from "./RecordTransferDialog";

type SellerPayoutsProps = {
  sellerId: string;
  canRecord: boolean;
  /** Changes when the seller's NTN or bank was verified, to read the hold again. */
  refreshKey: string;
};

/** The seller page's payout summary and transfers made. */
export function SellerPayouts({ sellerId, canRecord, refreshKey }: SellerPayoutsProps) {
  const { vendor, vendorError, fetchVendor } = usePayoutsStore();
  const [paying, setPaying] = useState<VendorPayout | null>(null);

  useEffect(() => {
    fetchVendor(sellerId);
  }, [fetchVendor, sellerId, refreshKey]);

  if (vendorError) {
    return <Card className="rounded-2xl p-[18px] text-sm text-destructive shadow-none">{vendorError}</Card>;
  }
  if (!vendor || vendor.sellerId !== sellerId) return <Skeleton className="h-48 w-full rounded-2xl" />;

  const holds = vendor.blockedBy.map((b) => payoutBlockLabelMap[b]);
  const deductions = vendor.refunds + vendor.commission + vendor.serviceFee + vendor.tax;
  const tiles = [
    { label: "Delivered sales", value: vendor.grossSales },
    { label: "Deductions", value: -deductions },
    { label: "Paid so far", value: vendor.paid },
    { label: "To transfer now", value: vendor.balance, strong: true },
  ];

  return (
    <>
      <Card className="flex flex-col gap-4 rounded-2xl p-[18px] shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold">Payouts</h2>
            <p className="text-[13px] text-muted-foreground">
              {holds.length ? `On hold: ${holds.join(", ")}` : "Delivered orders only; delivery fees are not included"}
            </p>
          </div>
          {canRecord && (
            <Button
              disabled={holds.length > 0 || vendor.balance <= 0}
              title={holds.length ? holds.join(", ") : vendor.balance <= 0 ? "Nothing owed right now" : undefined}
              className="min-h-11 cursor-pointer rounded-[10px]"
              onClick={() => setPaying(vendor)}
            >
              <Banknote /> Record transfer
            </Button>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {tiles.map((t) => (
            <div key={t.label} className={cn("rounded-xl p-3", t.strong ? "border-2 border-primary/40 bg-accent/60" : "border")}>
              <p className="text-xs text-muted-foreground">{t.label}</p>
              <p className={cn("font-semibold", t.strong ? "text-xl text-primary" : "text-lg")}>{formatMoney(t.value)}</p>
            </div>
          ))}
        </div>
        <p className="text-[13px] text-muted-foreground">
          Deductions: refunds {formatMoney(vendor.refunds)}, commission {formatMoney(vendor.commission)}
          {vendor.serviceFee > 0 && <>, service fee {formatMoney(vendor.serviceFee)}</>}, tax {formatMoney(vendor.tax)}.{" "}
          {vendor.inProgress > 0 && <>{formatMoney(vendor.inProgress)} of sales are not delivered yet.</>}
        </p>
      </Card>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <h2 className="mb-3 text-[15px] font-semibold">Transfers made</h2>
        {vendor.transfers.length === 0 ? (
          <p className="text-[13px] text-muted-foreground">No transfers recorded yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Date</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>To account</TableHead>
                <TableHead>Recorded by</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendor.transfers.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap">{formatDay(t.paidOn)}</TableCell>
                  <TableCell className="whitespace-nowrap font-medium">{formatMoney(t.amount)}</TableCell>
                  <TableCell>
                    {t.reference}
                    {t.note && <p className="text-xs text-muted-foreground">{t.note}</p>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">•••• {t.accountLast4}</TableCell>
                  <TableCell className="whitespace-nowrap">{t.recordedBy}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <RecordTransferDialog vendor={paying} onClose={() => setPaying(null)} onRecorded={() => fetchVendor(sellerId)} />
    </>
  );
}
