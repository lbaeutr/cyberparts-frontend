import { expect } from "@playwright/test";

export const PASSWORD = "E2ePass123!";

export function uniqueUsername(prefix = "e2e") {
  return `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
}

export function navbar(page) {
  return page.locator("nav.navbar");
}

export async function login(page, username, password) {
  await page.goto("/login");
  await page.getByLabel("Usuario o correo").fill(username);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(navbar(page).getByRole("button", { name: "Salir" })).toBeVisible();
}

export async function register(page, { username, email, password = PASSWORD }) {
  await page.goto("/register");
  await page.getByLabel("Usuario").fill(username);
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel(/Contraseña/).fill(password);
  await page.getByRole("button", { name: "Registrarme" }).click();
  await expect(navbar(page).getByRole("button", { name: "Salir" })).toBeVisible();
}
