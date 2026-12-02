"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { useCollectionsStore } from "../collections.store";
import { REQUEST_TABS, formatShortDate } from "../collections.helpers";
import { CollectionRequest, CollectionRequestStatus } from "../collections.types";
import { ApproveRequestDialog, RejectRequestDialog } from "./RequestDecisionDialogs";

const PAGE_SIZE = 20;

const actionBtn =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border-0 px-4 text-sm font-semibold";

/** "Vendor requests" tab on the Collections page. */
export function CollectionRequestsTab() {
  const { requests, requestsMeta, counts, loadingRequests, saving, fetchRequests, approveRequest, rejectRequest } =
    useCollectionsStore();

  const [tab, setTab] = useState<CollectionRequestStatus>("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [approving, setApproving] = useState<CollectionRequest | null>(null);
  const [rejecting, setRejecting] = useState<CollectionRequest | null>(null);

  useEffect(() => setPage(1), [tab, search]);

  const load = useCallback(
    () =>
      fetchRequests({ status: tab, search, page, limit: PAGE_SIZE }).catch((e: Error) =>
        toast({ variant: "destructive", title: e.message }),
      ),
    [fetchRequests, tab, search, page],
  );

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  /** Shared ending for approve / reject: toast, close, refresh. 422 = someone else already decided. */
  const finish = (res: { success: boolean; message: string; stale?: boolean }, close: () => void) => {
    if (res.success || res.stale) {
      toast(res.success ? { title: res.message } : { variant: "destructive", title: res.message });
      close();
      load();
      return null;
    }
    return res.message;
  };

  const isPending = tab === "PENDING";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Request status">
          {REQUEST_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setTab(t.value)}
              className={cn(
                "min-h-10 cursor-pointer rounded-full border px-4 text-sm font-medium",
                tab === t.value
                  ? "border-[#1F1A17] bg-[#1F1A17] text-white"
                  : "border-[#DCCFC6] bg-white text-[#3A302B] hover:bg-[#FAF6F3]",
              )}
            >
              {t.label} ({counts[t.value]})
            </button>
          ))}
        </div>
        <div className="w-full min-w-[220px] sm:w-72">
          <Label htmlFor="request-search" className="sr-only">
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="request-search"
              className="h-11 rounded-[10px] bg-white pl-9"
              placeholder="Request or vendor"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
      </div>

      <Card className="rounded-2xl border-[#EADFD8] px-6 pb-5 pt-4 shadow-none">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#EADFD8] text-sm text-[#6B5E57]">
                <th scope="col" className="px-2.5 py-3 font-medium">Request</th>
                <th scope="col" className="px-2.5 py-3 font-medium">Vendor</th>
                <th scope="col" className="px-2.5 py-3 font-medium">Products</th>
                <th scope="col" className="px-2.5 py-3 font-medium">{isPending ? "Sent" : "Decided"}</th>
                <th scope="col" className="px-2.5 py-3 text-right font-medium">
                  {isPending ? "Actions" : tab === "APPROVED" ? "Collection" : "Reason"}
                </th>
              </tr>
            </thead>
            <tbody className="text-[15px]">
              {loadingRequests && requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#6B5E57]">Loading...</td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-sm text-[#6B5E57]">
                    {isPending ? "No requests waiting. All caught up." : "Nothing here yet."}
                  </td>
                </tr>
              ) : (
                requests.map((r) => (
                  <tr key={r.id} className="border-b border-[#EADFD8] align-top last:border-b-0">
                    <td className="px-2.5 py-3.5">
                      <p className="m-0 font-semibold">{r.name}</p>
                      {r.description && <p className="m-0 text-[13px] text-[#6B5E57]">{r.description}</p>}
                    </td>
                    <td className="px-2.5 py-3.5">{r.seller.name}</td>
                    <td className="px-2.5 py-3.5 tabular-nums">{r.productCount}</td>
                    <td className="whitespace-nowrap px-2.5 py-3.5">
                      {formatShortDate(isPending ? r.createdAt : r.decidedAt ?? r.createdAt)}
                    </td>
                    <td className="px-2.5 py-3.5 text-right">
                      {isPending ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className={cn(actionBtn, "bg-[#FBEDE6] text-[#1F1A17] hover:bg-[#F6DDD0]")}
                            onClick={() => setApproving(r)}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className={cn(actionBtn, "bg-transparent text-[#B3261E] hover:bg-[#FDE5E5]")}
                            onClick={() => setRejecting(r)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : tab === "APPROVED" ? (
                        <span className="text-sm">
                          {r.collection ? (
                            <>
                              {r.collection.name} <span className="text-[#6B5E57]">/{r.collection.slug}</span>
                            </>
                          ) : (
                            "—"
                          )}
                        </span>
                      ) : (
                        <span className="ml-auto block max-w-xs text-left text-sm text-[#6B5E57]">{r.rejectionReason ?? "—"}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} total={requestsMeta.total} limit={requestsMeta.limit || PAGE_SIZE} onPageChange={setPage} />
      </Card>

      <ApproveRequestDialog
        request={approving}
        saving={saving}
        onClose={() => setApproving(null)}
        onApprove={async (dto) => finish(await approveRequest(approving!.id, dto), () => setApproving(null))}
      />
      <RejectRequestDialog
        request={rejecting}
        saving={saving}
        onClose={() => setRejecting(null)}
        onReject={async (reason) => finish(await rejectRequest(rejecting!.id, reason), () => setRejecting(null))}
      />
    </div>
  );
}
