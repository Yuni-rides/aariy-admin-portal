"use client";

import { useEffect, useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Pagination } from "@/components/ui/Pagination";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Switch } from "@/components/ui/Switch";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { useAccess } from "@/features/auth/useAccess";
import { ds } from "@/features/products/components/ProductFormParts";
import {
  coversText,
  formatDateTime,
  SALE_TYPES,
  SALES_TABS,
  saleStateMap,
  SaleTab,
  vendorsText,
} from "../sales.helper";
import { useSalesStore } from "../sales.store";
import { CreateSaleDto, Sale, SaleType } from "../sales.types";
import { SaleFormDialog } from "./SaleDialog";

const LIMIT = 10;
const SEARCH_DELAY_MS = 250;
const COLUMNS = ["Name", "Discount", "Covers", "Runs", "Status", "On", ""];

/** null = closed; `saleId` null = a new sale. */
type FormState = { saleId: string | null } | null;

export default function SaleListPage() {
  const can = useAccess();
  const canManage = can("products.edit") || can("products.create");
  const { sales, total, loading, saving, error, fetchSales, createSale, updateSale, deleteSale } = useSalesStore();
  const [tab, setTab] = useState<SaleTab>("ALL");
  const [type, setType] = useState<SaleType>("AARIY");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(null);
  const [deleting, setDeleting] = useState<Sale | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => fetchSales({ page, limit: LIMIT, search, type, state: tab === "ALL" ? undefined : tab }),
      SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [page, tab, type, search, fetchSales]);

  // The last row of a page was deleted or left this tab: go back to the last page that has rows.
  useEffect(() => {
    const lastPage = Math.max(1, Math.ceil(total / LIMIT));
    if (!loading && page > lastPage) setPage(lastPage);
  }, [loading, page, total]);

  const notify = (res: { success: boolean; message: string }, done: string) =>
    toast(res.success ? { title: done } : { title: res.message, variant: "destructive" });

  const save = async (dto: CreateSaleDto, saleId: string | null) => {
    const res = saleId ? await updateSale(saleId, dto) : await createSale(dto);
    if (!res.success) return res.message;
    setForm(null);
    toast({ title: "Sale saved" });
    return null;
  };

  const toggle = async (sale: Sale, isActive: boolean) =>
    notify(await updateSale(sale.id, { isActive }), isActive ? "Sale is on" : "Sale is off");

  const remove = async () => {
    if (!deleting) return;
    const res = await deleteSale(deleting.id);
    notify(res, "Sale deleted");
    if (res.success) setDeleting(null);
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Sales</h1>
          <p className="text-[13px] text-muted-foreground">
            A new sale goes to every vendor by notification and email. It covers the vendors who apply.
          </p>
        </div>
        {canManage && (
          <button type="button" className={cn(ds.btn, ds.primary)} onClick={() => setForm({ saleId: null })}>
            <Plus className="h-4 w-4" /> Add sale
          </button>
        )}
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Whose sales">
        {SALE_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={type === t.value}
            onClick={() => {
              setType(t.value);
              setPage(1);
            }}
            className={cn(ds.btn, type === t.value ? ds.primary : ds.ghost)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <Label htmlFor="sale-search" className="mb-1.5 block text-[13px] font-normal text-muted-foreground">
          Search
        </Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="sale-search"
            className="h-11 rounded-[10px] bg-white pl-9"
            placeholder="Sale name"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Sale status">
        {SALES_TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            role="tab"
            aria-selected={tab === t.value}
            onClick={() => {
              setTab(t.value);
              setPage(1);
            }}
            className={cn(ds.btn, tab === t.value ? ds.primary : ds.ghost)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="rounded-2xl border-[#EADFD8] px-4 pb-5 pt-4 shadow-none">
        {error ? (
          <div role="alert" className="flex flex-col items-center gap-3 py-8 text-sm">
            {error}
            <Button variant="secondary" onClick={() => fetchSales(useSalesStore.getState().lastQuery)}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#EADFD8] text-[#6B5E57]">
                  {COLUMNS.map((c) => (
                    <th key={c} scope="col" className="px-1.5 py-3 font-medium">
                      {c || <span className="sr-only">Actions</span>}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.length === 0 && (
                  <tr>
                    <td colSpan={COLUMNS.length} className="py-8 text-center text-[#6B5E57]">
                      {loading ? "Loading…" : "No sales found"}
                    </td>
                  </tr>
                )}
                {sales.map((sale) => {
                  const state = saleStateMap[sale.state];
                  return (
                    <tr key={sale.id} className="border-b border-[#EADFD8] last:border-b-0">
                      <td className="px-1.5 py-3 font-semibold">{sale.name}</td>
                      <td className="px-1.5 py-3 tabular-nums">{sale.discountPercent}%</td>
                      <td className="px-1.5 py-3">
                        <span className="block">{coversText(sale)}</span>
                        <span className="block text-[#6B5E57]">{vendorsText(sale)}</span>
                      </td>
                      <td className="whitespace-nowrap px-1.5 py-3">
                        <span className="block">{formatDateTime(sale.startsAt)}</span>
                        <span className="block text-[#6B5E57]">to {formatDateTime(sale.endsAt)}</span>
                      </td>
                      <td className="px-1.5 py-3">
                        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
                      </td>
                      <td className="px-1.5 py-3">
                        <Switch
                          aria-label={`${sale.name} on`}
                          checked={sale.isActive}
                          disabled={!canManage || saving}
                          onCheckedChange={(on) => toggle(sale, on)}
                        />
                      </td>
                      <td className="px-1.5 py-3">
                        {canManage && (
                          <div className="flex justify-end gap-0.5">
                            {!sale.seller && (
                              <Button
                                size="sm"
                                variant="secondary"
                                className="min-h-10 cursor-pointer rounded-[10px]"
                                aria-label={`Edit ${sale.name}`}
                                onClick={() => setForm({ saleId: sale.id })}
                              >
                                Edit
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              className="min-h-10 cursor-pointer rounded-[10px] text-destructive"
                              aria-label={`Delete ${sale.name}`}
                              onClick={() => setDeleting(sale)}
                            >
                              Delete
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} total={total} limit={LIMIT} onPageChange={setPage} />
      </Card>

      <SaleFormDialog
        open={form !== null}
        saleId={form?.saleId ?? null}
        saving={saving}
        onClose={() => setForm(null)}
        onSave={save}
      />
      <ConfirmDialog
        open={deleting !== null}
        title={`Delete ${deleting?.name ?? "sale"}?`}
        description="Prices go back to normal at once. Orders already placed keep their sale price."
        confirmLabel="Delete sale"
        destructive
        loading={saving}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
      />
    </div>
  );
}
