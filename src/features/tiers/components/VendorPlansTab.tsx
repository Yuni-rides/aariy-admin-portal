"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/Table";
import { toast } from "@/hooks/useToast";
import { PlanId, VendorPlan, VendorPlanStatus } from "../plans.types";
import {
  daysLeftText,
  formatPkr,
  vendorPlanStatusMap,
} from "../plans.helpers";
import { formatDay } from "../tiers.helpers";
import { usePlansStore, VENDORS_PER_PAGE } from "../plans.store";
import { ChangePlanDialog } from "./ChangePlanDialog";
import { VendorPlanDialog } from "./VendorPlanDialog";

const ALL = "ALL";
const SEARCH_DELAY_MS = 300;

/** Every vendor's plan and paid month. Vendors who need to pay come first. */
export function VendorPlansTab({ canManage }: { canManage: boolean }) {
  const { plans, vendorPlans, total, vendorsLoading, error } = usePlansStore();
  const { fetchPlans, fetchVendors, recordPayment, moveToFree } = usePlansStore();
  const [search, setSearch] = useState("");
  const [planId, setPlanId] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [page, setPage] = useState(1);
  const [viewing, setViewing] = useState<VendorPlan | null>(null);
  const [changing, setChanging] = useState<VendorPlan | null>(null);

  useEffect(() => {
    if (!usePlansStore.getState().plans.length) fetchPlans();
  }, [fetchPlans]);

  useEffect(() => setPage(1), [search, planId, status]);

  useEffect(() => {
    const load = () =>
      fetchVendors({
        page,
        limit: VENDORS_PER_PAGE,
        search,
        planId: planId === ALL ? undefined : (planId as PlanId),
        status: status === ALL ? undefined : (status as VendorPlanStatus),
      });
    const timer = setTimeout(load, search ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [fetchVendors, page, search, planId, status]);

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <div className="min-w-[200px] flex-1">
          <Label htmlFor="vendor-plan-search" className="mb-1.5 block text-[13px] font-normal text-muted-foreground">
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="vendor-plan-search"
              className="h-11 rounded-[10px] bg-white pl-9"
              placeholder="Vendor name"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        <FilterSelect
          label="Plan"
          value={planId}
          options={[{ value: ALL, label: "All" }, ...plans.map((p) => ({ value: p.id, label: p.name }))]}
          onChange={setPlanId}
        />
        <FilterSelect
          label="Status"
          value={status}
          options={[
            { value: ALL, label: "All" },
            ...(Object.keys(vendorPlanStatusMap) as VendorPlanStatus[]).map((s) => ({
              value: s,
              label: vendorPlanStatusMap[s].label,
            })),
          ]}
          onChange={setStatus}
        />
      </div>

      <Card className="rounded-2xl p-[18px] shadow-none">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Vendor</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead>Paid until</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last payment</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vendorPlans.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  {vendorsLoading ? "Loading…" : error ?? "No vendors match these filters"}
                </TableCell>
              </TableRow>
            ) : (
              vendorPlans.map((v) => {
                const s = v.status;
                const last = v.payments[0];
                const needsPayment = s === "EXPIRED" || s === "EXPIRING";
                return (
                  <TableRow key={v.vendorId}>
                    <TableCell className="font-medium">{v.vendorName}</TableCell>
                    <TableCell>{plans.find((p) => p.id === v.planId)?.name}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {v.periodEnd ? (
                        <>
                          {formatDay(v.periodEnd)}
                          <p className="text-xs text-muted-foreground">{daysLeftText(v.periodEnd)}</p>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge tone={vendorPlanStatusMap[s].tone}>{vendorPlanStatusMap[s].label}</StatusBadge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap tabular-nums">
                      {last ? (
                        <>
                          {formatPkr(last.amount)}
                          <p className="text-xs text-muted-foreground">{formatDay(last.paidOn)}</p>
                        </>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        {canManage && (
                          <Button
                            size="sm"
                            variant={needsPayment ? "default" : "secondary"}
                            className="min-h-9 cursor-pointer rounded-[10px]"
                            onClick={() => setChanging(v)}
                          >
                            {needsPayment ? "Record payment" : "Change plan"}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="secondary"
                          className="min-h-9 cursor-pointer rounded-[10px]"
                          onClick={() => setViewing(v)}
                        >
                          View
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        <Pagination page={page} total={total} limit={VENDORS_PER_PAGE} onPageChange={setPage} className="mt-4" />
      </Card>

      <VendorPlanDialog
        vendor={viewing}
        plans={plans}
        canManage={canManage}
        onClose={() => setViewing(null)}
        onChangePlan={(v) => {
          setViewing(null);
          setChanging(v);
        }}
      />
      <ChangePlanDialog
        vendor={changing}
        plans={plans}
        onClose={() => setChanging(null)}
        onSave={async (dto) => {
          if (!changing) return null;
          const { error: failed, periodEnd } = await recordPayment(changing.vendorId, dto);
          if (failed) return failed;
          toast({
            title: "Payment recorded",
            description: `${changing.vendorName} is on ${plans.find((p) => p.id === dto.planId)?.name} until ${formatDay(periodEnd)}.`,
          });
          setChanging(null);
          return null;
        }}
        onMoveToFree={async () => {
          if (!changing) return null;
          const failed = await moveToFree(changing.vendorId);
          if (failed) return failed;
          toast({ title: `${changing.vendorName} is on Free now` });
          setChanging(null);
          return null;
        }}
      />
    </>
  );
}
