import {expect,test} from '@playwright/test';
import {chooseCustomSelect,chooseSearchOption,expectNoHorizontalOverflow,collectBrowserIssues} from './helpers';
const valuation={status:'available',range:{low:25000,high:35000,currency:'USD'},median:30000,comparableCount:8,confidence:'medium',freshness:'fresh',evaluatedAt:'2026-11-10T10:00:00Z',statistics:{minPrice:20000,maxPrice:40000,medianPrice:30000,lowerQuartile:25000,upperQuartile:35000,sampleSize:8,currency:'USD'},listings:[]};
test('staff calculator updates the same car, switches market level and persists validated formulas',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 const issues=collectBrowserIssues(page);const queries:Record<string,unknown>[]=[];
 await page.route('**/api/crm/calculator/market',async route=>{const query=route.request().postDataJSON();queries.push(query);const powered=query.engine?.powerHp===340;if(powered)await new Promise(resolve=>setTimeout(resolve,300));await route.fulfill({json:{ok:true,valuation:powered?{...valuation,median:31000,statistics:{...valuation.statistics,medianPrice:31000}}:valuation}});});
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.getByRole('link',{name:'Калькулятор',exact:true}).click();
 await page.getByRole('button',{name:'Нет в справочнике?'}).click();
 await page.getByLabel('Марка',{exact:true}).fill('BMW');await page.getByLabel('Модель',{exact:true}).fill('X5');await page.getByLabel('Год',{exact:true}).fill('2022');
 await chooseCustomSelect(page,'Топливо','Бензин');await page.getByLabel('Объём, см³',{exact:true}).fill('3000');
 await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('30 000');
 await expect(page.getByRole('region',{name:'Расчёт предложения'}).getByText('Плановая маржа до налогов')).toBeVisible();
 const before=queries.length;await page.getByLabel('Мощность, л.с.',{exact:true}).fill('340');await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('');await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('31 000');await expect.poll(()=>queries.length).toBeGreaterThan(before);expect((queries.at(-1)!.engine as {powerHp:number}).powerHp).toBe(340);
 await page.getByRole('combobox',{name:'Уровень рынка'}).click();await page.getByRole('option',{name:'Дешевле · низ рынка',exact:true}).click();await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('20 000');
 await page.getByRole('combobox',{name:'Уровень рынка'}).click();await page.getByRole('option',{name:'Дороже · верх рынка',exact:true}).click();await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('40 000');
 for(const width of [1440,768,320]){await page.setViewportSize({width,height:950});await expectNoHorizontalOverflow(page);await page.screenshot({path:info.outputPath(`calculator-${width}.png`),fullPage:true});}
 await page.setViewportSize({width:1440,height:950});await page.goto('/crm/settings');
 const formula=page.getByRole('textbox',{name:'Формула расчёта',exact:true});const original=await formula.inputValue();
 await formula.fill('purchasePrice / 0');await expect(page.getByRole('button',{name:'Сохранить формулы'})).toBeDisabled();
 await formula.fill(original+' + 100');const save=page.waitForResponse(r=>r.url().endsWith('/api/crm/settings')&&r.request().method()==='POST');await page.getByRole('button',{name:'Сохранить формулы'}).click();expect((await save).ok()).toBe(true);await expect(page.getByText('Формулы сохранены',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Сохранить формулы',exact:true})).toBeEnabled();
 await page.reload();await expect(formula).toHaveValue(original+' + 100');
 await formula.fill(original);const restore=page.waitForResponse(r=>r.url().endsWith('/api/crm/settings')&&r.request().method()==='POST');await page.getByRole('button',{name:'Сохранить формулы'}).click();expect((await restore).ok()).toBe(true);await expect(page.getByText('Формулы сохранены',{exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Сохранить формулы',exact:true})).toBeEnabled();
 for(const width of [1440,320]){await page.setViewportSize({width,height:950});await expectNoHorizontalOverflow(page);await page.screenshot({path:info.outputPath(`formulas-${width}.png`),fullPage:true});}
 expect(issues).toEqual([]);
});
test('public import requests market for changed same-model year and manual engine',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));const queries:Record<string,unknown>[]=[];
 await page.route('**/api/market/valuation',async route=>{queries.push(route.request().postDataJSON());await route.fulfill({json:{ok:true,valuation}});});
 await page.goto('/import');await page.getByRole('button',{name:'Знаю модель',exact:true}).click();await chooseSearchOption(page,'Марка','BMW',/^BMW$/);await chooseSearchOption(page,'Модель','X5',/^X5$/);await chooseCustomSelect(page,'Год выпуска',/^2022$/);
 await expect.poll(()=>queries.length).toBeGreaterThan(0);expect(queries.at(-1)!.year).toBe(2022);await expect(page.getByText('Рынок Беларуси · Kufar',{exact:true})).toBeVisible();
 const before=queries.length;await chooseCustomSelect(page,'Год выпуска',/^2021$/);await expect.poll(()=>queries.length).toBeGreaterThan(before);expect(queries.at(-1)!.year).toBe(2021);
 await page.getByRole('button',{name:'Не нашли свой двигатель? Указать параметры вручную'}).click();await chooseCustomSelect(page,'Тип двигателя','Дизель');await chooseCustomSelect(page,'Объём двигателя',/^3\.0 л$/);await expect.poll(()=>(queries.at(-1)?.engine as {engineCapacityCc?:number})?.engineCapacityCc).toBe(3000);
});

test('CRM market endpoint requires session and same origin',async({request},info)=>{
 test.skip(info.project.name!=='chromium-desktop');
 const anonymous=await request.post('/api/crm/calculator/market',{headers:{origin:'http://localhost:3100'},data:{make:'BMW',model:'X5',year:2022}});expect(anonymous.status()).toBe(401);
 const foreign=await request.post('/api/crm/calculator/market',{headers:{origin:'https://example.org'},data:{make:'BMW',model:'X5',year:2022}});expect(foreign.status()).toBe(403);
});
test('sell market search starts before condition questions are completed',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));const queries:Record<string,unknown>[]=[];
 await page.route('**/api/market/valuation',async route=>{queries.push(route.request().postDataJSON());await route.fulfill({json:{ok:true,valuation}});});
 await page.goto('/sell');await chooseSearchOption(page,'Марка','BMW',/^BMW$/);await chooseSearchOption(page,'Модель','X5',/^X5$/);
 await expect.poll(()=>queries.length).toBeGreaterThan(0);
 expect(queries.at(-1)!.make).toBe('BMW');expect(queries.at(-1)!.model).toBe('X5');
 await expect(page.getByLabel('Пробег, км')).toHaveValue('');
});

test('CRM shows independent av.by prices and uses the selected market for the quote',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 const issues=collectBrowserIssues(page);const queries:{source:string;query:Record<string,unknown>}[]=[];
 await page.route('**/api/crm/calculator/market*',async route=>{
  const source=new URL(route.request().url()).searchParams.get('source')??'kufar';queries.push({source,query:route.request().postDataJSON()});
  const av={...valuation,median:35000,statistics:{...valuation.statistics,minPrice:28000,maxPrice:45000,medianPrice:35000},listings:[{id:'avby:123',price:35000,url:'https://cars.av.by/bmw/x5/123',year:2021,observedAt:'2026-11-10T10:00:00Z'}]};
  await route.fulfill({json:{ok:true,source,availability:'available',valuation:source==='avby'?av:valuation}});
 });
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.goto('/crm/calculator');await page.getByRole('button',{name:'Нет в справочнике?'}).click();
 await page.getByLabel('Марка',{exact:true}).fill('BMW');await page.getByLabel('Модель',{exact:true}).fill('X5');await page.getByLabel('Год',{exact:true}).fill('2021');await chooseCustomSelect(page,'Топливо','Бензин');await page.getByLabel('Объём, см³',{exact:true}).fill('3000');
 const avPanel=page.getByRole('region',{name:'Рынок av.by',exact:true});const kufarPanel=page.getByRole('region',{name:'Рынок Kufar',exact:true});
 await expect(avPanel.getByText('$35 000',{exact:true})).toBeVisible();await expect(kufarPanel.getByText('$30 000',{exact:true})).toBeVisible();
 const offer=page.getByLabel('Предложение клиенту, USD');await expect(offer).toHaveValue('30 000');
 await page.getByRole('combobox',{name:'Рынок для расчёта',exact:true}).click();await page.getByRole('option',{name:'av.by',exact:true}).click();await expect(offer).toHaveValue('35 000');await expect(avPanel.getByText('Используется в расчёте')).toBeVisible();
 await avPanel.getByText('Объявления в выборке',{exact:true}).click();await expect(avPanel.getByRole('link',{name:'Открыть на av.by'})).toHaveAttribute('href','https://cars.av.by/bmw/x5/123');
 const before=queries.length;await page.getByLabel('Мощность, л.с.',{exact:true}).fill('265');await expect.poll(()=>queries.length).toBeGreaterThanOrEqual(before+2);
 expect(queries.filter(row=>row.source==='avby').at(-1)!.query.engine).toMatchObject({powerHp:265});
 await page.getByRole('combobox',{name:'Уровень рынка'}).click();await page.getByRole('option',{name:'Дороже · верх рынка',exact:true}).click();await expect(offer).toHaveValue('45 000');
 for(const width of [1440,768,320]){await page.setViewportSize({width,height:950});await expectNoHorizontalOverflow(page);await page.screenshot({path:info.outputPath(`avby-${width}.png`),fullPage:true});}
 expect(issues).toEqual([]);
});

test('CRM reports blocked av.by access and never substitutes Kufar prices',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 await page.route('**/api/crm/calculator/market*',async route=>{
  const source=new URL(route.request().url()).searchParams.get('source')??'kufar';
  await route.fulfill({json:{ok:true,source,availability:source==='avby'?'access_denied':'available',valuation:source==='avby'?{status:'insufficient_data',reason:'av.by ограничивает автоматический доступ. Требуется разрешённый доступ к данным источника',evaluatedAt:'2026-11-10T10:00:00Z'}:valuation}});
 });
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.goto('/crm/calculator');await page.getByRole('button',{name:'Нет в справочнике?'}).click();await page.getByLabel('Марка',{exact:true}).fill('BMW');await page.getByLabel('Модель',{exact:true}).fill('X5');await page.getByLabel('Год',{exact:true}).fill('2021');await chooseCustomSelect(page,'Топливо','Бензин');await page.getByLabel('Объём, см³',{exact:true}).fill('3000');
 await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('30 000');
 const panel=page.getByRole('region',{name:'Рынок av.by',exact:true});await expect(panel.getByText(/ограничивает автоматический доступ/)).toBeVisible();
 await page.getByRole('combobox',{name:'Рынок для расчёта',exact:true}).click();await page.getByRole('option',{name:'av.by',exact:true}).click();await expect(page.getByLabel('Предложение клиенту, USD')).toHaveValue('');
 await expect(page.getByRole('region',{name:'Расчёт предложения'}).getByText('Плановая маржа до налогов')).toHaveCount(0);
 await page.getByLabel('Предложение клиенту, USD').fill('35000');await expect(page.getByText('Расчёт по введённой цене клиента. Подтверждения по рынку av.by сейчас нет.')).toBeVisible();
 await panel.screenshot({path:info.outputPath('avby-access-denied.png')});
});

test('CRM year dropdown keeps its scroll position after market responses and pointer movement',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 let releaseMarket!:()=>void;
 const pendingMarket=new Promise<void>(resolve=>{releaseMarket=resolve;});
 let requests=0;
 await page.route('**/api/crm/calculator/market*',async route=>{requests++;await pendingMarket;await route.fulfill({json:{ok:true,availability:'available',valuation}});});
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.goto('/crm/calculator');
 await chooseSearchOption(page,'Марка','BMW',/^BMW$/);
 await chooseSearchOption(page,'Модель','X3',/^X3$/);
 await chooseSearchOption(page,'Год','2021',/^2021$/);
 await expect.poll(()=>requests).toBeGreaterThanOrEqual(2);
 const year=page.getByRole('combobox',{name:'Год',exact:true});
 await year.click();
 const list=page.getByRole('listbox',{name:'Год',exact:true});
 await expect(list).toBeVisible();
 await page.mouse.move(0,0);
 await list.evaluate(node=>{node.scrollTop=360;});
 await expect.poll(()=>list.evaluate(node=>node.scrollTop)).toBeGreaterThan(300);
 releaseMarket();
 await expect(page.getByRole('region',{name:'Рынок Kufar',exact:true}).getByText('$30 000',{exact:true})).toBeVisible();
 // The market response rerenders the parent and recreates year option objects.
 await expect.poll(()=>list.evaluate(node=>node.scrollTop)).toBeGreaterThan(300);
 const box=await list.boundingBox();
 await page.mouse.move(box!.x+40,box!.y+box!.height-20);
 await page.waitForTimeout(150);
 expect(await list.evaluate(node=>node.scrollTop)).toBeGreaterThan(300);
 await page.mouse.move(0,0);
 await year.press('ArrowDown');
 const active=year.getAttribute('aria-activedescendant');
 const option=page.locator(`[id="${await active}"]`);
 const optionBox=await option.boundingBox(),listBox=await list.boundingBox();
 expect(optionBox!.y).toBeGreaterThanOrEqual(listBox!.y);
 expect(optionBox!.y+optionBox!.height).toBeLessThanOrEqual(listBox!.y+listBox!.height+1);
 await page.screenshot({path:info.outputPath('year-dropdown-scroll.png')});
 await option.click();await expect(list).toBeHidden();
});

test('CRM sends exact years and explicit ranges to both sources without losing selected fields',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 const queries:{source:string;query:Record<string,unknown>}[]=[];
 await page.route('**/api/crm/calculator/market*',async route=>{
  const query=route.request().postDataJSON(),source=new URL(route.request().url()).searchParams.get('source')??'kufar';queries.push({source,query});
  const range=query.yearRange;
  const cars=query.model==='Tonale'?[{year:2023,fuel:'hybrid',transmission:'automatic'}]:[2020,2021,2022,2023,2024].flatMap(year=>Array.from({length:6},(_,i)=>({year,fuel:i<3?'gasoline':'diesel',transmission:i%3===0?'robot':'automatic'})));
  const selected=cars.filter(car=>car.year>=range.from&&car.year<=range.to&&(!query.engine?.fuelType||car.fuel===query.engine.fuelType)&&(!query.transmission||car.transmission===query.transmission));
  const years=[...new Set(selected.map(car=>car.year))].map(year=>({year,count:selected.filter(car=>car.year===year).length}));
  const sample={targetYear:query.year,candidateCount:selected.length,comparableCount:selected.length,exactYearCount:selected.filter(car=>car.year===query.year).length,nearbyYearCount:selected.filter(car=>car.year!==query.year).length,minimumComparables:4,years};
  const result=selected.length<4?{status:'insufficient_data',reason:'Недостаточно сопоставимых объявлений для рыночного ориентира',evaluatedAt:valuation.evaluatedAt,sample}:{...valuation,comparableCount:selected.length,statistics:{...valuation.statistics,sampleSize:selected.length},sample,listings:selected.map((car,i)=>({id:String(i),year:car.year,price:30000,observedAt:valuation.evaluatedAt,url:source==='kufar'?`https://auto.kufar.by/vi/${i}`:`https://cars.av.by/audi/a4/${i}`}))};
  await route.fulfill({json:{ok:true,availability:'available',valuation:result}});
 });
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.goto('/crm/calculator');await page.getByRole('button',{name:'Нет в справочнике?'}).click();
 await page.getByLabel('Марка',{exact:true}).fill('Audi');await page.getByLabel('Модель',{exact:true}).fill('A4');await page.getByLabel('Год',{exact:true}).fill('2021');
 const panel=page.getByRole('region',{name:'Рынок Kufar',exact:true});
 await expect(panel.getByText(/Годы объявлений: 2021 год · любое топливо/)).toBeVisible();
 await expect(panel.getByText('В выбранном диапазоне: 6. По годам: 2021 — 6.')).toBeVisible();
 await expect.poll(()=>queries.length).toBeGreaterThanOrEqual(2);
 for(const source of ['kufar','avby'])expect(queries.filter(row=>row.source===source).at(-1)!.query.yearRange).toEqual({from:2021,to:2021});
 await chooseSearchOption(page,'Год до','2023',/^2023$/);
 await expect(panel.getByText('В выбранном диапазоне: 18. По годам: 2021 — 6; 2022 — 6; 2023 — 6.')).toBeVisible();
 await expect(page.getByLabel('Год',{exact:true})).toHaveValue('2021');
 await panel.getByText('Объявления в выборке',{exact:true}).click();await expect(panel.getByRole('link',{name:'Открыть на Kufar'})).toHaveCount(18);
 await chooseCustomSelect(page,'Топливо','Дизель');await chooseCustomSelect(page,'КПП','Робот');
 await chooseSearchOption(page,'Год до','2022',/^2022$/);
 await expect(panel.getByText('Подходящих аналогов: 2. Для оценки нужно не менее 4.')).toBeVisible();
 for(const source of ['kufar','avby']){
  await expect.poll(()=>queries.filter(row=>row.source===source).at(-1)!.query.yearRange).toEqual({from:2021,to:2022});
  expect(queries.filter(row=>row.source===source).at(-1)!.query).toMatchObject({engine:{fuelType:'diesel'},transmission:'robot'});
 }
 await chooseSearchOption(page,'Год от','2024',/^2024$/);await expect(page.getByRole('alert').filter({hasText:'Год «от»'})).toBeVisible();
 const before=queries.length;await page.waitForTimeout(550);expect(queries.length).toBe(before);
 await page.getByLabel('Марка',{exact:true}).fill('Alfa Romeo');await expect(page.getByLabel('Марка',{exact:true})).toHaveValue('Alfa Romeo');
 await page.getByLabel('Модель',{exact:true}).fill('Tonale');await expect(page.getByLabel('Модель',{exact:true})).toHaveValue('Tonale');
 await page.getByLabel('Год',{exact:true}).fill('2023');await expect(page.getByLabel('Год',{exact:true})).toHaveValue('2023');
 await expect(panel.getByText('Подходящих аналогов: 1. Для оценки нужно не менее 4.')).toBeVisible();
 await expect(panel.getByText('В выбранном диапазоне: 1. По годам: 2023 — 1.')).toBeVisible();
 for(const width of [1440,768,320]){await page.setViewportSize({width,height:950});await expectNoHorizontalOverflow(page);await page.screenshot({path:info.outputPath(`market-range-${width}.png`),fullPage:true});}
});
