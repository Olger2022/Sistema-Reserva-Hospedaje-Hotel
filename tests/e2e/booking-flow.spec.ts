import { test, expect } from "@playwright/test";

test("Flujo completo de reserva y pago en Hospedaje Caballerito", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Hospedaje Caballerito/i })).toBeVisible();

  // Navegar al motor de reservas
  await page.goto("/reservar?checkIn=2027-03-10&checkOut=2027-03-12&adults=2&children=0&rooms=1");

  // Paso 1: Elegir primera habitacion disponible
  const chooseBtn = page.getByRole("button", { name: "Elegir" }).first();
  await expect(chooseBtn).toBeVisible({ timeout: 15000 });
  await chooseBtn.click();

  // Paso 2: Datos del huesped
  await page.getByPlaceholder("Ej. Cuenca / Quito").fill("Cuenca");
  const inputs = page.locator("input");
  await inputs.nth(0).fill("Andres");
  await inputs.nth(1).fill("Mendoza");
  await inputs.nth(2).fill("andres.e2e@ejemplo.ec");
  await inputs.nth(3).fill("+593991112233");
  await inputs.nth(4).fill("0109876543");
  await page.getByRole("button", { name: /Continuar a Extras/i }).click();

  // Paso 3: Extras y cupon
  await page.getByPlaceholder("Codigo de cupon").fill("AMAZONIA10");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByText(/Cupon AMAZONIA10 aplicado/i)).toBeVisible();
  await page.getByRole("button", { name: /Revisar Resumen/i }).click();

  // Paso 4: Resumen
  await expect(page.getByText(/Total a Pagar/i)).toBeVisible();
  await page.getByRole("button", { name: /Ir al Pago/i }).click();

  // Paso 5: Pago (PayPhone Sandbox)
  await page.getByRole("button", { name: /Confirmar y Completar Reserva/i }).click();

  // Confirmacion con codigo unico, QR y descarga PDF
  await expect(page).toHaveURL(/\/reservar\/confirmacion\/HC-/, { timeout: 20000 });
  await expect(page.getByText(/Descargar Comprobante PDF/i)).toBeVisible();
});
