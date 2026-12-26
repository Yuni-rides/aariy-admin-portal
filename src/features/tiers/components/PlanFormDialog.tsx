"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/TextArea";
import { cn } from "@/lib/utils";
import { Plan, SavePlanDto } from "../plans.types";
import { ALWAYS_ON, parseAmount, PORTAL_MODULES, toggleAccess, vendorsText } from "../plans.helpers";

const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";
const inputClass = "h-11 rounded-[10px] bg-white";

type PlanFormDialogProps = {
  /** Null = closed. */
  plan: Plan | null;
  /** Vendors whose access changes on save. */
  vendorCount: number;
  onClose: () => void;
  /** Returns an error to show in the form, or null when saved. */
  onSave: (dto: SavePlanDto) => Promise<string | null>;
};

/** Everything about one plan in one place: price, portal access, services. */
export function PlanFormDialog({ plan, onClose, ...rest }: PlanFormDialogProps) {
  if (!plan) return null;
  return (
    <Modal open onClose={onClose} className="h-auto max-w-lg">
      <PlanForm key={plan.id} plan={plan} onClose={onClose} {...rest} />
    </Modal>
  );
}

function PlanForm({ plan, vendorCount, onClose, onSave }: PlanFormDialogProps & { plan: Plan }) {
  const isFree = plan.id === "FREE";
  const [price, setPrice] = useState(String(plan.price));
  const [description, setDescription] = useState(plan.description);
  const [access, setAccess] = useState(plan.access);
  const [services, setServices] = useState(plan.services.join("\n"));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const accessChanged = access.join() !== plan.access.join();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const amount = isFree ? 0 : parseAmount(price);
    if (amount === null) {
      setError("Enter a whole amount above 0");
      document.getElementById("plan-price")?.focus();
      return;
    }
    const lines = services.split("\n").map((s) => s.trim()).filter(Boolean);
    setSaving(true);
    setSaveError(
      await onSave({ price: amount, description: description.trim(), access, services: Array.from(new Set(lines)) }),
    );
    setSaving(false);
  };

  return (
    <form onSubmit={submit} noValidate className="flex max-h-[78vh] flex-col rounded-2xl bg-white shadow-lg">
      <h2 className="px-6 pb-4 pt-6 text-lg font-semibold">Edit {plan.name} plan</h2>

      <div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-6 pb-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {!isFree && (
            <div>
              <Label htmlFor="plan-price" className={labelClass}>Price per month (Rs)</Label>
              <Input
                id="plan-price"
                inputMode="numeric"
                className={inputClass}
                value={price}
                aria-invalid={!!error}
                onChange={(e) => {
                  setPrice(e.target.value);
                  setError("");
                }}
              />
              {error ? (
                <p className="mt-1 text-xs text-destructive">{error}</p>
              ) : (
                <p className="mt-1 text-xs text-muted-foreground">Applies from the next payment</p>
              )}
            </div>
          )}
          <div className={cn(isFree && "sm:col-span-2")}>
            <Label htmlFor="plan-description" className={labelClass}>Short description</Label>
            <Input
              id="plan-description"
              className={inputClass}
              maxLength={60}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <section>
          <h3 className="text-[15px] font-semibold">Vendor can open</h3>
          <p className="mb-1 text-[13px] text-muted-foreground">
            Turned off screens don&apos;t show in the vendor&apos;s portal.
          </p>
          <div>
            {PORTAL_MODULES.map((m) => {
              const locked = m.key === ALWAYS_ON;
              return (
                <label
                  key={m.key}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-3 border-b text-sm last:border-0",
                    !locked && "cursor-pointer",
                  )}
                >
                  <span>
                    {m.name}
                    {locked && <span className="text-muted-foreground"> (always on)</span>}
                  </span>
                  <Switch
                    checked={access.includes(m.key)}
                    disabled={locked}
                    onCheckedChange={() => setAccess((a) => toggleAccess(a, m.key))}
                    aria-label={m.name}
                  />
                </label>
              );
            })}
          </div>
        </section>

        <div>
          <Label htmlFor="plan-services" className="mb-0.5 block text-[15px] font-semibold">Aariy team does</Label>
          <p className="mb-2 text-[13px] text-muted-foreground">
            One per line. The team arranges this by hand, so it doesn&apos;t change any access.
          </p>
          <Textarea
            id="plan-services"
            rows={4}
            className="rounded-[10px] bg-white"
            placeholder={"Product shoot\nOrder management"}
            value={services}
            onChange={(e) => setServices(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t px-6 py-4">
        {saveError && (
          <p role="alert" className="w-full rounded-[10px] bg-[#FDE5E5] px-3 py-2 text-[13px] text-[#A12A2A]">{saveError}</p>
        )}
        {accessChanged && vendorCount > 0 && (
          <p className="mr-auto text-[13px] text-[#8A5A00]" role="status">
            Access changes now for {vendorsText(vendorCount)}
          </p>
        )}
        <Button type="button" variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-[10px]">
          {saving ? "Saving…" : "Save plan"}
        </Button>
      </div>
    </form>
  );
}
