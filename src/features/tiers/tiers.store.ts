import { create } from "zustand";
import { categoryApi } from "@/features/categories/categories.api";
import { Category } from "@/features/categories/categories.types";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { TiersApi } from "./tiers.api";
import { ruleText, toCommissionRule, toRateChange, toTaxRate } from "./tiers.helpers";
import {
  ApiRule,
  CommissionRule,
  CommissionTarget,
  PendingChange,
  RateChange,
  RateDto,
  Ref,
  Result,
  RuleKind,
  TaxBase,
  TaxRate,
} from "./tiers.types";

/** These screens show rupees, so they only cover Pakistan's rates. */
const MARKET = "PK";

type TiersStore = {
  /** Approved rates only: running, planned and ended. */
  commissionRules: CommissionRule[];
  taxes: TaxRate[];
  /** Waiting for a second person, oldest first. */
  pending: PendingChange[];
  /** Newest first. */
  changes: RateChange[];
  vendors: Ref[];
  categories: Category[];
  loaded: boolean;
  loading: boolean;
  saving: boolean;
  error: string | null;

  fetchTiers: () => Promise<void>;
  /** Vendor and category lists for the forms. */
  fetchOptions: () => Promise<void>;
  saveCommission: (target: CommissionTarget, dto: RateDto) => Promise<Result>;
  /** Rate 0 = no tax. `vendorId` null = every vendor. */
  saveTax: (base: TaxBase, vendorId: string | null, dto: RateDto) => Promise<Result>;
  removeRule: (kind: RuleKind, id: string) => Promise<Result>;
  decide: (approvalId: string, decision: "APPROVE" | "REJECT") => Promise<Result>;
};

const pendingOf = (kind: RuleKind, rules: ApiRule[]): PendingChange[] =>
  rules.flatMap((r) =>
    r.pendingApproval
      ? [
          {
            approvalId: r.pendingApproval.id,
            kind,
            ruleId: r.id,
            action: r.pendingApproval.action,
            text: r.pendingApproval.action === "END" ? `Remove ${ruleText(r)}` : toRateChange(r).text,
            by: r.pendingApproval.requestedBy,
            at: r.pendingApproval.requestedAt,
          },
        ]
      : [],
  );

const approved = (rules: ApiRule[]) => rules.filter((r) => r.status === "APPROVED");

export const useTiersStore = create<TiersStore>((set, get) => {
  /** Runs one change, then loads everything again so the screen shows what the server has. */
  const save = async (run: () => Promise<string>): Promise<Result> => {
    set({ saving: true });
    try {
      const message = await run();
      await get().fetchTiers();
      return { success: true, message };
    } catch (err) {
      return { success: false, message: apiErrorMessage(err, "Could not save this change") };
    } finally {
      set({ saving: false });
    }
  };

  return {
    commissionRules: [],
    taxes: [],
    pending: [],
    changes: [],
    vendors: [],
    categories: [],
    loaded: false,
    loading: false,
    saving: false,
    error: null,

    fetchTiers: async () => {
      set({ loading: true, error: null });
      try {
        const [allCommission, allTax] = await Promise.all([
          TiersApi.getRules("commission"),
          TiersApi.getRules("tax"),
        ]);
        const commission = allCommission.filter((r) => r.market === MARKET);
        const tax = allTax.filter((r) => r.market === MARKET);
        set({
          commissionRules: approved(commission).map(toCommissionRule),
          taxes: approved(tax).map(toTaxRate),
          pending: [...pendingOf("commission", commission), ...pendingOf("tax", tax)].sort((a, b) =>
            a.at.localeCompare(b.at),
          ),
          changes: [...commission, ...tax].map(toRateChange).sort((a, b) => b.at.localeCompare(a.at)),
          loaded: true,
        });
      } catch (err) {
        set({ error: apiErrorMessage(err, "Could not load the rates") });
      } finally {
        set({ loading: false });
      }
    },

    fetchOptions: async () => {
      try {
        const [vendors, categories] = await Promise.all([TiersApi.getVendors(), categoryApi.getStoreTree()]);
        set({ vendors, categories });
      } catch (err) {
        set({ error: apiErrorMessage(err, "Could not load vendors and categories") });
      }
    },

    saveCommission: (target, dto) => save(() => TiersApi.createCommission(target, dto)),
    saveTax: (base, vendorId, dto) => save(() => TiersApi.createTax(base, vendorId, dto)),
    removeRule: (kind, id) => save(() => TiersApi.removeRule(kind, id)),
    decide: (approvalId, decision) => save(() => TiersApi.decide(approvalId, decision)),
  };
});
