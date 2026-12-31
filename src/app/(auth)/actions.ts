"use server";

import { redirect } from "next/navigation";

import { completePendingSignup } from "@/lib/auth/complete-pending-signup";
import { createClient } from "@/lib/supabase/server";
import {
  loginSchema,
  registerCaptainSchema,
  registerOrganizerSchema,
} from "@/lib/validations/auth";

export type AuthActionState = { error: string } | null;

export async function signUpOrganizer(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerOrganizerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    organizationName: formData.get("organizationName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { fullName, email, password, organizationName } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        pending_organization_name: organizationName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session && data.user) {
    const destination = await completePendingSignup(supabase, data.user);
    redirect(destination ?? "/dashboard");
  }

  redirect("/registro/revisa-tu-correo");
}

export async function signUpCaptain(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = registerCaptainSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    teamName: formData.get("teamName"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const { fullName, email, password, teamName } = parsed.data;
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        pending_team_name: teamName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (data.session && data.user) {
    const destination = await completePendingSignup(supabase, data.user);
    redirect(destination ?? "/mi-equipo");
  }

  redirect("/registro/revisa-tu-correo");
}

export async function signIn(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    return { error: "Correo o contraseña incorrectos." };
  }

  const pendingDestination = await completePendingSignup(supabase, data.user);
  if (pendingDestination) {
    redirect(pendingDestination);
  }

  const [{ data: membership }, { data: team }] = await Promise.all([
    supabase
      .from("organization_members")
      .select("id")
      .limit(1)
      .maybeSingle(),
    supabase
      .from("teams")
      .select("id")
      .eq("captain_id", data.user.id)
      .limit(1)
      .maybeSingle(),
  ]);

  if (membership) {
    redirect("/dashboard");
  }
  if (team) {
    redirect("/mi-equipo");
  }
  redirect("/");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
