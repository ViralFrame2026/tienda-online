import { CartDrawer } from "@/components/cart/cart-drawer";
import { CartProvider } from "@/components/cart/cart-provider";
import { Footer } from "@/components/store/footer";
import { getCatalogIndex, inCategory } from "@/components/store/data";
import { Header } from "@/components/store/header";
import { WhatsAppFloat } from "@/components/store/whatsapp-float";
import { ToastProvider } from "@/components/ui/toast";
import { getCategories, getPages, getSettings } from "@/lib/catalog";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [settings, all, index, pages] = await Promise.all([getSettings(), getCategories(), getCatalogIndex(), getPages()]);
  // Una categoría aparece en el menú recién cuando tiene productos.
  const categories = all.filter((c) => index.some((p) => inCategory(p, c)));
  return (
    <ToastProvider>
      <CartProvider>
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-ui focus:bg-ink focus:px-5 focus:py-3 focus:font-semibold focus:text-on-ink">Saltar al contenido</a>
        <div className="store-frame flex min-h-dvh flex-col">
          <Header settings={settings} categories={categories} />
          <main id="contenido" tabIndex={-1} className="flex-1 outline-none">{children}</main>
          <WhatsAppFloat number={settings.whatsapp_number} text={settings.whatsapp_float_message} />
          <Footer settings={settings} categories={categories} pages={pages} />
        </div>
        <CartDrawer />
      </CartProvider>
    </ToastProvider>
  );
}
