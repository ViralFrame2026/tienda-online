import "server-only";
import { z } from "zod";
import { getSettings } from "@/lib/catalog";
import type { OrderStatus } from "@/lib/domain";
import { serviceClient } from "@/lib/supabase/service";
import { buildOrderMessage, whatsappUrl, type MessageItem, type MessageOrder } from "@/lib/whatsapp";

export type PublicOrder = Omit<MessageOrder, "items"> & {
  status: OrderStatus; created_at: string; shipping_cost: number; items: (MessageItem & { sku: string; image_url: string | null })[];
};

/** Pedido visto por quien tiene el enlace privado, con el mensaje de WhatsApp armado en el servidor. */
export async function getPublicOrder(token: string) {
  if (!z.uuid().safeParse(token).success) return null;
  const [{ data, error }, settings] = await Promise.all([serviceClient().rpc("get_order_by_token", { p_token: token }), getSettings()]);
  if (error) throw new Error(`Pedido: ${error.message}`);
  if (!data) return null;
  const order = data as unknown as PublicOrder;
  const message = buildOrderMessage(order, { greeting: settings.order_greeting, closing: settings.order_closing });
  return { order, message, url: whatsappUrl(settings.whatsapp_number, message) };
}
