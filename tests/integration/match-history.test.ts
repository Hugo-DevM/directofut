import { afterEach, describe, expect, it } from "vitest";

import { adminClient, createSignedInTestUser } from "../helpers/supabase-admin";

let createdOrgIds: string[] = [];
let createdUserIds: string[] = [];

afterEach(async () => {
  const admin = adminClient();

  for (const orgId of createdOrgIds) {
    await admin.from("organizations").delete().eq("id", orgId);
  }
  for (const userId of createdUserIds) {
    await admin.auth.admin.deleteUser(userId);
  }

  createdOrgIds = [];
  createdUserIds = [];
});

async function createTournamentWithMatch(
  admin: ReturnType<typeof adminClient>,
  organizationId: string,
  ownerId: string,
) {
  const { data: tournament } = await admin
    .from("tournaments")
    .insert({
      organization_id: organizationId,
      name: `Torneo Historial ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      created_by: ownerId,
    })
    .select("id")
    .single();

  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const emails = [`hist-a.${stamp}@gmail.com`, `hist-b.${stamp}@gmail.com`];
  const registrationIds: string[] = [];
  const captainIds: string[] = [];

  for (const email of emails) {
    const { data: captain } = await admin.auth.admin.createUser({
      email,
      password: "TestPassword123!",
      email_confirm: true,
    });
    captainIds.push(captain!.user!.id);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: `Equipo ${email}`, captain_id: captain!.user!.id })
      .select("id")
      .single();
    const { data: registration } = await admin
      .from("team_tournament_registrations")
      .insert({
        team_id: team!.id,
        tournament_id: tournament!.id,
        status: "aprobada",
        requested_by: captain!.user!.id,
      })
      .select("id")
      .single();
    registrationIds.push(registration!.id);
  }

  const { data: match } = await admin
    .from("matches")
    .insert({
      tournament_id: tournament!.id,
      home_registration_id: registrationIds[0],
      away_registration_id: registrationIds[1],
    })
    .select("id")
    .single();

  return { tournamentId: tournament!.id, matchId: match!.id, captainIds };
}

describe("Historial de modificaciones de un partido (RF-036)", () => {
  it("registra cambios de estado y marcador", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-hist");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Historial ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const { matchId, captainIds } = await createTournamentWithMatch(
      admin,
      org!.id,
      owner.userId,
    );
    captainIds.forEach((id) => createdUserIds.push(id));

    await owner.client.from("matches").update({ status: "confirmado" }).eq("id", matchId);
    await owner.client.rpc("submit_match_result", {
      target_match_id: matchId,
      new_home_score: 2,
      new_away_score: 0,
    });

    const { data: history } = await admin
      .from("match_history")
      .select("field_name, old_value, new_value")
      .eq("match_id", matchId)
      .order("changed_at", { ascending: true });

    const fieldNames = (history ?? []).map((h) => h.field_name);
    expect(fieldNames).toContain("status");
    expect(fieldNames).toContain("home_score");
    expect(fieldNames).toContain("away_score");

    const statusEntry = (history ?? []).find(
      (h) => h.field_name === "status" && h.new_value === "confirmado",
    );
    expect(statusEntry?.old_value).toBe("programado");
  });

  it("una organización no ve el historial de partidos de otra", async () => {
    const admin = adminClient();

    const ownerA = await createSignedInTestUser("owner-hist-a");
    createdUserIds.push(ownerA.userId);
    const { data: orgA } = await ownerA.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Historial A ${Date.now()}` },
    );
    createdOrgIds.push(orgA!.id);

    const { matchId, captainIds } = await createTournamentWithMatch(
      admin,
      orgA!.id,
      ownerA.userId,
    );
    captainIds.forEach((id) => createdUserIds.push(id));

    await admin.from("matches").update({ status: "cancelado" }).eq("id", matchId);

    const ownerB = await createSignedInTestUser("owner-hist-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Historial B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenByB, error } = await ownerB.client
      .from("match_history")
      .select("id")
      .eq("match_id", matchId);

    expect(error).toBeNull();
    expect(seenByB).toEqual([]);
  });
});
