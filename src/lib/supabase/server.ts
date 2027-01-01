import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

export async function createClient() {
  // El cliente de Supabase valida la sesión guardada en cookies de forma
  // síncrona (lee el reloj para comprobar la expiración del JWT) — sin esta
  // señal explícita, Cache Components intenta prerenderizar esta llamada y
  // la rechaza con "unstable value Date.now()" aunque `cookies()` ya sea
  // dinámico. `connection()` le dice a Next que deje de intentarlo: el
  // resto de la función siempre corre por petición, nunca en el prerender.
  await connection();
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options);
            }
          } catch {
            // Se llama desde un Server Component sin poder escribir cookies;
            // el proxy ya se encarga de refrescar la sesión en ese caso.
          }
        },
      },
    },
  );
}
