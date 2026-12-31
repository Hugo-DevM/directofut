import { EmptyState, Panel, Pill } from "@/components/dashboard/ui";
import { createClient } from "@/lib/supabase/server";

import { setPlayerStatus } from "./actions";
import { AddPlayerForm } from "./add-player-form";

export const instant = false;

type PlayerInfo = {
  first_name: string;
  last_name: string;
  jersey_number: number | null;
  position: string | null;
} | null;

export default async function JugadoresPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: team } = await supabase
    .from("teams")
    .select("id, name")
    .eq("captain_id", user!.id)
    .limit(1)
    .maybeSingle();

  if (!team) {
    return null;
  }

  const { data: members } = await supabase
    .from("team_members")
    .select(
      "id, status, players(first_name, last_name, jersey_number, position)",
    )
    .eq("team_id", team.id)
    .order("created_at", { ascending: false });

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-grass uppercase">
            {team.name}
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-forest uppercase">
            Jugadores
          </h1>
        </div>

        {members?.length === 0 ? (
          <EmptyState>Todavía no hay jugadores.</EmptyState>
        ) : (
          <Panel className="p-0">
            <ul className="divide-y divide-zinc-100">
              {members?.map((member) => {
                const player = member.players as unknown as PlayerInfo;
                const nextStatus = member.status === "activo" ? "baja" : "activo";

                return (
                  <li
                    key={member.id}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <span className="flex items-center gap-2 font-semibold text-forest">
                      {player?.first_name} {player?.last_name}
                      {player?.jersey_number != null
                        ? ` · #${player.jersey_number}`
                        : ""}
                      {player?.position ? ` · ${player.position}` : ""}
                      {member.status === "baja" ? <Pill tone="red">Baja</Pill> : null}
                    </span>
                    <form action={setPlayerStatus.bind(null, member.id, nextStatus)}>
                      <button
                        type="submit"
                        className="text-sm font-semibold text-grass underline underline-offset-4"
                      >
                        {member.status === "activo" ? "Dar de baja" : "Reactivar"}
                      </button>
                    </form>
                  </li>
                );
              })}
            </ul>
          </Panel>
        )}
      </section>

      <Panel className="flex flex-col gap-4">
        <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-forest uppercase">
          Agregar jugador
        </h2>
        <AddPlayerForm teamId={team.id} />
      </Panel>
    </div>
  );
}
