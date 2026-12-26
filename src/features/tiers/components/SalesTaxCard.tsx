"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Switch } from "@/components/ui/Switch";
import { useTiersStore } from "../tiers.store";
import { Dated, Ref, Result, TaxBase } from "../tiers.types";
import {
  currentRate,
  formatRate,
  plannedRate,
  taxBaseMap,
  taxRates,
  todayIso,
  vendorTaxRates,
} from "../tiers.helpers";
import type { Confirming } from "./CommissionTaxTab";
import type { RateDialogState } from "./RateDialog";
import { Planned, RateRow } from "./RateRow";

const TAX_BASES = Object.keys(taxBaseMap) as TaxBase[];

type SalesTaxCardProps = {
  canManage: boolean;
  sellerOptions: { value: string; label: string }[];
  openForm: (state: RateDialogState) => void;
  saveFrom: (run: () => Promise<Result>) => Promise<string | null>;
  confirm: (c: Confirming) => void;
  finish: (res: Result) => void;
};

/** Both taxes: one rate for every vendor, and the vendors that have their own. */
export function SalesTaxCard(props: SalesTaxCardProps) {
  const taxes = useTiersStore((s) => s.taxes);
  const others = taxes.filter((t) => t.limited && currentRate([t]));

  return (
    <Card className="rounded-2xl p-5 shadow-none">
      <h2 className="text-[15px] font-semibold">Sales tax</h2>
      <p className="mb-2 text-[13px] text-muted-foreground">
        One rate for every vendor. A vendor&apos;s own rate is used instead of it.
      </p>
      {TAX_BASES.map((base) => (
        <TaxSection key={base} base={base} {...props} />
      ))}
      {others.length > 0 && (
        <section className="border-t pt-4">
          <h3 className="text-sm font-medium">Also running, for some regions or vendor types</h3>
          <ul className="mt-1 text-sm">
            {others.map((t) => (
              <li key={t.id} className="flex justify-between gap-4 py-1.5">
                <span>
                  {t.name}
                  {t.vendor && ` (${t.vendor.name})`}
                </span>
                <span className="tabular-nums">{formatRate(t.rateBps)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  );
}

function TaxSection({
  base,
  canManage,
  sellerOptions,
  openForm,
  saveFrom,
  confirm,
  finish,
}: SalesTaxCardProps & { base: TaxBase }) {
  const { taxes, saving, saveTax, removeRule } = useTiersStore();
  const { name, hint } = taxBaseMap[base];
  const general = taxRates(taxes, base);
  const current = currentRate(general);
  const planned = plannedRate(general);
  const on = !!current?.rateBps;
  const vendors = vendorTaxRates(taxes, base);

  const edit = (vendor: Ref | null, now: Dated | null, next: Dated | null) =>
    openForm({
      key: `tax-${base}-${vendor?.id ?? "all"}`,
      title: vendor ? `${name} for ${vendor.name}` : name,
      hint: `${hint}. Confirm the rate with your tax adviser.${vendor ? " 0 means no tax for this vendor." : ""}`,
      current: now?.rateBps || vendor ? now : null,
      planned: next,
      aboveZero: !vendor,
      onSave: (dto) => saveFrom(() => saveTax(base, vendor?.id ?? null, dto)),
    });

  const addVendor = () => {
    const taken = new Set(vendors.map((v) => v.target.vendor!.id));
    openForm({
      key: `tax-${base}-new`,
      title: `${name} for one vendor`,
      hint: `${hint}. 0 means no tax for this vendor.`,
      pick: { sellers: sellerOptions.filter((o) => !taken.has(o.value)) },
      onSave: (dto, target) =>
        target?.subject ? saveFrom(() => saveTax(base, target.subject!.id, dto)) : Promise.resolve(null),
    });
  };

  return (
    <section className="border-t py-3 first-of-type:border-0">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-[160px] flex-1">
          <h3 className="text-sm font-medium">{name}</h3>
          <p className="text-[13px] text-muted-foreground">{hint}</p>
          <Planned
            rate={planned}
            onCancel={canManage && planned ? async () => finish(await removeRule("tax", planned.id)) : undefined}
          />
        </div>
        {on && <span className="text-lg font-semibold tabular-nums">{formatRate(current!.rateBps)}</span>}
        {on && canManage && (
          <Button
            size="sm"
            variant="secondary"
            className="min-h-10 cursor-pointer rounded-[10px]"
            aria-label={`Change ${name.toLowerCase()}`}
            onClick={() => edit(null, current, planned)}
          >
            Change
          </Button>
        )}
        <label className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
          <Switch
            checked={on}
            disabled={!canManage || saving}
            aria-label={`${name} for every vendor`}
            onCheckedChange={(next) =>
              next
                ? edit(null, null, planned)
                : confirm({
                    title: `Turn off ${name.toLowerCase()}?`,
                    description:
                      "After a second person approves it, new orders won't have this tax. Old orders don't change.",
                    label: "Turn off",
                    run: () => saveTax(base, null, { rateBps: 0, effectiveFrom: todayIso() }),
                  })
            }
          />
          {on ? "On" : "Off"}
        </label>
      </div>
      {vendors.length > 0 && (
        <ul className="mt-2 rounded-[10px] bg-muted/40 px-3">
          {vendors.map(({ key, target, current: own, planned: next }) => {
            const vendor = target.vendor!;
            return (
              <RateRow
                key={key}
                name={vendor.name}
                hint="Own rate"
                current={own}
                planned={next}
                zeroLabel="No tax"
                actions={
                  canManage
                    ? {
                        onChange: () => edit(vendor, own, next),
                        onCancelPlanned: async () => next && finish(await removeRule("tax", next.id)),
                        onRemove: () =>
                          own &&
                          confirm({
                            title: `Remove ${vendor.name}'s own rate?`,
                            description:
                              "After a second person approves it, new orders use the rate for every vendor. Old orders don't change.",
                            label: "Remove rate",
                            run: () => removeRule("tax", own.id),
                          }),
                      }
                    : undefined
                }
              />
            );
          })}
        </ul>
      )}
      {canManage && (
        <button
          type="button"
          className="mt-1 inline-flex min-h-10 cursor-pointer items-center gap-1 text-sm font-medium text-primary hover:underline"
          onClick={addVendor}
        >
          <Plus className="h-4 w-4" /> Different rate for one vendor
        </button>
      )}
    </section>
  );
}
