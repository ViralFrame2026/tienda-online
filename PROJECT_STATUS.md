# Estado del proyecto

**Fase actual:** desarrollo, integración y auditoría terminados. Falta publicar, que requiere cuentas del dueño.
**Última actualización:** 24/12/2026.
**Último commit estable:** el más reciente de `main` (`git log -1`).

## Terminado

| Área | Contenido |
|---|---|
| Tienda | Inicio, catálogo con filtros, búsqueda y orden, categorías, colecciones, ficha con galería y variantes, guía de talles, páginas legales editables, botón de arrepentimiento |
| Venta | Carrito persistente, cupones, control de precio y stock en el servidor, pedido registrado, mensaje de WhatsApp y copia manual |
| Panel | Resumen, pedidos, inventario con movimientos, productos, variantes, imágenes, categorías, colecciones, diseños, etiquetas, medidas, cupones, páginas, usuarios y configuración |
| Base | Esquema normalizado, RLS en todas las tablas, operaciones de stock atómicas, cuatro migraciones |
| Entrega | Documentación, CI de GitHub Actions y configuración de Netlify |

## Verificación

Corrida contra la compilación de producción y Supabase local.

| Prueba | Resultado |
|---|---|
| Lint y tipos | sin errores |
| Unitarias | 16 de 16 |
| Integración con PostgreSQL | 28 de 28 |
| Punta a punta | 21 casos en celular y 21 en escritorio, todos correctos |
| Compilación | correcta |
| Empaquetado para Netlify | termina bien; la función de borde no se pudo validar porque la red de desarrollo bloquea `edge.netlify.com` |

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

1. Dar acceso de escritura a GitHub y subir `main`.
2. Crear el proyecto de Supabase y el sitio de Netlify: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
3. Verificar en la URL real: ingreso al panel, compra completa y WhatsApp en un celular.
4. Cargar marca, productos y medidas reales, y borrar la demostración.
5. Hacer revisar los textos legales y la obligación de mostrar el precio sin impuestos nacionales.

## Integraciones pendientes

Supabase en la nube, Netlify y dominio propio. Ninguna está conectada. No hay avisos por email: los pedidos y arrepentimientos se ven en el panel.

## Límites conocidos

- No se probó en Safari, Firefox, celulares físicos ni con lector de pantalla.
- El stock exacto por variante es público: la tienda lo usa para limitar cantidades.
- El inventario se filtra en memoria: alcanza para miles de variantes, no para decenas de miles.
- El stock en lote se aplica variante por variante; si una falla, el panel dice cuál.
- Una imagen subida en un formulario que después se cancela queda guardada en Storage.

## Responsables

| Agente | Alcance |
|---|---|
| Orquestador | Arquitectura, base de datos, seguridad, carrito, pedidos, integración, documentación |
| Tienda | Interfaz pública, SEO |
| Panel, catálogo | Productos, variantes, medidas, cupones |
| Panel, operación | Pedidos, inventario, usuarios, configuración |
| QA y seguridad | Auditoría independiente |
