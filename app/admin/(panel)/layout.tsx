import { AdminNav } from "@/components/admin/nav";
import { ToastProvider } from "@/components/ui/toast";
import { requireStaff } from "@/lib/auth";
import { getSettings } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [staff, settings] = await Promise.all([requireStaff(), getSettings()]);
  return (
    <ToastProvider>
      <div className="min-h-dvh bg-mist lg:flex">
        <AdminNav role={staff.role} name={staff.name} brand={settings.brand_name} />
        <main id="contenido" className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </ToastProvider>
  );
}
