# Estado del proyecto

**Fase actual:** publicado en https://tienda-viralframe.netlify.app. Los pedidos por WhatsApp funcionan y el administrador está creado.
**Marca:** Ochava (provisoria: falta que el dueño la confirme y consulte el INPI). Se cambia desde el panel; `supabase/marca.sql` guarda los textos.
**Última actualización:** 26/12/2026.
**Último commit estable:** el más reciente de `main` (`git log -1`).

## Terminado

| Área | Contenido |
|---|---|
| Tienda | Inicio, catálogo con filtros, búsqueda y orden, categorías, colecciones, ficha con galería y variantes, guía de talles, páginas legales editables, botón de arrepentimiento |
| Venta | Carrito persistente, cupones, control de precio y stock en el servidor, pedido registrado, mensaje de WhatsApp y copia manual |
| Panel | Resumen, pedidos, inventario con movimientos, productos, variantes, imágenes, categorías, colecciones, diseños, etiquetas, medidas, cupones, páginas, usuarios y configuración |
| Base | Esquema normalizado, RLS en todas las tablas, operaciones de stock atómicas, cinco migraciones |
| Difusión | `/catalogo.xml` para Google Merchant Center y Meta, datos estructurados de tienda, producto y preguntas frecuentes, sitemap |
| Operación | Exportación de pedidos a Excel y control diario automático de la tienda publicada (`.github/workflows/control-diario.yml`) |
| Entrega | Documentación, CI de GitHub Actions y configuración de Netlify |

## Verificación

Corrida contra la compilación de producción y Supabase local.

| Prueba | Resultado |
|---|---|
| Lint y tipos | sin errores |
| Unitarias | 23 de 23 |
| Integración con PostgreSQL | 29 de 29 |
| Punta a punta | 25 casos: los mismos en celular y escritorio (Chrome), iPhone (WebKit) y Firefox |
| Compilación | correcta |
| Empaquetado para Netlify | desplegado y funcionando |
| Sitio público | páginas, redirección de `/admin`, sitemap y carrito correctos en 320 px, celular y escritorio |
| Base en la nube | idéntica a la local en funciones, columnas, restricciones, políticas y permisos; sin sesión, pedidos, usuarios y cupones están cerrados |

## Auditoría independiente

La hizo un agente que no participó del desarrollo. No encontró bloqueantes. Todo lo hallado quedó corregido:

| Gravedad | Hallazgo | Solución |
|---|---|---|
| Alta | Borrar la demostración podía eliminar una venta real con un artículo demo | No se mezclan en un mismo pedido |
| Media | El precio podía cambiar al finalizar sin aviso | Se compara con el total que vio el cliente |
| Media | Cupones adivinables sin límite al crear pedidos | Mismo límite en ambos caminos |
| Media | El máximo de usos de un cupón se superaba al confirmar | Se controla en la confirmación |
| Media | Con la sesión vencida, el panel culpaba a la conexión | Mensaje propio, sin perder lo escrito |
| Baja | Título tapado, botón flotante sobre controles, enlace roto, cabecera falsificable en servidor propio | Corregidos; el último, documentado |

### Segunda revisión (26/12/2026)

Dos agentes independientes, uno de seguridad y otro de experiencia de compra. Sin hallazgos graves de seguridad. Corregido:

| Gravedad | Hallazgo | Solución |
|---|---|---|
| Alta | Buscar «remera negra» o «buzo gris» no daba resultados | La búsqueda entiende colores (género y plural) y talles |
| Alta | En el celular, la foto empujaba nombre y talle fuera de pantalla | Foto más baja; el botón dice «Elegir talle» y los talles se marcan |
| Alta | Categorías vacías en el menú | Aparecen cuando tienen productos |
| Alta | Carrito largo antes del botón de compra | Dirección y cupón plegados |
| Media | El botón de WhatsApp tapaba precios; tabla de medidas cortada | Se corre al bajar; tabla ajustada |
| Media | En un teléfono lento, lo escrito en la ficha del panel antes de terminar de cargar no se guardaba | Los campos se habilitan cuando la página está lista |
| Baja | Límites evitables rotando direcciones IPv6; error 500 con un cupón mal formado | Se cuenta por red; se valida |

Además se agregó un freno propio a la prueba de contraseñas y la cookie de sesión dejó de ser legible por scripts.

## Pendiente (requiere al dueño)

1. Confirmar la marca y consultar el INPI (clase 25).
2. Verificar en la URL real, con un celular: ingreso al panel y envío del mensaje de WhatsApp. La compra ya se probó con navegador automático.
3. Cargar marca, productos y medidas reales, y borrar la demostración.
4. Hacer revisar los textos legales y la obligación de mostrar el precio sin impuestos nacionales.

## Integraciones pendientes

Dominio propio y despliegue automático desde GitHub (hoy cada publicación se sube a mano). No hay avisos por email: los pedidos y arrepentimientos se ven en el panel.

## Límites conocidos

- Se aceptan 15 pedidos por hora desde una misma conexión. Las redes móviles comparten direcciones: antes de una campaña grande conviene subirlo (`create_order`).
- GitHub desactiva el control diario tras 60 días sin cambios en el repositorio; se reactiva desde **Actions**.
- El plan gratuito de Netlify muestra el cartel «Powered by Netlify». El diseño le reserva lugar; solo se quita con un plan pago.
- No se probó en celulares físicos ni con lector de pantalla.
- El stock exacto por variante es público: la tienda lo usa para limitar cantidades.
- El inventario se filtra en memoria: alcanza para miles de variantes, no para decenas de miles.
- Una imagen subida en un formulario que después se cancela queda guardada en Storage.

## Responsables

| Agente | Alcance |
|---|---|
| Orquestador | Arquitectura, base de datos, seguridad, carrito, pedidos, integración, documentación |
| Tienda | Interfaz pública, SEO |
| Panel, catálogo | Productos, variantes, medidas, cupones |
| Panel, operación | Pedidos, inventario, usuarios, configuración |
| QA y seguridad | Auditoría independiente |
