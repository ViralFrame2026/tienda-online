"use client";
import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore } from "react";
import { MAX_CART_LINES } from "@/lib/domain";

/** Copia local para mostrar el carrito al instante. El precio y el stock que valen son los del servidor. */
export type CartItem = {
  variantId: string; productId: string; slug: string; name: string; color: string; size: string; image: string | null;
  price: number; stock: number; quantity: number; isDemo: boolean;
};
const KEY = "tienda-carrito-v1";
const EMPTY: CartItem[] = [];
let memory: CartItem[] | null = null;
const listeners = new Set<() => void>();

const valid = (i: Partial<CartItem> | null): i is CartItem =>
  !!i && typeof i.variantId === "string" && typeof i.name === "string" && typeof i.slug === "string" && Number.isInteger(i.quantity) && i.quantity! > 0 && Number.isFinite(i.price) && Number.isFinite(i.stock);

function read(): CartItem[] {
  if (memory) return memory;
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    memory = Array.isArray(raw) ? raw.filter(valid).slice(0, MAX_CART_LINES) : EMPTY;
  } catch { memory = EMPTY; }
  return memory;
}
function write(next: CartItem[]) {
  memory = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* modo privado: queda en memoria */ }
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { memory = null; l(); } };
  listeners.add(l);
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(l); window.removeEventListener("storage", onStorage); };
}
const clamp = (q: number, stock: number) => Math.max(1, Math.min(Math.trunc(q) || 1, Math.max(stock, 1)));

type CartApi = {
  items: CartItem[]; count: number; subtotal: number; ready: boolean;
  /** Devuelve false si ya no se pueden sumar más unidades. */
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => boolean;
  setQuantity: (variantId: string, quantity: number) => void;
  replace: (variantId: string, next: Omit<CartItem, "quantity">) => void;
  sync: (updates: { variantId: string; price: number; stock: number }[]) => void;
  remove: (variantId: string) => void; clear: () => void;
  drawerOpen: boolean; setDrawerOpen: (open: boolean) => void;
};
const Ctx = createContext<CartApi | null>(null);
export function useCart(): CartApi {
  const c = useContext(Ctx);
  if (!c) throw new Error("useCart requiere <CartProvider>");
  return c;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const add = useCallback<CartApi["add"]>((item, quantity = 1) => {
    const list = read();
    const current = list.find((i) => i.variantId === item.variantId);
    if (item.stock < 1 || (current && current.quantity >= item.stock) || (!current && list.length >= MAX_CART_LINES)) return false;
    const next = { ...item, quantity: clamp((current?.quantity ?? 0) + quantity, item.stock) };
    write(current ? list.map((i) => (i === current ? next : i)) : [...list, next]);
    return true;
  }, []);
  const setQuantity = useCallback<CartApi["setQuantity"]>((id, q) => write(read().map((i) => (i.variantId === id ? { ...i, quantity: clamp(q, i.stock) } : i))), []);
  const remove = useCallback<CartApi["remove"]>((id) => write(read().filter((i) => i.variantId !== id)), []);
  const replace = useCallback<CartApi["replace"]>((id, next) => {
    const list = read();
    const old = list.find((i) => i.variantId === id);
    if (!old || id === next.variantId) return;
    const twin = list.find((i) => i.variantId === next.variantId);
    const merged = { ...next, quantity: clamp(old.quantity + (twin?.quantity ?? 0), next.stock) };
    write(list.filter((i) => i !== twin).map((i) => (i === old ? merged : i)));
  }, []);
  const sync = useCallback<CartApi["sync"]>((updates) => {
    const by = new Map(updates.map((u) => [u.variantId, u]));
    const list = read();
    if (!list.some((i) => { const u = by.get(i.variantId); return u && (u.price !== i.price || u.stock !== i.stock); })) return;
    write(list.map((i) => { const u = by.get(i.variantId); return u ? { ...i, price: u.price, stock: u.stock } : i; }));
  }, []);
  const clear = useCallback(() => write([]), []);

  const api = useMemo<CartApi>(() => ({
    items, ready, count: items.reduce((n, i) => n + i.quantity, 0), subtotal: items.reduce((n, i) => n + i.price * i.quantity, 0),
    add, setQuantity, replace, sync, remove, clear, drawerOpen, setDrawerOpen,
  }), [items, ready, drawerOpen, add, setQuantity, replace, sync, remove, clear]);
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}
