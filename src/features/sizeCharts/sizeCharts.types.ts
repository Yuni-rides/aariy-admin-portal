export type SizeChartUnit = "CM" | "INCH";

/** A size chart belongs to a brand and is shared by that brand's products. */
export type SizeChart = {
  id: string;
  brandId: string;
  name: string;
  unit: SizeChartUnit;
  /** Header row, e.g. ["Size", "Chest", "Waist", "Length"]. */
  columns: string[];
  /** One value per column in every row. */
  rows: string[][];
    createdAt?: string;
  updatedAt?: string;
};

// export type CreateSizeChartDto = Omit<SizeChart, "id">;


export type CreateSizeChartDto = Omit<SizeChart, "id" | "createdAt" | "updatedAt">;

export type CreateSizeChartResponse = {
  status: boolean;
  code: string;
  message: string;
  data?: SizeChart;
};






export type GetSizeChartsParams = {
  brandId: string;
};

export type GetSizeChartsApiResponse = {
  status: boolean;
  code: string;
  message: string;
  data: SizeChart[];
};