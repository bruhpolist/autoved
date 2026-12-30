import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { expectNoHorizontalOverflow } from "./helpers";

async function choose(page: Page, label: string, option: string) {
  const control=page.getByRole("combobox",{name:label,exact:true});
  await control.click();
  if(await control.evaluate(element=>element.tagName==="INPUT")) await control.fill(option);
  await page.getByRole("option",{name:option,exact:true}).click();
}

test("CRM custom filters, dependent fields, previews and fifteen-photo gallery", async ({page},info) => {
  test.skip(info.project.name !== "chromium-desktop");
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/crm/login");
  await page.getByLabel("Логин",{exact:true}).fill("admin");
  await page.getByLabel("Пароль",{exact:true}).fill("admin");
  await page.getByRole("button",{name:"Войти в CRM"}).click();
  await expect(page).toHaveURL(/\/crm$/);
  await page.goto("/crm/listings");
  await page.getByRole("button",{name:"Показать фильтры"}).click();
  await expect(page.getByRole("combobox",{name:"Модель",exact:true})).toBeDisabled();
  await choose(page,"Марка","Toyota");
  await expect(page.getByRole("combobox",{name:"Модель",exact:true})).toBeEnabled();
  await choose(page,"Модель","RAV4");
  await expect(page).toHaveURL(/model=RAV4/);
  await expect(page.locator("tbody tr")).not.toHaveCount(0);
  for (const row of await page.locator("tbody tr").all()) await expect(row).toContainText("Toyota RAV4");
  await page.getByRole("button",{name:"Скрыть фильтры"}).click();
  await expect(page.locator("#listing-filters")).toBeHidden();
  await page.getByRole("button",{name:"Сбросить фильтры"}).click();
  await choose(page,"Сортировка","Сначала дешевле");
  await page.goto("/crm/listings/new");
  await expect(page.locator("select")).toHaveCount(0);
  await choose(page,"Марка","Toyota");
  await expect(page.getByRole("combobox",{name:"Модель",exact:true})).toBeEnabled();
  await choose(page,"Модель","RAV4");
  await choose(page,"Год","2021");
  const engine = page.getByRole("combobox",{name:"Двигатель из справочника"});
  await expect(engine).toBeEnabled();
  await engine.click();
  await page.getByRole("option").first().click();
  await expect(page.getByLabel("Объём, см³")).not.toHaveValue("0");
  await page.getByLabel("Цена, USD",{exact:true}).fill("25000");
  await page.getByLabel("Описание",{exact:true}).fill("Проверка галереи из пятнадцати фотографий.");
  await page.getByRole("button",{name:"Предпросмотр карточки",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Предпросмотр объявления"})).toBeVisible();
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  await page.getByRole("button",{name:"Предпросмотр страницы",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Предпросмотр объявления"})).toBeVisible();
  for (const width of [1440,768,390,320]) {
    await page.setViewportSize({width,height:900});
    await expectNoHorizontalOverflow(page);
    const bounds = await page.getByRole("dialog",{name:"Предпросмотр объявления"}).boundingBox();
    expect(bounds!.width).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({width:1440,height:900});
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog",{name:"Предпросмотр объявления"})).toBeHidden();

  const buffer = await sharp({create:{width:320,height:200,channels:3,background:"#1d3a5f"}}).png().toBuffer();
  const photos = Array.from({length:15},(_,index) => ({name:`photo-${index+1}.png`,mimeType:"image/png",buffer}));
  await page.getByLabel("Загрузить фотографии",{exact:true}).setInputFiles([...photos,photos[0]]);
  await expect(page.locator(".crm-error")).toContainText("Можно загрузить до 15");
  await expect(page.locator(".crm-photo")).toHaveCount(0);
  await page.getByLabel("Загрузить фотографии",{exact:true}).setInputFiles(photos);
  await expect(page.locator(".crm-photo")).toHaveCount(15,{timeout:30000});
  await expect(page.getByLabel("Загрузить фотографии",{exact:true})).toBeDisabled();
  await page.getByRole("button",{name:"Предпросмотр страницы",exact:true}).click();
  const gallery = page.getByRole("dialog").locator(".vehicle-gallery").first();
  await expect(gallery.locator(".vehicle-gallery-counter")).toHaveText("1 / 15");
  await gallery.getByRole("button",{name:"Следующее фото",exact:true}).click();
  await expect(gallery.locator(".vehicle-gallery-counter")).toHaveText("2 / 15");
  await gallery.getByRole("button",{name:"Фото 15",exact:true}).click();
  await expect(gallery.locator(".vehicle-gallery-counter")).toHaveText("15 / 15");
  await page.getByRole("button",{name:"Закрыть",exact:true}).click();
  for (const width of [1440,768,390,320]) {
    await page.setViewportSize({width,height:900});
    await expectNoHorizontalOverflow(page);
  }
  await page.setViewportSize({width:1440,height:900});
  page.once("dialog",dialog => dialog.accept());
  await page.getByRole("button",{name:"Опубликовать изменения",exact:true}).click();
  await expect(page).toHaveURL(/\/crm\/listings\/[a-f0-9-]+$/);
  const record = await (await page.request.get(`/api/crm/vehicles/${page.url().split("/").pop()}`)).json();
  expect(record.visible).toBe(true);
  expect(record.published.media).toHaveLength(15);
  await page.goto(`/cars/${record.slug}`);
  const publicGallery = page.locator(".vehicle-gallery").first();
  await expect(publicGallery.locator(".vehicle-gallery-counter")).toHaveText("1 / 15");
  await publicGallery.getByRole("button",{name:"Следующее фото",exact:true}).click();
  await expect(publicGallery.locator(".vehicle-gallery-counter")).toHaveText("2 / 15");
  await expect(publicGallery.locator(".vehicle-gallery-thumbnail")).toHaveCount(15);
  await page.goto("/cars");
  const card = page.locator(".vehicle-card").filter({has:page.locator(`a[href="/cars/${record.slug}"]`)}).first();
  await card.getByRole("button",{name:"Следующее фото",exact:true}).click();
  await expect(card.locator(".vehicle-gallery-counter")).toHaveText("2 / 15");
  await page.request.post(`/api/crm/vehicles/${record.id}`,{headers:{origin:new URL(page.url()).origin},data:{vehicle:record.draft,version:record.version,action:"hide"}});
  expect(errors).toEqual([]);
});

test("CRM taxonomy reports load failure and recovers on retry", async ({page},info) => {
  test.skip(info.project.name !== "chromium-desktop");
  await page.goto("/crm/login");
  await page.getByLabel("Логин",{exact:true}).fill("admin");
  await page.getByLabel("Пароль",{exact:true}).fill("admin");
  await page.getByRole("button",{name:"Войти в CRM"}).click();
  await expect(page).toHaveURL(/\/crm$/);
  await page.goto("/crm/listings/new");
  await page.route("**/vehicle-taxonomy/acura.json", route => route.fulfill({status:503,body:"unavailable"}),{times:1});
  await choose(page,"Марка","Acura");
  await expect(page.locator(".crm-taxonomy").getByRole("alert")).toContainText("Не удалось загрузить справочник");
  await page.getByRole("button",{name:"Повторить",exact:true}).click();
  await expect(page.getByRole("combobox",{name:"Модель",exact:true})).toBeEnabled();
  await page.getByRole("combobox",{name:"Модель",exact:true}).click();
  await expect(page.getByRole("option").first()).toBeVisible();
});
