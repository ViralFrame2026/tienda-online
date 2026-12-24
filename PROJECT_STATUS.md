# Estado del proyecto

**Fase actual:** publicado en https://tienda-viralframe.netlify.app. Falta la clave privada de Supabase en Netlify: sin ella se ve el catálogo, pero no se generan pedidos ni se ingresa al panel.
**Última actualización:** 24/12/2026.
**Último commit estable:** el más reciente de `main` (`git log -1`).

## Terminado

| Área | Contenido |
|---|---|
| Tienda | Inicio, catálogo con filtros, búsqueda y orden, categorías, colecciones, ficha con galería y variantes, guía de talles, páginas legales editables, botón de arrepentimiento |
| Venta | Carrito persistente, cupones, control de precio y stock en el servidor, pedido registrado, mensaje de WhatsApp y copia manual |
| Panel | Resumen, pedidos, inventario con movimientos, productos, variantes, imágenes, categorías, colecciones, diseños, etiquetas, medidas, cupones, páginas, usuarios y configuración |
| Base | Esquema normalizado, RLS en todas las tablas, operaciones de stock atómicas, cinco migraciones |
| Entrega | Documentación, CI de GitHub Actions y configuración de Netlify |

## Verificación

Corrida contra la compilación de producción y Supabase local.

| Prueba | Resultado |
|---|---|
| Lint y tipos | sin errores |
| Unitarias | 16 de 16 |
| Integración con PostgreSQL | 29 de 29 |
| Punta a punta | 88 de 88: los mismos 22 casos en celular y escritorio (Chrome), iPhone (WebKit) y Firefox |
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

Además se agregó un freno propio a la prueba de contraseñas y la cookie de sesión dejó de ser legible por scripts.

## Pendiente (requiere al dueño)

1. Cargar `SUPABASE_SERVICE_ROLE_KEY` en Netlify, crear el usuario administrador y cerrar el registro público en Supabase: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
2. Verificar en la URL real: ingreso al panel, compra completa y WhatsApp en un celular.
3. Cargar marca, productos y medidas reales, y borrar la demostración.
4. Hacer revisar los textos legales y la obligación de mostrar el precio sin impuestos nacionales.

## Integraciones pendientes

Dominio propio y despliegue automático desde GitHub (hoy cada publicación se sube a mano). No hay avisos por email: los pedidos y arrepentimientos se ven en el panel.

## Límites conocidos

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
