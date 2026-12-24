# Arquitectura

```
Navegador ──► Next.js (Netlify) ──► Supabase
  carrito        páginas ISR           PostgreSQL: reglas, RLS, transacciones
  localStorage   Server Actions        Auth: personal del panel
      │          panel /admin          Storage: fotos (bucket "media")
      └──► wa.me (el cliente envía el mensaje)
```

## Módulos

| Módulo | Dónde | Responsabilidad |
|---|---|---|
| Catálogo público | `app/(store)`, `lib/catalog.ts`, vista `catalog_products` | Lectura anónima con RLS, caché de 60 s |
| Carrito y pedido | `components/cart`, `app/(store)/actions.ts`, `create_order` | Recalcular precios y stock, crear el pedido pendiente |
| WhatsApp | `lib/whatsapp.ts`, `lib/order-view.ts` | Mensaje y enlace `wa.me` |
| Panel | `app/admin/(panel)`, `lib/action.ts`, `lib/auth.ts` | Operación diaria por rol |
| Base de datos | `supabase/migrations` | Fuente de verdad |

## Ciclo de vida de un pedido

`pendiente → confirmado → en preparación → listo → enviado → entregado`, y `cancelado` desde cualquiera de ellos.

| Evento | Función | Stock |
|---|---|---|
| Agregar al carrito o abrir WhatsApp | ninguna | no cambia |
| Finalizar compra | `create_order` | no cambia, solo se controla |
| Confirmar venta | `confirm_order` | descuenta, una sola vez |
| Cancelar venta confirmada | `cancel_order` | restituye si se elige, una sola vez |
| Conteo o reposición | `adjust_stock` | cambia, con motivo |

`confirm_order` bloquea el pedido y sus variantes en orden fijo, controla todas las líneas y recién entonces descuenta. Si falta una, no se descuenta ninguna. Un índice único por pedido, variante y tipo impide repetir el movimiento aunque se saltee la función.

## Roles y permisos

| Recurso | Visitante | Empleado | Administrador |
|---|---|---|---|
| Productos publicados, taxonomía visible, configuración, páginas | lee | lee | lee y escribe |
| Borradores y variantes inactivas | no | lee | lee y escribe |
| Stock | lee | por función | por función |
| Pedidos, direcciones, historial, movimientos | no | lee, opera por función | lee, opera por función |
| Solicitudes de arrepentimiento | crea vía servidor | lee, resuelve | lee, resuelve |
| Cupones, suscriptores | no | no | lee y escribe / elimina |
| Usuarios y roles | no | lee | por función |
| Archivos | ve por URL | ve por URL | sube y borra |

El permiso se verifica en tres lugares: `proxy.ts` (sesión), `requireStaff`/`staffAction` (rol) y PostgreSQL (RLS, permisos por columna y control dentro de cada función). El tercero alcanza por sí solo.

## Decisiones

1. **Netlify en lugar de Vercel.** Los [términos de Vercel](https://vercel.com/legal/terms) limitan el plan Hobby a uso personal o no comercial. [Netlify](https://netlify.com/blog/introducing-netlify-free-plan) admite proyectos comerciales en el plan gratuito. El código funciona en ambos.
2. **Importes en pesos enteros.** Evita errores de redondeo.
3. **Pedidos por el servidor con clave secreta.** El navegador no puede llamar `create_order`; así el límite por visitante no se puede esquivar.
4. **Idempotencia.** Cada intento lleva un UUID. Reintentar o hacer doble clic devuelve el mismo pedido.
5. **Clientes sin cuenta.** El pedido se consulta con un enlace privado (UUID aleatorio). `customer_addresses` guarda la dirección de cada pedido.
6. **CSP con `unsafe-inline` en scripts.** Un nonce obligaría a renderizar cada página en cada visita. Se compensa sin HTML de usuario (Markdown sin HTML) y con `connect-src 'self'`.
7. **`Ofertas` y `Nuevos ingresos` son categorías calculadas** a partir del precio promocional vigente y de la marca "nuevo".
8. **Datos de demostración marcados** con `is_demo`: insignia visible, fuera del sitemap, sin datos estructurados y con borrado en un paso.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Supabase pausa proyectos gratuitos sin actividad por una semana | Reactivar desde su panel; ver `docs/DEPLOYMENT.md` |
| Supabase gratuito no incluye copias automáticas | Exportación periódica documentada |
| Pedidos falsos | Límite de 15 por hora y visitante; no reservan stock |
| `proxy.ts` en Netlify tuvo [errores de empaquetado](https://github.com/opennextjs/opennextjs-netlify/issues/3575) con algunas versiones de Next | Build de Netlify probado con la versión fijada; alternativa `next build --webpack` |
