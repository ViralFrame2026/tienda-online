"use client";
import { useActionState } from "react";
import { requestWithdrawal, subscribe, type FormState } from "@/app/(store)/actions";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/field";

/** Campo trampa: las personas no lo ven ni lo alcanzan con el teclado. */
const Honeypot = () => (
  <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
    <label>No completar<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
  </div>
);

const Result = ({ state }: { state: FormState }) => (
  <div role="status">{state?.ok && <p className="text-base font-semibold">{state.message}</p>}</div>
);

export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribe, null);
  return (
    <form action={action} className="relative">
      <Honeypot />
      {!state?.ok && (
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end [&_label_span]:text-on-ink">
          <Input label="Tu email" name="email" type="email" autoComplete="email" required maxLength={254} />
          <Button type="submit" pending={pending} className="border border-on-ink">Suscribirme</Button>
        </div>
      )}
      {state && !state.ok && <p role="alert" className="mt-3 text-sm font-semibold">{state.message}</p>}
      <Result state={state} />
    </form>
  );
}

export function WithdrawalForm() {
  // React limpia el formulario al terminar la acción: se devuelven los datos para no perderlos si hubo un error.
  const [state, action, pending] = useActionState(async (prev: { result: FormState; values: Record<string, string>; n: number }, form: FormData) => ({
    result: await requestWithdrawal(prev.result, form),
    values: Object.fromEntries([...form].filter((e): e is [string, string] => typeof e[1] === "string")),
    n: prev.n + 1,
  }), { result: null, values: {}, n: 0 });
  const { result, values } = state;
  return (
    <form action={action} className="relative grid gap-5">
      <Honeypot />
      <Result state={result} />
      {!result?.ok && (
        <div key={state.n} className="grid gap-5">
          <Input label="Nombre y apellido" name="full_name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={values.full_name} />
          <Input label="Teléfono o email" name="contact" hint="Para responderte sobre la solicitud." required minLength={5} maxLength={160} defaultValue={values.contact} />
          <Input label="Número de pedido" name="order_code" hint="Empieza con P. Si no lo tenés, dejalo vacío." maxLength={30} defaultValue={values.order_code} />
          <Textarea label="Comentarios" name="message" hint="Opcional. No hace falta que expliques el motivo." maxLength={1000} defaultValue={values.message} />
          {result && <p role="alert" className="font-semibold text-danger">{result.message}</p>}
          <Button type="submit" size="lg" pending={pending} className="sm:justify-self-start">Enviar solicitud</Button>
        </div>
      )}
    </form>
  );
}
