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
      name: `Torneo Arbitraje ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      created_by: ownerId,
    })
    .select("id")
    .single();

  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const emails = [
    `referee-fee-a.${stamp}@gmail.com`,
    `referee-fee-b.${stamp}@gmail.com`,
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

  const { data: match } = await admin
    .from("matches")
    .insert({
      tournament_id: tournament!.id,
      home_registration_id: registrationIds[0],
      away_registration_id: registrationIds[1],
    })
    .select("id")
    .single();

  return {
    tournamentId: tournament!.id,
    registrationIds,
    captainIds,
    matchId: match!.id as string,
  };
}

async function setUpOrganizationWithMatch() {
  const admin = adminClient();

  const owner = await createSignedInTestUser("owner-referee-fee");
  createdUserIds.push(owner.userId);
  const { data: org } = await owner.client.rpc(
    "create_organization_with_owner",
    { org_name: `Org Arbitraje ${Date.now()}` },
  );
  createdOrgIds.push(org!.id);

  const { tournamentId, registrationIds, captainIds, matchId } =
    await createTournamentWithMatch(admin, org!.id, owner.userId);
  captainIds.forEach((id) => createdUserIds.push(id));

  return {
    admin,
    owner,
    orgId: org!.id as string,
    tournamentId,
    registrationIds,
    captainIds,
    matchId,
  };
}

describe("Pago de arbitraje — owner/manager", () => {
  it("owner define $450 por equipo y registra un pago parcial y luego completo", async () => {
    const { admin, owner, registrationIds, matchId } =
      await setUpOrganizationWithMatch();

    const { error: feeError } = await owner.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });
    expect(feeError).toBeNull();

    const { data: fee } = await admin
      .from("referee_fees")
      .select("id, amount, status")
      .eq("match_id", matchId)
      .eq("team_registration_id", registrationIds[0])
      .single();
    expect(fee).toMatchObject({ amount: 450, status: "pendiente" });

    const { error: partialError } = await owner.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 200 });
    expect(partialError).toBeNull();

    const { data: afterPartial } = await admin
      .from("referee_fees")
      .select("status")
      .eq("id", fee!.id)
      .single();
    expect(afterPartial?.status).toBe("parcial");

    const { error: restError } = await owner.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 250 });
    expect(restError).toBeNull();

    const { data: afterFull } = await admin
      .from("referee_fees")
      .select("status")
      .eq("id", fee!.id)
      .single();
    expect(afterFull?.status).toBe("pagado");
  });

  it("owner marca un equipo exento y la exención se quita al recomputar", async () => {
    const { owner, registrationIds, matchId } = await setUpOrganizationWithMatch();

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[1],
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await owner.client
      .from("referee_fees")
      .select("id")
      .eq("match_id", matchId)
      .eq("team_registration_id", registrationIds[1])
      .single();

    const { error: exemptError } = await owner.client.rpc(
      "set_referee_fee_exempt",
      { target_fee_id: fee!.id, is_exempt: true },
    );
    expect(exemptError).toBeNull();

    const { data: afterExempt } = await owner.client
      .from("referee_fees")
      .select("status")
      .eq("id", fee!.id)
      .single();
    expect(afterExempt?.status).toBe("exento");

    const { error: unexemptError } = await owner.client.rpc(
      "set_referee_fee_exempt",
      { target_fee_id: fee!.id, is_exempt: false },
    );
    expect(unexemptError).toBeNull();

    const { data: afterUnexempt } = await owner.client
      .from("referee_fees")
      .select("status")
      .eq("id", fee!.id)
      .single();
    expect(afterUnexempt?.status).toBe("pendiente");
  });
});

describe("Pago de arbitraje — árbitro: nunca se autoconfirma", () => {
  it("un referee asignado puede leer el arbitraje de su partido pero no crearlo ni pagarlo", async () => {
    const { admin, owner, orgId, registrationIds, matchId } =
      await setUpOrganizationWithMatch();

    const referee = await createSignedInTestUser("referee-referee-fee");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: orgId,
      user_id: referee.userId,
      role: "referee",
    });
    await admin.from("matches").update({ referee_id: referee.userId }).eq("id", matchId);

    const { error: refFeeError } = await referee.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });
    expect(refFeeError).not.toBeNull();

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await admin
      .from("referee_fees")
      .select("id")
      .eq("match_id", matchId)
      .eq("team_registration_id", registrationIds[0])
      .single();

    const { data: seenFee, error: seenFeeError } = await referee.client
      .from("referee_fees")
      .select("id")
      .eq("id", fee!.id);
    expect(seenFeeError).toBeNull();
    expect(seenFee).toHaveLength(1);

    const { error: selfPayError } = await referee.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 450 });
    expect(selfPayError).not.toBeNull();
  });
});

describe("Pago de arbitraje — un capitán no puede escribir", () => {
  it("un capitán no puede configurar ni pagar el arbitraje de su propio partido", async () => {
    const { admin, owner, registrationIds, captainIds, matchId } =
      await setUpOrganizationWithMatch();

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await admin
      .from("referee_fees")
      .select("id")
      .eq("match_id", matchId)
      .eq("team_registration_id", registrationIds[0])
      .single();

    const captainClient = await createSignedInTestUser("captain-referee-fee-no-op");
    createdUserIds.push(captainClient.userId);
    void captainIds;

    const { error: captainFeeError } = await captainClient.client.rpc(
      "upsert_referee_fee",
      {
        target_match_id: matchId,
        target_team_registration_id: registrationIds[0],
        new_amount: 1,
        new_notes: null,
      },
    );
    expect(captainFeeError).not.toBeNull();

    const { error: captainPayError } = await captainClient.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 450 });
    expect(captainPayError).not.toBeNull();
  });
});

describe("Aislamiento entre organizaciones", () => {
  it("una organización no ve ni modifica el arbitraje de otra", async () => {
    const { owner, registrationIds, matchId } = await setUpOrganizationWithMatch();

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await owner.client
      .from("referee_fees")
      .select("id")
      .eq("match_id", matchId)
      .eq("team_registration_id", registrationIds[0])
      .single();

    const ownerB = await createSignedInTestUser("owner-referee-fee-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Arbitraje B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenFee, error: seenFeeError } = await ownerB.client
      .from("referee_fees")
      .select("id")
      .eq("id", fee!.id);
    expect(seenFeeError).toBeNull();
    expect(seenFee).toEqual([]);

    const { error: feeErrorB } = await ownerB.client.rpc("upsert_referee_fee", {
      target_match_id: matchId,
      target_team_registration_id: registrationIds[0],
      new_amount: 999,
      new_notes: null,
    });
    expect(feeErrorB).not.toBeNull();
  });
});
