import { expect, test } from "@playwright/test";

import {
  adminClient,
  TEST_PASSWORD,
  uniqueEmail,
} from "../helpers/supabase-admin";

/**
 * Smoke tests mínimos a través del navegador real. Los usuarios se crean ya
 * confirmados con service_role (no signUp() real) para no depender del
 * envío de correo de Supabase ni de su límite de tasa — ver Contexto del
 * plan de esta suite / docs/09-DECISIONES-TECNICAS.md.
 */

test.describe("flujo de organizador", () => {
  test("login completa la organización pendiente y muestra /dashboard", async ({
    page,
  }) => {
    const admin = adminClient();
    const email = uniqueEmail("pw-organizador");
    const orgName = `Liga Playwright ${Date.now()}`;

    const { data: created } = await admin.auth.admin.createUser({
      email,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: "Ana Playwright",
        pending_organization_name: orgName,
      },
    });
    const userId = created!.user!.id;

    try {
      await page.goto("/login");
      await page.fill('input[name="email"]', email);
      await page.fill('input[name="password"]', TEST_PASSWORD);
      await page.click('button[type="submit"]');

      await page.waitForURL(/\/dashboard$/);
      await expect(page.locator("body")).toContainText(orgName);
      await expect(page.locator("body")).toContainText("Dueño");
    } finally {
      const { data: membership } = await admin
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", userId)
        .maybeSingle();
      if (membership) {
        await admin
          .from("organizations")
          .delete()
          .eq("id", membership.organization_id);
      }
      await admin.auth.admin.deleteUser(userId);
    }
  });
});

test.describe("flujo de capitán", () => {
  test("login completa el equipo pendiente y muestra /mi-equipo", async ({
    page,
  }) => {
    const admin = adminClient();
    const email = uniqueEmail("pw-capitan");
    const teamName = `Equipo Playwright ${Date.now()}`;

    const { data: created } = await admin.auth.admin.createUser({
      email,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: {
        full_name: "Carlos Playwright",
        pending_team_name: teamName,
      },
    });
    const userId = created!.user!.id;

    try {
      await page.goto("/login");
      await page.fill('input[name="email"]', email);
      await page.fill('input[name="password"]', TEST_PASSWORD);
      await page.click('button[type="submit"]');

      await page.waitForURL(/\/mi-equipo$/);
      await expect(page.locator("body")).toContainText(teamName);
    } finally {
      await admin.auth.admin.deleteUser(userId);
    }
  });
});

test.describe("aceptar invitación", () => {
  test("un árbitro invitado acepta y aparece con su rol en /dashboard", async ({
    page,
  }) => {
    const admin = adminClient();

    const ownerEmail = uniqueEmail("pw-owner");
    const { data: ownerCreated } = await admin.auth.admin.createUser({
      email: ownerEmail,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Owner Playwright" },
    });
    const ownerId = ownerCreated!.user!.id;

    const { data: org } = await admin
      .from("organizations")
      .insert({
        name: `Org Invitacion Playwright ${Date.now()}`,
        slug: `org-invitacion-pw-${Date.now()}`,
        created_by: ownerId,
      })
      .select("id")
      .single();
    await admin
      .from("organization_members")
      .insert({ organization_id: org!.id, user_id: ownerId, role: "owner" });

    const refereeEmail = uniqueEmail("pw-referee");
    const { data: refereeCreated } = await admin.auth.admin.createUser({
      email: refereeEmail,
      password: TEST_PASSWORD,
      email_confirm: true,
      user_metadata: { full_name: "Referee Playwright" },
    });
    const refereeId = refereeCreated!.user!.id;

    const { data: invitation } = await admin
      .from("organization_invitations")
      .insert({
        organization_id: org!.id,
        email: refereeEmail,
        role: "referee",
        invited_by: ownerId,
      })
      .select("token")
      .single();

    try {
      await page.goto("/login");
      await page.fill('input[name="email"]', refereeEmail);
      await page.fill('input[name="password"]', TEST_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL(/\/$/);

      await page.goto(`/invitaciones/${invitation!.token}`);
      await expect(page.locator("main")).toContainText("Árbitro");
      await page.click('button:has-text("Aceptar invitación")');

      await page.waitForURL(/\/dashboard$/);
      await expect(page.locator("body")).toContainText("Árbitro");
    } finally {
      await admin.from("organizations").delete().eq("id", org!.id);
      await admin.auth.admin.deleteUser(ownerId);
      await admin.auth.admin.deleteUser(refereeId);
    }
  });
});
