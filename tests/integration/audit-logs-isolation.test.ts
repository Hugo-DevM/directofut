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

describe("Auditoría — remoción de miembro", () => {
  it("remover un miembro registra quién lo hizo y a quién se removió", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-audit-removal");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit Removal ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const manager = await createSignedInTestUser("manager-audit-removal");
    createdUserIds.push(manager.userId);
    const { data: membership } = await admin
      .from("organization_members")
      .insert({ organization_id: org!.id, user_id: manager.userId, role: "manager" })
      .select("id")
      .single();

    const { error: removeError } = await owner.client.rpc(
      "remove_organization_member",
      { member_id: membership!.id },
    );
    expect(removeError).toBeNull();

    const { data: logs } = await owner.client
      .from("audit_logs")
      .select("action, summary, actor_id")
      .eq("organization_id", org!.id);

    expect(logs).toHaveLength(1);
    expect(logs![0]).toMatchObject({
      action: "member_removed",
      actor_id: owner.userId,
    });
    expect(logs![0].summary).toContain("manager");
  });

  it("un manager no puede ver la auditoría de la organización", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-audit-noaccess");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit NoAccess ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const manager = await createSignedInTestUser("manager-audit-noaccess");
    createdUserIds.push(manager.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: manager.userId,
      role: "manager",
    });

    const { data: logs, error } = await manager.client
      .from("audit_logs")
      .select("id")
      .eq("organization_id", org!.id);

    expect(error).toBeNull();
    expect(logs).toEqual([]);
  });
});

describe("Auditoría — pagos", () => {
  it("confirmar un pago de inscripción registra el monto, equipo y torneo", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-audit-regpay");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit RegPay ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const { data: tournament } = await admin
      .from("tournaments")
      .insert({
        organization_id: org!.id,
        name: `Torneo Audit RegPay ${Date.now()}`,
        format: "round_robin_1",
        sex: "varonil",
        level: ["libre"],
        registration_fee: 500,
        created_by: owner.userId,
      })
      .select("id")
      .single();

    const captain = await createSignedInTestUser("captain-audit-regpay");
    createdUserIds.push(captain.userId);
    const { data: team } = await admin
      .from("teams")
      .insert({ name: "Equipo Audit RegPay", captain_id: captain.userId })
      .select("id")
      .single();
    const { data: registration } = await admin
      .from("team_tournament_registrations")
      .insert({
        team_id: team!.id,
        tournament_id: tournament!.id,
        status: "pendiente_pago",
        requested_by: captain.userId,
      })
      .select("id")
      .single();

    const { error: paymentError } = await owner.client
      .from("registration_payments")
      .insert({ registration_id: registration!.id, amount: 500 });
    expect(paymentError).toBeNull();

    const { data: logs } = await owner.client
      .from("audit_logs")
      .select("action, summary")
      .eq("organization_id", org!.id)
      .eq("action", "registration_payment_confirmed");

    expect(logs).toHaveLength(1);
    expect(logs![0].summary).toContain("Equipo Audit RegPay");
  });

  it("confirmar un pago de arbitraje registra el monto, equipo y torneo", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-audit-refpay");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit RefPay ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const { data: tournament } = await admin
      .from("tournaments")
      .insert({
        organization_id: org!.id,
        name: `Torneo Audit RefPay ${Date.now()}`,
        format: "round_robin_1",
        sex: "varonil",
        level: ["libre"],
        created_by: owner.userId,
      })
      .select("id")
      .single();

    const stamp = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
    const registrationIds: string[] = [];
    for (const label of ["a", "b"]) {
      const { data: captain } = await admin.auth.admin.createUser({
        email: `audit-refpay-${label}.${stamp}@gmail.com`,
        password: "TestPassword123!",
        email_confirm: true,
      });
      createdUserIds.push(captain!.user!.id);
      const { data: team } = await admin
        .from("teams")
        .insert({ name: `Equipo Audit RefPay ${label}`, captain_id: captain!.user!.id })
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

    await owner.client.rpc("upsert_referee_fee", {
      target_match_id: match!.id,
      target_team_registration_id: registrationIds[0],
      new_amount: 450,
      new_notes: null,
    });

    const { data: fee } = await admin
      .from("referee_fees")
      .select("id")
      .eq("match_id", match!.id)
      .eq("team_registration_id", registrationIds[0])
      .single();

    const { error: paymentError } = await owner.client
      .from("referee_payments")
      .insert({ fee_id: fee!.id, amount: 450 });
    expect(paymentError).toBeNull();

    const { data: logs } = await owner.client
      .from("audit_logs")
      .select("action, summary")
      .eq("organization_id", org!.id)
      .eq("action", "referee_payment_confirmed");

    expect(logs).toHaveLength(1);
    expect(logs![0].summary).toContain("Equipo Audit RefPay a");
  });
});

describe("Aislamiento entre organizaciones", () => {
  it("el owner de una organización no ve la auditoría de otra", async () => {
    const admin = adminClient();

    const ownerA = await createSignedInTestUser("owner-audit-iso-a");
    createdUserIds.push(ownerA.userId);
    const { data: orgA } = await ownerA.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit Iso A ${Date.now()}`,
    });
    createdOrgIds.push(orgA!.id);

    const managerA = await createSignedInTestUser("manager-audit-iso-a");
    createdUserIds.push(managerA.userId);
    const { data: membershipA } = await admin
      .from("organization_members")
      .insert({ organization_id: orgA!.id, user_id: managerA.userId, role: "manager" })
      .select("id")
      .single();
    await ownerA.client.rpc("remove_organization_member", {
      member_id: membershipA!.id,
    });

    const ownerB = await createSignedInTestUser("owner-audit-iso-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc("create_organization_with_owner", {
      org_name: `Org Audit Iso B ${Date.now()}`,
    });
    createdOrgIds.push(orgB!.id);

    const { data: logsSeenByB, error } = await ownerB.client
      .from("audit_logs")
      .select("id")
      .eq("organization_id", orgA!.id);

    expect(error).toBeNull();
    expect(logsSeenByB).toEqual([]);
  });
});
