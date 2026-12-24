import { PageEditor } from "@/components/admin/ops/page-editor";
import { PageHeader } from "@/components/admin/ui";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Nueva página" };
export default async function NewPage() {
  await requireStaff("admin");
  return <><PageHeader back={{ href: "/admin/paginas", label: "Páginas" }} title="Nueva página" /><PageEditor /></>;
}
