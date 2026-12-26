"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { useAccess } from "@/features/auth/useAccess";
import { formatDay } from "@/features/tiers/tiers.helpers";
import { formatMoney, payoutBlockLabelMap } from "../payouts.helpers";
import { PAYOUTS_PER_PAGE, usePayoutsStore } from "../payouts.store";
import type { VendorPayout } from "../payouts.types";
import { RecordTransferDialog } from "./RecordTransferDialog";

const SEARCH_DELAY_MS = 300;

/** What Aariy owes every vendor, largest first. */
export function VendorsToPayTab({ canRecord }: { canRecord: boolean }) {
  const { vendors, total, vendorsLoading, vendorsError, fetchVendors } = usePayoutsStore();
  const canOpenVendor = useAccess()("sellers.view");
  const [search, setSearch] = useState("");
  const [show, setShow] = useState("ALL");
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<VendorPayout | null>(null);

  useEffect(() => setPage(1), [search, show]);

  useEffect(() => {
    const load = () => fetchVendors({ page, limit: PAYOUTS_PER_PAGE, search, owedOnly: show === "OWED" });
    const timer = setTimeout(load, search ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [fetchVendors, page, search, show]);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <div className="min-w-[200px] flex-1">
          <Label htmlFor="payout-search" className="mb-1.5 block text-[13px] font-normal text-muted-foreground">
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="payout-search"
              className="h-11 rounded-[10px] bg-white pl-9"
              placeholder="Vendor name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <FilterSelect
          label="Show"
          value={show}
          options={[
            { value: "ALL", label: "All vendors" },
            { value: "OWED", label: "Money owed" },
          ]}
          onChange={setShow}
        />
      </div>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Vendor</TableHead>
              <TableHead>Owed now</TableHead>
              <TableHead>Last transfer</TableHead>
              <TableHead>Payouts</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendors.length === 0 || vendorsError ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  {vendorsLoading ? "Loading…" : vendorsError ?? "No vendors match these filters"}
                </TableCell>
              </TableRow>
            ) : (
              vendors.map((v) => {
                const last = v.transfers[0];
                return (
                  <TableRow key={v.sellerId}>
                    <TableCell className="font-medium">{v.sellerName}</TableCell>
                    <TableCell className="whitespace-nowrap font-medium tabular-nums">{formatMoney(v.balance)}</TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {last ? (
                        <>
                          {formatMoney(last.amount)}
                          <p className="text-xs text-muted-foreground">{formatDay(last.paidOn)}</p>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {v.blockedBy.length === 0 ? (
                        <StatusBadge tone="success">Ready</StatusBadge>
                      ) : (
                        <>
                          <StatusBadge tone="warning">On hold</StatusBadge>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {v.blockedBy.map((b) => payoutBlockLabelMap[b]).join(", ")}
                          </p>
                        </>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {canRecord && v.balance > 0 && v.blockedBy.length === 0 && (
                          <Button size="sm" className="min-h-9 cursor-pointer rounded-[10px]" onClick={() => setPaying(v)}>
                            Record transfer
                          </Button>
                        )}
                        {canOpenVendor && (
                          <Button asChild size="sm" variant="secondary" className="min-h-9 cursor-pointer rounded-[10px]">
                            <Link href={`/sellers/${v.sellerId}`}>View</Link>
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <Pagination page={page} total={total} limit={PAYOUTS_PER_PAGE} onPageChange={setPage} className="mt-4" />
      </Card>

      <RecordTransferDialog vendor={paying} onClose={() => setPaying(null)} onRecorded={() => fetchVendors()} />
    </>
  );
}
