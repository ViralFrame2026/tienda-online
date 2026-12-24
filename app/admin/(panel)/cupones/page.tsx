import type { Metadata } from "next";
import { CouponManager } from "@/components/admin/catalog/coupon-manager";
import { must } from "@/lib/action";
import { couponState } from "@/lib/admin/catalog-shared";
import { requireStaff } from "@/lib/auth";
import { sessionClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Cupones" };

export default async function CouponsPage() {
  await requireStaff("admin");
  const db = await sessionClient();
  const coupons = must(await db.from("coupons").select("*").order("created_at", { ascending: false }))!;
  return <CouponManager coupons={coupons.map((c) => ({ ...c, state: couponState(c) }))} />;
}
