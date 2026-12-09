import { test, expect } from "@playwright/test";

import { login, navbar } from "./helpers.js";

test.describe("Roles", () => {
  test("ADMIN accede al panel y a usuarios", async ({ page }) => {
    await login(page, "admin", "Admin123!");

    await page.goto("/panel");
    await expect(page.getByRole("heading", { name: "Gestión de productos" })).toBeVisible();

    await page.goto("/admin/usuarios");
    await expect(page.getByRole("heading", { name: "Usuarios y roles" })).toBeVisible();
  });

  test("GESTOR entra al panel pero no a usuarios", async ({ page }) => {
    await login(page, "morpheus", "Matrix123!");

    await expect(navbar(page).getByRole("link", { name: "Panel" })).toBeVisible();
    await expect(navbar(page).getByRole("link", { name: "Usuarios" })).toHaveCount(0);

    await page.goto("/admin/usuarios");
    await expect(page.getByRole("heading", { name: "Acceso denegado" })).toBeVisible();
  });

  test("CLIENTE no entra al panel", async ({ page }) => {
    await login(page, "trinity", "Matrix123!");

    await expect(navbar(page).getByRole("link", { name: "Panel" })).toHaveCount(0);

    await page.goto("/panel");
    await expect(page.getByRole("heading", { name: "Acceso denegado" })).toBeVisible();
  });
});
