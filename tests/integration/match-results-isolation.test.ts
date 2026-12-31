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
      name: `Torneo Resultados ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      created_by: ownerId,
    })
    .select("id")
    .single();

  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const emails = [
    `match-res-a.${stamp}@gmail.com`,
    `match-res-b.${stamp}@gmail.com`,
  ];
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

async function setUpOrganizationWithMatch() {
  const admin = adminClient();

  const owner = await createSignedInTestUser("owner-match-res");
  createdUserIds.push(owner.userId);
  const { data: org } = await owner.client.rpc(
    "create_organization_with_owner",
    { org_name: `Org Match Res ${Date.now()}` },
  );
  createdOrgIds.push(org!.id);

  const { tournamentId, registrationIds, captainIds } =
    await createTournamentWithRegistrations(admin, org!.id, owner.userId);
  captainIds.forEach((id) => createdUserIds.push(id));

  return { admin, owner, orgId: org!.id as string, tournamentId, registrationIds, captainIds };
}

describe("Captura de resultado — owner/manager", () => {
  it("owner captura marcador y agrega goles", async () => {
    const { admin, owner, tournamentId, registrationIds } =
      await setUpOrganizationWithMatch();

    const { data: match } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
      })
      .select("id")
      .single();

    const { error: resultError } = await owner.client.rpc("submit_match_result", {
      target_match_id: match!.id,
      new_home_score: 2,
      new_away_score: 1,
    });
    expect(resultError).toBeNull();

    const { data: matchAfter } = await admin
      .from("matches")
      .select("home_score, away_score, status")
      .eq("id", match!.id)
      .single();
    expect(matchAfter).toMatchObject({
      home_score: 2,
      away_score: 1,
      status: "jugado",
    });

    const { error: goalError } = await owner.client.from("match_goals").insert({
      match_id: match!.id,
      team_registration_id: registrationIds[0],
      minute: 10,
    });
    expect(goalError).toBeNull();
  });

  it("rechaza capturar el resultado de un partido cancelado", async () => {
    const { admin, owner, tournamentId, registrationIds } =
      await setUpOrganizationWithMatch();

    const { data: match } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
        status: "cancelado",
      })
      .select("id")
      .single();

    const { error } = await owner.client.rpc("submit_match_result", {
      target_match_id: match!.id,
      new_home_score: 1,
      new_away_score: 0,
    });
    expect(error).not.toBeNull();
  });
});

describe("Captura de resultado — árbitro asignado", () => {
  it("un referee solo captura el resultado del partido donde quedó asignado", async () => {
    const { admin, tournamentId, registrationIds, orgId } =
      await setUpOrganizationWithMatch();

    const referee = await createSignedInTestUser("referee-match-res");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: orgId,
      user_id: referee.userId,
      role: "referee",
    });

    const { data: assignedMatch } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
        referee_id: referee.userId,
      })
      .select("id")
      .single();

    const { data: otherMatch } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
      })
      .select("id")
      .single();

    const { error: assignedError } = await referee.client.rpc(
      "submit_match_result",
      { target_match_id: assignedMatch!.id, new_home_score: 1, new_away_score: 1 },
    );
    expect(assignedError).toBeNull();

    const { error: assignedGoalError } = await referee.client
      .from("match_goals")
      .insert({ match_id: assignedMatch!.id, team_registration_id: registrationIds[0] });
    expect(assignedGoalError).toBeNull();

    const { error: otherError } = await referee.client.rpc("submit_match_result", {
      target_match_id: otherMatch!.id,
      new_home_score: 1,
      new_away_score: 0,
    });
    expect(otherError).not.toBeNull();

    const { error: otherGoalError } = await referee.client
      .from("match_goals")
      .insert({ match_id: otherMatch!.id, team_registration_id: registrationIds[0] });
    expect(otherGoalError).not.toBeNull();

    const { data: otherMatchAfter } = await admin
      .from("matches")
      .select("status")
      .eq("id", otherMatch!.id)
      .single();
    expect(otherMatchAfter?.status).toBe("programado");
  });
});

describe("RF-045 / especificación §13: un capitán no puede registrar resultados", () => {
  it("un capitán no puede llamar submit_match_result ni insertar goles", async () => {
    const { admin, tournamentId, registrationIds, captainIds } =
      await setUpOrganizationWithMatch();

    const { data: match } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentId,
        home_registration_id: registrationIds[0],
        away_registration_id: registrationIds[1],
      })
      .select("id")
      .single();

    const captainClient = await createSignedInTestUser("captain-no-op");
    createdUserIds.push(captainClient.userId);
    void captainIds;

    const { error: resultError } = await captainClient.client.rpc(
      "submit_match_result",
      { target_match_id: match!.id, new_home_score: 5, new_away_score: 0 },
    );
    expect(resultError).not.toBeNull();

    const { error: goalError } = await captainClient.client
      .from("match_goals")
      .insert({ match_id: match!.id, team_registration_id: registrationIds[0] });
    expect(goalError).not.toBeNull();

    const { data: matchAfter } = await admin
      .from("matches")
      .select("home_score, away_score, status")
      .eq("id", match!.id)
      .single();
    expect(matchAfter).toMatchObject({
      home_score: null,
      away_score: null,
      status: "programado",
    });
  });
});

describe("Aislamiento entre organizaciones", () => {
  it("una organización no ve ni modifica los goles/resultado de otra", async () => {
    const { admin, tournamentId: tournamentIdA, registrationIds: registrationIdsA } =
      await setUpOrganizationWithMatch();

    const { data: matchA } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentIdA,
        home_registration_id: registrationIdsA[0],
        away_registration_id: registrationIdsA[1],
        home_score: 3,
        away_score: 0,
        status: "jugado",
      })
      .select("id")
      .single();
    const { data: goalA } = await admin
      .from("match_goals")
      .insert({ match_id: matchA!.id, team_registration_id: registrationIdsA[0] })
      .select("id")
      .single();

    const ownerB = await createSignedInTestUser("owner-match-res-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Match Res B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenGoals, error: seenGoalsError } = await ownerB.client
      .from("match_goals")
      .select("id")
      .eq("id", goalA!.id);
    expect(seenGoalsError).toBeNull();
    expect(seenGoals).toEqual([]);

    const { error: resultErrorB } = await ownerB.client.rpc("submit_match_result", {
      target_match_id: matchA!.id,
      new_home_score: 9,
      new_away_score: 9,
    });
    expect(resultErrorB).not.toBeNull();
  });
});
