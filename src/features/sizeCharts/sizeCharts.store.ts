import { create } from "zustand";
import { CreateSizeChartDto, SizeChart } from "./sizeCharts.types";
import { SIZE_CHARTS_MOCK } from "./sizeCharts.mock";
import { sizeChartsApi } from "./sizechat.api";

type Result = { success: boolean; message: string };

type SizeChartsStore = {
  loading: boolean;
  saving: boolean;
  charts: SizeChart[];
  fetchCharts: (brandId? :string) => Promise<void>;
  createChart: (dto: CreateSizeChartDto) => Promise<Result & { chart?: SizeChart }>;
};

/** Checks a chart before saving; returns an error message or null. */
export function validateSizeChart(dto: CreateSizeChartDto, existing: SizeChart[]): string | null {
  const name = dto.name.trim();
  if (!name) return "Give the chart a name";
  if (dto.columns.length < 2) return "Add at least 2 columns";
  if (dto.columns.some((c) => !c.trim())) return "Every column needs a name";
  if (new Set(dto.columns.map((c) => c.trim().toLowerCase())).size !== dto.columns.length)
    return "Column names must be different";
  if (dto.rows.length < 1) return "Add at least 1 row";
  if (dto.rows.some((r) => r.length !== dto.columns.length || r.some((v) => !v.trim())))
    return "Fill in every cell";
  if (existing.some((c) => c.brandId === dto.brandId && c.name.trim().toLowerCase() === name.toLowerCase()))
    return "This brand already has a chart with that name";
  return null;
}

export const useSizeChartsStore = create<SizeChartsStore>((set, get) => {
  const source = () => (get().charts.length ? get().charts : SIZE_CHARTS_MOCK);

  return {
    loading: false,
    saving: false,
    charts: [],

  fetchCharts: async (brandId?: string) => {
  const targetBrandId = brandId ?? null;
  if (!targetBrandId) {
    set({ charts: [], loading: false });
    return;
  }

  set({ loading: true });
  try {


    const res = await sizeChartsApi.getSizeCharts({ brandId:targetBrandId});


    console.log(res?.data)
    const list = Array.isArray(res?.data) ? res.data : [];
    set({ charts: list, loading: false });
  } catch {
    set({ charts: [], loading: false });
  }
},

createChart: async (dto) => {
  const clean: CreateSizeChartDto = {
    ...dto,
    name: dto.name.trim(),
    columns: dto.columns.map((c) => c.trim()),
    rows: dto.rows.map((r) => r.map((v) => v.trim())),
  };

  const error = validateSizeChart(clean, source());
  if (error) return { success: false, message: error };

  set({ saving: true });
  try {
    const res = await sizeChartsApi.create(clean);

    if (!res?.status || !res?.data) {
      set({ saving: false });
      return {
        success: false,
        message: res?.message || "Failed to save size chart",
      };
    }

    const createdChart: SizeChart = {
      ...clean,
      ...res.data,
    };

    set({
      charts: [...source(), createdChart],
      saving: false,
    });

    return {
      success: true,
      message: res.message || "Size chart saved",
      chart: createdChart,
    };
  } catch (e: any) {
    set({ saving: false });
    const message =
      e?.response?.data?.message ?? e?.message ?? "Failed to save size chart";
    return { success: false, message };
  }
},
  };
});
