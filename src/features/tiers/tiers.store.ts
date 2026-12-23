import { create } from "zustand";
import { useAuthStore } from "@/features/auth/auth.store";
import { CommissionRule, CommissionTarget, RateChange, RateDto, TaxBase, TaxRate } from "./tiers.types";
import { COMMISSION_RULES_MOCK, RATE_CHANGES_MOCK } from "./tiers.mock";
import {
  cancelPlanned,
  dayBefore,
  formatDay,
  formatRate,
  startRate,
  targetKey,
  targetName,
  taxBaseMap,
  todayIso,
} from "./tiers.helpers";

type TiersStore = {
  commissionRules: CommissionRule[];
  taxes: TaxRate[];
  /** Newest first. */
  changes: RateChange[];

  fetchTiers: () => Promise<void>;
  saveCommission: (target: CommissionTarget, dto: RateDto) => void;
  /** Back to the category or default rate from today. */
  removeCommission: (target: CommissionTarget) => void;
  cancelCommissionChange: (planned: CommissionRule) => void;
  /** Rate 0 turns the tax off. */
  saveTax: (base: TaxBase, dto: RateDto) => void;
  cancelTaxChange: (planned: TaxRate) => void;
};

const adminName = () => {
  const user = useAuthStore.getState().user;
  return [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Super admin";
};

let nextId = 0;
const newId = (prefix: string) => `${prefix}-${Date.now()}-${nextId++}`;

/** UI only for now: everything stays in memory and resets on reload. */
export const useTiersStore = create<TiersStore>((set) => {
  const logged = (changes: RateChange[], text: string): RateChange[] => [
    { id: newId("ch"), at: new Date().toISOString(), by: adminName(), text },
    ...changes,
  ];
  const sameTarget = (t: CommissionTarget) => (r: CommissionRule) => targetKey(r) === targetKey(t);

  return {
    commissionRules: COMMISSION_RULES_MOCK,
    taxes: [],
    changes: RATE_CHANGES_MOCK,

    // TODO(api): load rates, taxes and the change history.
    fetchTiers: async () => {},

    // TODO(api): the backend must store the rate on each order when it is placed,
    // so later changes never touch old orders.
    saveCommission: (target, dto) =>
      set((s) => ({
        commissionRules: startRate(s.commissionRules, sameTarget(target), { ...target, ...dto, id: newId("cr") }),
        changes: logged(
          s.changes,
          `${targetName(target)}: ${formatRate(dto.rateBps)} from ${formatDay(dto.effectiveFrom)}`,
        ),
      })),

    // TODO(api): end this rate.
    removeCommission: (target) =>
      set((s) => {
        const today = todayIso();
        const same = sameTarget(target);
        return {
          commissionRules: s.commissionRules
            .filter((r) => !same(r) || r.effectiveFrom < today)
            .map((r) => (same(r) && (!r.effectiveTo || r.effectiveTo >= today) ? { ...r, effectiveTo: dayBefore(today) } : r)),
          changes: logged(s.changes, `${targetName(target)}: own rate removed`),
        };
      }),

    // TODO(api): cancel the planned rate.
    cancelCommissionChange: (planned) =>
      set((s) => ({
        commissionRules: cancelPlanned(s.commissionRules, planned, sameTarget(planned)),
        changes: logged(s.changes, `${targetName(planned)}: change to ${formatRate(planned.rateBps)} cancelled`),
      })),

    // TODO(api): save the tax rate.
    saveTax: (base, dto) =>
      set((s) => ({
        taxes: startRate(s.taxes, (r) => r.base === base, { ...dto, base, id: newId("tax") }),
        changes: logged(
          s.changes,
          dto.rateBps
            ? `${taxBaseMap[base].name}: ${formatRate(dto.rateBps)} from ${formatDay(dto.effectiveFrom)}`
            : `${taxBaseMap[base].name}: turned off`,
        ),
      })),

    // TODO(api): cancel the planned tax.
    cancelTaxChange: (planned) =>
      set((s) => ({
        taxes: cancelPlanned(s.taxes, planned, (r) => r.base === planned.base),
        changes: logged(s.changes, `${taxBaseMap[planned.base].name}: change to ${formatRate(planned.rateBps)} cancelled`),
      })),
  };
});
