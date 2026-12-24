import { redirect } from "next/navigation";
import { getStaff } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";
import { LoginForm } from "./form";

export default async function LoginPage() {
  if (await getStaff()) redirect("/admin");
  const s = await getSettings();
  return (
    <main className="grid min-h-dvh place-items-center bg-mist p-4">
      <div className="w-full max-w-sm rounded-ui border border-line bg-paper p-7">
        <p className="text-sm text-graphite">{s.brand_name}</p>
        <h1 className="mb-6 text-2xl font-bold tracking-tight">Panel de administración</h1>
        <LoginForm />
      </div>
    </main>
  );
}
