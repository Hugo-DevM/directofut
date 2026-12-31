import "../setup-env";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Falta ${name} en .env.local — necesario para correr las pruebas de integración/E2E contra el proyecto Supabase real.`,
    );
  }
  return value;
}

const SUPABASE_URL = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const SUPABASE_ANON_KEY = requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
const SUPABASE_SERVICE_ROLE_KEY = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

export const TEST_PASSWORD = "TestPassword123!";

// Supabase rechaza explícitamente dominios reservados como example.com al
// registrarse; gmail.com no verifica buzón al crear la cuenta, solo el
// formato del dominio, así que sirve para correos de prueba desechables.
export function uniqueEmail(prefix: string): string {
  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}.${stamp}@gmail.com`;
}

export function adminClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
}

export function anonClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

/**
 * Crea un usuario ya confirmado (sin pasar por signUp() ni por el envío real
 * de correo de Supabase, que tiene un límite de tasa muy bajo en el SMTP
 * compartido gratuito) e inicia sesión con un cliente anon, listo para
 * ejercitar RLS/RPCs como lo haría la app.
 */
export async function createSignedInTestUser(
  emailPrefix: string,
  metadata: Record<string, unknown> = {},
) {
  const admin = adminClient();
  const email = uniqueEmail(emailPrefix);

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: TEST_PASSWORD,
    email_confirm: true,
    user_metadata: metadata,
  });

  if (error || !data.user) {
    throw new Error(`No se pudo crear el usuario de prueba: ${error?.message}`);
  }

  const client = anonClient();
  const { error: signInError } = await client.auth.signInWithPassword({
    email,
    password: TEST_PASSWORD,
  });

  if (signInError) {
    // El usuario ya quedó creado en Supabase aunque el login falle (p. ej.
    // por el rate limit de auth); si no lo borramos aquí, queda huérfano en
    // el proyecto real porque quien llama nunca recibe un userId que registrar
    // para su propia limpieza en afterEach.
    await admin.auth.admin.deleteUser(data.user.id);
    throw new Error(`No se pudo iniciar sesión de prueba: ${signInError.message}`);
  }

  return { userId: data.user.id, email, client };
}

export async function deleteTestUser(userId: string) {
  const admin = adminClient();
  await admin.auth.admin.deleteUser(userId);
}
