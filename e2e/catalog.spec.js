import { test, expect } from "@playwright/test";

import { navbar } from "./helpers.js";

test.describe("Catálogo", () => {
  test("muestra productos y filtra por búsqueda", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Piezas robóticas" })).toBeVisible();
    await expect(page.locator("article.product-card").first()).toBeVisible();

    await page.getByLabel("Buscar componente").fill("Servo");
    await expect(page).toHaveURL(/q=Servo/);

    await expect(page.getByText("Servo Hidraulico KRAKEN")).toBeVisible();
    await expect(page.getByText("Neuro-Core X9")).toHaveCount(0);
  });

  test("añade un producto al carrito", async ({ page }) => {
    await page.goto("/");

    await page
      .getByRole("button", { name: /Añadir .* al carrito/ })
      .first()
      .click();
    await expect(navbar(page).getByRole("link", { name: /Carrito \(1\)/ })).toBeVisible();

    await navbar(page)
      .getByRole("link", { name: /Carrito/ })
      .click();
    await expect(page.getByRole("heading", { name: "Resumen del pedido" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Inicia sesión para pedir" })).toBeVisible();
  });
});
