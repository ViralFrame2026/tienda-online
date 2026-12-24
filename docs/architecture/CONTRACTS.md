# Contratos entre módulos

## Fuente de verdad
PostgreSQL. Precio, stock, totales y estados se calculan en `supabase/migrations/*_functions.sql`. El navegador solo envía `variantId` y `quantity`.

## Capas
| Capa | Archivo | Uso |
|---|---|---|
| Lectura pública | `lib/catalog.ts` | Cliente anónimo + RLS, caché 60 s con etiqueta `store` |
| Escritura pública | `app/(store)/actions.ts` | `quoteCart`, `createOrder`, `subscribe`, `requestWithdrawal` (service role + límite de frecuencia) |
| Páginas del panel | `requireStaff(role?)` + `sessionClient()` | Sesión del usuario + RLS |
| Escritura del panel | `staffAction(role, fn)` en archivos `"use server"` | Verifica rol, traduce errores, invalida `store` |
| Carrito | `useCart()` de `components/cart/cart-provider.tsx` | localStorage |
| Mensaje | `lib/whatsapp.ts` | Puro, con pruebas |

## Reglas
1. En el panel, desempaquetar toda respuesta de Supabase con `must()`. Validar con zod dentro de `staffAction`.
2. Nunca usar `serviceClient()` en el panel, salvo alta de usuarios en Auth.
3. Stock: solo por `adjust_stock`, `confirm_order` y `cancel_order`. No hay permiso UPDATE sobre `stock`.
4. Pedidos: solo por funciones (`confirm_order`, `advance_order`, `cancel_order`, `register_payment`, `update_order_details`).
5. `staffAction` solo se usa en Server Actions (usa `updateTag`).
6. Interfaz en español rioplatense (voseo). Importes con `formatARS`, fechas con `formatDate*`.

## Propiedad de archivos durante la construcción
| Rol | Rama | Archivos |
|---|---|---|
| Arquitectura, BD, carrito, WhatsApp | `main` | `lib/*`, `supabase/*`, `components/ui/*`, `components/cart/*`, `app/(store)/carrito`, `app/(store)/pedido`, `tests/*`, docs |
| Frontend, UX y SEO | `feat/tienda` | resto de `app/(store)`, `components/store/*`, `app/sitemap.ts`, `app/robots.ts`, `app/not-found.tsx`, `app/error.tsx` |
| Panel: catálogo | `feat/panel-catalogo` | `app/admin/(panel)/{productos,destacados,categorias,colecciones,disenos,etiquetas,talles-y-colores,medidas,cupones}`, `components/admin/catalog/*`, `lib/admin/catalog*` |
| Panel: operación | `feat/panel-operacion` | `app/admin/(panel)/{page.tsx,pedidos,inventario,arrepentimientos,paginas,suscriptores,usuarios,configuracion}`, `components/admin/ops/*`, `lib/admin/ops*` |
| Seguridad y QA | `main` | Auditoría posterior, `tests/*` |
