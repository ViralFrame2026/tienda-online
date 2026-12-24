"use client";
import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { signIn } from "./actions";

export function LoginForm() {
  const [error, action, pending] = useActionState(signIn, null);
  return (
    <form action={action} className="grid gap-4">
      <Input label="Email" name="email" type="email" autoComplete="username" required />
      <Input label="Contraseña" name="password" type="password" autoComplete="current-password" required />
      {error && <p role="alert" className="text-sm font-medium text-danger">{error}</p>}
      <Button type="submit" size="lg" pending={pending}>Ingresar</Button>
    </form>
  );
}
