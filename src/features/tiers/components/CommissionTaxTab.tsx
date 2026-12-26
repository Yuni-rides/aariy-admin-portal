"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/hooks/useToast";
import { categoryPathOptions } from "@/features/categories/categories.helpers";
import { useTiersStore } from "../tiers.store";
import { CommissionTarget, Dated, RateDto, Result } from "../tiers.types";
import { currentRate, formatRate, ownRates, plannedRate, scopeLabelMap, targetName } from "../tiers.helpers";
import { PayoutExample } from "./PayoutExample";
import { PendingChanges } from "./PendingChanges";
import { RateDialog, RateDialogState } from "./RateDialog";
import { RateHistory } from "./RateHistory";
import { Planned, RateRow } from "./RateRow";
import { SalesTaxCard } from "./SalesTaxCard";

export type Confirming = { title: string; description: string; label: string; run: () => Promise<Result> };

type CommissionTaxTabProps = { canManage: boolean; canApprove: boolean };

/** Default commission, the vendors and categories that differ, sales tax, and what waits for approval. */
export function CommissionTaxTab({ canManage, canApprove }: CommissionTaxTabProps) {
  const store = useTiersStore();
  const { commissionRules, vendors, categories, loaded, loading, saving, error } = store;
  const { fetchTiers, fetchOptions, saveCommission, removeRule } = store;
  const [dialog, setDialog] = useState<RateDialogState | null>(null);
  const [confirming, setConfirming] = useState<Confirming | null>(null);

  useEffect(() => {
    fetchTiers();
    fetchOptions();
  }, [fetchTiers, fetchOptions]);

  const defaults = commissionRules.filter((r) => r.scope === "DEFAULT");
  const defaultRate = currentRate(defaults);
  const defaultPlanned = plannedRate(defaults);
  const own = useMemo(() => ownRates(commissionRules), [commissionRules]);
  const sellerOptions = useMemo(
    () => vendors.map((v) => ({ value: v.id, label: v.name })).sort((a, b) => a.label.localeCompare(b.label)),
    [vendors],
  );
  const categoryOptions = useMemo(() => categoryPathOptions(categories), [categories]);

  /** Tells the admin how it went; the server's message says when a second person has to approve. */
  const finish = (res: Result) => {
    toast({ title: res.message, ...(res.success ? {} : { variant: "destructive" as const }) });
    setConfirming(null);
  };

  /** For the rate form: closes it when saved, else hands back the error. */
  const saveFrom = async (run: () => Promise<Result>) => {
    const res = await run();
    if (!res.success) return res.message;
    toast({ title: res.message });
    setDialog(null);
    return null;
  };

  const editCommission = (target: CommissionTarget, current: Dated | null, planned: Dated | null) =>
    setDialog({
      key: `edit-${targetName(target)}`,
      title: target.scope === "DEFAULT" ? "Change default commission" : `Change rate for ${targetName(target)}`,
      current,
      planned,
      onSave: (dto: RateDto) =>
        saveFrom(() => saveCommission({ scope: target.scope, subject: target.subject }, dto)),
    });

  const addRate = () => {
    const taken = new Set(own.map((o) => o.target.subject?.id));
    setDialog({
      key: "new",
      title: "Add a different rate",
      hint: "A vendor's own rate comes before a category rate. A category rate also covers its sub-categories.",
      pick: {
        sellers: sellerOptions.filter((o) => !taken.has(o.value)),
        categories: categoryOptions.filter((o) => !taken.has(o.value)),
      },
      onSave: (dto, target) => (target ? saveFrom(() => saveCommission(target, dto)) : Promise.resolve(null)),
    });
  };

  if (!loaded) {
    return (
      <Card className="flex flex-col items-center gap-3 rounded-2xl p-8 text-sm shadow-none">
        {loading || !error ? (
          "Loading…"
        ) : (
          <>
            <p role="alert">{error}</p>
            <Button variant="secondary" onClick={fetchTiers}>
              Try again
            </Button>
          </>
        )}
      </Card>
    );
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
        {error && (
          <p role="alert" className="rounded-[10px] bg-[#FDE5E5] px-4 py-3 text-sm text-[#A12A2A]">
            {error}
          </p>
        )}
        <PendingChanges canManage={canManage} canApprove={canApprove} />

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
              rate={defaultPlanned}
              onCancel={
                canManage && defaultPlanned
                  ? async () => finish(await removeRule("commission", defaultPlanned.id))
                  : undefined
              }
            />
          </div>
          {canManage && (
            <Button
              variant="secondary"
              className="min-h-11 cursor-pointer rounded-[10px]"
              onClick={() => editCommission({ scope: "DEFAULT", subject: null }, defaultRate, defaultPlanned)}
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
                <RateRow
                  key={key}
                  name={targetName(target)}
                  hint={scopeLabelMap[target.scope]}
                  current={current}
                  planned={planned}
                  actions={
                    canManage
                      ? {
                          onChange: () => editCommission(target, current, planned),
                          onCancelPlanned: async () =>
                            planned && finish(await removeRule("commission", planned.id)),
                          onRemove: () =>
                            current &&
                            setConfirming({
                              title: `Remove ${targetName(target)}'s rate?`,
                              description: `After a second person approves it, new orders use the ${
                                target.scope === "SELLER" ? "category or default" : "default"
                              } rate. Old orders don't change.`,
                              label: "Remove rate",
                              run: () => removeRule("commission", current.id),
                            }),
                        }
                      : undefined
                  }
                />
              ))}
            </ul>
          )}
        </Card>

        <SalesTaxCard
          canManage={canManage}
          sellerOptions={sellerOptions}
          openForm={setDialog}
          saveFrom={saveFrom}
          confirm={setConfirming}
          finish={finish}
        />

        <RateHistory />
      </div>

      <PayoutExample sellers={sellerOptions} categories={categories} categoryOptions={categoryOptions} />

      <RateDialog state={dialog} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={confirming !== null}
        title={confirming?.title ?? ""}
        description={confirming?.description}
        confirmLabel={confirming?.label}
        destructive
        loading={saving}
        onClose={() => setConfirming(null)}
        onConfirm={async () => confirming && finish(await confirming.run())}
      />
    </div>
  );
}
