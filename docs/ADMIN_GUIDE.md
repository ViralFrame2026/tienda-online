# Guía del administrador

## Ingresar

Entrá a `https://TU-SITIO/admin/login` con tu email y contraseña. No existe registro público: la primera cuenta se crea con [`npm run admin:create`](INSTALLATION.md) y las demás en **Usuarios**. Para cambiar tu clave usá **Mi contraseña**, al pie del menú.

| Rol | Puede |
|---|---|
| Administrador | Todo |
| Empleado | Pedidos, inventario y arrepentimientos. Ve los productos sin modificarlos |

Si alguien deja el equipo, desactivalo en **Usuarios**: pierde el acceso en el momento.

## Antes de empezar a vender

1. **Configuración:** nombre, logo, colores, WhatsApp, redes, razón social y CUIT.
2. **Páginas:** revisá cada texto. Las políticas son una base redactada según la normativa argentina, no asesoramiento legal: hacelas revisar por un profesional.
3. **Medidas:** reemplazá las tablas de ejemplo por las reales y destildá **Son medidas de ejemplo**.
4. **Productos:** cargá los tuyos.
5. **Configuración → Datos de demostración:** borralos. También elimina sus pedidos de prueba. La tienda no deja mezclar demostración y mercadería real en un mismo pedido, así que tus ventas no se tocan.

## Crear un producto

1. **Productos → Nuevo**. Completá nombre, categoría, diseño, guía de medidas, descripción, composición y cuidados. Se guarda como borrador.
2. **Fotos:** subí varias juntas. La primera es la portada; reordenalas con las flechas. Se achican solas. Si asociás una foto a un color, la tienda la muestra al elegirlo.
3. **Variantes:** marcá colores y talles y generá las combinaciones. Cada una recibe un SKU propio, que podés cambiar.
4. **Stock:** cargalo por variante o para varias a la vez, con un motivo.
5. Cambiá el estado a **Publicado**. Hace falta al menos una foto y una variante activa.

**Próximo ingreso** muestra el producto sin permitir comprarlo. **Archivado** lo saca de la tienda y conserva sus datos. **Duplicar** crea un borrador con las mismas variantes y stock en cero.

Un producto con pedidos en curso no se puede eliminar: archivalo.

## Precios y descuentos

- Escribí los importes en pesos, sin centavos: `25000` o `25.000`.
- **Precio promocional** debe ser menor al de lista. **% de descuento** lo calcula por vos. Podés ponerle fecha de inicio y fin.
- Con una promoción vigente, el producto entra solo en **Ofertas**. Si lo marcás como **Nuevo**, entra en **Nuevos ingresos**.
- **Cupones:** porcentaje o importe fijo, con mínimo, fechas y cantidad de usos. El uso se cuenta al confirmar la venta. Si varios pedidos pendientes traen un cupón que ya se agotó, el panel no deja confirmar hasta que subas el máximo o canceles.

## Talles, colores y medidas

- **Talles y colores** define las opciones disponibles para todos los productos.
- **Guías de medidas:** creá una por tipo de prenda, elegí qué se mide y cargá los centímetros por talle. Después asignala en cada producto.

## Stock

| Situación | ¿Cambia el stock? |
|---|---|
| Alguien agrega al carrito, genera el pedido o abre WhatsApp | No |
| Confirmás la venta | Baja, una sola vez |
| Cancelás una venta confirmada | Vuelve, si dejás marcado **Devolver las unidades al stock** |
| Ajustás desde **Inventario** | Sí, con motivo |

En **Inventario** podés fijar lo contado, sumar o restar. **Movimientos** muestra quién cambió qué, cuándo y por qué. También se exporta a CSV para Excel.

## Pedidos

1. El cliente genera el pedido: aparece como **Pendiente de confirmación** y te llega el WhatsApp con el mismo número. Si no te llega el mensaje, el cliente no lo envió; podés escribirle desde el pedido si dejó su teléfono.
2. Coordiná pago y entrega por chat.
3. Abrí el pedido y tocá **Confirmar venta**. Recién ahí se descuenta el stock. Si no alcanza, el panel dice qué falta y no descuenta nada.
4. **Registrar pago** cuando lo recibas, con importe, medio y fecha. Solo eso cuenta como ingreso.
5. Avanzá el estado: en preparación, listo para entregar, enviado, entregado. En **Envío** cargá transporte, seguimiento y costo, que se suma al total.
6. **Cancelar pedido** exige un motivo y no se puede deshacer.

Los artículos y precios de un pedido no se editan. Si el cliente cambia de idea, cancelalo y que genere otro.

**Exportar a Excel** baja los pedidos que estás viendo, con los filtros aplicados. Sirve para el contador.

## Aparecer en Google e Instagram

La tienda publica un catálogo que se actualiza solo. La dirección está en **Configuración → Buscadores**. Cargala una vez en:

- **Google Merchant Center**, como feed de productos: habilita las fichas gratuitas de Google.
- **Administrador de ventas de Meta → Catálogo → Feed de datos**: permite etiquetar prendas en Instagram y Facebook.

Las dos cuentas son gratuitas y cada plataforma decide si aprueba la tienda. Los productos de demostración no se incluyen.

## Portada

No repite prendas: si una oferta o una colección ya se vio arriba en **Recién llegados**, esa sección se achica o se oculta. Con más productos aparecen todas.

## Arrepentimientos

La ley permite revocar una compra a distancia dentro de los 10 días corridos. Las solicitudes del botón de la tienda llegan acá con un código de trámite. **La tienda no envía avisos automáticos: revisá esta sección todos los días**, respondé y marcala como resuelta.

## Problemas frecuentes

| Problema | Qué revisar |
|---|---|
| Un producto no aparece | Que esté publicado. Los borradores y archivados no se ven |
| No deja comprar un talle | Que la variante esté activa y con stock |
| El WhatsApp llega a otro número | **Configuración → WhatsApp** y probá el enlace |
| Un cambio no se ve | Actualizá la página. Los cambios del panel se publican al instante |
