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

async function createTournamentWithRegistrations(
  admin: ReturnType<typeof adminClient>,
  organizationId: string,
  ownerId: string,
) {
  const { data: tournament } = await admin
    .from("tournaments")
    .insert({
      organization_id: organizationId,
      name: `Torneo Sched Iso ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      created_by: ownerId,
    })
    .select("id")
    .single();

  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const emails = [`sched-iso-a.${stamp}@gmail.com`, `sched-iso-b.${stamp}@gmail.com`];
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

  return { tournamentId: tournament!.id, registrationIds, captainIds };
}

describe("Aislamiento de canchas y partidos entre organizaciones", () => {
  it("una organización no puede ver ni crear partidos de otra", async () => {
    const admin = adminClient();

    const ownerA = await createSignedInTestUser("owner-sched-iso-a");
    createdUserIds.push(ownerA.userId);
    const { data: orgA } = await ownerA.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Sched Iso A ${Date.now()}` },
    );
    createdOrgIds.push(orgA!.id);

    const { tournamentId, registrationIds, captainIds } =
      await createTournamentWithRegistrations(admin, orgA!.id, ownerA.userId);
    captainIds.forEach((id) => createdUserIds.push(id));

    const { data: matchA } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
      })
      .select("id")
      .single();

    const ownerB = await createSignedInTestUser("owner-sched-iso-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Sched Iso B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenByB, error: seenByBError } = await ownerB.client
      .from("matches")
      .select("id")
      .eq("id", matchA!.id);
    expect(seenByBError).toBeNull();
    expect(seenByB).toEqual([]);

    const { error: insertByBError } = await ownerB.client.from("matches").insert({
      tournament_id: tournamentId,
      home_registration_id: registrationIds[0],
      away_registration_id: registrationIds[1],
    });
    expect(insertByBError).not.toBeNull();
  });
});

describe("RF-006: permisos por rol sobre partidos", () => {
  it("un referee no puede crear ni editar partidos (solo owner/manager)", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-sched-ref");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Sched Referee ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const { tournamentId, registrationIds, captainIds } =
      await createTournamentWithRegistrations(admin, org!.id, owner.userId);
    captainIds.forEach((id) => createdUserIds.push(id));

    const referee = await createSignedInTestUser("referee-sched");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: referee.userId,
      role: "referee",
    });

    const { error: insertError } = await referee.client.from("matches").insert({
      tournament_id: tournamentId,
      home_registration_id: registrationIds[0],
      away_registration_id: registrationIds[1],
    });
    expect(insertError).not.toBeNull();

    const { data: match } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
      })
      .select("id, status")
      .single();

    await referee.client
      .from("matches")
      .update({ status: "jugado" })
      .eq("id", match!.id);

    const { data: matchAfter } = await admin
      .from("matches")
      .select("status")
      .eq("id", match!.id)
      .single();
    expect(matchAfter?.status).toBe("programado");
  });
});
