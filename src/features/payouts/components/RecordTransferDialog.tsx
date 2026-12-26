"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Modal } from "@/components/ui/Modal";
import { toast } from "@/hooks/useToast";
import { formatMoney } from "../payouts.helpers";
import { usePayoutsStore } from "../payouts.store";
import type { VendorPayout } from "../payouts.types";

type RecordTransferDialogProps = {
  /** null = closed. */
  vendor: VendorPayout | null;
  onClose: () => void;
  onRecorded: () => void;
};

const today = () => new Date().toLocaleDateString("en-CA");
const labelClass = "mb-1.5 block text-[13px] font-normal text-muted-foreground";
const inputClass = "h-11 rounded-[10px] bg-white";

/** Records a bank transfer Finance has already sent, so the vendor's balance goes down. */
export function RecordTransferDialog({ vendor, onClose, onRecorded }: RecordTransferDialogProps) {
  const { saving, recordTransfer } = usePayoutsStore();
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [paidOn, setPaidOn] = useState(today());
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!vendor) return;
    setAmount(String(Math.max(0, vendor.balance)));
    setReference("");
    setPaidOn(today());
    setNote("");
    setError("");
  }, [vendor]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor) return;
    const value = Number(amount);
    if (!(value > 0)) return setError("Enter an amount above 0");
    if (value > vendor.balance) return setError(`The most you can record is ${formatMoney(vendor.balance)}`);
    if (!reference.trim()) return setError("Add the bank transaction reference");
    if (!paidOn) return setError("Choose the date the transfer was made");
    const failed = await recordTransfer(vendor.sellerId, { amount: value, reference, paidOn, note });
    if (failed) return setError(failed);
    toast({ title: "Transfer recorded", description: `${formatMoney(value)} to ${vendor.sellerName}` });
    onRecorded();
    onClose();
  };

  return (
    <Modal open={!!vendor} onClose={onClose} className="h-auto max-w-md">
      {vendor && (
        <form onSubmit={submit} noValidate className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-lg">
          <div>
            <h2 className="text-lg font-semibold">Record transfer to {vendor.sellerName}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Make the transfer in the bank first, then record it here. Owed now: <b>{formatMoney(vendor.balance)}</b>
            </p>
          </div>

          {vendor.bank && (
            <div className="rounded-xl border bg-muted/50 p-3 text-[13px]">
              <p className="text-muted-foreground">Send to</p>
              <p className="font-medium">{vendor.bank.accountTitle}</p>
              <p>
                {vendor.bank.bankName} · <span className="tabular-nums">•••• {vendor.bank.last4}</span>
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="tr-amount" className={labelClass}>Amount (PKR)</Label>
              <Input
                id="tr-amount"
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
              />
            </div>
            <div>
              <Label htmlFor="tr-date" className={labelClass}>Transfer date</Label>
              <Input
                id="tr-date"
                type="date"
                max={today()}
                className={inputClass}
                value={paidOn}
                onChange={(e) => setPaidOn(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="tr-ref" className={labelClass}>Bank reference (IBFT / transaction ID)</Label>
            <Input
              id="tr-ref"
              maxLength={60}
              className={inputClass}
              placeholder="e.g. IBFT-20261130-0201"
              value={reference}
              onChange={(e) => {
                setReference(e.target.value);
                setError("");
              }}
            />
          </div>
          <div>
            <Label htmlFor="tr-note" className={labelClass}>Note (optional)</Label>
            <Input
              id="tr-note"
              maxLength={240}
              className={inputClass}
              placeholder="e.g. November payout"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Button type="button" variant="secondary" className="min-h-11 cursor-pointer rounded-[10px]" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving} className="min-h-11 cursor-pointer rounded-[10px]">
              {saving ? "Saving..." : "Record transfer"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
