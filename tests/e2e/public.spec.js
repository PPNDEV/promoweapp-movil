import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // La interfaz puede usar Google Fonts en produccion, pero los E2E no deben
  // depender de que un servicio externo responda para completar `page.goto`.
  await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
  await page.route("https://fonts.gstatic.com/**", (route) => route.abort());

  await page.addInitScript(() => {
    localStorage.setItem("visit-santa-rosa-analytics-consent", "declined");
  });
});

test("la invitación abre la encuesta y no vuelve al regresar a la portada", async ({ page }) => {
  await page.goto("/");
  const invitation = page.getByRole("dialog", { name: /Cómo fue tu visita/i });
  await expect(invitation.getByRole("heading")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(invitation.getByRole("link", { name: "Ir a la encuesta" })).toBeFocused();
  await invitation.getByRole("link", { name: "Ir a la encuesta" }).click();
  await expect(page).toHaveURL(/\/#encuesta-satisfaccion$/);
  const survey = page.locator("#encuesta-satisfaccion");
  await expect(survey.getByRole("heading")).toBeInViewport();
  await expect(survey.getByLabel("Nombre completo")).toBeVisible();
  await expect(survey.getByLabel("Cédula", { exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator(".home-cover")).toBeVisible();
  await expect(invitation).toHaveCount(0);
});

test("inicio usa únicamente portada y contenido público de Firebase", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Seguir navegando" }).click();

  await expect(page.locator(".hero-slide.active img")).toHaveAttribute(
    "src",
    /hero1\.png/,
  );
  await expect(page.getByText("Experiencias publicadas")).toBeVisible();
  await expect(page.getByText("Kayak E2E").first()).toBeVisible();
  await expect(page.getByText("Actividad pendiente E2E")).toHaveCount(0);
  await expect(page.locator(".hero-slide h1, .hero-slide h2, .hero-slide p")).toHaveCount(0);
});

test("la navegación cliente de Inicio a Explorar no activa el ErrorBoundary", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Seguir navegando" }).click();
  await page.getByRole("link", { name: "Explorar", exact: true }).click();

  await expect(page).toHaveURL(/\/explorar$/);
  await expect(page.getByRole("heading", { level: 1, name: /Explora Santa Rosa/i })).toBeVisible();
  await expect(page.getByText("No pudimos mostrar esta pantalla.")).toHaveCount(0);
});

test("exploración conserva filtros compartibles y abre el detalle", async ({ page }) => {
  await page.goto("/explorar?q=Kayak&tipo=actividades&isla=Jambel%C3%AD");

  const result = page.locator(".explore-card", { hasText: "Kayak E2E" });
  await expect(result).toBeVisible();
  await expect(page.locator(".explore-card")).toHaveCount(1);
  await expect(page).toHaveURL(/q=Kayak.*tipo=actividades.*isla=Jambel/);

  await result.click();
  await expect(page.getByRole("heading", { level: 1, name: "Kayak E2E" })).toBeVisible();
  await expect(page.getByText("Recorrido verificado por los manglares.")).toBeVisible();
});

test("mapa y contacto muestran únicamente valores publicados", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Seguir navegando" }).click();
  // Reproduce un desplazamiento gradual para activar las secciones diferidas
  // que usan IntersectionObserver.
  for (let top = 400; top <= 2_400; top += 400) {
    await page.evaluate((scrollTop) => window.scrollTo(0, scrollTop), top);
    await page.waitForTimeout(75);
  }
  const map = page.locator("#mapa-georeferencial");

  await expect(map).toBeVisible();
  await expect(map.getByText("Kayak E2E").first()).toBeVisible();
  await expect(page.getByText("turismo@santarosa.gob.ec").first()).toBeVisible();
  await expect(page.getByText("+593 7 000 0000").first()).toBeVisible();
});

test("inicio no genera desbordamiento en móvil ni tablet", async ({ page }) => {
  for (const viewport of [
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 768, height: 1024 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator(".hero-slide.active img")).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }
});

test("un administrador sin correo verificado accede y aprueba moderación", async ({ page }) => {
  await page.goto("/login");
  await page.locator("#email").fill("admin.e2e@example.com");
  await page.locator("#password").fill("ValidPassword123!");
  await page.locator('button[type="submit"]').click();

  await expect(page).toHaveURL(/\/admin(?:\/)?$/);
  await page.goto("/admin/moderacion");
  await expect(page.getByText("Actividad pendiente E2E")).toBeVisible();
  await page.getByRole("button", { name: /Aprobar/ }).click();
  await expect(page.getByText(/aprobada y publicada/i)).toBeVisible();
  await expect(page.getByText("Actividad pendiente E2E")).toHaveCount(0);

  await page.goto("/explorar?q=Actividad%20pendiente%20E2E");
  await expect(page.locator(".explore-card", { hasText: "Actividad pendiente E2E" })).toBeVisible();
});
