"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { PaymentMethod, Plan, PlanId, RecordPaymentDto, VendorPlan } from "../plans.types";
import { daysLeft, formatPkr, nextPeriod, parseAmount, paymentMethodLabelMap } from "../plans.helpers";
import { formatDay, todayIso } from "../tiers.helpers";

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";
const inputClass = "h-11 rounded-[10px] bg-white";

type ChangePlanDialogProps = {
  /** Null = closed. */
  vendor: VendorPlan | null;
  plans: Plan[];
  onClose: () => void;
  /** Both return an error to show in the form, or null when saved. */
  onSave: (dto: RecordPaymentDto) => Promise<string | null>;
  onMoveToFree: () => Promise<string | null>;
};

/**
 * Renew, upgrade, downgrade or move to Free. The vendor pays outside the portal;
 * an admin records it here and the month starts.
 */
export function ChangePlanDialog({ vendor, onClose, ...rest }: ChangePlanDialogProps) {
  if (!vendor) return null;
  return (
    <Modal open onClose={onClose} className="h-auto max-w-lg">
      <ChangePlanForm key={vendor.vendorId} vendor={vendor} onClose={onClose} {...rest} />
    </Modal>
  );
}

/** Mounted fresh for each vendor, so the fields start from their current plan. */
function ChangePlanForm({
  vendor,
  plans,
  onClose,
  onSave,
  onMoveToFree,
}: ChangePlanDialogProps & { vendor: VendorPlan }) {
  // A Free vendor has nothing to move to Free from.
  const options = plans.filter((p) => p.id !== "FREE" || vendor.planId !== "FREE");
  const priceOf = (id: PlanId) => String(plans.find((p) => p.id === id)?.price ?? "");
  const firstPlan: PlanId = vendor.planId === "FREE" ? "SILVER" : vendor.planId;
  const [planId, setPlanId] = useState<PlanId>(firstPlan);
  const [amount, setAmount] = useState(() => priceOf(firstPlan));
  const [method, setMethod] = useState<PaymentMethod>("BANK_TRANSFER");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(todayIso());
  const [errors, setErrors] = useState<{ amount?: string; paidOn?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const choosePlan = (id: PlanId) => {
    setPlanId(id);
    setAmount(priceOf(id));
    setErrors({});
  };

  const period = nextPeriod(vendor, planId);
  const plan = plans.find((p) => p.id === planId);
  const currentPlan = plans.find((p) => p.id === vendor.planId);
  const left = vendor.periodEnd ? daysLeft(vendor.periodEnd) : -1;
  const switching = left >= 0 && vendor.planId !== planId;
  const parsed = parseAmount(amount);
  const toFree = planId === "FREE";

  const run = async (save: () => Promise<string | null>) => {
    setSaving(true);
    setSaveError(await save());
    setSaving(false);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (toFree) {
      run(onMoveToFree);
      return;
    }
    const next: typeof errors = {};
    if (parsed === null) next.amount = "Enter a whole amount above 0";
    if (!paidOn) next.paidOn = "Choose the payment date";
    else if (paidOn > todayIso()) next.paidOn = "The date can't be in the future";
    setErrors(next);
    if (parsed === null || next.paidOn) return;
    run(() => onSave({ planId, amount: parsed, method, reference: reference.trim() || undefined, paidOn }));
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex max-h-[78vh] flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-lg"
    >
      <div>
        <h2 className="text-lg font-semibold">{vendor.vendorName}</h2>
        <p className="text-sm text-muted-foreground">
          {vendor.planId === "FREE" ? "On Free now" : `On ${currentPlan?.name} until ${formatDay(vendor.periodEnd)}`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FilterSelect
          label="Plan"
          value={planId}
          className="sm:col-span-2"
          options={options.map((p) => ({ value: p.id, label: `${p.name} (${formatPkr(p.price)})` }))}
          onChange={(v) => choosePlan(v as PlanId)}
        />
        {!toFree && (
          <>
            <div>
              <Label htmlFor="pay-amount" className={labelClass}>Amount received (Rs)</Label>
              <Input
                id="pay-amount"
                inputMode="numeric"
                className={inputClass}
                value={amount}
                aria-invalid={!!errors.amount}
                onChange={(e) => setAmount(e.target.value)}
              />
              {errors.amount ? (
                <p className="mt-1 text-xs text-destructive">{errors.amount}</p>
              ) : (
                plan &&
                parsed !== null &&
                parsed !== plan.price && (
                  <p className="mt-1 text-xs text-[#8A5A00]">Plan price is {formatPkr(plan.price)}</p>
                )
              )}
            </div>
            <FilterSelect
              label="Paid by"
              value={method}
              options={(Object.keys(paymentMethodLabelMap) as PaymentMethod[]).map((m) => ({
                value: m,
                label: paymentMethodLabelMap[m],
              }))}
              onChange={(v) => setMethod(v as PaymentMethod)}
            />
            <div>
              <Label htmlFor="pay-date" className={labelClass}>Paid on</Label>
              <Input
                id="pay-date"
                type="date"
                max={todayIso()}
                className={inputClass}
                value={paidOn}
                aria-invalid={!!errors.paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
              {errors.paidOn && <p className="mt-1 text-xs text-destructive">{errors.paidOn}</p>}
            </div>
            <div>
              <Label htmlFor="pay-ref" className={labelClass}>Reference (optional)</Label>
              <Input
                id="pay-ref"
                className={inputClass}
                maxLength={60}
                placeholder="Transaction or receipt number"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
              />
            </div>
          </>
        )}
      </div>

      <div className="rounded-[10px] bg-accent px-4 py-3 text-sm" aria-live="polite">
        {toFree ? (
          <p>No payment needed. The vendor gets Free access today.</p>
        ) : (
          <p>
            {plan?.name} covers{" "}
            <span className="font-semibold">
              {formatDay(period.start)} to {formatDay(period.end)}
            </span>
          </p>
        )}
        {switching && (
          <p className="mt-1 text-[13px] text-[#8A5A00]">
            {currentPlan?.name} ends today. Its {left} remaining {left === 1 ? "day is" : "days are"} not carried over.
          </p>
        )}
      </div>

      {saveError && (
        <p role="alert" className="rounded-[10px] bg-[#FDE5E5] px-3 py-2 text-[13px] text-[#A12A2A]">{saveError}</p>
      )}

      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <Button type="button" variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-[10px]">
          {saving ? "Saving…" : toFree ? "Move to Free" : "Record payment"}
        </Button>
      </div>
    </form>
  );
}
