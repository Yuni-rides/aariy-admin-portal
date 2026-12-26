"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { toast } from "@/hooks/useToast";
import { useAuthStore } from "@/features/auth/auth.store";
import { useTiersStore } from "../tiers.store";
import { PendingChange, Result } from "../tiers.types";

type Step = { change: PendingChange; decision: "APPROVE" | "REJECT" };

const btnClass = "min-h-10 cursor-pointer rounded-[10px]";

/** Rates a second person still has to approve. Nobody can approve their own. */
export function PendingChanges({ canManage, canApprove }: { canManage: boolean; canApprove: boolean }) {
  const { pending, saving, decide, removeRule } = useTiersStore();
  const userId = useAuthStore((s) => s.user?.id);
  const [step, setStep] = useState<Step | null>(null);

  if (pending.length === 0) return null;

  const finish = (res: Result) => {
    toast({ title: res.message, ...(res.success ? {} : { variant: "destructive" as const }) });
    setStep(null);
  };

  return (
    <Card className="rounded-2xl border-[#F1D9A8] bg-[#FFFBF2] p-5 shadow-none">
      <h2 className="text-[15px] font-semibold">Waiting for approval</h2>
      <p className="mb-2 text-[13px] text-muted-foreground">
        A rate changes only after a second person approves it.
      </p>
      <ul>
        {pending.map((p) => {
          const mine = p.by.id === userId;
          return (
            <li key={p.approvalId} className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-0">
              <div className="min-w-[200px] flex-1">
                <p className="text-sm font-medium">{p.text}</p>
                <p className="text-[13px] text-muted-foreground">
                  {mine ? "Asked by you. Someone else has to approve it." : `Asked by ${p.by.name}`}
                </p>
              </div>
              <div className="flex gap-2">
                {canManage && p.action === "START" && (mine || !canApprove) && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className={btnClass}
                    disabled={saving}
                    aria-label={`Cancel ${p.text}`}
                    onClick={async () => finish(await removeRule(p.kind, p.ruleId))}
                  >
                    Cancel change
                  </Button>
                )}
                {canApprove && !mine && (
                  <>
                    <Button
                      size="sm"
                      className={btnClass}
                      disabled={saving}
                      aria-label={`Approve ${p.text}`}
                      onClick={() => setStep({ change: p, decision: "APPROVE" })}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className={btnClass}
                      disabled={saving}
                      aria-label={`Reject ${p.text}`}
                      onClick={() => setStep({ change: p, decision: "REJECT" })}
                    >
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <ConfirmDialog
        open={step !== null}
        title={step?.decision === "REJECT" ? "Reject this change?" : "Approve this change?"}
        description={step?.change.text}
        confirmLabel={step?.decision === "REJECT" ? "Reject" : "Approve"}
        destructive={step?.decision === "REJECT"}
        loading={saving}
        onClose={() => setStep(null)}
        onConfirm={async () => step && finish(await decide(step.change.approvalId, step.decision))}
      />
    </Card>
  );
}
