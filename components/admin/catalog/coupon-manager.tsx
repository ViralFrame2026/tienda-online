"use client";
import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { ActionButton } from "@/components/admin/action-button";
import { FlagSwitch, FormError } from "@/components/admin/catalog/parts";
import { useAction } from "@/components/admin/catalog/use-action";
import { Badge, EmptyState, PageHeader, Table, Td, type Tone } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Select } from "@/components/ui/field";
import { deleteCoupon, saveCoupon } from "@/lib/admin/catalog-actions";
import { pesosInput, toLocalInput, type CouponState } from "@/lib/admin/catalog-shared";
import type { Tables } from "@/lib/database.types";
import { formatARS, formatDateTime } from "@/lib/format";

type Coupon = Tables<"coupons"> & { state: CouponState };
const STATE: Record<CouponState, [string, Tone]> = { active: ["Vigente", "ok"], inactive: ["Inactivo", "neutral"], scheduled: ["Programado", "neutral"], expired: ["Vencido", "warn"], used_up: ["Sin usos", "warn"] };
const amount = (c: Coupon) => (c.type === "percent" ? `${c.value}%` : formatARS(c.value));

function CouponForm({ coupon, formId, form, onDone }: { coupon: Coupon | null; formId: string; form: ReturnType<typeof useAction>; onDone: () => void }) {
  const [v, setV] = useState({
    code: coupon?.code ?? "", type: coupon?.type ?? "percent", value: pesosInput(coupon?.value ?? null), min_subtotal: coupon?.min_subtotal ? pesosInput(coupon.min_subtotal) : "",
    max_uses: coupon?.max_uses ? String(coupon.max_uses) : "", starts_at: toLocalInput(coupon?.starts_at ?? null), ends_at: toLocalInput(coupon?.ends_at ?? null), is_active: coupon?.is_active ?? true,
  });
  const err = form.fields;
  const text = (k: Exclude<keyof typeof v, "is_active">) => ({ value: v[k], error: err[k], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((x) => ({ ...x, [k]: e.target.value })) });
  return (
    <form id={formId} noValidate className="grid gap-5" onSubmit={(e) => {
      e.preventDefault();
      form.run(() => saveCoupon(coupon?.id ?? null, v), { success: "Cupón guardado", inline: true, form: e.currentTarget, onOk: onDone });
    }}>
      {!Object.keys(err).length && <FormError text={form.error} />}
      <Input label="Código" required autoFocus maxLength={30} autoCapitalize="characters" spellCheck={false} {...text("code")} hint="Lo escribe el cliente en el carrito. Por ejemplo: BIENVENIDA10." onChange={(e) => setV((x) => ({ ...x, code: e.target.value.toUpperCase() }))} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Select label="Tipo de descuento" {...text("type")}><option value="percent">Porcentaje</option><option value="fixed">Importe fijo</option></Select>
        <Input label={v.type === "percent" ? "Descuento (%)" : "Descuento ($)"} required inputMode="numeric" className="nums" {...text("value")} />
        <Input label="Compra mínima ($)" inputMode="numeric" className="nums" {...text("min_subtotal")} hint="Vacío: sin mínimo." />
        <Input label="Cantidad máxima de usos" inputMode="numeric" className="nums" {...text("max_uses")} hint="Vacío: sin límite. Cuenta las ventas confirmadas." />
        <Input label="Empieza" type="datetime-local" {...text("starts_at")} hint="Hora argentina. Vacío: desde ahora." />
        <Input label="Termina" type="datetime-local" {...text("ends_at")} hint="Hora argentina. Vacío: sin vencimiento." />
      </div>
      <Checkbox label="Activo" hint="Si lo destildás, nadie puede usarlo." checked={v.is_active} onChange={(e) => setV((x) => ({ ...x, is_active: e.target.checked }))} />
    </form>
  );
}

function CouponDialog({ coupon, open, onClose }: { coupon: Coupon | null; open: boolean; onClose: () => void }) {
  const formId = useId();
  const form = useAction();
  return (
    <Dialog open={open} onClose={onClose} title={coupon ? `Editar ${coupon.code}` : "Nuevo cupón"} footer={
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>Cancelar</Button><Button type="submit" form={formId} pending={form.pending}>Guardar</Button></div>
    }><CouponForm coupon={coupon} formId={formId} form={form} onDone={onClose} /></Dialog>
  );
}

export function CouponManager({ coupons }: { coupons: Coupon[] }) {
  const [dialog, setDialog] = useState<{ key: number; coupon: Coupon | null; open: boolean }>({ key: 0, coupon: null, open: false });
  const show = (coupon: Coupon | null) => setDialog((d) => ({ key: d.key + 1, coupon, open: true }));
  const create = <Button onClick={() => show(null)}><Plus aria-hidden className="size-4" />Nuevo cupón</Button>;
  return (
    <>
      <PageHeader title="Cupones" description="Códigos de descuento que el cliente carga en el carrito. El uso se cuenta recién al confirmar la venta." actions={create} />
      {coupons.length === 0 ? <EmptyState title="Todavía no hay cupones" text="Creá uno para una promoción puntual o para agradecer una primera compra." action={create} /> : (
        <Table label="Cupones" head={["Código", "Descuento", "Condiciones", "Usos", "Estado", <span key="a" className="sr-only">Acciones</span>]}>
          {coupons.map((c) => {
            const [label, tone] = STATE[c.state];
            return (
              <tr key={c.id}>
                <Td className="font-bold whitespace-nowrap">{c.code}</Td>
                <Td className="nums whitespace-nowrap">{amount(c)}</Td>
                <Td className="nums min-w-52 text-graphite">
                  {c.min_subtotal > 0 && <span className="block">Compra mínima: {formatARS(c.min_subtotal)}</span>}
                  {c.starts_at && <span className="block">Desde {formatDateTime(c.starts_at)}</span>}
                  {c.ends_at && <span className="block">Hasta {formatDateTime(c.ends_at)}</span>}
                  {!c.min_subtotal && !c.starts_at && !c.ends_at && "Sin condiciones"}
                </Td>
                <Td className="nums whitespace-nowrap">{c.used_count}{c.max_uses ? ` de ${c.max_uses}` : ""}</Td>
                <Td><Badge tone={tone}>{label}</Badge></Td>
                <Td><div className="flex items-center justify-end gap-1">
                  <FlagSwitch table="coupons" id={c.id} column="is_active" value={c.is_active} label="Activo" name={c.code} />
                  <Button variant="ghost" size="sm" aria-label={`Editar ${c.code}`} onClick={() => show(c)}>Editar</Button>
                  <ActionButton variant="ghost" size="sm" className="text-danger!" aria-label={`Eliminar ${c.code}`} action={() => deleteCoupon(c.id)} success="Cupón eliminado"
                    confirm={{ title: "Eliminar cupón", text: `Vas a eliminar ${c.code}. ${c.used_count ? "Los pedidos que lo usaron conservan el descuento. " : ""}Si solo querés frenarlo, desactivalo.`, label: "Eliminar" }}>Eliminar</ActionButton>
                </div></Td>
              </tr>
            );
          })}
        </Table>
      )}
      <CouponDialog key={dialog.key} coupon={dialog.coupon} open={dialog.open} onClose={() => setDialog((d) => ({ ...d, open: false }))} />
    </>
  );
}
