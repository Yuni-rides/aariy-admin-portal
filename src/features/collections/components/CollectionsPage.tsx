"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { ds } from "@/features/products/components/ProductFormParts";
import { useCollectionsStore } from "../collections.store";
import { MARKETS, mediaUrl } from "../collections.helpers";
import { Collection, Market } from "../collections.types";
import { CollectionFormDialog } from "./CollectionFormDialog";
import { CollectionRequestsTab } from "./CollectionRequestsTab";

type View = "COLLECTIONS" | "REQUESTS";

const ALL = "ALL";
const PAGE_SIZE = 20;

const actionBtn =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border-0 px-4 text-sm font-semibold";

export default function CollectionsPage() {
  const {
    collections,
    meta,
    loading,
    saving,
    counts,
    fetchCollections,
    fetchRequests,
    createCollection,
    updateCollection,
    deleteCollection,
  } = useCollectionsStore();

  const [view, setView] = useState<View>("COLLECTIONS");
  const [market, setMarket] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [deleting, setDeleting] = useState<Collection | null>(null);

  useEffect(() => setPage(1), [market, status, search]);

  const load = useCallback(
    () =>
      fetchCollections({
        page,
        limit: PAGE_SIZE,
        market: market === ALL ? undefined : (market as Market),
        isActive: status === ALL ? undefined : status === "ACTIVE",
        search,
      }).catch((e: Error) =>
        toast({ variant: "destructive", title: e.message }),
      ),
    [fetchCollections, page, market, status, search],
  );

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Pending count for the "Vendor requests" tab.
  useEffect(() => {
    fetchRequests({ status: "PENDING", page: 1, limit: 1 }).catch(
      () => undefined,
    );
  }, [fetchRequests]);

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 text-[#1F1A17]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-2xl font-semibold">Collections</h1>
          <p className={ds.sub}>
            Made by Aariy staff. They show on the storefront and in the vendor
            portal, where vendors add their products.
          </p>
        </div>
        {view === "COLLECTIONS" && (
          <button
            type="button"
            className={cn(ds.btn, ds.primary)}
            onClick={openNew}
          >
            <Plus className="h-4 w-4" /> New collection
          </button>
        )}
      </div>

      {/* Collections | Vendor requests */}
      <div
        className="flex gap-1 border-b border-[#EADFD8]"
        role="tablist"
        aria-label="Collections sections"
      >
        {(
          [
            ["COLLECTIONS", "Collections"],
            ["REQUESTS", "Vendor requests"],
          ] as [View, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={view === value}
            onClick={() => setView(value)}
            className={cn(
              "-mb-px inline-flex min-h-11 cursor-pointer items-center gap-2 border-0 border-b-2 bg-transparent px-4 text-sm font-semibold",
              view === value
                ? "border-[#A9461F] text-[#1F1A17]"
                : "border-transparent text-[#6B5E57] hover:text-[#1F1A17]",
            )}
          >
            {label}
            {value === "REQUESTS" && counts.PENDING > 0 && (
              <span className="rounded-full bg-[#A9461F] px-2 py-0.5 text-xs text-white">
                {counts.PENDING}
              </span>
            )}
          </button>
        ))}
      </div>

      {view === "REQUESTS" ? (
        <CollectionRequestsTab />
      ) : (
        <>
          {/* Filters */}
          <div className="flex flex-wrap gap-3">
            <div className="min-w-[200px] flex-1">
              <Label
                htmlFor="collection-search"
                className="mb-1.5 block text-[13px] font-normal text-muted-foreground"
              >
                Search
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="collection-search"
                  className="h-11 rounded-[10px] bg-white pl-9"
                  placeholder="Collection name or slug"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
            <FilterSelect
              label="Market"
              value={market}
              options={[
                { value: ALL, label: "All" },
                ...MARKETS.map((m) => ({ value: m, label: m })),
              ]}
              onChange={setMarket}
            />
            <FilterSelect
              label="Status"
              value={status}
              options={[
                { value: ALL, label: "All" },
                { value: "ACTIVE", label: "Active" },
                { value: "HIDDEN", label: "Hidden" },
              ]}
              onChange={setStatus}
            />
          </div>

          <Card className="rounded-2xl border-[#EADFD8] px-6 pb-5 pt-4 shadow-none">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EADFD8] text-sm text-[#6B5E57]">
                    <th scope="col" className="px-2.5 py-3 font-medium">
                      Collection
                    </th>
                    <th scope="col" className="px-2.5 py-3 font-medium">
                      Market
                    </th>
                    <th scope="col" className="px-2.5 py-3 font-medium">
                      Products
                    </th>
                    <th scope="col" className="px-2.5 py-3 font-medium">
                      Status
                    </th>
                    <th
                      scope="col"
                      className="px-2.5 py-3 text-right font-medium"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="text-[15px]">
                  {loading && collections.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-8 text-center text-sm text-[#6B5E57]"
                      >
                        Loading...
                      </td>
                    </tr>
                  ) : collections.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-sm text-[#6B5E57]"
                      >
                        No collections found.{" "}
                        <button
                          type="button"
                          className="cursor-pointer border-0 bg-transparent font-semibold text-[#A9461F]"
                          onClick={openNew}
                        >
                          Create one
                        </button>
                      </td>
                    </tr>
                  ) : (
                    collections.map((c) => (
                      <tr
                        key={c.id}
                        className="border-b border-[#EADFD8] last:border-b-0"
                      >
                        <td className="px-2.5 py-3.5">
                          <div className="flex items-center gap-3">
                            {mediaUrl(c.imageKey, c.image) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={mediaUrl(c.imageKey, c.image)!}
                                alt=""
                                className="h-10 w-10 flex-none rounded-lg object-cover"
                              />
                            ) : (
                              <div
                                className="h-10 w-10 flex-none rounded-lg bg-[#F3EAE4]"
                                aria-hidden
                              />
                            )}
                            <div className="min-w-0">
                              <p className="m-0 font-semibold">{c.name}</p>
                              <p className="m-0 text-[13px] text-[#6B5E57]">
                                /{c.slug}
                                {c.requestedBySellerId &&
                                  " · From a vendor request"}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2.5 py-3.5">{c.market}</td>
                        <td className="px-2.5 py-3.5 tabular-nums">
                          {c.productCount}
                        </td>
                        <td className="px-2.5 py-3.5">
                          <StatusBadge
                            tone={c.isActive ? "success" : "warning"}
                          >
                            {c.isActive ? "Active" : "Hidden"}
                          </StatusBadge>
                        </td>
                        <td className="px-2.5 py-3.5">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              className={cn(
                                actionBtn,
                                "bg-[#FBEDE6] text-[#1F1A17] hover:bg-[#F6DDD0]",
                              )}
                              onClick={() => {
                                setEditing(c);
                                setFormOpen(true);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={cn(
                                actionBtn,
                                "bg-transparent text-[#B3261E] hover:bg-[#FDE5E5]",
                              )}
                              onClick={() => setDeleting(c)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="mb-0 mt-4 text-sm text-[#6B5E57]">
              Hidden collections are not shown on the storefront or in the
              vendor portal.
            </p>
            <Pagination
              page={page}
              total={meta.total}
              limit={meta.limit || PAGE_SIZE}
              onPageChange={setPage}
            />
          </Card>
        </>
      )}

      <CollectionFormDialog
        open={formOpen}
        collection={editing}
        saving={saving}
        onClose={() => setFormOpen(false)}
        onSave={async (dto) => {
          const res = editing
            ? await updateCollection(editing.id, dto)
            : await createCollection(dto);
          if (!res.success) return res.message;
          toast({ title: res.message });
          setFormOpen(false);
          load();
          return null;
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        title={`Delete ${deleting?.name ?? "collection"}?`}
        description={
          <>
            Its products are not deleted, they are only taken out of this
            collection. This cannot be undone.
            {deleting?.isActive &&
              " To only hide it, edit it and turn off Active."}
          </>
        }
        confirmLabel="Delete collection"
        destructive
        loading={saving}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const res = await deleteCollection(deleting.id);
          toast(
            res.success
              ? { title: res.message }
              : { variant: "destructive", title: res.message },
          );
          setDeleting(null);
          if (res.success) load();
        }}
      />
    </div>
  );
}
