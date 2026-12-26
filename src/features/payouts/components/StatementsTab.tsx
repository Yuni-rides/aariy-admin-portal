"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { toast } from "@/hooks/useToast";
import { finishedMonths, formatMoney, monthLabel, statementStatusMap } from "../payouts.helpers";
import { PAYOUTS_PER_PAGE, usePayoutsStore } from "../payouts.store";
import type { VendorStatement } from "../payouts.types";

const statementsText = (n: number) => `${n} ${n === 1 ? "statement" : "statements"}`;

/** Prepare a month's statements, check them, then issue them to the vendors. */
export function StatementsTab({ canManage }: { canManage: boolean }) {
  const { statements, statementsTotal, statementsLoading, statementsError, saving } = usePayoutsStore();
  const { fetchStatements, prepareStatements, issueStatement, issueAll } = usePayoutsStore();
  const months = useMemo(() => finishedMonths(), []);
  const [index, setIndex] = useState(0);
  const [page, setPage] = useState(1);
  const [confirming, setConfirming] = useState<VendorStatement | "ALL" | null>(null);
  const month = months[index];
  const hasDrafts = statements.some((s) => s.status === "DRAFT");

  useEffect(() => {
    fetchStatements(month, page);
  }, [fetchStatements, month, page]);

  const prepare = async () => {
    const { error, drafted } = await prepareStatements(month);
    if (error) return toast({ variant: "destructive", title: "Not prepared", description: error });
    toast({
      title: drafted ? `${statementsText(drafted)} ready to check` : `Nothing to prepare for ${monthLabel(month)}`,
    });
    setPage(1);
    fetchStatements(month, 1);
  };

  const issue = async () => {
    if (!confirming) return;
    const { error, issued } =
      confirming === "ALL"
        ? await issueAll(month)
        : await issueStatement(confirming.id).then((failed) => ({ error: failed, issued: failed ? 0 : 1 }));
    if (issued) toast({ title: `${statementsText(issued)} issued`, description: "The vendor can see it now." });
    if (error) toast({ variant: "destructive", title: "Not issued", description: error });
    setConfirming(null);
    fetchStatements(month, page);
  };

  return (
    <>
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="Month"
          className="max-w-[260px]"
          value={String(index)}
          options={months.map((m, i) => ({ value: String(i), label: monthLabel(m) }))}
          onChange={(v) => {
            setIndex(Number(v));
            setPage(1);
          }}
        />
        {canManage && (
          <>
            <Button variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" disabled={saving} onClick={prepare}>
              Prepare statements
            </Button>
            {hasDrafts && (
              <Button className="min-h-11 cursor-pointer rounded-[10px]" disabled={saving} onClick={() => setConfirming("ALL")}>
                Issue all drafts
              </Button>
            )}
          </>
        )}
      </div>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Vendor</TableHead>
              <TableHead>Sales</TableHead>
              <TableHead>Refunds</TableHead>
              <TableHead>Commission and fees</TableHead>
              <TableHead>Tax</TableHead>
              <TableHead>Net payout</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {statements.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  {statementsLoading ? "Loading…" : statementsError ?? `No statements for ${monthLabel(month)} yet`}
                </TableCell>
              </TableRow>
            ) : (
              statements.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.sellerName}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatMoney(s.grossSales)}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatMoney(s.refunds)}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatMoney(s.commission + s.serviceFee)}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{formatMoney(s.tax)}</TableCell>
                  <TableCell className="whitespace-nowrap font-medium tabular-nums">{formatMoney(s.netPayout)}</TableCell>
                  <TableCell>
                    <StatusBadge tone={statementStatusMap[s.status].tone}>{statementStatusMap[s.status].label}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    {canManage && s.status === "DRAFT" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="min-h-9 cursor-pointer rounded-[10px]"
                        onClick={() => setConfirming(s)}
                      >
                        Issue
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <Pagination page={page} total={statementsTotal} limit={PAYOUTS_PER_PAGE} onPageChange={setPage} className="mt-4" />
      </Card>

      <ConfirmDialog
        open={!!confirming}
        title={
          confirming === "ALL"
            ? `Issue every ${monthLabel(month)} draft?`
            : `Issue ${confirming?.sellerName ?? ""}'s ${monthLabel(month)} statement?`
        }
        description="The vendor sees it and can download the PDF. An issued statement cannot be changed."
        confirmLabel={saving ? "Issuing..." : "Issue"}
        loading={saving}
        onClose={() => setConfirming(null)}
        onConfirm={issue}
      />
    </>
  );
}
