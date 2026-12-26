import { http } from "@/shared/api/http";
import {
  PayoutBank,
  PayoutBlock,
  RecordTransferDto,
  StatementMonth,
  StatementPage,
  VendorPayout,
  VendorPayoutPage,
  VendorPayoutQuery,
  VendorStatement,
} from "./payouts.types";

type ApiResponse<T> = { status: boolean; message: string; data?: T };
type ApiPage<T> = { data: T[]; meta: { total: number } };

/** Money is in paisa on the API and in rupees on these screens. */
const PAISA = 100;
const MARKET = "PK";

type ApiMoney = {
  grossSalesMinor: number;
  refundsMinor: number;
  commissionMinor: number;
  serviceFeeMinor: number;
  taxMinor: number;
};

type ApiVendorPayout = ApiMoney & {
  seller: { id: string; name: string };
  paidMinor: number;
  balanceMinor: number;
  inProgressMinor: number;
  blockedBy: PayoutBlock[];
  bankAccount: PayoutBank | null;
  transfers: {
    id: string;
    amountMinor: number;
    reference: string;
    paidOn: string;
    accountLast4: string;
    note: string | null;
    recordedBy: { name: string };
  }[];
};

type ApiStatement = ApiMoney & {
  id: string;
  seller: { name: string };
  status: VendorStatement["status"];
  netPayoutMinor: number;
  issuedAt: string | null;
};

const moneyFrom = (m: ApiMoney) => ({
  grossSales: m.grossSalesMinor / PAISA,
  refunds: m.refundsMinor / PAISA,
  commission: m.commissionMinor / PAISA,
  serviceFee: m.serviceFeeMinor / PAISA,
  tax: m.taxMinor / PAISA,
});

const toVendorPayout = (v: ApiVendorPayout): VendorPayout => ({
  ...moneyFrom(v),
  sellerId: v.seller.id,
  sellerName: v.seller.name,
  paid: v.paidMinor / PAISA,
  balance: v.balanceMinor / PAISA,
  inProgress: v.inProgressMinor / PAISA,
  blockedBy: v.blockedBy,
  bank: v.bankAccount,
  transfers: v.transfers.map((t) => ({
    id: t.id,
    amount: t.amountMinor / PAISA,
    reference: t.reference,
    paidOn: t.paidOn,
    accountLast4: t.accountLast4,
    note: t.note,
    recordedBy: t.recordedBy.name,
  })),
});

const toStatement = (s: ApiStatement): VendorStatement => ({
  ...moneyFrom(s),
  id: s.id,
  sellerName: s.seller.name,
  status: s.status,
  netPayout: s.netPayoutMinor / PAISA,
  issuedAt: s.issuedAt,
});

export const PayoutsApi = {
  /** Largest balance first. */
  getVendors: async ({ page, limit, search, owedOnly }: VendorPayoutQuery): Promise<VendorPayoutPage> => {
    const res = await http.get<ApiResponse<ApiPage<ApiVendorPayout> & { owedCount: number }>>("/admin/payouts", {
      params: { page, limit, search: search?.trim() || undefined, owed: owedOnly || undefined },
    });
    const body = res.data.data;
    return {
      vendors: (body?.data ?? []).map(toVendorPayout),
      total: body?.meta.total ?? 0,
      owedCount: body?.owedCount ?? 0,
    };
  },

  getVendor: async (sellerId: string): Promise<VendorPayout | null> => {
    const res = await http.get<ApiResponse<ApiPage<ApiVendorPayout>>>("/admin/payouts", { params: { sellerId } });
    const vendor = res.data.data?.data[0];
    return vendor ? toVendorPayout(vendor) : null;
  },

  recordTransfer: async (sellerId: string, dto: RecordTransferDto): Promise<void> => {
    await http.post(`/admin/payouts/${sellerId}/transfers`, {
      amountMinor: Math.round(dto.amount * PAISA),
      reference: dto.reference.trim(),
      paidOn: dto.paidOn,
      note: dto.note?.trim() || undefined,
    });
  },

  getStatements: async (
    month: StatementMonth,
    page: number,
    limit: number,
    status?: VendorStatement["status"],
  ): Promise<StatementPage> => {
    const res = await http.get<ApiResponse<ApiPage<ApiStatement>>>("/admin/statements", {
      params: { ...month, market: MARKET, page, limit, status },
    });
    return {
      statements: (res.data.data?.data ?? []).map(toStatement),
      total: res.data.data?.meta.total ?? 0,
    };
  },

  /** Drafts for every vendor with sales or refunds that month; issued ones stay as they are. */
  prepareStatements: async (month: StatementMonth): Promise<{ drafted: number; alreadyIssued: number }> => {
    const res = await http.post<ApiResponse<{ drafted: number; alreadyIssued: number }>>(
      "/admin/statements/generate",
      { ...month, market: MARKET },
    );
    return { drafted: res.data.data?.drafted ?? 0, alreadyIssued: res.data.data?.alreadyIssued ?? 0 };
  },

  /** Final: the vendor sees it and it can no longer change. */
  issueStatement: async (id: string): Promise<void> => {
    await http.post(`/admin/statements/${id}/issue`);
  },
};
