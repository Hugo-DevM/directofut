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

async function createRegistration(
  admin: ReturnType<typeof adminClient>,
  tournamentId: string,
  teamNamePrefix: string,
) {
  const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
  const { data: captainUser } = await admin.auth.admin.createUser({
    email: `${teamNamePrefix}.${stamp}@gmail.com`,
    password: "TestPassword123!",
    email_confirm: true,
  });
  const { data: team } = await admin
    .from("teams")
    .insert({ name: `${teamNamePrefix} ${stamp}`, captain_id: captainUser!.user!.id })
    .select("id")
    .single();
  const { data: registration } = await admin
    .from("team_tournament_registrations")
    .insert({
      team_id: team!.id,
      tournament_id: tournamentId,
      status: "aprobada",
      requested_by: captainUser!.user!.id,
    })
    .select("id")
    .single();

  return { userId: captainUser!.user!.id, registrationId: registration!.id };
}

describe("Conflictos de horario en partidos (RF-033 y decisión de negocio 6)", () => {
  it("rechaza dos partidos en la misma cancha a la misma hora, pero lo permite si el primero está cancelado", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-sched-field");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Sched Field ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const { data: tournament } = await admin
      .from("tournaments")
      .insert({
        organization_id: org!.id,
        name: `Torneo Sched Field ${Date.now()}`,
        format: "round_robin_1",
        sex: "varonil",
        level: ["libre"],
        created_by: owner.userId,
      })
      .select("id")
      .single();

    const a = await createRegistration(admin, tournament!.id, "sched-field-a");
    createdUserIds.push(a.userId);
    const b = await createRegistration(admin, tournament!.id, "sched-field-b");
    createdUserIds.push(b.userId);
    const c = await createRegistration(admin, tournament!.id, "sched-field-c");
    createdUserIds.push(c.userId);
    const d = await createRegistration(admin, tournament!.id, "sched-field-d");
    createdUserIds.push(d.userId);

    const { data: venue } = await admin
      .from("venues")
      .insert({ organization_id: org!.id, name: `Venue ${Date.now()}` })
      .select("id")
      .single();
    const { data: field } = await admin
      .from("fields")
      .insert({ venue_id: venue!.id, name: "Cancha 1" })
      .select("id")
      .single();

    const scheduledAt = new Date(Date.now() + 86_400_000).toISOString();

    const { data: match1, error: match1Error } = await owner.client
      .from("matches")
      .insert({
        tournament_id: tournament!.id,
        home_registration_id: a.registrationId,
        away_registration_id: b.registrationId,
        field_id: field!.id,
        scheduled_at: scheduledAt,
      })
      .select("id")
      .single();
    expect(match1Error).toBeNull();

    const { error: match2Error } = await owner.client.from("matches").insert({
      tournament_id: tournament!.id,
      home_registration_id: c.registrationId,
      away_registration_id: d.registrationId,
      field_id: field!.id,
      scheduled_at: scheduledAt,
    });
    expect(match2Error).not.toBeNull();
    expect(match2Error?.message).toMatch(/cancha/i);

    await admin
      .from("matches")
      .update({ status: "cancelado" })
      .eq("id", match1!.id);

    const { error: match2RetryError } = await owner.client
      .from("matches")
      .insert({
        tournament_id: tournament!.id,
        home_registration_id: c.registrationId,
        away_registration_id: d.registrationId,
        field_id: field!.id,
        scheduled_at: scheduledAt,
      });
    expect(match2RetryError).toBeNull();
  });

  it("rechaza que un equipo quede en dos partidos a la misma hora, aunque sea en otra cancha", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-sched-team");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Sched Team ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const { data: tournament } = await admin
      .from("tournaments")
      .insert({
        organization_id: org!.id,
        name: `Torneo Sched Team ${Date.now()}`,
        format: "round_robin_1",
        sex: "varonil",
        level: ["libre"],
        created_by: owner.userId,
      })
      .select("id")
      .single();

    const a = await createRegistration(admin, tournament!.id, "sched-team-a");
    createdUserIds.push(a.userId);
    const b = await createRegistration(admin, tournament!.id, "sched-team-b");
    createdUserIds.push(b.userId);
    const c = await createRegistration(admin, tournament!.id, "sched-team-c");
    createdUserIds.push(c.userId);

    const scheduledAt = new Date(Date.now() + 172_800_000).toISOString();

    const { error: match1Error } = await owner.client.from("matches").insert({
      tournament_id: tournament!.id,
      home_registration_id: a.registrationId,
      away_registration_id: b.registrationId,
      scheduled_at: scheduledAt,
    });
    expect(match1Error).toBeNull();

    const { error: match2Error } = await owner.client.from("matches").insert({
      tournament_id: tournament!.id,
      home_registration_id: a.registrationId,
      away_registration_id: c.registrationId,
      scheduled_at: scheduledAt,
    });
    expect(match2Error).not.toBeNull();
    expect(match2Error?.message).toMatch(/equipo/i);
  });
});
