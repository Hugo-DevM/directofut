import { Panel } from "@/components/dashboard/ui";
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
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
        {team?.name}
      </h1>
      <Panel>
        <p className="text-zinc-700">
          {team?.description ??
            "Todavía no hay jugadores ni inscripciones a torneos — eso llega en la siguiente fase."}
        </p>
      </Panel>
    </div>
  );
}
