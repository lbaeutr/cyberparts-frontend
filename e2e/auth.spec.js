import { test, expect } from "@playwright/test";

import { login, navbar, register, uniqueUsername } from "./helpers.js";

test.describe("Autenticación", () => {
  test("protege las rutas privadas", async ({ page }) => {
    await page.goto("/pedidos");
    await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
  });

  test("rechaza credenciales inválidas", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Usuario o correo").fill("admin");
    await page.getByLabel("Contraseña").fill("incorrecta");
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page.getByRole("alert")).toBeVisible();
    await expect(navbar(page).getByRole("button", { name: "Salir" })).toHaveCount(0);
  });

  test("registra un cliente y cierra sesión", async ({ page }) => {
    const username = uniqueUsername("client");
    await register(page, { username, email: `${username}@example.com` });

    await expect(navbar(page).getByRole("link", { name: "Pedidos" })).toBeVisible();
    await navbar(page).getByRole("button", { name: "Salir" }).click();
    await expect(navbar(page).getByRole("link", { name: "Entrar" })).toBeVisible();
  });

  test("inicia sesión como admin", async ({ page }) => {
    await login(page, "admin", "Admin123!");
    await expect(navbar(page).getByRole("link", { name: "Panel" })).toBeVisible();
    await expect(navbar(page).getByRole("link", { name: "Usuarios" })).toBeVisible();
  });
});
