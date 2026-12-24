# Variables de entorno

| Variable | Obligatoria | Pública | Descripción |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | sí | sí | URL del proyecto de Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | sí | sí | Clave publicable (`sb_publishable_…`) o `anon`. RLS limita lo que puede hacer |
| `SUPABASE_SERVICE_ROLE_KEY` | sí | **no** | Clave secreta (`sb_secret_…`) o `service_role`. Omite RLS: solo servidor |
| `NEXT_PUBLIC_SITE_URL` | con dominio propio | sí | URL final sin barra. En Netlify y Vercel se detecta sola |
| `ADMIN_PASSWORD` | no | **no** | Solo para `scripts/create-admin.mjs`, en la terminal. No se carga en el hosting |

Ejemplo sin secretos reales: [`.env.example`](../.env.example).

- En desarrollo van en `.env.local`, que git ignora.
- En producción se cargan en el panel del hosting. Marcá `SUPABASE_SERVICE_ROLE_KEY` como secreta.
- Las `NEXT_PUBLIC_*` se incorporan al compilar: si cambian, hay que volver a desplegar.
- Si la clave secreta se filtra, rotala en Supabase → Project Settings → API Keys, actualizá el hosting y redesplegá.

El número de WhatsApp, la marca, los colores y los textos no son variables: se editan en el panel.
