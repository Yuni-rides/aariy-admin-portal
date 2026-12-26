import { create } from "zustand";
import { apiErrorMessage } from "@/shared/helpers/apiError";
import { PayoutsApi } from "./payouts.api";
import {
  RecordTransferDto,
  StatementMonth,
  VendorPayout,
  VendorPayoutQuery,
  VendorStatement,
} from "./payouts.types";

export const PAYOUTS_PER_PAGE = 20;
/** Most rows the API gives at once. */
const MAX_LIMIT = 100;

type PayoutsStore = {
  vendors: VendorPayout[];
  total: number;
  /** Every vendor Aariy owes, whatever the filters. */
  owedCount: number;
  vendorsLoading: boolean;
  vendorsError: string | null;
  /** The one open on the seller page. */
  vendor: VendorPayout | null;
  vendorError: string | null;
  saving: boolean;

  statements: VendorStatement[];
  statementsTotal: number;
  statementsLoading: boolean;
  statementsError: string | null;

  /** Without a query: the last one again. */
  fetchVendors: (query?: VendorPayoutQuery) => Promise<void>;
  fetchVendor: (sellerId: string) => Promise<void>;
  /** These return an error to show, or null when saved. */
  recordTransfer: (sellerId: string, dto: RecordTransferDto) => Promise<string | null>;
  fetchStatements: (month: StatementMonth, page: number) => Promise<void>;
  prepareStatements: (month: StatementMonth) => Promise<{ error: string | null; drafted: number }>;
  issueStatement: (id: string) => Promise<string | null>;
  /** Issues every draft of the month, one after the other; stops at the first error. */
  issueAll: (month: StatementMonth) => Promise<{ error: string | null; issued: number }>;
};

let lastQuery: VendorPayoutQuery = { page: 1, limit: PAYOUTS_PER_PAGE };
let lastVendors = 0;
let lastVendor = 0;
let lastStatements = 0;

export const usePayoutsStore = create<PayoutsStore>((set) => ({
  vendors: [],
  total: 0,
  owedCount: 0,
  vendorsLoading: false,
  vendorsError: null,
  vendor: null,
  vendorError: null,
  saving: false,
  statements: [],
  statementsTotal: 0,
  statementsLoading: false,
  statementsError: null,

  // A slower answer to an older request must not replace the newest one.
  fetchVendors: async (query = lastQuery) => {
    lastQuery = query;
    const request = ++lastVendors;
    set({ vendorsLoading: true, vendorsError: null });
    try {
      const page = await PayoutsApi.getVendors(query);
      if (request === lastVendors) set({ ...page, vendorsLoading: false });
    } catch (err) {
      if (request === lastVendors)
        set({ vendorsError: apiErrorMessage(err, "Could not load the payouts"), vendorsLoading: false });
    }
  },

  fetchVendor: async (sellerId) => {
    const request = ++lastVendor;
    set((s) => ({ vendor: s.vendor?.sellerId === sellerId ? s.vendor : null, vendorError: null }));
    try {
      const vendor = await PayoutsApi.getVendor(sellerId);
      if (request === lastVendor) set({ vendor });
    } catch (err) {
      if (request === lastVendor) set({ vendorError: apiErrorMessage(err, "Could not load the payouts") });
    }
  },

  recordTransfer: async (sellerId, dto) => {
    set({ saving: true });
    try {
      await PayoutsApi.recordTransfer(sellerId, dto);
      return null;
    } catch (err) {
      return apiErrorMessage(err, "Could not record the transfer");
    } finally {
      set({ saving: false });
    }
  },

  fetchStatements: async (month, page) => {
    const request = ++lastStatements;
    set({ statementsLoading: true, statementsError: null });
    try {
      const { statements, total } = await PayoutsApi.getStatements(month, page, PAYOUTS_PER_PAGE);
      if (request === lastStatements) set({ statements, statementsTotal: total, statementsLoading: false });
    } catch (err) {
      if (request === lastStatements)
        set({
          statements: [],
          statementsTotal: 0,
          statementsError: apiErrorMessage(err, "Could not load the statements"),
          statementsLoading: false,
        });
    }
  },

  prepareStatements: async (month) => {
    set({ saving: true });
    try {
      const { drafted } = await PayoutsApi.prepareStatements(month);
      return { error: null, drafted };
    } catch (err) {
      return { error: apiErrorMessage(err, "Could not prepare the statements"), drafted: 0 };
    } finally {
      set({ saving: false });
    }
  },

  issueStatement: async (id) => {
    set({ saving: true });
    try {
      await PayoutsApi.issueStatement(id);
      return null;
    } catch (err) {
      return apiErrorMessage(err, "Could not issue the statement");
    } finally {
      set({ saving: false });
    }
  },

  issueAll: async (month) => {
    set({ saving: true });
    let issued = 0;
    try {
      for (;;) {
        const { statements } = await PayoutsApi.getStatements(month, 1, MAX_LIMIT, "DRAFT");
        if (!statements.length) return { error: null, issued };
        for (const s of statements) {
          await PayoutsApi.issueStatement(s.id);
          issued += 1;
        }
      }
    } catch (err) {
      return { error: apiErrorMessage(err, "Could not issue every statement"), issued };
    } finally {
      set({ saving: false });
    }
  },
}));
