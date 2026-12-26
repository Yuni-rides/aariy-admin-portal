"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FilterSelect } from "@/components/ui/FilterSelect";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { CommissionTarget, Dated, RateDto } from "../tiers.types";
import { formatDay, formatRate, parseRate, todayIso } from "../tiers.helpers";

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";

type Option = { value: string; label: string };

/** What the dialog is editing. `pick` asks which vendor or category the rate is for. */
export type RateDialogState = {
  key: string;
  title: string;
  hint?: string;
  current?: Dated | null;
  planned?: Dated | null;
  pick?: { sellers: Option[]; categories?: Option[] };
  /** The tax for every vendor is switched off elsewhere, so 0% isn't a rate for it. */
  aboveZero?: boolean;
  /** Returns an error to show in the form, or null when saved. */
  onSave: (dto: RateDto, target: CommissionTarget | null) => Promise<string | null>;
};

/** One small form for every rate: how much, and from which day. */
export function RateDialog({ state, onClose }: { state: RateDialogState | null; onClose: () => void }) {
  if (!state) return null;
  return (
    <Modal open onClose={onClose} className="h-auto max-w-md">
      <RateForm key={state.key} state={state} onClose={onClose} />
    </Modal>
  );
}

function RateForm({ state, onClose }: { state: RateDialogState; onClose: () => void }) {
  const { title, hint, current, planned, pick, aboveZero, onSave } = state;
  const [scope, setScope] = useState<"SELLER" | "CATEGORY">("SELLER");
  const [targetId, setTargetId] = useState("");
  const [rate, setRate] = useState(current ? String(current.rateBps / 100) : "");
  const [from, setFrom] = useState(todayIso());
  const [errors, setErrors] = useState<{ target?: string; rate?: string; from?: string }>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const options = pick ? (scope === "SELLER" ? pick.sellers : pick.categories ?? []) : [];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const rateBps = parseRate(rate);
    const next: typeof errors = {};
    if (pick && !targetId) next.target = scope === "SELLER" ? "Choose a vendor" : "Choose a category";
    if (rateBps === null) next.rate = "Enter a rate from 0 to 100";
    else if (aboveZero && rateBps === 0) next.rate = "Enter a rate above 0";
    if (!from) next.from = "Choose a date";
    else if (from < todayIso()) next.from = "Old orders keep their rate, so this can't be in the past";
    setErrors(next);
    if (rateBps === null || Object.keys(next).length) return;

    const picked = options.find((o) => o.value === targetId);
    setSaving(true);
    setSaveError(
      await onSave(
        { rateBps, effectiveFrom: from },
        picked ? { scope, subject: { id: picked.value, name: picked.label } } : null,
      ),
    );
    setSaving(false);
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex max-h-[78vh] flex-col gap-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-lg"
    >
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>

      {pick && (
        <>
          {pick.categories && <div>
            <span className={labelClass}>This rate is for</span>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="This rate is for">
              {(["SELLER", "CATEGORY"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={scope === s}
                  onClick={() => {
                    setScope(s);
                    setTargetId("");
                    setErrors({});
                  }}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-[10px] border px-3.5 text-sm font-medium",
                    scope === s ? "border-foreground bg-foreground text-white" : "border-input bg-white hover:bg-muted",
                  )}
                >
                  {s === "SELLER" ? "One vendor" : "One category"}
                </button>
              ))}
            </div>
          </div>}
          <div>
            <FilterSelect
              key={scope}
              label={scope === "SELLER" ? "Vendor" : "Category"}
              value={targetId}
              options={options}
              placeholder={options.length ? "Choose" : "Nothing left to add"}
              disabled={!options.length}
              onChange={setTargetId}
            />
            {errors.target && <p className="mt-1 text-xs text-destructive">{errors.target}</p>}
          </div>
        </>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="rate-value" className={labelClass}>Rate</Label>
          <div className="relative">
            <Input
              id="rate-value"
              inputMode="decimal"
              className="h-11 rounded-[10px] bg-white pr-8"
              value={rate}
              aria-invalid={!!errors.rate}
              onChange={(e) => setRate(e.target.value)}
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              %
            </span>
          </div>
          {errors.rate && <p className="mt-1 text-xs text-destructive">{errors.rate}</p>}
        </div>
        <div>
          <Label htmlFor="rate-from" className={labelClass}>Starts on</Label>
          <Input
            id="rate-from"
            type="date"
            min={todayIso()}
            className="h-11 rounded-[10px] bg-white"
            value={from}
            aria-invalid={!!errors.from}
            onChange={(e) => setFrom(e.target.value)}
          />
          {errors.from && <p className="mt-1 text-xs text-destructive">{errors.from}</p>}
        </div>
      </div>

      <p className="text-[13px] text-muted-foreground">
        A second person approves it first. Then orders placed from this day use the new rate.
      </p>
      {saveError && (
        <p role="alert" className="rounded-[10px] bg-[#FDE5E5] px-3 py-2 text-[13px] text-[#A12A2A]">{saveError}</p>
      )}
      {planned && (
        <p className="rounded-[10px] bg-[#FFF1D6] px-3 py-2 text-[13px] text-[#8A5A00]">
          {from && from > planned.effectiveFrom
            ? `${formatRate(planned.rateBps)} still starts on ${formatDay(planned.effectiveFrom)}, until this one takes over.`
            : `This replaces the ${formatRate(planned.rateBps)} planned for ${formatDay(planned.effectiveFrom)}.`}
        </p>
      )}

      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <Button type="button" variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-[10px]">
          {saving ? "Saving…" : "Save rate"}
        </Button>
      </div>
    </form>
  );
}
