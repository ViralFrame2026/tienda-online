"use client";
import { useState } from "react";
import { advanceOrder, cancelOrder, confirmOrder, registerPayment, undoPayment, updateOrder } from "@/app/admin/(panel)/pedidos/actions";
import { ActionButton } from "@/components/admin/action-button";
import { FormError } from "@/components/admin/ops/ui";
import { useRun } from "@/components/admin/ops/use-run";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/field";
import { ORDER_FLOW, ORDER_STATUS_LABEL, PAYMENT_METHODS } from "@/lib/domain";

const values = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;
const Footer = ({ onClose, children }: { onClose: () => void; children: React.ReactNode }) => (
  <div className="flex flex-wrap justify-end gap-2"><Button variant="ghost" onClick={onClose}>Volver</Button>{children}</div>
);

export function ConfirmSale({ id, code, lines, short }: { id: string; code: string; short: boolean; lines: { id: string; name: string; qty: number; stock: number }[] }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const { pending, error, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Confirmar venta</Button>
      <Dialog open={open} onClose={close} title={`Confirmar la venta #${code}`} footer={
        <Footer onClose={close}><Button pending={pending} onClick={() => run(() => confirmOrder(id, note), { success: "Venta confirmada. Descontamos el stock.", onDone: close })}>Confirmar y descontar stock</Button></Footer>
      }>
        <div className="grid gap-4 text-sm">
          <p>Esta acción descuenta del inventario las unidades del pedido. Se hace una sola vez; si después cancelás, vas a poder restituirlas.</p>
          <ul className="divide-y divide-line rounded-ui border border-line">
            {lines.map((l) => (
              <li key={l.id} className="flex items-start justify-between gap-4 px-3 py-2.5">
                <span className="min-w-0">{l.name}</span>
                <span className={`nums shrink-0 text-right font-semibold ${l.stock < l.qty ? "text-danger" : ""}`}>{l.stock < l.qty ? `Pedido ${l.qty}, stock ${l.stock}` : `Stock ${l.stock} → ${l.stock - l.qty}`}</span>
              </li>
            ))}
          </ul>
          {short && <p className="font-medium text-danger">Con el stock actual la venta no se va a poder confirmar.</p>}
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} label="Nota para el historial (opcional)" rows={2} maxLength={500} />
          <FormError>{error}</FormError>
        </div>
      </Dialog>
    </>
  );
}

export function StatusPanel({ id, status }: { id: string; status: string }) {
  const at = (ORDER_FLOW as readonly string[]).indexOf(status);
  const next = ORDER_FLOW[at + 1];
  const options = ORDER_FLOW.filter((_, i) => i !== at && i >= at - 1);
  const [open, setOpen] = useState(false);
  const { pending, error, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      {next && <ActionButton action={() => advanceOrder(id, next, "")} success="Estado actualizado">Pasar a {ORDER_STATUS_LABEL[next].toLowerCase()}</ActionButton>}
      <Button variant="outline" onClick={() => setOpen(true)}>Otro estado</Button>
      <Dialog open={open} onClose={close} title="Cambiar el estado">
        <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const v = values(e.currentTarget); run(() => advanceOrder(id, v.status!, v.note!), { success: "Estado actualizado", onDone: close }); }}>
          <Select label="Nuevo estado" name="status" defaultValue={next ?? options[0]} hint="Podés saltear etapas hacia adelante o volver una atrás para corregir un error.">
            {options.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
          </Select>
          <Textarea label="Nota (opcional)" name="note" rows={2} maxLength={500} />
          <FormError>{error}</FormError>
          <Footer onClose={close}><Button type="submit" pending={pending}>Cambiar estado</Button></Footer>
        </form>
      </Dialog>
    </>
  );
}

export function CancelOrder({ id, code, deducted, paid }: { id: string; code: string; deducted: boolean; paid: boolean }) {
  const [open, setOpen] = useState(false);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>Cancelar pedido</Button>
      <Dialog open={open} onClose={close} title={`Cancelar el pedido #${code}`}>
        <form className="grid gap-4" onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          run(() => cancelOrder(id, { reason: String(f.get("reason") ?? ""), restore: !deducted || f.get("restore") === "on" }), { success: "Pedido cancelado", onDone: close });
        }}>
          <p className="text-sm">Un pedido cancelado no se puede reactivar. Queda guardado con su historial.</p>
          <Textarea label="Motivo" name="reason" rows={3} required minLength={3} maxLength={500} error={fields.reason} hint="Lo ve solo el equipo." />
          {deducted && <Checkbox label="Devolver las unidades al stock" name="restore" defaultChecked hint="Destildalo si la mercadería no vuelve o no está en condiciones de venta." />}
          {paid && <p className="text-sm font-medium text-warn">El pago registrado se conserva. Si devolvés el dinero, anulalo después desde Pago.</p>}
          {!fields.reason && <FormError>{error}</FormError>}
          <Footer onClose={close}><Button type="submit" variant="danger" pending={pending}>Cancelar el pedido</Button></Footer>
        </form>
      </Dialog>
    </>
  );
}

export function PaymentPanel({ id, paid, total, today }: { id: string; paid: boolean; total: number; today: string }) {
  const [open, setOpen] = useState(false);
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  if (paid) return <ActionButton variant="outline" size="sm" className="min-h-11" action={() => undoPayment(id)} success="Pago anulado" confirm={{ title: "Anular el pago registrado", text: "El pedido vuelve a figurar sin pago y el importe deja de sumar en ingresos. El cambio queda en el historial.", label: "Anular pago" }}>Anular pago</ActionButton>;
  return (
    <>
      <Button onClick={() => setOpen(true)}>Registrar pago</Button>
      <Dialog open={open} onClose={close} title="Registrar el pago recibido">
        <form className="grid gap-4" noValidate onSubmit={(e) => {
          e.preventDefault();
          const v = values(e.currentTarget);
          run(() => registerPayment(id, { method: v.other?.trim() || v.method!, amount: v.amount!, date: v.date! }), { success: "Pago registrado", onDone: close });
        }}>
          <Input label="Importe recibido" name="amount" inputMode="numeric" defaultValue={total.toLocaleString("es-AR")} required error={fields.amount} hint="En pesos, sin centavos." />
          <Select label="Medio de pago" name="method" value={method} onChange={(e) => setMethod(e.target.value)} error={fields.method}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</Select>
          {method === "Otro" && <Input label="¿Cuál?" name="other" maxLength={60} />}
          <Input label="Fecha" name="date" type="date" defaultValue={today} max={today} required error={fields.date} />
          {!Object.keys(fields).length && <FormError>{error}</FormError>}
          <Footer onClose={close}><Button type="submit" pending={pending}>Registrar pago</Button></Footer>
        </form>
      </Dialog>
    </>
  );
}

export function OrderEdit({ id, values: v, methods }: { id: string; methods: string[]; values: Record<"customer_name" | "customer_phone" | "delivery_method" | "address" | "locality" | "postal_code", string> }) {
  const [open, setOpen] = useState(false);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  const options = v.delivery_method && !methods.includes(v.delivery_method) ? [v.delivery_method, ...methods] : methods;
  return (
    <>
      <Button variant="ghost" size="sm" className="-my-2 min-h-11" onClick={() => setOpen(true)} aria-label="Editar cliente y entrega">Editar</Button>
      <Dialog open={open} onClose={close} title="Cliente y entrega">
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const data = values(e.currentTarget); run(() => updateOrder(id, "customer", data), { success: "Datos guardados", onDone: close }); }}>
          <Input label="Nombre" name="customer_name" defaultValue={v.customer_name} maxLength={120} error={fields.customer_name} />
          <Input label="Teléfono" name="customer_phone" type="tel" defaultValue={v.customer_phone} maxLength={40} error={fields.customer_phone} hint="Con código de área." />
          <div className="sm:col-span-2"><Select label="Forma de entrega" name="delivery_method" defaultValue={v.delivery_method} error={fields.delivery_method}><option value="">Sin definir</option>{options.map((m) => <option key={m}>{m}</option>)}</Select></div>
          <div className="sm:col-span-2"><Input label="Dirección" name="address" defaultValue={v.address} maxLength={200} error={fields.address} /></div>
          <Input label="Localidad" name="locality" defaultValue={v.locality} maxLength={120} error={fields.locality} />
          <Input label="Código postal" name="postal_code" defaultValue={v.postal_code} maxLength={12} error={fields.postal_code} />
          <div className="grid gap-4 sm:col-span-2"><FormError>{error}</FormError><Footer onClose={close}><Button type="submit" pending={pending}>Guardar</Button></Footer></div>
        </form>
      </Dialog>
    </>
  );
}

export function ShippingForm({ id, values: v }: { id: string; values: { shipping_carrier: string; tracking_code: string; shipping_cost: number } }) {
  const { pending, error, fields, run } = useRun();
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const data = values(e.currentTarget); run(() => updateOrder(id, "shipping", data), { success: "Envío guardado" }); }}>
      <Input label="Transporte" name="shipping_carrier" defaultValue={v.shipping_carrier} maxLength={80} error={fields.shipping_carrier} />
      <Input label="Código de seguimiento" name="tracking_code" defaultValue={v.tracking_code} maxLength={120} error={fields.tracking_code} />
      <Input label="Costo de envío" name="shipping_cost" inputMode="numeric" defaultValue={v.shipping_cost.toLocaleString("es-AR")} error={fields.shipping_cost} hint="Se suma al total del pedido." />
      {!Object.keys(fields).length && <FormError>{error}</FormError>}
      <Button type="submit" variant="outline" pending={pending}>Guardar envío</Button>
    </form>
  );
}

export function NotesForm({ id, value }: { id: string; value: string }) {
  const { pending, error, run } = useRun();
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const data = values(e.currentTarget); run(() => updateOrder(id, "notes", data), { success: "Notas guardadas" }); }}>
      <Textarea label="Solo las ve el equipo" name="admin_notes" defaultValue={value} maxLength={4000} rows={4} />
      <FormError>{error}</FormError>
      <Button type="submit" variant="outline" pending={pending}>Guardar notas</Button>
    </form>
  );
}
