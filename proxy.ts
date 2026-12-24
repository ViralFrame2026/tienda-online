import { createServerClient } from "@supabase/ssr";
import { SESSION_COOKIE } from "@/lib/env";
import { NextResponse, type NextRequest } from "next/server";

/** Renueva la sesión del panel y corta el paso a visitantes. El control real de rol está en lib/auth.ts, lib/action.ts y RLS. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookieOptions: SESSION_COOKIE,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await db.auth.getUser();
  // Una acción del panel responde ella misma que la sesión venció (staffAction); redirigirla mostraría un error de conexión.
  const isAction = request.method === "POST" && request.headers.has("next-action");
  if (!data.user && !isAction && request.nextUrl.pathname !== "/admin/login") {
    return NextResponse.redirect(new URL("/admin/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
