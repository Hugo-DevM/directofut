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

function minimalTournamentFixture(organizationId: string, createdBy: string) {
  return {
    organization_id: organizationId,
    name: `Torneo ${Date.now()}`,
    format: "round_robin_1",
    sex: "varonil",
    level: ["libre"],
    created_by: createdBy,
  };
}

describe("Aislamiento de torneos entre organizaciones", () => {
  it("una organización no puede leer ni editar el torneo de otra", async () => {
    const admin = adminClient();

    const ownerA = await createSignedInTestUser("owner-tourn-a");
    createdUserIds.push(ownerA.userId);
    const { data: orgA } = await ownerA.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Torneo A ${Date.now()}` },
    );
    createdOrgIds.push(orgA!.id);

    const { data: tournamentA } = await admin
      .from("tournaments")
      .insert(minimalTournamentFixture(orgA!.id, ownerA.userId))
      .select("id, name")
      .single();

    const ownerB = await createSignedInTestUser("owner-tourn-b");
    createdUserIds.push(ownerB.userId);
    const { data: orgB } = await ownerB.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Torneo B ${Date.now()}` },
    );
    createdOrgIds.push(orgB!.id);

    const { data: seenByB, error: seenByBError } = await ownerB.client
      .from("tournaments")
      .select("id, name")
      .eq("id", tournamentA!.id);
    expect(seenByBError).toBeNull();
    expect(seenByB).toEqual([]);

    await ownerB.client
      .from("tournaments")
      .update({ name: "Hackeado" })
      .eq("id", tournamentA!.id);

    const { data: tournamentAfter } = await admin
      .from("tournaments")
      .select("name")
      .eq("id", tournamentA!.id)
      .single();
    expect(tournamentAfter?.name).toBe(tournamentA!.name);
  });
});

describe("RF-006: permisos por rol sobre torneos", () => {
  it("un referee no puede crear ni editar un torneo (solo owner/manager)", async () => {
    const admin = adminClient();

    const owner = await createSignedInTestUser("owner-tourn-r");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc(
      "create_organization_with_owner",
      { org_name: `Org Torneo Referee ${Date.now()}` },
    );
    createdOrgIds.push(org!.id);

    const referee = await createSignedInTestUser("referee-tourn");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: referee.userId,
      role: "referee",
    });

    const { error: insertError } = await referee.client
      .from("tournaments")
      .insert(minimalTournamentFixture(org!.id, referee.userId));
    expect(insertError).not.toBeNull();

    const { data: tournament } = await admin
      .from("tournaments")
      .insert(minimalTournamentFixture(org!.id, owner.userId))
      .select("id, name")
      .single();

    await referee.client
      .from("tournaments")
      .update({ name: "Hackeado" })
      .eq("id", tournament!.id);

    const { data: tournamentAfter } = await admin
      .from("tournaments")
      .select("name")
      .eq("id", tournament!.id)
      .single();
    expect(tournamentAfter?.name).toBe(tournament!.name);
  });
});
