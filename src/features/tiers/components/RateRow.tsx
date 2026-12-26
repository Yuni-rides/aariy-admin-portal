"use client";

import { Button } from "@/components/ui/Button";
import { Dated } from "../tiers.types";
import { formatDay, formatRate } from "../tiers.helpers";

/** "12% from 1 Jan 2027 · Cancel change" under a rate that is about to change. */
export function Planned({ rate, onCancel }: { rate: Dated | null; onCancel?: () => void }) {
  if (!rate) return null;
  return (
    <p className="text-[13px] text-[#8A5A00]">
      {rate.rateBps ? formatRate(rate.rateBps) : "Off"} from {formatDay(rate.effectiveFrom)}
      {onCancel && (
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

type RateRowProps = {
  name: string;
  hint: string;
  current: Dated | null;
  planned: Dated | null;
  /** Shown when the running rate is 0, e.g. "No tax". */
  zeroLabel?: string;
  /** Left out for people who can only look. */
  actions?: { onChange: () => void; onRemove: () => void; onCancelPlanned: () => void };
};

/** One vendor, brand or category with its own rate. */
export function RateRow({ name, hint, current, planned, zeroLabel, actions }: RateRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t py-3 first:border-0">
      <div className="min-w-[140px] flex-1">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-[13px] text-muted-foreground">
          {hint}
          {current && `, since ${formatDay(current.effectiveFrom)}`}
        </p>
        <Planned rate={planned} onCancel={actions?.onCancelPlanned} />
      </div>
      <span className="text-lg font-semibold tabular-nums">
        {!current ? (
          <span className="text-sm font-normal text-muted-foreground">Not started</span>
        ) : current.rateBps === 0 && zeroLabel ? (
          zeroLabel
        ) : (
          formatRate(current.rateBps)
        )}
      </span>
      {actions && (
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="min-h-10 cursor-pointer rounded-[10px]"
            aria-label={`Change rate for ${name}`}
            onClick={actions.onChange}
          >
            Change
          </Button>
          {current && (
            <Button
              size="sm"
              variant="ghost"
              className="min-h-10 cursor-pointer rounded-[10px] text-destructive"
              aria-label={`Remove rate for ${name}`}
              onClick={actions.onRemove}
            >
              Remove
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
