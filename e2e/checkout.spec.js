import { test, expect } from "@playwright/test";

import { navbar, register, uniqueUsername } from "./helpers.js";

test.describe("Pedidos", () => {
  test("un cliente crea un pedido desde el carrito", async ({ page }) => {
    const username = uniqueUsername("buyer");
    await register(page, { username, email: `${username}@example.com` });

    await page.goto("/");
    await page
      .getByRole("button", { name: /Añadir .* al carrito/ })
      .first()
      .click();
    await navbar(page)
      .getByRole("link", { name: /Carrito/ })
      .click();

    await expect(page.getByRole("heading", { name: "Resumen del pedido" })).toBeVisible();
    await page.getByRole("button", { name: "Confirmar pedido" }).click();

    await expect(page).toHaveURL(/\/pedidos$/);
    await expect(page.getByRole("heading", { name: "Mis pedidos" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Pedido #\d+/ })).toBeVisible();
  });
});
