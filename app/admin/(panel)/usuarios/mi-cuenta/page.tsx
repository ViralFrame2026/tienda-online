import { MyPassword } from "@/components/admin/ops/users";
import { Card, PageHeader } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Mi contraseña" };
export default async function MyAccountPage() {
  const me = await requireStaff();
  return (
    <>
      <PageHeader back={{ href: "/admin", label: "Resumen" }} title="Mi contraseña" description={me.email} />
      <Card className="max-w-md"><MyPassword email={me.email} /></Card>
    </>
  );
}
