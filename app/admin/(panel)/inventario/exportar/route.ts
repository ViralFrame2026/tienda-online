import { allVariants, filterVariants, isLow, isStockFilter } from "@/lib/admin/ops-inventory";
import { csvResponse } from "@/lib/admin/ops-utils";
import { getStaff } from "@/lib/auth";
import { PRODUCT_STATUS_LABEL } from "@/lib/domain";
import { sessionClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  if (!(await getStaff())) return new Response("No autorizado", { status: 403 });
  const sp = new URL(request.url).searchParams;
  const filter = sp.get("filtro") ?? "";
  const rows = filterVariants(await allVariants(await sessionClient()), isStockFilter(filter) ? filter : "", (sp.get("q") ?? "").slice(0, 80));
  return csvResponse("stock", [
    ["SKU", "Producto", "Color", "Talle", "Stock", "Stock bajo", "Variante", "Producto (estado)"],
    ...rows.map((v) => [v.sku, v.product.name, v.color.name, v.size.name, v.stock, isLow(v) ? "Sí" : "No", v.is_active ? "Activa" : "Inactiva",
      PRODUCT_STATUS_LABEL[v.product.status as keyof typeof PRODUCT_STATUS_LABEL] ?? v.product.status]),
  ]);
}
