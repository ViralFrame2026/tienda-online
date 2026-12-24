"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";

export async function setResolved(id: string, resolved: boolean) {
  return staffAction("staff", async (db) => {
    const rows = must(await db.from("withdrawal_requests").update({ is_resolved: z.boolean().parse(resolved) }).eq("id", z.uuid().parse(id)).select("id"));
    if (!rows?.length) throw new UserError("No encontramos la solicitud.");
  });
}
