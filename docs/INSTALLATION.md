# Instalación

## A. Local, con Supabase en Docker

Requisitos: Node.js 20.9 o superior y Docker en ejecución.

```bash
npm ci
```

```bash
npm run db:start
```

Al terminar muestra `API_URL`, `PUBLISHABLE_KEY` y `SECRET_KEY`. Copiá `.env.example` como `.env.local` y completá las tres variables de Supabase con esos valores y `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.

```bash
npm run admin:create -- admin@ejemplo.com "Tu nombre"
```

La contraseña aparece una sola vez. Después:

```bash
npm run dev
```

La tienda queda en `http://localhost:3000` y el panel en `/admin/login`.

Para volver la base local a cero con los datos de demostración: `npm run db:reset`. **Borra todo lo local**; hay que crear de nuevo el administrador.

## B. Supabase en la nube (gratis)

1. Creá una cuenta y un proyecto en [supabase.com](https://supabase.com) con el plan **Free**. Región sugerida: São Paulo. Guardá la contraseña de la base.
2. Vinculá el repositorio. El identificador del proyecto está en su URL:

```bash
npx supabase login
```

```bash
npx supabase link --project-ref IDENTIFICADOR
```

3. Aplicá las migraciones. Con `--include-seed` también carga los productos de demostración:

```bash
npx supabase db push --include-seed
```

   Sin terminal: abrí **SQL Editor** y ejecutá en orden cada archivo de `supabase/migrations/` y, si querés la demostración, `supabase/seed.sql`.

4. En **Authentication → Sign In / Providers**, desactivá **Allow new users to sign up**. Aunque quede activo, un usuario nuevo nace sin rol y no accede a nada. En **Email**, dejá el mínimo de contraseña en 10 caracteres y activá **Require current password when updating**, si tu proyecto muestra esa opción.
5. En **Project Settings → API Keys** copiá la URL, la clave publicable y la secreta.
6. Creá el administrador con esas claves en `.env.local`:

```bash
npm run admin:create -- tu@correo.com "Tu nombre"
```

   Sin terminal: **Authentication → Users → Add user** y luego, en SQL Editor:

```sql
update public.profiles set role = 'admin', full_name = 'Tu nombre' where email = 'tu@correo.com';
```

Seguí con [DEPLOYMENT.md](DEPLOYMENT.md).

## Verificación

| Comando | Qué revisa |
|---|---|
| `npm run lint` y `npm run typecheck` | Calidad y tipos |
| `npm test` | Unidad: mensaje, formato, archivos |
| `npm run test:integration` | Stock, concurrencia, permisos. Solo contra Supabase local |
| `npm run build` | Compilación de producción |
| `npm run test:e2e` | Tienda, compra y panel en navegador. Requiere el build |
