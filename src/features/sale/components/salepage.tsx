"use client";

import { Button } from "@/components/ui/Button";
import { Download, Plus, Search } from "lucide-react";
import Link from "next/link";
import { SALES_TABS } from "../sales.helper";
import { cn } from "@/lib/utils";
import { useEffect, useState } from "react";
import { useSalesStore } from "../sales.store";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { CreateSaleDto, Sale } from "../sales.types";
import { Label } from "@radix-ui/react-label";
import { Input } from "@/components/ui/Input";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDate } from "@/features/users/users.helpers";
import { Switch } from "@/components/ui/Switch";
import { ds } from "@/features/products/components/ProductFormParts";
import { SaleFormDialog } from "./SaleDialog";

const limit = 10;


const actionBtn =
  "inline-flex h-10 cursor-pointer items-center justify-center rounded-lg border-0 bg-[#FBEDE6] px-4 text-sm font-semibold text-[#1F1A17] no-underline hover:bg-[#F6DDD0]";
export default function SaleListPage() {
    const { sales, total, limit, loading,saving, fetchSales,updateSale,createSale } =
      useSalesStore();
  const [tab, setTab] = useState<string >("ALL");
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");


   useEffect(() => {
      const t = setTimeout(() => {
        fetchSales(
       
          {
             page,
          limit,
           search,
           state:tab=="LIVE" ?tab:undefined
          },
         
        );
      }, 250);
      return () => clearTimeout(t);
    }, [page, tab, search , fetchSales]);
  const rows = sales as unknown as Sale[];


  const [togglingId, setTogglingId] = useState<string | null>(null);

const handleToggleActive = async (sale: Sale, checked: boolean) => {
  setTogglingId(sale.id);
  try {
    const res = await updateSale(sale.id, { isActive: checked });
    if (!res.success) {
      console.error(res.message);
    }
  } finally {
    setTogglingId(null);
  }
};
  const [formOpen, setFormOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<Sale | null>(null);

  const openNew = () => {
setEditingSale(null);
    setFormOpen(true);
  };




  const handleSaveSale = async (
  dto: CreateSaleDto,
  saleId?: string,
): Promise<string | null> => {
  const res = saleId
    ? await updateSale(saleId, dto)
    : await createSale(dto);

  if (!res.success) {
    return res.message;
  }

  setFormOpen(false);
  setEditingSale(null);
  return null;
};
    
return (

        <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Sales</h1>

    
              <div className="flex flex-wrap gap-3">
          
            <button             className={cn(ds.btn, ds.primary)}
          
                        type="button"

                              onClick={openNew}
                              >

              <Plus /> Add Sale

          </button>
        </div>

    
        </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
   <div className="min-w-[180px] flex-1">
       <Label
            htmlFor="product-search"
            className="mb-1.5 block text-[13px] font-normal text-muted-foreground"
          >
            Search
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="Sale search"
              className="h-11 rounded-[10px] bg-white pl-9"
              placeholder="Search "
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          
   </div>
   </div>
   </div>

              {/* Status tabs */}
              <div className="flex flex-wrap gap-2" role="tablist">
                {SALES_TABS.map((t) => (
                  <button
                    
                    key={t.value}
                 
                    type="button"
                    role="tab"
                    aria-selected={tab === t.value}
                    onClick={() => setTab(t.value)}
                    className={cn(ds.btn,tab === t.value? ds.primary: null)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>


                  <Card className="rounded-2xl border-[#EADFD8] px-6 pb-5 pt-4 shadow-none">
        <div className="overflow-x-auto">
    <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead>
                         <tr className="border-b border-[#EADFD8] text-sm text-[#6B5E57]">
                <th scope="col" className="px-2.5 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-2.5 py-3 font-medium">
                  Discount
                </th>
                <th scope="col" className="px-2.5 py-3 font-medium">
                  isActive
                </th>
                <th scope="col" className="px-2.5 py-3 font-medium">
                  State
                </th>
                 <th scope="col" className="px-2.5 py-3 font-medium">
                  Start Date
                </th>
             
                  <th scope="col" className="px-2.5 py-3 font-medium">
                  End Date
                </th>



              </tr>
                    </thead>
<tbody>
                         {loading && rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-[#6B5E57]"
                  >
                    Loading...
                  </td>
                </tr>
              ) 
              : rows.length === 0 ?(
                    <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-sm text-[#6B5E57]"
                  >
                    No Sales found
                  </td>
                </tr>

              ):(
                rows.map((sale)=>{
                  return (
    <tr
                      key={sale.id}
                      className="border-b border-[#EADFD8] last:border-b-0"
                    >
   <td className="px-2.5 py-4 font-semibold">
                        {sale.name}
                      </td>

                        <td className="px-2.5 py-4 font-semibold">
                        {sale.discountPercent}
                      </td>

                    <td className="px-2.5 py-4">
  <StatusBadge tone={sale.isActive ? "success" : "danger"}>
    {sale.isActive ? "Active" : "Inactive"}
  </StatusBadge>
</td>

  <td className="px-2.5 py-4 font-semibold">
                        {sale.state}
                      </td>

 <td className="px-2.5 py-4 font-semibold">
 {formatDate(sale.startsAt)}                      </td>
                    


                     <td className="px-2.5 py-4 font-semibold">
 {formatDate(sale.endsAt)}                      </td>


<td className="px-2.5 py-4 font-semibold">
  <Switch
    id={`sale-active-${sale.id}`}
    checked={sale.isActive}
    disabled={saving || togglingId === sale.id}
    onCheckedChange={(checked) => handleToggleActive(sale, checked)}
  />
</td>
                   
                    </tr>


                  );
                })
              )
              



            }
</tbody>
    </table>
   <Pagination
          page={page}
          total={total}
          limit={limit}
          onPageChange={setPage}
        />
          </div>
          </Card>

<SaleFormDialog
  open={formOpen}
  sale={null}
  saving={saving}
onClose={() => {
    setFormOpen(false);
    setEditingSale(null);
  }}  onSave={handleSaveSale}
/>
        </div>

        
);
}