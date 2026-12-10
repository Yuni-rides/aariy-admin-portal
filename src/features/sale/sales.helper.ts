import { StatusTone } from "@/components/ui/StatusBadge";
import { Sale, UpdateSaleDto } from "./sales.types";

export const SALES_TABS: { value: string | "ALL"; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "LIVE", label: "Live" },

];



export const saleActiveToneMap: Record<"true" | "false", StatusTone> = {
  true: "success",
  false: "danger",
};

export const saleActiveLabelMap: Record<"true" | "false", string> = {
  true: "Active",
  false: "Inactive",
};


export const applySalePatch = (sale: Sale, dto: UpdateSaleDto): Sale => ({
  ...sale,
  ...dto,
  description:
    dto.description !== undefined ? dto.description : sale.description,
  imageKey: dto.imageKey !== undefined ? dto.imageKey : sale.imageKey,
});