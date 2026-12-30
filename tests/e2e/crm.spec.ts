import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import {formatNumberInput,normalizeNumberInput} from "../../components/ui/number-input";
import { expectNoHorizontalOverflow } from "./helpers";
async function choose(page: import("@playwright/test").Page, label: string, option?: string) {
  const control=page.getByRole("combobox",{name:label,exact:true});
  await control.click();
  if(option && await control.evaluate(element=>element.tagName==="INPUT")) await control.fill(option);
  const choices = page.getByRole("listbox").getByRole("option").filter({hasNot:page.locator(":disabled")});
  if (option) await page.getByRole("option",{name:option,exact:true}).click();
  else await choices.first().click();
}

test.describe("integrated CRM", () => {
  test.beforeEach(async ({}, info) => {
    test.skip(
      info.project.name !== "chromium-desktop",
      "CRM exercises all viewport widths in one isolated workflow",
    );
  });
  test.setTimeout(120000);
  test("dependent vehicle selectors and delivery form preserve saved values", async ({ page }) => {
    await page.goto("/crm/login");
    await page.getByLabel("Логин").fill("admin");
    await page.getByLabel("Пароль", {exact:true}).fill("admin");
    await page.getByRole("button",{name:"Войти в CRM"}).click();
    await expect(page).toHaveURL(/\/crm$/);
    await page.goto("/crm/listings");
    for (const width of [768,390,320]) {
      await page.setViewportSize({width,height:900});
      const identity = page.locator(".crm-car-identity").first();
      await expect(identity).toBeVisible();
      expect((await identity.boundingBox())!.width).toBeGreaterThanOrEqual(260);
      await expect(async () => { await expectNoHorizontalOverflow(page); }).toPass({timeout:3000});
    }
    await page.setViewportSize({width:1440,height:900});
    await page.goto("/crm/listings/new");
    await expect(page.getByLabel("Модель",{exact:true})).toBeDisabled();
    await choose(page,"Марка","Toyota");
    await expect(page.getByLabel("Модель",{exact:true})).toBeEnabled();
    await choose(page,"Модель","RAV4");
    await choose(page,"Год","2021");
    await choose(page,"Поколение");
    const engine = page.getByLabel("Двигатель из справочника",{exact:true});
    await expect(engine).toBeEnabled();
    await choose(page,"Двигатель из справочника");
    await expect(page.getByLabel("Объём, см³")).not.toHaveValue("0");
    await expect(page.getByLabel("Двигатель: обозначение")).not.toHaveValue("");
    await choose(page,"Марка","BMW");
    await expect(page.getByLabel("Модель",{exact:true})).toHaveValue("");
    await expect(page.getByLabel("Год",{exact:true})).toBeDisabled();
    await expect(engine).toHaveValue("");
    await expect(page.getByLabel("Объём, см³")).toHaveValue("");
    // An incomplete hierarchical choice is a valid draft, but cannot be published.
    await page.getByRole("button",{name:"Сохранить черновик",exact:true}).click();
    await expect(page).toHaveURL(/\/crm\/listings\/[a-f0-9-]+$/);
    await expect(page.getByRole("button",{name:"Опубликовать изменения"})).toBeDisabled();
    await page.goto("/crm/content/new?kind=delivery");
    await choose(page,"Марка","Toyota");
    await choose(page,"Модель","RAV4");
    await choose(page,"Год","2021");
    await page.getByLabel("Цена, USD",{exact:true}).fill("24000");
    await page.getByRole("button",{name:"Сохранить черновик",exact:true}).click();
    await expect(page).toHaveURL(/\/crm\/content\/[a-f0-9-]+$/);
    await page.reload();
    await expect(page.getByLabel("Марка",{exact:true})).toHaveValue("Toyota");
    await expect(page.getByLabel("Модель",{exact:true})).toHaveValue("RAV4");
    await expect(page.getByLabel("Год",{exact:true})).toHaveValue("2021");
    for (const width of [1440,768,390,320]) {
      await page.setViewportSize({width,height:900});
      await expectNoHorizontalOverflow(page);
    }
  });
  test("auth, PostgreSQL editor, shared preview, publish/hide, media, full-access navigation and logout", async ({
    page,
    request,
  }) => {
    const denied = await request.get("/api/crm/vehicles");
    expect(denied.status()).toBe(401);
    const forbidden = await request.post("/api/crm/vehicles", {
      headers: { origin: "https://other.example" },
      data: {},
    });
    expect(forbidden.status()).toBe(403);
    await page.goto("/crm");
    await expect(page).toHaveURL(/\/crm\/login/);
    await expect(
      page.getByRole("heading", { name: "Вход в CRM" }),
    ).toBeVisible();
    const loginButton = page.getByRole("button", { name: "Войти в CRM" });
    await expect(loginButton).toHaveCSS("background-color", "rgb(29, 58, 95)");
    await loginButton.hover();
    await expect(loginButton).toHaveCSS("background-color", "rgb(22, 45, 74)");
    await page.getByLabel("Логин").fill("admin");
    await page.getByLabel("Пароль", { exact: true }).fill("wrong");
    await page.getByRole("button", { name: "Войти в CRM" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Неверный логин или пароль" }),
    ).toHaveText("Неверный логин или пароль");
    await page.getByLabel("Пароль", { exact: true }).fill("admin");
    await page.getByRole("button", { name: "Войти в CRM" }).click();
    await expect(page).toHaveURL(/\/crm$/);
    const cookies = await page.context().cookies();
    expect(
      cookies.find((c) => c.name === "autoved_crm_session")?.httpOnly,
    ).toBe(true);
    for (const width of [1440, 1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoHorizontalOverflow(page);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page
      .getByRole("link", { name: "Добавить автомобиль", exact: true })
      .click();
    const marker = `CRM-${randomUUID().slice(0, 8)}`;
    await page.getByRole("button", { name: "Нет в справочнике?", exact: true }).click();
    await page.getByLabel("Марка", { exact: true }).fill("Toyota");
    await page.getByLabel("Год", { exact: true }).fill("2021");
    await page.getByLabel("Модель", { exact: true }).fill(marker);
    await page.getByLabel("Цена, USD", { exact: true }).fill("25000");
    await page.getByLabel("Двигатель: обозначение").fill("2.0 бензин");
    await page.getByLabel("Объём, см³").fill("1998");
    await page
      .getByLabel("Описание", { exact: true })
      .fill("Автомобиль для проверки настоящего сохранения и публикации CRM.");
    const image = await sharp({
      create: { width: 400, height: 250, channels: 3, background: "#1d3a5f" },
    })
      .png()
      .toBuffer();
    await page
      .getByLabel("Загрузить фотографии", { exact: true })
      .setInputFiles({
        name: "vehicle.png",
        mimeType: "image/png",
        buffer: image,
      });
    await expect(
      page.getByRole("button", { name: "Главное фото" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Сохранить черновик" }).click();
    await expect(page.getByRole("status")).toHaveText("Черновик сохранён");
    await expect(page).toHaveURL(/\/crm\/listings\/[a-f0-9-]+$/);
    const id = page.url().split("/").pop()!;
    const draftRecord = await (
      await page.request.get(`/api/crm/vehicles/${id}`)
    ).json();
    const photoUrl = draftRecord.draft.media[0].url;
    expect((await request.get(photoUrl)).status()).toBe(404);
    const invalidImage = await page.request.post("/api/crm/media", {
      headers: {
        origin: "http://localhost:3100",
        "content-type": "image/jpeg",
      },
      data: "not an image",
    });
    expect(invalidImage.status()).toBe(422);
    await page.reload();
    await expect(page.getByRole("textbox", { name:"Модель", exact: true })).toHaveValue(
      marker,
    );
    await page.getByLabel("Цена, USD", { exact: true }).fill("26000");
    await page
      .getByRole("button", { name: "Предпросмотр карточки", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toContainText(marker);
    await expect(page.getByRole("dialog")).toContainText("26");
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Страница", exact: true })
      .click();
    await expect(
      page
        .getByRole("dialog")
        .getByRole("heading", { name: `Toyota ${marker}` }),
    ).toBeVisible();
    const publicPage = await page.context().newPage();
    await publicPage.goto("/cars/toyota-rav4-2021", {
      waitUntil: "domcontentloaded",
    });
    const displayStyles = () =>
      ["h1", "h2", "p", "button.bg-navy"].map((selector) => {
        const element = document.querySelector(`.vehicle-detail ${selector}`)!;
        const style = getComputedStyle(element);
        return {
          fontFamily: style.fontFamily,
          fontSize: style.fontSize,
          fontWeight: style.fontWeight,
          lineHeight: style.lineHeight,
          padding: style.padding,
          margin: style.margin,
          borderRadius: style.borderRadius,
          background: style.backgroundColor,
          color: style.color,
        };
      });
    expect(await page.evaluate(displayStyles)).toEqual(
      await publicPage.evaluate(displayStyles),
    );
    await publicPage.close();
    await page.keyboard.press("Escape");
    expect((await request.get(`/cars/${id}`)).status()).toBe(404);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Опубликовать изменения" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Объявление опубликовано",
    );
    const publicResponse = await request.get(`/cars/${id}`);
    expect(publicResponse.status()).toBe(200);
    expect((await request.get(photoUrl)).status()).toBe(200);
    expect(
      (
        await request.get(
          `/_next/image?url=${encodeURIComponent(photoUrl)}&w=64&q=75`,
        )
      ).status(),
    ).toBe(400);
    expect(await publicResponse.text()).toContain(marker);
    await page.getByLabel("Цена, USD", { exact: true }).fill("27000");
    await page.getByRole("button", { name: "Сохранить черновик" }).click();
    await expect(page.getByRole("status")).toHaveText("Черновик сохранён");
    const record = await (
      await page.request.get(`/api/crm/vehicles/${id}`)
    ).json();
    expect(record.published.pricing.amount).toBe(26000);
    expect(record.draft.pricing.amount).toBe(27000);
    const stale = await page.request.post(`/api/crm/vehicles/${id}`, {
      headers: { origin: "http://localhost:3100" },
      data: { vehicle: {}, version: 1, action: "save" },
    });
    expect(stale.status()).toBe(409);
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Скрыть с сайта" }).click();
    await expect(page.getByRole("status")).toHaveText(
      "Автомобиль скрыт с сайта",
    );
    expect((await request.get(`/cars/${id}`)).status()).toBe(404);
    expect((await request.get(photoUrl)).status()).toBe(404);
    expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
      `/cars/${id}`,
    );
    for (const path of [
      "leads",
      "clients",
      "content",
      "analytics",
      "settings",
    ]) {
      await page.goto(`/crm/${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      await page.setViewportSize({ width: 320, height: 800 });
      await expectNoHorizontalOverflow(page);
      await page.setViewportSize({ width: 1440, height: 900 });
    }
    await page.getByRole("button", { name: "Выйти", exact: true }).click();
    await expect(page).toHaveURL(/\/crm\/login/);
    expect((await page.request.get("/api/crm/vehicles")).status()).toBe(401);
  });
  test("accepted leads, comments, client links, content and operational settings persist", async ({
    page,
    request,
  }) => {
    const marker = `CRM ${randomUUID().slice(0, 8)}`;
    const submission = await request.post("/api/leads", {
      headers: { "idempotency-key": randomUUID() },
      data: {
        contact: { name: marker, phone: "+375290000000" },
        comment: "Original customer text",
        snapshot: {
          source: "general",
          leadIntent: "consultation",
          capturedAt: new Date().toISOString(),
          topic: marker,
        },
      },
    });
    expect(submission.status()).toBe(200);
    const { leadId } = await submission.json();
    await page.goto("/crm/login");
    await page.getByLabel("Логин").fill("admin");
    await page.getByLabel("Пароль", { exact: true }).fill("admin");
    await page.getByRole("button", { name: "Войти в CRM" }).click();
    await expect(page).toHaveURL(/\/crm$/);
    await page.goto(`/crm/leads/${leadId}`);
    await expect(page.getByText("Original customer text")).toBeVisible();
    const processing = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Обработка заявки",
        exact: true,
      }),
    });
    await processing.getByRole("combobox", {name:"Статус",exact:true}).click();
    await page.getByRole("option",{name:"В работе",exact:true}).click();
    await processing
      .getByRole("button", { name: "Сохранить", exact: true })
      .click();
    await expect(processing.getByRole("status")).toHaveText(
      "Изменения сохранены",
    );
    await page.reload();
    await expect(processing.getByLabel("Статус", { exact: true })).toHaveText("В работе");
    await page
      .getByLabel("Добавить комментарий", { exact: true })
      .fill("Manager note");
    await page
      .getByRole("button", { name: "Добавить комментарий", exact: true })
      .click();
    await expect(page.getByText("Manager note", { exact: true })).toBeVisible();
    const client = page.locator("section").filter({
      has: page.getByRole("heading", { name: "Клиент", exact: true }),
    });
    await client.getByRole("combobox",{name:"Связать с клиентом"}).click();
    await page.getByRole("option",{name:"Создать нового из обращения",exact:true}).click();
    await client
      .getByRole("button", { name: "Сохранить", exact: true })
      .click();
    await page.getByRole("link", { name: "Открыть карточку клиента" }).click();
    await expect(page.getByLabel("Имя", { exact: true })).toHaveValue(marker);
    await expect(
      page.getByRole("link", { name: marker, exact: true }),
    ).toBeVisible();
    const content = await page.request.post("/api/crm/content", {
      headers: { origin: "http://localhost:3100" },
      data: {
        kind: "article",
        version: 0,
        action: "publish",
        data: {
          title: marker,
          category: "Проверка авто",
          readTime: "5 мин",
          excerpt: "Test content persisted in the isolated database",
          image:
            "https://images.unsplash.com/photo-1601742039554-d828f6866215?w=600&h=380&fit=crop&auto=format",
        },
      },
    });
    expect(content.status()).toBe(200);
    const { id } = await content.json();
    expect(await (await request.get("/")).text()).toContain(marker);
    await page.goto(`/crm/content/${id}`);
    await page.getByLabel("Заголовок", { exact: true }).fill(`${marker} draft`);
    const contentSaved = page.waitForResponse(
      (r) =>
        r.url().endsWith(`/api/crm/content/${id}`) &&
        r.request().method() === "POST",
    );
    await page.getByRole("button", { name: "Сохранить черновик" }).click();
    expect((await contentSaved).status()).toBe(200);
    await expect(
      page.getByRole("button", { name: "Сохранить черновик" }),
    ).toBeEnabled();
    await page.reload();
    await expect(page.getByLabel("Заголовок", { exact: true })).toHaveValue(
      `${marker} draft`,
    );
    expect(await (await request.get("/")).text()).not.toContain(
      `${marker} draft`,
    );
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Скрыть с сайта" }).click();
    await expect(
      page.getByText("Скрыто с сайта", { exact: true }),
    ).toBeVisible();
    expect(await (await request.get("/")).text()).not.toContain(marker);
    await page.goto("/crm/settings");
    const field = page.getByLabel("Минимальная стоимость услуг, USD", {
      exact: true,
    });
    const original = await field.inputValue();
    const section = page.locator("section").filter({
      has: page.getByRole("heading", {
        name: "Расчёты стоимости",
        exact: true,
      }),
    });
    await field.fill(String(Number(normalizeNumberInput(original)) + 100));
    const saved = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/crm/settings") &&
        r.request().method() === "POST",
    );
    await section
      .getByRole("button", { name: "Сохранить", exact: true })
      .click();
    expect((await saved).status()).toBe(200);
    await page.reload();
    await expect(field).toHaveValue(formatNumberInput(Number(normalizeNumberInput(original)) + 100));
    await field.fill(original);
    const restored = page.waitForResponse(
      (r) =>
        r.url().endsWith("/api/crm/settings") &&
        r.request().method() === "POST",
    );
    await section
      .getByRole("button", { name: "Сохранить", exact: true })
      .click();
    expect((await restored).status()).toBe(200);
    await expect(
      section.getByRole("button", { name: "Сохранить", exact: true }),
    ).toBeEnabled();
    await page.reload();
    await expect(field).toHaveValue(original);
  });
});
