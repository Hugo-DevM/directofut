import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function MiEquipoPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("name, description")
    .eq("captain_id", user!.id)
    .limit(1)
    .maybeSingle();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-2xl text-[var(--color-forest)]">
        {team?.name}
      </h1>
      <p className="text-[var(--foreground)]/70">
        {team?.description ??
          "Todavía no hay jugadores ni inscripciones a torneos — eso llega en la siguiente fase."}
      </p>
    </div>
  );
}
