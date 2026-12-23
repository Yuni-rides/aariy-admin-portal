"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { toast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import { Plan } from "../plans.types";
import { currentPlanId, formatPkr, PORTAL_MODULES, vendorsText } from "../plans.helpers";
import { usePlansStore } from "../plans.store";
import { PlanFormDialog } from "./PlanFormDialog";

/** The four plans side by side: price, portal access and what Aariy does. */
export function PlansTab({ canManage }: { canManage: boolean }) {
  const { plans, vendorPlans, updatePlan } = usePlansStore();
  const [editing, setEditing] = useState<Plan | null>(null);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <Card key={p.id} className="flex flex-col gap-5 rounded-2xl p-5 shadow-none">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="text-lg font-semibold">{p.name}</h2>
                <span className="text-[13px] text-muted-foreground">
                  {vendorsText(vendorPlans.filter((v) => v.planId === p.id).length)}
                </span>
              </div>
              <p className="mt-2">
                <span className="text-2xl font-semibold tabular-nums">{formatPkr(p.price)}</span>
                {p.price > 0 && <span className="text-[13px] text-muted-foreground"> / month</span>}
              </p>
              <p className="mt-1 text-[13px] text-muted-foreground">{p.description}</p>
            </div>

            <section>
              <h3 className="mb-2 text-[13px] font-medium text-muted-foreground">Vendor can open</h3>
              <ul className="flex flex-col gap-2 text-sm">
                {PORTAL_MODULES.map((m) => {
                  const on = p.access.includes(m.key);
                  return (
                    <li key={m.key} className={cn("flex items-center gap-2", !on && "text-muted-foreground")}>
                      {on ? (
                        <Check className="h-4 w-4 shrink-0 text-[#1D6B3A]" aria-hidden />
                      ) : (
                        <X className="h-4 w-4 shrink-0 text-[#A12A2A]" aria-hidden />
                      )}
                      {m.name}
                      {!on && <span className="ml-auto text-xs">No access</span>}
                    </li>
                  );
                })}
              </ul>
            </section>

            <section className="border-t pt-4">
              <h3 className="mb-2 text-[13px] font-medium text-muted-foreground">Aariy team does</h3>
              {p.services.length ? (
                <ul className="flex flex-col gap-1.5 text-sm">
                  {p.services.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Nothing on this plan</p>
              )}
            </section>

            {canManage && (
              <Button
                variant="secondary"
                className="mt-auto min-h-11 cursor-pointer rounded-[10px]"
                aria-label={`Edit ${p.name} plan`}
                onClick={() => setEditing(p)}
              >
                <Pencil /> Edit plan
              </Button>
            )}
          </Card>
        ))}
      </div>

      <PlanFormDialog
        plan={editing}
        vendorCount={editing ? vendorPlans.filter((v) => currentPlanId(v) === editing.id).length : 0}
        onClose={() => setEditing(null)}
        onSave={(dto) => {
          if (!editing) return;
          updatePlan(editing.id, dto);
          toast({ title: `${editing.name} plan saved` });
          setEditing(null);
        }}
      />
    </>
  );
}
