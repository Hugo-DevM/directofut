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
      name: `Torneo Reg ${Date.now()}`,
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

describe("Aislamiento de inscripciones entre capitanes", () => {
  it("un capitán no puede ver ni modificar la inscripción de otro equipo", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-reg");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Reg ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain1 = await createSignedInTestUser("captain-reg-1");
    createdUserIds.push(captain1.userId);
    const { data: team1 } = await admin
      .from("teams")
      .insert({ name: `Equipo Reg 1 ${Date.now()}`, captain_id: captain1.userId })
      .select("id")
      .single();

    const { data: registration } = await captain1.client
      .from("team_tournament_registrations")
      .insert({
        team_id: team1!.id,
        tournament_id: tournament.id,
        requested_by: captain1.userId,
      })
      .select("id, status")
      .single();

    const captain2 = await createSignedInTestUser("captain-reg-2");
    createdUserIds.push(captain2.userId);

    const { data: seenByCaptain2, error: seenError } = await captain2.client
      .from("team_tournament_registrations")
      .select("id")
      .eq("id", registration!.id);
    expect(seenError).toBeNull();
    expect(seenByCaptain2).toEqual([]);

    await captain2.client
      .from("team_tournament_registrations")
      .update({ status: "cancelada" })
      .eq("id", registration!.id);

    const { data: afterAttempt } = await admin
      .from("team_tournament_registrations")
      .select("status")
      .eq("id", registration!.id)
      .single();
    expect(afterAttempt?.status).toBe("pendiente");
  });
});

describe("Visibilidad del nombre de equipo para la organización que lo recibe", () => {
  it("una organización ve el nombre del equipo inscrito, pero no el de un equipo sin relación con ella", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-reg-teamvis");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Reg TeamVis ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain = await createSignedInTestUser("captain-reg-teamvis");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({
        name: `Equipo TeamVis ${Date.now()}`,
        captain_id: captain.userId,
      })
      .select("id, name")
      .single();

    await captain.client.from("team_tournament_registrations").insert({
      team_id: team!.id,
      tournament_id: tournament.id,
      requested_by: captain.userId,
    });

    const { data: seenByOwner } = await owner.client
      .from("team_tournament_registrations")
      .select("teams(name)")
      .eq("tournament_id", tournament.id)
      .single();
    const ownerSeesTeam = seenByOwner?.teams as unknown as
      | { name: string }
      | null;
    expect(ownerSeesTeam?.name).toBe(team!.name);

    const otherCaptain = await createSignedInTestUser("captain-reg-teamvis-2");
    createdUserIds.push(otherCaptain.userId);
    const { data: seenByUnrelatedCaptain } = await otherCaptain.client
      .from("teams")
      .select("id")
      .eq("id", team!.id);
    expect(seenByUnrelatedCaptain).toEqual([]);
  });
});

describe("RF-006: permisos por rol sobre inscripciones y pagos", () => {
  it("un referee no puede aprobar/rechazar inscripciones (solo owner/manager)", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-reg-r");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Reg Referee ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain = await createSignedInTestUser("captain-reg-r");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: `Equipo Reg R ${Date.now()}`, captain_id: captain.userId })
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

    const referee = await createSignedInTestUser("referee-reg");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: referee.userId,
      role: "referee",
    });

    await referee.client
      .from("team_tournament_registrations")
      .update({ status: "aprobada" })
      .eq("id", registration!.id);

    const { data: afterAttempt } = await admin
      .from("team_tournament_registrations")
      .select("status")
      .eq("id", registration!.id)
      .single();
    expect(afterAttempt?.status).toBe("pendiente");
  });

  it("un capitán no puede confirmarse su propio pago (solo owner/manager)", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-reg-p");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Reg Pago ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);
    const tournament = await createOpenTournament(org!.id, owner.userId);

    const captain = await createSignedInTestUser("captain-reg-p");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: `Equipo Reg Pago ${Date.now()}`, captain_id: captain.userId })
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

    // El organizador ya aprobó y quedó pendiente de pago (fixture directa).
    await admin
      .from("team_tournament_registrations")
      .update({ status: "pendiente_pago" })
      .eq("id", registration!.id);

    const { error: paymentError } = await captain.client
      .from("registration_payments")
      .insert({
        registration_id: registration!.id,
        amount: 500,
        confirmed_by: captain.userId,
      });
    expect(paymentError).not.toBeNull();

    const { data: afterAttempt } = await admin
      .from("team_tournament_registrations")
      .select("status")
      .eq("id", registration!.id)
      .single();
    expect(afterAttempt?.status).toBe("pendiente_pago");
  });
});
