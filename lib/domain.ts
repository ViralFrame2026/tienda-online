// Vocabulario compartido entre tienda, panel y base de datos.
export const ORDER_STATUSES = ["pending", "confirmed", "preparing", "ready", "shipped", "delivered", "cancelled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pendiente de confirmación",
  confirmed: "Confirmado",
  preparing: "En preparación",
  ready: "Listo para entregar",
  shipped: "Enviado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
export const ORDER_FLOW = ["confirmed", "preparing", "ready", "shipped", "delivered"] as const;

export const MEASUREMENTS = ["chest_width", "total_length", "sleeve_length", "shoulder_width", "waist", "hip", "leg_length"] as const;
export type Measurement = (typeof MEASUREMENTS)[number];
export const MEASUREMENT_LABEL: Record<Measurement, string> = {
  chest_width: "Ancho de pecho",
  total_length: "Largo total",
  sleeve_length: "Largo de mangas",
  shoulder_width: "Ancho de hombros",
  waist: "Cintura",
  hip: "Cadera",
  leg_length: "Largo de pierna",
};
export const MEASUREMENT_HELP: Record<Measurement, string> = {
  chest_width: "De axila a axila, con la prenda apoyada y sin estirar.",
  total_length: "Desde el punto más alto del hombro hasta el borde inferior.",
  sleeve_length: "Desde la costura del hombro hasta el final de la manga.",
  shoulder_width: "De costura a costura, por la espalda.",
  waist: "De lado a lado sobre la pretina, con la prenda cerrada.",
  hip: "De lado a lado en la parte más ancha.",
  leg_length: "Desde la cintura hasta el ruedo, por el lateral.",
};
export const PRODUCT_STATUS_LABEL = { draft: "Borrador", published: "Publicado", archived: "Archivado" } as const;
export const MOVEMENT_LABEL: Record<string, string> = { sale: "Venta", cancellation: "Restitución", restock: "Ingreso", adjustment: "Ajuste" };
export const PAYMENT_METHODS = ["Transferencia", "Efectivo", "Depósito", "Otro"] as const;
export const MAX_CART_LINES = 40;
