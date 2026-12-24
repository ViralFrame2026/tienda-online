# Tienda online de ropa con ventas por WhatsApp

Catálogo con variantes y stock, carrito y panel de administración. La web no cobra: arma el pedido, lo registra y abre WhatsApp con el resumen para que el cliente lo envíe. El stock se descuenta cuando alguien del equipo confirma la venta.

**Tecnologías:** Next.js 16, React 19, TypeScript estricto, Tailwind CSS 4, Supabase (PostgreSQL, Auth, Storage).

## Empezar

Necesitás Node.js 20.9 o superior y Docker.

```bash
npm install
```

```bash
npx supabase start
```

```bash
cp .env.example .env.local
```

Completá `.env.local` con la URL y las claves que mostró `supabase start` y seguí [docs/INSTALLATION.md](docs/INSTALLATION.md) para crear el primer administrador.

```bash
npm run dev
```

La tienda queda en <http://localhost:3000> y el panel en <http://localhost:3000/admin>.

## Documentación

| Archivo | Para qué |
|---|---|
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | Instalar y configurar Supabase |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | Publicar gratis, límites y copias de seguridad |
| [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md) | Variables de entorno |
| [docs/ADMIN_GUIDE.md](docs/ADMIN_GUIDE.md) | Usar el panel, sin conocimientos técnicos |
| [docs/architecture/ARCHITECTURE.md](docs/architecture/ARCHITECTURE.md) | Arquitectura, base de datos y permisos |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Estado actual y pendientes |

## Verificar

```bash
npm run check
```

Corre lint, tipos, pruebas unitarias y compilación. Las otras dos necesitan Supabase local; la última también la compilación:

```bash
npm run test:integration
```

```bash
npm run test:e2e
```

La primera vez, `npx playwright install chromium` descarga el navegador de las pruebas.

## Estructura

```
app/(store)/     Tienda pública
app/admin/       Panel
components/      Interfaz: ui, store, cart, admin
lib/             Reglas, consultas y clientes de Supabase
supabase/        Migraciones y datos de demostración
tests/           Unitarias, integración y punta a punta
```

## Datos de demostración

`supabase/seed.sql` carga cinco productos ficticios, rotulados como demostración en toda la tienda. Se borran juntos desde **Configuración → Datos de demostración**. Sus fotos, en `public/demo`, son de [Unsplash](https://unsplash.com/license).
