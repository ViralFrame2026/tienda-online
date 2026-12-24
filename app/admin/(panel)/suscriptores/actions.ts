"use server";
import { z } from "zod";
import { must, staffAction, UserError } from "@/lib/action";

export async function deleteSubscriber(id: string) {
  return staffAction("admin", async (db) => {
    const rows = must(await db.from("newsletter_subscribers").delete().eq("id", z.uuid().parse(id)).select("id"));
    if (!rows?.length) throw new UserError("Ese suscriptor ya no está en la lista.");
  });
}
