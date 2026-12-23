"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Switch } from "@/components/ui/Switch";
import { toast } from "@/hooks/useToast";
import { useCategoriesStore } from "@/features/categories/categories.store";
import { formatCategoryPath, getCategoryPath } from "@/features/categories/categories.helpers";
import { useSellersStore } from "@/features/sellers/sellers.store";
import { SELLERS_MOCK } from "@/features/dashboard/dashboard.mock";
import { useTiersStore } from "../tiers.store";
import { CommissionTarget, Dated, TaxBase } from "../tiers.types";
import {
  currentRate,
  formatDay,
  formatRate,
  ownRates,
  plannedRate,
  targetName,
  taxBaseMap,
  taxRates,
  todayIso,
} from "../tiers.helpers";
import { PayoutExample } from "./PayoutExample";
import { RateDialog, RateDialogState } from "./RateDialog";

const TAX_BASES: TaxBase[] = ["COMMISSION", "PRODUCT"];
const HISTORY_PREVIEW = 5;

type Confirming = { title: string; description: string; label: string; run: () => void };

/** "12% from 1 Jan 2027 · Cancel change" under a rate that is about to change. */
function Planned({ rate, canManage, onCancel }: { rate: Dated | null; canManage: boolean; onCancel: () => void }) {
  if (!rate) return null;
  return (
    <p className="text-[13px] text-[#8A5A00]">
      {rate.rateBps ? formatRate(rate.rateBps) : "Off"} from {formatDay(rate.effectiveFrom)}
      {canManage && (
        <button
          type="button"
          className="ml-1 cursor-pointer px-1 py-1 font-medium text-primary underline-offset-2 hover:underline"
          onClick={onCancel}
        >
          Cancel change
        </button>
      )}
    </p>
  );
}

/** Default commission, the vendors and categories that differ, and sales tax. */
export function CommissionTaxTab({ canManage }: { canManage: boolean }) {
  const {
    commissionRules,
    taxes,
    changes,
    fetchTiers,
    saveCommission,
    removeCommission,
    cancelCommissionChange,
    saveTax,
    cancelTaxChange,
  } = useTiersStore();
  const { categories, fetchCategories } = useCategoriesStore();
  const storeSellers = useSellersStore((s) => s.sellers);
  const [dialog, setDialog] = useState<RateDialogState | null>(null);
  const [confirming, setConfirming] = useState<Confirming | null>(null);
  const [allHistory, setAllHistory] = useState(false);

  useEffect(() => {
    fetchTiers();
    fetchCategories();
  }, [fetchTiers, fetchCategories]);

  const defaults = commissionRules.filter((r) => r.scope === "DEFAULT");
  const defaultRate = currentRate(defaults);
  const own = useMemo(() => ownRates(commissionRules), [commissionRules]);

  /** Vendors who can sell, plus any that already have their own rate. */
  const sellerOptions = useMemo(() => {
    const map = new Map<string, string>();
    (storeSellers.length ? storeSellers : SELLERS_MOCK)
      .filter((s) => s.status === "APPROVED")
      .forEach((s) => map.set(s.id, s.name));
    own.forEach(({ target }) => {
      if (target.scope === "SELLER" && target.sellerId) map.set(target.sellerId, target.sellerName ?? "—");
    });
    return Array.from(map, ([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [storeSellers, own]);

  const categoryOptions = useMemo(
    () =>
      categories
        .map((c) => ({ value: c.id, label: formatCategoryPath(getCategoryPath(categories, c.id)) }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [categories],
  );

  const done = (title: string) => {
    toast({ title });
    setDialog(null);
    setConfirming(null);
  };

  const editCommission = (target: CommissionTarget, current: Dated | null, planned: Dated | null) =>
    setDialog({
      key: `edit-${targetName(target)}`,
      title: target.scope === "DEFAULT" ? "Change default commission" : `Change rate for ${targetName(target)}`,
      current,
      planned,
      onSave: (dto) => {
        // Keep only who it is for; the old rate's dates and id stay behind.
        const { scope, sellerId, sellerName, categoryId, categoryName } = target;
        saveCommission({ scope, sellerId, sellerName, categoryId, categoryName }, dto);
        done("Commission saved");
      },
    });

  const addRate = () => {
    const taken = new Set(own.map((o) => o.target.sellerId ?? o.target.categoryId));
    setDialog({
      key: "new",
      title: "Add a different rate",
      hint: "A vendor's own rate comes before a category rate. A category rate also covers its sub-categories.",
      pick: {
        sellers: sellerOptions.filter((o) => !taken.has(o.value)),
        categories: categoryOptions.filter((o) => !taken.has(o.value)),
      },
      onSave: (dto, target) => {
        if (!target) return;
        saveCommission(target, dto);
        done(`Rate added for ${targetName(target)}`);
      },
    });
  };

  const editTax = (base: TaxBase) => {
    const list = taxRates(taxes, base);
    setDialog({
      key: `tax-${base}`,
      title: taxBaseMap[base].name,
      hint: `${taxBaseMap[base].hint}. Confirm the rate with your tax adviser.`,
      current: currentRate(list),
      planned: plannedRate(list),
      aboveZero: true,
      onSave: (dto) => {
        saveTax(base, dto);
        done("Sales tax saved");
      },
    });
  };

  const history = allHistory ? changes : changes.slice(0, HISTORY_PREVIEW);

  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
        <Card className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 shadow-none">
          <div>
            <h2 className="text-[15px] font-semibold">Default commission</h2>
            <p className="text-[13px] text-muted-foreground">
              Aariy takes this from every sale, unless a different rate is set below.
            </p>
            <p className="mt-2 text-3xl font-semibold tabular-nums">
              {defaultRate ? formatRate(defaultRate.rateBps) : "Not set"}
            </p>
            <Planned
              rate={plannedRate(defaults)}
              canManage={canManage}
              onCancel={() => {
                const planned = plannedRate(defaults);
                if (planned) cancelCommissionChange(planned);
                done("Change cancelled");
              }}
            />
          </div>
          {canManage && (
            <Button
              variant="secondary"
              className="min-h-11 cursor-pointer rounded-[10px]"
              onClick={() => editCommission({ scope: "DEFAULT" }, defaultRate, plannedRate(defaults))}
            >
              Change rate
            </Button>
          )}
        </Card>

        <Card className="rounded-2xl p-5 shadow-none">
          <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold">Different rates</h2>
              <p className="text-[13px] text-muted-foreground">
                Vendors and categories that don&apos;t use the default.
              </p>
            </div>
            {canManage && (
              <Button className="min-h-11 cursor-pointer rounded-[10px]" onClick={addRate}>
                <Plus /> Add rate
              </Button>
            )}
          </div>
          {own.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Everyone uses the default rate.</p>
          ) : (
            <ul>
              {own.map(({ key, target, current, planned }) => (
                <li key={key} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-0">
                  <div className="min-w-[140px] flex-1">
                    <p className="text-sm font-medium">{targetName(target)}</p>
                    <p className="text-[13px] text-muted-foreground">
                      {target.scope === "SELLER" ? "Vendor" : "Category"}
                      {current && `, since ${formatDay(current.effectiveFrom)}`}
                    </p>
                    <Planned
                      rate={planned}
                      canManage={canManage}
                      onCancel={() => {
                        if (planned) cancelCommissionChange(planned);
                        done("Change cancelled");
                      }}
                    />
                  </div>
                  <span className="text-lg font-semibold tabular-nums">
                    {current ? formatRate(current.rateBps) : <span className="text-sm font-normal text-muted-foreground">Not started</span>}
                  </span>
                  {canManage && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        className="min-h-10 cursor-pointer rounded-[10px]"
                        aria-label={`Change rate for ${targetName(target)}`}
                        onClick={() => editCommission(target, current, planned)}
                      >
                        Change
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="min-h-10 cursor-pointer rounded-[10px] text-destructive"
                        aria-label={`Remove rate for ${targetName(target)}`}
                        onClick={() =>
                          setConfirming({
                            title: `Remove ${targetName(target)}'s rate?`,
                            description: `New orders from today use the ${
                              target.scope === "SELLER" ? "category or default" : "default"
                            } rate. Old orders don't change.`,
                            label: "Remove rate",
                            run: () => {
                              removeCommission(target);
                              done("Rate removed");
                            },
                          })
                        }
                      >
                        Remove
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="rounded-2xl p-5 shadow-none">
          <h2 className="text-[15px] font-semibold">Sales tax</h2>
          <p className="mb-2 text-[13px] text-muted-foreground">Turn each one on when you need it.</p>
          <ul>
            {TAX_BASES.map((base) => {
              const list = taxRates(taxes, base);
              const current = currentRate(list);
              const planned = plannedRate(list);
              const on = !!current?.rateBps;
              const { name, hint } = taxBaseMap[base];
              return (
                <li key={base} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-0">
                  <div className="min-w-[160px] flex-1">
                    <p className="text-sm font-medium">{name}</p>
                    <p className="text-[13px] text-muted-foreground">{hint}</p>
                    <Planned
                      rate={planned}
                      canManage={canManage}
                      onCancel={() => {
                        if (planned) cancelTaxChange(planned);
                        done("Change cancelled");
                      }}
                    />
                  </div>
                  {on && <span className="text-lg font-semibold tabular-nums">{formatRate(current!.rateBps)}</span>}
                  {on && canManage && (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="min-h-10 cursor-pointer rounded-[10px]"
                      aria-label={`Change ${name.toLowerCase()}`}
                      onClick={() => editTax(base)}
                    >
                      Change
                    </Button>
                  )}
                  <label className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
                    <Switch
                      checked={on}
                      disabled={!canManage}
                      aria-label={name}
                      onCheckedChange={(next) =>
                        next
                          ? editTax(base)
                          : setConfirming({
                              title: `Turn off ${name.toLowerCase()}?`,
                              description: "New orders from today won't have this tax. Old orders don't change.",
                              label: "Turn off",
                              run: () => {
                                saveTax(base, { rateBps: 0, effectiveFrom: todayIso() });
                                done(`${name} is off`);
                              },
                            })
                      }
                    />
                    {on ? "On" : "Off"}
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="rounded-2xl p-5 shadow-none">
          <h2 className="mb-1 text-[15px] font-semibold">Change history</h2>
          <ul className="text-sm">
            {history.map((c) => (
              <li key={c.id} className="flex flex-wrap justify-between gap-x-4 border-t py-2.5 first:border-0">
                <span>{c.text}</span>
                <span className="text-[13px] text-muted-foreground">
                  {c.by},{" "}
                  {new Date(c.at).toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </li>
            ))}
          </ul>
          {changes.length > HISTORY_PREVIEW && (
            <button
              type="button"
              className="mt-1 min-h-10 cursor-pointer text-sm font-medium text-primary hover:underline"
              onClick={() => setAllHistory((v) => !v)}
            >
              {allHistory ? "Show less" : `Show all ${changes.length}`}
            </button>
          )}
        </Card>
      </div>

      <PayoutExample sellers={sellerOptions} categories={categories} categoryOptions={categoryOptions} />

      <RateDialog state={dialog} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={confirming !== null}
        title={confirming?.title ?? ""}
        description={confirming?.description}
        confirmLabel={confirming?.label}
        destructive
        onClose={() => setConfirming(null)}
        onConfirm={() => confirming?.run()}
      />
    </div>
  );
}
