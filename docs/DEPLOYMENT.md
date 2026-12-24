# Publicación y mantenimiento

Primero dejá Supabase listo: [INSTALLATION.md, parte B](INSTALLATION.md#b-supabase-en-la-nube-gratis).

## Por qué Netlify y no Vercel

Los [términos de Vercel](https://vercel.com/legal/terms) limitan el plan gratuito Hobby a uso personal o no comercial, y una tienda es comercial. [Netlify](https://netlify.com/blog/introducing-netlify-free-plan) admite proyectos comerciales en su plan Free. El proyecto compila en ambos: si más adelante pagás Vercel, importás el repositorio, cargás las mismas variables y listo.

## Publicar en Netlify

1. Entrá a [app.netlify.com](https://app.netlify.com) con tu cuenta de GitHub, en el plan **Free**. No cargues tarjeta.
2. **Add new project → Import an existing project → GitHub** y elegí este repositorio, rama `main`. `netlify.toml` ya define el build.
3. Antes de desplegar, cargá las variables de [ENVIRONMENT.md](ENVIRONMENT.md): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` (esta como secreta).
4. **Deploy**. Vas a tener `https://NOMBRE.netlify.app` con HTTPS. El nombre se cambia en **Project configuration**.
5. En Supabase → **Authentication → URL Configuration**, poné esa dirección como *Site URL*.

El despliegue actual se subió sin conectar el repositorio: un push a `main` **no** publica. Para automatizarlo: **Project configuration → Build & deploy → Link repository**. Cambiar una variable también exige volver a desplegar.

Las cuentas gratuitas creadas desde el 30/10/2026 no pueden quitar el cartel [Powered by Netlify](https://docs.netlify.com/manage/projects/powered-by-netlify-badge/). La tienda le deja lugar abajo a la derecha (`--hud` en `app/layout.tsx`).

## Verificar

- [ ] La portada abre con HTTPS y muestra los productos.
- [ ] `/admin` sin sesión lleva a `/admin/login`, y podés ingresar. Si `/admin` da error 500, cambiá el comando de build a `npx next build --webpack` ([motivo](https://github.com/opennextjs/opennextjs-netlify/issues/3575)).
- [ ] Un pedido de prueba abre WhatsApp al número correcto y aparece en el panel como pendiente.
- [ ] Confirmarlo descuenta stock; cancelarlo lo restituye.
- [ ] `/sitemap.xml` y `/robots.txt` muestran tu dominio.
- [ ] Antes de vender: cargá tus productos, completá datos legales y eliminá los de demostración en **Configuración**.

Después, registrá el sitio en [Google Search Console](https://search.google.com/search-console) y enviá `/sitemap.xml`.

## Costos y límites

Costo actual: $0. Consultado en diciembre de 2026; confirmalo en cada sitio.

| Servicio | Plan gratuito | Al superarlo |
|---|---|---|
| [Netlify](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) | 300 créditos al mes. Un despliegue de producción usa 15, cada GB transferido 20, cada GB-hora de cómputo 10 y cada 10.000 solicitudes 2 | El sitio se **pausa** hasta el mes siguiente. No cobra |
| [Supabase](https://supabase.com/pricing) | 500 MB de base, 1 GB de archivos, 5 GB de transferencia, 2 proyectos activos | Restringe el proyecto. Se **pausa** tras una semana sin actividad |
| WhatsApp (`wa.me`) | Sin costo ni API | no aplica |
| GitHub | Repositorio y Actions gratuitos en repos públicos | no aplica |

Para estirar los créditos de Netlify, agrupá cambios: cada push a `main` es un despliegue de 15 créditos. Editar desde el panel no usa despliegues.

Alternativa gratuita si Netlify queda chico: cualquier servidor con Node.js 20.9 o superior (`npm run build` y `npm start`). Ahí el proxy inverso tiene que sobrescribir la cabecera `x-real-ip` con la IP real; si no, un visitante puede falsearla y esquivar los límites antiabuso. Cloudflare Workers no se eligió: su plan gratuito limita [CPU a 10 ms por solicitud](https://developers.cloudflare.com/workers/platform/limits/) y su soporte para `proxy.ts` es [experimental](https://github.com/opennextjs/opennextjs-cloudflare/pull/1309).

## Mantenimiento

**Copias de seguridad.** El plan gratuito de Supabase no las hace solo. Una vez por semana:

```bash
npx supabase db dump --data-only -f respaldo-datos.sql
```

Guardalas fuera del repositorio: contienen datos personales de clientes. Las fotos se descargan desde Storage.

**Cambios de base.** Nunca edites una migración aplicada. Creá otra con `npx supabase migration new nombre`, probala con `npm run db:reset` y publicala con `npx supabase db push`.

**Volver atrás.** En Netlify → **Deploys**, elegí uno anterior y **Publish deploy**. No revierte la base.

**Si Supabase se pausó.** Entrá a su panel y tocá **Restore project**.

**Actualizaciones.** `npm outdated`, actualizar, correr todas las pruebas y recién ahí desplegar.
