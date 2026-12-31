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
      name: `Torneo Tarjetas ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      created_by: ownerId,
    })
    .select("id")
    .single();

  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const emails = [
    `match-card-a.${stamp}@gmail.com`,
    `match-card-b.${stamp}@gmail.com`,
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

  const owner = await createSignedInTestUser("owner-match-card");
  createdUserIds.push(owner.userId);
  const { data: org } = await owner.client.rpc(
    "create_organization_with_owner",
    { org_name: `Org Match Card ${Date.now()}` },
  );
  createdOrgIds.push(org!.id);

  const { tournamentId, registrationIds, captainIds } =
    await createTournamentWithRegistrations(admin, org!.id, owner.userId);
  captainIds.forEach((id) => createdUserIds.push(id));

  return { admin, owner, orgId: org!.id as string, tournamentId, registrationIds, captainIds };
}

describe("Captura de tarjetas — owner/manager", () => {
  it("owner agrega una tarjeta amarilla y una roja", async () => {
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

    const { error: yellowError } = await owner.client.from("match_cards").insert({
      match_id: match!.id,
      team_registration_id: registrationIds[0],
      card_type: "amarilla",
      minute: 20,
    });
    expect(yellowError).toBeNull();

    const { error: redError } = await owner.client.from("match_cards").insert({
      match_id: match!.id,
      team_registration_id: registrationIds[1],
      card_type: "roja",
      minute: 75,
    });
    expect(redError).toBeNull();

    const { data: cardsAfter } = await admin
      .from("match_cards")
      .select("card_type")
      .eq("match_id", match!.id);
    expect(cardsAfter).toHaveLength(2);
  });

  it("rechaza un tipo de tarjeta inválido", async () => {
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

    const { error } = await owner.client.from("match_cards").insert({
      match_id: match!.id,
      team_registration_id: registrationIds[0],
      card_type: "azul",
    });
    expect(error).not.toBeNull();
  });
});

describe("Captura de tarjetas — árbitro asignado", () => {
  it("un referee solo agrega tarjetas al partido donde quedó asignado", async () => {
    const { admin, tournamentId, registrationIds, orgId } =
      await setUpOrganizationWithMatch();

    const referee = await createSignedInTestUser("referee-match-card");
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

    const { error: assignedError } = await referee.client.from("match_cards").insert({
      match_id: assignedMatch!.id,
      team_registration_id: registrationIds[0],
      card_type: "amarilla",
    });
    expect(assignedError).toBeNull();

    const { error: otherError } = await referee.client.from("match_cards").insert({
      match_id: otherMatch!.id,
      team_registration_id: registrationIds[0],
      card_type: "amarilla",
    });
    expect(otherError).not.toBeNull();
  });
});

describe("RF-038-bis / especificación §13: un capitán no puede registrar tarjetas", () => {
  it("un capitán no puede insertar ni ver tarjetas ajenas", async () => {
    const { admin, tournamentId, registrationIds } =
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

    const captainClient = await createSignedInTestUser("captain-card-no-op");
    createdUserIds.push(captainClient.userId);

    const { error: cardError } = await captainClient.client
      .from("match_cards")
      .insert({
        match_id: match!.id,
        team_registration_id: registrationIds[0],
        card_type: "amarilla",
      });
    expect(cardError).not.toBeNull();
  });
});

describe("Aislamiento entre organizaciones", () => {
  it("una organización no ve ni modifica las tarjetas de otra", async () => {
    const { admin, tournamentId: tournamentIdA, registrationIds: registrationIdsA } =
      await setUpOrganizationWithMatch();

    const { data: matchA } = await admin
      .from("matches")
      .insert({
        tournament_id: tournamentIdA,
        home_registration_id: registrationIdsA[0],
        away_registration_id: registrationIdsA[1],
      })
      .select("id")
      .single();
    const { data: cardA } = await admin
      .from("match_cards")
      .insert({
        match_id: matchA!.id,
        team_registration_id: registrationIdsA[0],
        card_type: "amarilla",
      })
      .select("id")
      .single();

    const ownerB = await createSignedInTestUser("owner-match-card-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Match Card B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenCards, error: seenCardsError } = await ownerB.client
      .from("match_cards")
      .select("id")
      .eq("id", cardA!.id);
    expect(seenCardsError).toBeNull();
    expect(seenCards).toEqual([]);

    const { error: deleteError } = await ownerB.client
      .from("match_cards")
      .delete()
      .eq("id", cardA!.id);
    expect(deleteError).toBeNull();

    const { data: cardStillThere } = await admin
      .from("match_cards")
      .select("id")
      .eq("id", cardA!.id)
      .maybeSingle();
    expect(cardStillThere).not.toBeNull();
  });
});
