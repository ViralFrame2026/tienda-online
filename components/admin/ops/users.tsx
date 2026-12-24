"use client";
import { useState } from "react";
import { changeMyPassword, createUser, resetPassword, updateUser } from "@/app/admin/(panel)/usuarios/actions";
import { FormError } from "@/components/admin/ops/ui";
import { useRun } from "@/components/admin/ops/use-run";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Checkbox, Input, Select } from "@/components/ui/field";
import type { Role } from "@/lib/auth";

const HINT = "Al menos 10 caracteres, con letras y números.";
const read = (form: HTMLFormElement) => Object.fromEntries(new FormData(form)) as Record<string, string>;
const RoleOptions = () => <><option value="employee">Empleado: pedidos y stock</option><option value="admin">Administrador: acceso completo</option></>;

function PasswordInput(props: { label: string; name: string; hint?: string; error?: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return <div><Input {...props} type={show ? "text" : "password"} required maxLength={200} spellCheck={false} /><Checkbox label="Mostrar" checked={show} onChange={(e) => setShow(e.target.checked)} /></div>;
}

export function NewUser() {
  const [open, setOpen] = useState(false);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      <Button onClick={() => setOpen(true)}>Agregar usuario</Button>
      <Dialog open={open} onClose={close} title="Agregar usuario">
        <form className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); const v = read(e.currentTarget); run(() => createUser({ email: v.email!, name: v.name!, role: v.role as Role, password: v.password! }), { success: "Usuario creado", onDone: close }); }}>
          <Input label="Nombre" name="name" required maxLength={120} autoComplete="off" error={fields.name} />
          <Input label="Email" name="email" type="email" required maxLength={254} autoComplete="off" error={fields.email} />
          <Select label="Rol" name="role" defaultValue="employee" error={fields.role}><RoleOptions /></Select>
          <PasswordInput label="Contraseña inicial" name="password" autoComplete="new-password" hint={`${HINT} Pasásela en persona y pedile que la cambie.`} error={fields.password} />
          {!Object.keys(fields).length && <FormError>{error}</FormError>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Volver</Button><Button type="submit" pending={pending}>Crear usuario</Button></div>
        </form>
      </Dialog>
    </>
  );
}

export function UserEdit({ id, name, role, active, self }: { id: string; name: string; role: Role; active: boolean; self: boolean }) {
  const [open, setOpen] = useState(false);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      <Button variant="outline" size="sm" className="min-h-11" onClick={() => setOpen(true)}>Editar</Button>
      <Dialog open={open} onClose={close} title="Editar usuario">
        <form className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); const v = read(e.currentTarget); run(() => updateUser(id, { name: v.name!, role: v.role!, active }), { success: "Usuario actualizado", onDone: close }); }}>
          <Input label="Nombre" name="name" defaultValue={name} required maxLength={120} error={fields.name} />
          <Select label="Rol" name="role" defaultValue={role} error={fields.role} hint={self ? "Si dejás de ser administrador, otra persona va a tener que devolverte el rol." : undefined}><RoleOptions /></Select>
          {!Object.keys(fields).length && <FormError>{error}</FormError>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Volver</Button><Button type="submit" pending={pending}>Guardar</Button></div>
        </form>
      </Dialog>
    </>
  );
}

export function UserPassword({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false);
  const { pending, error, fields, run, reset } = useRun();
  const close = () => { setOpen(false); reset(); };
  return (
    <>
      <Button variant="outline" size="sm" className="min-h-11" onClick={() => setOpen(true)}>Cambiar contraseña</Button>
      <Dialog open={open} onClose={close} title={`Nueva contraseña para ${name}`}>
        <form className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); const v = read(e.currentTarget); run(() => resetPassword(id, v.password!), { success: "Contraseña cambiada", onDone: close }); }}>
          <PasswordInput label="Contraseña nueva" name="password" autoComplete="new-password" hint={`${HINT} La anterior deja de servir.`} error={fields.password} />
          {!Object.keys(fields).length && <FormError>{error}</FormError>}
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={close}>Volver</Button><Button type="submit" pending={pending}>Cambiar contraseña</Button></div>
        </form>
      </Dialog>
    </>
  );
}

export function MyPassword({ email }: { email: string }) {
  const { pending, error, fields, run } = useRun();
  const [version, setVersion] = useState(0);
  return (
    <form key={version} className="grid gap-4" noValidate onSubmit={(e) => { e.preventDefault(); const v = read(e.currentTarget); run(() => changeMyPassword({ current: v.current!, password: v.password!, repeat: v.repeat! }), { success: "Contraseña cambiada", onDone: () => setVersion((n) => n + 1) }); }}>
      <input type="hidden" name="username" autoComplete="username" value={email} readOnly />
      <Input label="Contraseña actual" name="current" type="password" autoComplete="current-password" required error={fields.current} />
      <Input label="Contraseña nueva" name="password" type="password" autoComplete="new-password" required hint={HINT} error={fields.password} />
      <Input label="Repetí la contraseña nueva" name="repeat" type="password" autoComplete="new-password" required error={fields.repeat} />
      {!Object.keys(fields).length && <FormError>{error}</FormError>}
      <Button type="submit" pending={pending}>Cambiar contraseña</Button>
    </form>
  );
}
