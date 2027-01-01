import { PanelPageHeading } from "@/components/panel/layout";
import { StatusPill } from "@/components/panel/status-pill";
import { createClient } from "@/lib/supabase/server";

import { setPlayerStatus } from "./actions";
import { RosterEditor, type ActiveMember } from "./roster-editor";

export const instant = false;

type MemberRow = {
  id: string;
  status: string;
  jersey_number: number | null;
  position: string | null;
  players: { first_name: string; last_name: string } | null;
};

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

  const { data: memberRows } = await supabase
    .from("team_members")
    .select("id, status, jersey_number, position, players(first_name, last_name)")
    .eq("team_id", team.id)
    .order("created_at", { ascending: true });

  const members = (memberRows ?? []) as unknown as MemberRow[];
  const activeMembers: ActiveMember[] = members
    .filter((m) => m.status === "activo")
    .map((m) => ({
      id: m.id,
      firstName: m.players?.first_name ?? "",
      lastName: m.players?.last_name ?? "",
      jerseyNumber: m.jersey_number,
      position: m.position,
    }));
  const bajaMembers = members.filter((m) => m.status === "baja");

  return (
    <div className="flex flex-col gap-6.5">
      <PanelPageHeading
        eyebrow={team.name}
        title="Jugadores"
        description={
          activeMembers.length === 1
            ? "1 en la plantilla. Toca una camiseta para editarla."
            : `${activeMembers.length} en la plantilla. Toca una camiseta para editarla.`
        }
      />

      <RosterEditor teamId={team.id} members={activeMembers} />

      {bajaMembers.length > 0 ? (
        <section className="flex flex-col gap-3">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] uppercase">
            De baja
          </h2>
          <div className="rounded-2xl bg-white p-0">
            <ul className="divide-y divide-zinc-100">
              {bajaMembers.map((member) => (
                <li key={member.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <span className="flex items-center gap-2 font-semibold">
                    {member.players?.first_name} {member.players?.last_name}
                    {member.jersey_number != null ? ` · #${member.jersey_number}` : ""}
                    <StatusPill tone="neutral">Baja</StatusPill>
                  </span>
                  <form action={setPlayerStatus.bind(null, member.id, "activo")}>
                    <button
                      type="submit"
                      className="text-base font-bold text-grass underline underline-offset-4"
                    >
                      Reactivar
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </div>
  );
}
