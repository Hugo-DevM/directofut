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

async function createOpenTournament(organizationId: string, createdBy: string) {
  const admin = adminClient();
  const { data: tournament } = await admin
    .from("tournaments")
    .insert({
      organization_id: organizationId,
      name: `Torneo Capitán ${Date.now()}`,
      format: "round_robin_1",
      sex: "varonil",
      level: ["libre"],
      status: "inscripciones_abiertas",
      created_by: createdBy,
    })
    .select("id")
    .single();
  return tournament!;
}

describe("Panel del capitán: volver a solicitar tras rechazo o retiro", () => {
  it("un capitán puede reenviar su propia solicitud rechazada, pero no la de otro equipo", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-resend");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Resend ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain1 = await createSignedInTestUser("captain-resend-1");
    createdUserIds.push(captain1.userId);
    const { data: team1 } = await admin
      .from("teams")
      .insert({ name: `Equipo Resend 1 ${Date.now()}`, captain_id: captain1.userId })
      .select("id")
      .single();

    const { data: registration } = await captain1.client
      .from("team_tournament_registrations")
      .insert({
        team_id: team1!.id,
        tournament_id: tournament.id,
        requested_by: captain1.userId,
      })
      .select("id")
      .single();

    await admin
      .from("team_tournament_registrations")
      .update({ status: "rechazada", notes: "Equipo incompleto" })
      .eq("id", registration!.id);

    const captain2 = await createSignedInTestUser("captain-resend-2");
    createdUserIds.push(captain2.userId);
    await captain2.client
      .from("team_tournament_registrations")
      .update({ status: "pendiente", notes: null })
      .eq("id", registration!.id);

    const { data: afterOtherCaptain } = await admin
      .from("team_tournament_registrations")
      .select("status, notes")
      .eq("id", registration!.id)
      .single();
    expect(afterOtherCaptain).toMatchObject({ status: "rechazada", notes: "Equipo incompleto" });

    const { error: resendError } = await captain1.client
      .from("team_tournament_registrations")
      .update({ status: "pendiente", notes: null, reviewed_by: null, reviewed_at: null })
      .eq("id", registration!.id);
    expect(resendError).toBeNull();

    const { data: afterResend } = await admin
      .from("team_tournament_registrations")
      .select("status, notes")
      .eq("id", registration!.id)
      .single();
    expect(afterResend).toMatchObject({ status: "pendiente", notes: null });
  });

  it("un capitán puede reenviar una solicitud que él mismo retiró (cancelada)", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-resend-cancel");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Resend Cancel ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain = await createSignedInTestUser("captain-resend-cancel");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: `Equipo Resend Cancel ${Date.now()}`, captain_id: captain.userId })
      .select("id")
      .single();

    const { data: registration } = await captain.client
      .from("team_tournament_registrations")
      .insert({
        team_id: team!.id,
        tournament_id: tournament.id,
        requested_by: captain.userId,
      })
      .select("id")
      .single();

    await captain.client
      .from("team_tournament_registrations")
      .update({ status: "cancelada" })
      .eq("id", registration!.id);

    const { error: resendError } = await captain.client
      .from("team_tournament_registrations")
      .update({ status: "pendiente" })
      .eq("id", registration!.id);
    expect(resendError).toBeNull();

    const { data: afterResend } = await admin
      .from("team_tournament_registrations")
      .select("status")
      .eq("id", registration!.id)
      .single();
    expect(afterResend?.status).toBe("pendiente");
  });

  it("un capitán no puede reabrir una solicitud ya aprobada", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-resend-approved");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Resend Approved ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain = await createSignedInTestUser("captain-resend-approved");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: `Equipo Resend Approved ${Date.now()}`, captain_id: captain.userId })
      .select("id")
      .single();

    const { data: registration } = await captain.client
      .from("team_tournament_registrations")
      .insert({
        team_id: team!.id,
        tournament_id: tournament.id,
        requested_by: captain.userId,
      })
      .select("id")
      .single();

    await admin
      .from("team_tournament_registrations")
      .update({ status: "aprobada" })
      .eq("id", registration!.id);

    await captain.client
      .from("team_tournament_registrations")
      .update({ status: "pendiente" })
      .eq("id", registration!.id);

    const { data: afterAttempt } = await admin
      .from("team_tournament_registrations")
      .select("status")
      .eq("id", registration!.id)
      .single();
    expect(afterAttempt?.status).toBe("aprobada");
  });
});

describe("Panel del capitán: visibilidad de su propio arbitraje pendiente", () => {
  it("un capitán ve el arbitraje de su propio equipo, nunca el de otro", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-captain-fee");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Captain Fee ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain1 = await createSignedInTestUser("captain-fee-1");
    createdUserIds.push(captain1.userId);
    const { data: team1 } = await admin
      .from("teams")
      .insert({ name: `Equipo Fee 1 ${Date.now()}`, captain_id: captain1.userId })
      .select("id")
      .single();
    const { data: registration1 } = await admin
      .from("team_tournament_registrations")
      .insert({
        team_id: team1!.id,
        tournament_id: tournament.id,
        status: "aprobada",
        requested_by: captain1.userId,
      })
      .select("id")
      .single();

    const captain2 = await createSignedInTestUser("captain-fee-2");
    createdUserIds.push(captain2.userId);
    const { data: team2 } = await admin
      .from("teams")
      .insert({ name: `Equipo Fee 2 ${Date.now()}`, captain_id: captain2.userId })
      .select("id")
      .single();
    const { data: registration2 } = await admin
      .from("team_tournament_registrations")
      .insert({
        team_id: team2!.id,
        tournament_id: tournament.id,
        status: "aprobada",
        requested_by: captain2.userId,
      })
      .select("id")
      .single();

    const { data: match } = await admin
      .from("matches")
      .insert({
        tournament_id: tournament.id,
        home_registration_id: registration1!.id,
        away_registration_id: registration2!.id,
      })
      .select("id")
      .single();

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: match!.id,
      target_team_registration_id: registration1!.id,
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await admin
      .from("referee_fees")
      .select("id")
      .eq("match_id", match!.id)
      .eq("team_registration_id", registration1!.id)
      .single();

    const { data: seenByOwnCaptain, error: ownError } = await captain1.client
      .from("referee_fees")
      .select("id, amount, status")
      .eq("id", fee!.id);
    expect(ownError).toBeNull();
    expect(seenByOwnCaptain).toHaveLength(1);

    const { data: seenByOtherCaptain, error: otherError } = await captain2.client
      .from("referee_fees")
      .select("id")
      .eq("id", fee!.id);
    expect(otherError).toBeNull();
    expect(seenByOtherCaptain).toEqual([]);

    await owner.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 200 });
    const { data: payment } = await admin
      .from("referee_payments")
      .select("id")
      .eq("fee_id", fee!.id)
      .single();

    const { data: paymentSeenByOwnCaptain, error: paymentOwnError } = await captain1.client
      .from("referee_payments")
      .select("id")
      .eq("id", payment!.id);
    expect(paymentOwnError).toBeNull();
    expect(paymentSeenByOwnCaptain).toHaveLength(1);

    const { data: paymentSeenByOtherCaptain, error: paymentOtherError } = await captain2.client
      .from("referee_payments")
      .select("id")
      .eq("id", payment!.id);
    expect(paymentOtherError).toBeNull();
    expect(paymentSeenByOtherCaptain).toEqual([]);
  });
});
