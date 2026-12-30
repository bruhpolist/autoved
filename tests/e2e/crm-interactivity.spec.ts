import { expect, test } from "@playwright/test";
import sharp from "sharp";
import { expectNoHorizontalOverflow } from "./helpers";

test("CRM works without the dev WebSocket and previews multiple uploaded photos", async ({ page }, info) => {
  test.skip(!["chromium-desktop", "webkit-desktop"].includes(info.project.name));
  await page.routeWebSocket("**/_next/hmr*", socket => socket.close());
  await page.goto("/crm/login");
  await page.getByLabel("Логин", { exact: true }).fill("admin");
  await page.getByLabel("Пароль", { exact: true }).fill("admin");
  await page.getByRole("button", { name: "Войти в CRM" }).click();
  await expect(page).toHaveURL(/\/crm$/);
  await page.goto("/crm/listings/new");
  await page.getByRole("combobox", { name: "Марка", exact: true }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.screenshot({path:info.outputPath("make-options.png")});
  await expect(page.getByRole("listbox")).toHaveCSS("position","absolute");
  const menu=await page.getByRole("listbox").boundingBox();
  expect(menu!.height).toBeLessThanOrEqual(290);
  const rows=await page.getByRole("option").all();
  const first=await rows[0].boundingBox(); const second=await rows[1].boundingBox();
  expect(second!.y).toBeGreaterThanOrEqual(first!.y+first!.height-1);
  expect(Math.abs(first!.x-second!.x)).toBeLessThan(2);
  await page.getByRole("combobox", { name: "Марка", exact:true }).fill("Acura");
  await page.getByRole("option", { name: "Acura", exact: true }).click();
  await page.getByRole("combobox", { name: "Модель", exact: true }).click();
  await page.getByRole("option", { name: "MDX", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Год", exact: true })).toBeEnabled();

  let releaseUploads!: () => void;
  const uploadsReleased = new Promise<void>(resolve => { releaseUploads = resolve; });
  await page.route("**/api/crm/media", async route => {
    await uploadsReleased;
    await route.continue();
  });
  const buffer = await sharp({ create: { width: 320, height: 200, channels: 3, background: "#1d3a5f" } }).png().toBuffer();
  const file = (name: string) => ({ name, mimeType: "image/png", buffer });
  const upload = page.getByLabel("Загрузить фотографии", { exact: true });
  await expect(upload).toHaveAttribute("multiple", "");
  await upload.setInputFiles([file("first.png"), file("second.png")]);
  await expect(page.locator(".crm-upload-preview")).toHaveCount(2);
  await expect.poll(() => page.locator(".crm-upload-preview img").evaluateAll(images =>
    images.every(image => (image as HTMLImageElement).naturalWidth > 0),
  )).toBe(true);
  releaseUploads();
  await expect(page.locator(".crm-photo")).toHaveCount(2);
  await expect(page.locator(".crm-upload-preview")).toHaveCount(0);
  await page.locator("#media").scrollIntoViewIfNeeded();
  for(const photo of await page.locator(".crm-photo-preview").all()) {
    await expect.poll(()=>photo.locator("img").evaluate(image=>(image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect.poll(async()=>{const bounds=await photo.locator("img").boundingBox();return bounds?.height??0;}).toBeGreaterThan(80);
    const image=await photo.locator("img").boundingBox();
    const button=await photo.boundingBox();
    expect(button!.height).toBeGreaterThanOrEqual(image!.height);
  }
  await page.locator("#media").screenshot({path:info.outputPath("photo-thumbnails.png")});
  await page.getByRole("button", { name: "Посмотреть фото 2", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Просмотр фотографий", exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".vehicle-gallery-counter")).toHaveText("2 / 2");
  await expect.poll(() => dialog.locator(".vehicle-gallery > div:first-child img").evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await dialog.getByRole("button", { name: "Следующее фото", exact: true }).click();
  await expect(dialog.locator(".vehicle-gallery-counter")).toHaveText("1 / 2");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoHorizontalOverflow(page);
    const bounds = await dialog.boundingBox();
    expect(bounds!.width).toBeLessThanOrEqual(width);
    await page.screenshot({ path: info.outputPath(`photo-preview-${width}.png`) });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await upload.setInputFiles(file("third.png"));
  await expect(page.locator(".crm-photo")).toHaveCount(3);
  await expect(page.locator(".crm-photo-count")).toHaveText("3 / 15");
});

test("CRM groups numeric inputs while saving numbers and preserving decimal rates", async ({page},info)=>{
  test.skip(!["chromium-desktop","webkit-desktop"].includes(info.project.name));
  await page.goto("/crm/login");
  await page.getByLabel("Логин",{exact:true}).fill("admin");
  await page.getByLabel("Пароль",{exact:true}).fill("admin");
  await page.getByRole("button",{name:"Войти в CRM"}).click();
  await expect(page).toHaveURL(/\/crm$/);
  await page.goto("/crm/listings/new");
  const price=page.getByLabel("Цена, USD",{exact:true});
  await expect(price).toHaveValue("");
  await expect(price).toHaveAttribute("placeholder","Например: 25 000");
  await price.focus();
  await expect(price).toHaveValue("");
  await expect(page.getByLabel("Пробег, км",{exact:true})).toHaveValue("");
  await expect(page.getByLabel("Объём, см³",{exact:true})).toHaveValue("");
  for(const label of ["КПП","Марка"]) {
    const control=page.getByRole("combobox",{name:label,exact:true});
    await control.click();await expect(control).toHaveAttribute("aria-expanded","true");
    await control.click();await expect(control).toHaveAttribute("aria-expanded","false");
    await control.dblclick();await expect(control).toHaveAttribute("aria-expanded","false");
  }
  const inspection=page.locator("#inspection");
  const row=await inspection.locator(".crm-fields").first().boundingBox();
  const summary=await inspection.locator("label").filter({hasText:"Результат осмотра"}).boundingBox();
  expect(summary!.y-row!.y-row!.height).toBeGreaterThanOrEqual(16);
  const addCategory=await page.getByRole("button",{name:"Добавить категорию осмотра",exact:true}).boundingBox();
  const addEvent=await page.getByRole("button",{name:"Добавить событие",exact:true}).boundingBox();
  expect(addEvent!.x-addCategory!.x-addCategory!.width).toBeGreaterThanOrEqual(12);

  await price.fill("20000");
  await expect(price).toHaveValue("20 000");
  await price.press("Home");
  await price.press("ArrowRight");
  await price.press("ArrowRight");
  await price.press("ArrowRight");
  await price.press("Backspace");
  await expect(price).toHaveValue("2 000");
  await price.fill("1000000");
  await page.getByLabel("Пробег, км",{exact:true}).fill("120000");
  await expect(page.getByLabel("Пробег, км",{exact:true})).toHaveValue("120 000");
  await page.getByLabel("Объём, см³",{exact:true}).fill("2998");
  await expect(page.getByLabel("Объём, см³",{exact:true})).toHaveValue("2 998");
  await page.getByRole("button",{name:"Сохранить черновик",exact:true}).click();
  await expect(page).toHaveURL(/\/crm\/listings\/[a-f0-9-]+$/);
  const record=await (await page.request.get(`/api/crm/vehicles/${page.url().split("/").pop()}`)).json();
  expect(record.draft.pricing.amount).toBe(1000000);
  expect(record.draft.specification.mileage).toBe(120000);
  expect(record.draft.specification.engineCC).toBe(2998);
  await page.reload();
  await expect(price).toHaveValue("1 000 000");
  await page.goto("/crm/settings");
  for(const name of ["Услуги AutoVed","Доставка из Европы","Доставка из России","Курсы валют"]) await expect(page.getByRole("group",{name,exact:true})).toBeVisible();
  let payload: Record<string,unknown>={};
  await page.route("**/api/crm/settings",async route=>{payload=route.request().postDataJSON();await route.fulfill({status:200,contentType:"application/json",body:'{"ok":true}'});});
  const section=page.locator("section").filter({has:page.getByRole("heading",{name:"Расчёты стоимости",exact:true})});
  await section.screenshot({path:info.outputPath("operations-settings-desktop.png")});
  await page.setViewportSize({width:320,height:900});
  await expectNoHorizontalOverflow(page);
  await section.screenshot({path:info.outputPath("operations-settings-mobile.png")});
  await page.setViewportSize({width:1440,height:900});
  await section.getByLabel("Минимальная стоимость услуг, USD",{exact:true}).fill("20000");
  await section.getByLabel("Курс EUR/USD",{exact:true}).fill("1,25");
  await expect(section.getByLabel("Курс EUR/USD",{exact:true})).toHaveValue("1,25");
  const saved=page.waitForResponse(response=>response.url().endsWith("/api/crm/settings")&&response.request().method()==="POST");
  await section.getByRole("button",{name:"Сохранить",exact:true}).click();
  await saved;
  expect(payload.importMinimumMargin).toBe(20000);
  expect(payload.eurToUsd).toBe(1.25);
});
