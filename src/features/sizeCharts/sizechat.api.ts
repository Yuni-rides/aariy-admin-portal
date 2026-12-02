
import { http } from "@/shared/api/http"; // apne http client path ke mutabiq adjust karein
import {
  CreateSizeChartDto,
  CreateSizeChartResponse,
} from "./sizeCharts.types";





export const sizeChartsApi = {

  create: async (dto: CreateSizeChartDto): Promise<CreateSizeChartResponse> => {
            console.log("[Size chart payload] ",dto);

    const res = await http.post<CreateSizeChartResponse>(
      "/admin/size-charts",
      dto,
    );

    console.log("[Size chart api response] ",res.data);
    return res.data;
  },
};
    
