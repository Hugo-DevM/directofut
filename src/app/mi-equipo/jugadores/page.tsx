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
    <div className="flex flex-col gap-10">
      <section>
        <h1 className="font-display text-2xl text-[var(--color-forest)]">
          Jugadores — {team.name}
        </h1>
        <ul className="mt-4 flex flex-col gap-2">
          {members?.map((member) => {
            const player = member.players as unknown as PlayerInfo;
            const nextStatus = member.status === "activo" ? "baja" : "activo";

            return (
              <li
                key={member.id}
                className="flex items-center justify-between rounded-lg border border-black/10 bg-white px-4 py-3"
              >
                <span>
                  {player?.first_name} {player?.last_name}
                  {player?.jersey_number != null
                    ? ` · #${player.jersey_number}`
                    : ""}
                  {player?.position ? ` · ${player.position}` : ""}
                  {member.status === "baja" ? " (baja)" : ""}
                </span>
                <form action={setPlayerStatus.bind(null, member.id, nextStatus)}>
                  <button type="submit" className="text-sm underline">
                    {member.status === "activo" ? "Dar de baja" : "Reactivar"}
                  </button>
                </form>
              </li>
            );
          })}
          {members?.length === 0 ? (
            <li className="text-sm text-[var(--foreground)]/60">
              Todavía no hay jugadores.
            </li>
          ) : null}
        </ul>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="font-display text-xl text-[var(--color-forest)]">
          Agregar jugador
        </h2>
        <AddPlayerForm teamId={team.id} />
      </section>
    </div>
  );
}
