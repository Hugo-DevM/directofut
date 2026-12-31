import { afterEach, describe, expect, it } from "vitest";

import { adminClient, anonClient, createSignedInTestUser } from "../helpers/supabase-admin";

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

describe("Perfil público de organización — owner/manager", () => {
  it("el owner edita el perfil público de su organización", async () => {
    const owner = await createSignedInTestUser("owner-org-profile");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Perfil ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const { error } = await owner.client
      .from("organizations")
      .update({
        description: "Liga amateur en Puerto Vallarta",
        location: "Puerto Vallarta, Jalisco",
        contact_phone: "322 000 0000",
        contact_email: "liga@example.test",
        website_url: "https://example.test",
      })
      .eq("id", org!.id);

    expect(error).toBeNull();

    const { data: updated } = await owner.client
      .from("organizations")
      .select("description, location")
      .eq("id", org!.id)
      .single();

    expect(updated).toMatchObject({
      description: "Liga amateur en Puerto Vallarta",
      location: "Puerto Vallarta, Jalisco",
    });
  });

  it("un manager también puede editar el perfil público", async () => {
    const admin = adminClient();
    const owner = await createSignedInTestUser("owner-org-profile-mgr");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Perfil Manager ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const manager = await createSignedInTestUser("manager-org-profile");
    createdUserIds.push(manager.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: manager.userId,
      role: "manager",
    });

    const { error } = await manager.client
      .from("organizations")
      .update({ description: "Actualizado por manager" })
      .eq("id", org!.id);

    expect(error).toBeNull();

    const { data: updated } = await admin
      .from("organizations")
      .select("description")
      .eq("id", org!.id)
      .single();
    expect(updated?.description).toBe("Actualizado por manager");
  });

  it("un referee no puede editar el perfil público", async () => {
    const admin = adminClient();
    const owner = await createSignedInTestUser("owner-org-profile-ref");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Perfil Referee ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    const referee = await createSignedInTestUser("referee-org-profile");
    createdUserIds.push(referee.userId);
    await admin.from("organization_members").insert({
      organization_id: org!.id,
      user_id: referee.userId,
      role: "referee",
    });

    await referee.client
      .from("organizations")
      .update({ description: "No debería aplicar" })
      .eq("id", org!.id);

    const { data: unchanged } = await admin
      .from("organizations")
      .select("description")
      .eq("id", org!.id)
      .single();
    expect(unchanged?.description).toBeNull();
  });
});

describe("Perfil público de organización — visible sin sesión", () => {
  it("un visitante sin sesión lee los campos nuevos del perfil", async () => {
    const owner = await createSignedInTestUser("owner-org-profile-anon");
    createdUserIds.push(owner.userId);
    const { data: org } = await owner.client.rpc("create_organization_with_owner", {
      org_name: `Org Perfil Anon ${Date.now()}`,
    });
    createdOrgIds.push(org!.id);

    await owner.client
      .from("organizations")
      .update({ description: "Visible para cualquiera" })
      .eq("id", org!.id);

    const visitor = anonClient();
    const { data, error } = await visitor
      .from("organizations")
      .select("name, description")
      .eq("id", org!.id)
      .single();

    expect(error).toBeNull();
    expect(data?.description).toBe("Visible para cualquiera");
  });
});
