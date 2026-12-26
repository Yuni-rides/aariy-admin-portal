"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Category } from "@/features/categories/categories.types";
import { formatPkr, parseAmount } from "../plans.helpers";
import { formatRate, payoutExample, resolveCommission, resolveTax, targetName } from "../tiers.helpers";
import { useTiersStore } from "../tiers.store";

const ANY = "__any__";

type PayoutExampleProps = {
  sellers: { value: string; label: string }[];
  categories: Category[];
  categoryOptions: { value: string; label: string }[];
};

/** What one item leaves the vendor with, using today's rates. */
export function PayoutExample({ sellers, categories, categoryOptions }: PayoutExampleProps) {
  const { commissionRules, taxes } = useTiersStore();
  const [price, setPrice] = useState("5000");
  const [seller, setSeller] = useState(ANY);
  const [category, setCategory] = useState(ANY);

  const rule = useMemo(
    () =>
      resolveCommission(
        commissionRules,
        categories,
        seller === ANY ? null : seller,
        category === ANY ? null : category,
      ),
    [commissionRules, categories, seller, category],
  );
  const amount = parseAmount(price);
  const commissionTaxBps = resolveTax(taxes, "COMMISSION", seller === ANY ? null : seller);
  const productTaxBps = resolveTax(taxes, "GOODS", seller === ANY ? null : seller);
  const sum = amount === null ? null : payoutExample(amount, rule?.rateBps ?? 0, commissionTaxBps, productTaxBps);

  const row = (label: string, value: string, note?: string) => (
    <div className="flex items-start justify-between gap-3 py-2">
      <dt>
        {label}
        {note && <p className="text-xs text-muted-foreground">{note}</p>}
      </dt>
      <dd className="whitespace-nowrap tabular-nums">{value}</dd>
    </div>
  );

  return (
    <Card className="flex flex-col gap-4 rounded-2xl p-5 shadow-none lg:sticky lg:top-4">
      <div>
        <h2 className="text-[15px] font-semibold">What the vendor gets</h2>
        <p className="text-[13px] text-muted-foreground">An example with today&apos;s rates.</p>
      </div>
      <div>
        <Label htmlFor="example-price" className="mb-1.5 block text-[13px] font-normal text-muted-foreground">
          Item price after discount (Rs)
        </Label>
        <Input
          id="example-price"
          inputMode="numeric"
          className="h-11 rounded-[10px] bg-white"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
      </div>
      <FilterSelect
        label="Vendor"
        className="flex-none"
        value={seller}
        options={[{ value: ANY, label: "Any vendor" }, ...sellers]}
        onChange={setSeller}
      />
      <FilterSelect
        label="Category"
        className="flex-none"
        value={category}
        options={[{ value: ANY, label: "Any category" }, ...categoryOptions]}
        onChange={setCategory}
      />
      {sum && amount !== null ? (
        <dl className="border-t pt-2 text-sm" aria-live="polite">
          {row("Item price", formatPkr(amount))}
          {row(
            `Commission ${formatRate(rule?.rateBps ?? 0)}`,
            `− ${formatPkr(sum.commission)}`,
            rule ? (rule.scope === "DEFAULT" ? "Default rate" : `${targetName(rule)} rate`) : "No rate set",
          )}
          {commissionTaxBps > 0 &&
            row(`Tax on commission ${formatRate(commissionTaxBps)}`, `− ${formatPkr(sum.commissionTax)}`)}
          <div className="mt-1 flex items-center justify-between gap-3 rounded-[10px] bg-accent px-3 py-3 font-semibold">
            <dt>Vendor gets</dt>
            <dd className="whitespace-nowrap text-lg tabular-nums">{formatPkr(sum.vendorGets)}</dd>
          </div>
          {productTaxBps > 0 && (
            <div className="mt-2">
              {row(
                "Customer pays",
                formatPkr(sum.customerPays),
                `Includes ${formatPkr(sum.productTax)} product tax (${formatRate(productTaxBps)})`,
              )}
            </div>
          )}
        </dl>
      ) : (
        <p className="border-t pt-4 text-sm text-muted-foreground">Enter a whole price above 0.</p>
      )}
    </Card>
  );
}
