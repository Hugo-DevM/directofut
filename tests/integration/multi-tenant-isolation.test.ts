import { afterEach, describe, expect, it } from "vitest";

import {
  adminClient,
  createSignedInTestUser,
  deleteTestUser,
  uniqueEmail,
} from "../helpers/supabase-admin";

/**
 * Convierte en prueba comiteada lo que se verificó manualmente contra el
 * proyecto Supabase real el 2026-12-30 (ver docs/08-AUTENTICACION-SEGURIDAD.md
 * §8.4 y docs/09-DECISIONES-TECNICAS.md). Cada prueba crea sus propios
 * usuarios/organizaciones/equipos vía service_role y los registra aquí para
 * que `afterEach` los borre siempre, incluso si una aserción falla.
 */
let createdOrgIds: string[] = [];
let createdUserIds: string[] = [];

afterEach(async () => {
  const admin = adminClient();

  for (const orgId of createdOrgIds) {
    await admin.from("organizations").delete().eq("id", orgId);
  }
  for (const userId of createdUserIds) {
    await deleteTestUser(userId);
  }

  createdOrgIds = [];
  createdUserIds = [];
});

describe("RF-008: aislamiento entre organizaciones", () => {
  it("una organización no puede editar la fila de otra ni ver su membresía, aunque el perfil público sí se vea", async () => {
    const owner = await createSignedInTestUser("owner-a");
    createdUserIds.push(owner.userId);
    const { data: orgA } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org A ${Date.now()}` },
    );
    createdOrgIds.push(orgA!.id);

    const ownerB = await createSignedInTestUser("owner-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    // `organizations` es el perfil público de la organización (RF-007:
    // nombre/descripción/contacto) — desde 0020_public_policies_include_authenticated
    // cualquier sesión lo lee, igual que ya podía hacerlo un visitante sin
    // sesión. El límite real entre organizaciones es que B no puede
    // EDITAR la fila de A ni ver su membresía, no que no pueda leer su
    // perfil público.
    const { data: seenOrgA, error: seenOrgAError } = await ownerB.client
      .from("organizations")
      .select("id, name")
      .eq("id", orgA!.id);
    expect(seenOrgAError).toBeNull();
    expect(seenOrgA).toEqual([{ id: orgA!.id, name: orgA!.name }]);

    // Un UPDATE bloqueado por RLS no da error en PostgREST — simplemente no
    // afecta ninguna fila (USING la excluye); se confirma consultando con
    // el cliente admin, mismo patrón que el resto de las pruebas de esta
    // suite (p. ej. "un referee no puede aprobar/rechazar inscripciones").
    await ownerB.client
      .from("organizations")
      .update({ name: "Secuestrada" })
      .eq("id", orgA!.id);

    const { data: afterUpdateAttempt } = await adminClient()
      .from("organizations")
      .select("name")
      .eq("id", orgA!.id)
      .single();
    expect(afterUpdateAttempt?.name).toBe(orgA!.name);

    const { data: membershipsOfAAsSeenByB } = await ownerB.client
      .from("organization_members")
      .select("organization_id")
      .eq("organization_id", orgA!.id);
    expect(membershipsOfAAsSeenByB).toEqual([]);

    const { data: membershipsOfB } = await ownerB.client
      .from("organization_members")
      .select("organization_id");
    expect(membershipsOfB).toHaveLength(1);
    expect(membershipsOfB?.[0]?.organization_id).toBe(orgB!.id);
  });
});

describe("RF-006: permisos por rol dentro de una organización", () => {
  it("un referee no puede invitar ni remover miembros (solo el owner puede)", async () => {
    const owner = await createSignedInTestUser("owner-r");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Referee ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const referee = await createSignedInTestUser("referee");
    createdUserIds.push(referee.userId);

    const admin = adminClient();
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: referee.userId,
      role: "referee",
    });

    const { error: inviteError } = await referee.client
      .from("organization_invitations")
      .insert({
        organization_id: org!.id,
        email: uniqueEmail("intruso"),
        role: "manager",
        invited_by: referee.userId,
      });
    expect(inviteError).not.toBeNull();

    const { data: ownerMembership } = await admin
      .from("organization_members")
      .select("id")
      .eq("organization_id", org!.id)
      .eq("role", "owner")
      .single();

    const { error: removeError } = await referee.client.rpc(
      "remove_organization_member",
      { member_id: ownerMembership!.id },
    );
    expect(removeError).not.toBeNull();
    expect(removeError?.message).toMatch(/dueño/i);
  });
});

describe("Aislamiento entre capitanes de equipo", () => {
  it("un capitán no puede leer ni editar el equipo de otro capitán", async () => {
    const captainA = await createSignedInTestUser("captain-a");
    createdUserIds.push(captainA.userId);
    const captainB = await createSignedInTestUser("captain-b");
    createdUserIds.push(captainB.userId);

    const admin = adminClient();
    const { data: teamA } = await admin
      .from("teams")
      .insert({ name: `Equipo A ${Date.now()}`, captain_id: captainA.userId })
      .select("id, name")
      .single();

    const { data: seenByB, error: seenByBError } = await captainB.client
      .from("teams")
      .select("id, name")
      .eq("id", teamA!.id);
    expect(seenByBError).toBeNull();
    expect(seenByB).toEqual([]);

    await captainB.client
      .from("teams")
      .update({ name: "Hackeado" })
      .eq("id", teamA!.id);

    const { data: teamAfter } = await admin
      .from("teams")
      .select("name")
      .eq("id", teamA!.id)
      .single();
    expect(teamAfter?.name).toBe(teamA!.name);
  });
});

describe("Aceptar invitación con correo equivocado", () => {
  it("falla explícitamente si la cuenta que acepta no es la invitada", async () => {
    const owner = await createSignedInTestUser("owner-inv");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Invitacion ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const admin = adminClient();
    const { data: invitation } = await admin
      .from("organization_invitations")
      .insert({
        organization_id: org!.id,
        email: uniqueEmail("nadie"),
        role: "manager",
        invited_by: owner.userId,
      })
      .select("token")
      .single();

    const wrongUser = await createSignedInTestUser("intruso");
    createdUserIds.push(wrongUser.userId);

    const { error } = await wrongUser.client.rpc(
      "accept_organization_invitation",
      { invitation_token: invitation!.token },
    );
    expect(error).not.toBeNull();
    expect(error?.message).toMatch(/otro correo/i);
  });
});
