import { expect, test } from "@playwright/test";

for (const javaScriptEnabled of [true, false]) {
  test.describe(`CRM login with JavaScript ${javaScriptEnabled ? "enabled" : "disabled"}`, () => {
    test.use({ javaScriptEnabled });
    test.beforeEach(async ({}, info) => {
      test.skip(Boolean(info.project.name) && info.project.name !== "chromium-desktop",
        "Authentication does not depend on viewport size");
    });

    test("rejects incorrect credentials and opens CRM with a session", async ({ page, baseURL }) => {
      await page.goto("/crm/login");
      const login = page.getByLabel("Логин", { exact: true });
      const password = page.getByLabel("Пароль", { exact: true });
      const submit = page.getByRole("button", { name: "Войти в CRM" });

      await login.fill("admin");
      await password.fill("wrong-password");
      const rejected = page.waitForResponse(response =>
        response.url().endsWith("/api/crm/login") && response.request().method() === "POST",
      );
      await submit.click();
      expect((await rejected).status()).toBe(javaScriptEnabled ? 401 : 303);
      await expect(page.getByRole("alert").filter({ hasText: "Неверный логин или пароль" })).toBeVisible();
      expect(new URL(page.url()).searchParams.has("password")).toBe(false);
      expect(new URL(page.url()).searchParams.has("username")).toBe(false);

      await login.fill("admin");
      await password.fill("admin");
      await submit.click();
      await expect(page).toHaveURL(/\/crm$/);
      expect((await page.context().cookies()).find(cookie => cookie.name === "autoved_crm_session")?.httpOnly).toBe(true);
      await page.request.post("/api/crm/logout", {
        headers: { origin: new URL(baseURL!).origin },
      });
      await page.goto("/crm");
      await expect(page).toHaveURL(/\/crm\/login$/);
    });
  });
}
