"use server";

import { revalidatePath } from "next/cache";

import { createClient } from "@/lib/supabase/server";
import { playerSchema } from "@/lib/validations/player";

export type PlayerFormState = { error: string } | null;

export async function savePlayer(
  teamId: string,
  memberId: string | null,
  _prevState: PlayerFormState,
  formData: FormData,
): Promise<PlayerFormState> {
  const parsed = playerSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    jerseyNumber: formData.get("jerseyNumber"),
    position: formData.get("position"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  if (parsed.data.jerseyNumber === undefined) {
    return { error: "Elige un número." };
  }
  const jerseyNumber = parsed.data.jerseyNumber;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Debes iniciar sesión." };
  }

  // Único entre activos del equipo — cinturón y tirantes: esta misma regla
  // se revisa también en el cliente para feedback inmediato, pero el
  // servidor manda.
  let clashQuery = supabase
    .from("team_members")
    .select("id")
    .eq("team_id", teamId)
    .eq("status", "activo")
    .eq("jersey_number", jerseyNumber);
  if (memberId) {
    clashQuery = clashQuery.neq("id", memberId);
  }
  const { data: clashing } = await clashQuery.maybeSingle();

  if (clashing) {
    return { error: `El número ${jerseyNumber} ya lo trae otro jugador activo.` };
  }

  if (memberId) {
    const { data: member } = await supabase
      .from("team_members")
      .select("player_id")
      .eq("id", memberId)
      .maybeSingle();

    if (!member) {
      return { error: "No se encontró al jugador." };
    }

    const { error: playerError } = await supabase
      .from("players")
      .update({ first_name: parsed.data.firstName, last_name: parsed.data.lastName })
      .eq("id", member.player_id);

    if (playerError) {
      return { error: "No se pudo guardar al jugador." };
    }

    const { error: memberError } = await supabase
      .from("team_members")
      .update({ jersey_number: jerseyNumber, position: parsed.data.position ?? null })
      .eq("id", memberId);

    if (memberError) {
      return { error: "No se pudo guardar al jugador." };
    }
  } else {
    const { data: player, error: playerError } = await supabase
      .from("players")
      .insert({
        captain_id: user.id,
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
      })
      .select("id")
      .single();

    if (playerError || !player) {
      return { error: "No se pudo registrar al jugador." };
    }

    const { error: memberError } = await supabase.from("team_members").insert({
      team_id: teamId,
      player_id: player.id,
      jersey_number: jerseyNumber,
      position: parsed.data.position ?? null,
    });

    if (memberError) {
      return { error: "No se pudo agregar al jugador al equipo." };
    }
  }

  revalidatePath("/mi-equipo/jugadores");
  revalidatePath("/mi-equipo");
  return null;
}

export async function setPlayerStatus(
  teamMemberId: string,
  status: "activo" | "baja",
) {
  const supabase = await createClient();

  await supabase
    .from("team_members")
    .update({ status })
    .eq("id", teamMemberId);

  revalidatePath("/mi-equipo/jugadores");
  revalidatePath("/mi-equipo");
}
