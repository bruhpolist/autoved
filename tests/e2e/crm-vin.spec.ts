import {test,expect} from '@playwright/test';
import {writeFile,mkdir} from 'node:fs/promises';
import {vinCheckDigit,vinHistorySections} from '../../lib/domain/vin';
import {chooseCustomSelect,collectBrowserIssues,expectNoHorizontalOverflow} from './helpers';
const usa='1HGCM82633A004352',europe='WVWZZZ1JZXW000001',china='LFPH3ACC2J1A12345';
test('VIN endpoint requires a session and same origin',async({request},info)=>{
 test.skip(info.project.name!=='chromium-desktop');
 const anonymous=await request.post('/api/crm/vin',{headers:{origin:'http://localhost:3100'},data:{vin:usa}});expect(anonymous.status()).toBe(401);
 const foreign=await request.post('/api/crm/vin',{headers:{origin:'https://example.org'},data:{vin:usa}});expect(foreign.status()).toBe(403);
});
test('VIN screen accepts every market, distinguishes decoding from history, and clears stale results',async({page},info)=>{
 test.skip(!['chromium-desktop','webkit-desktop'].includes(info.project.name));
 const issues=collectBrowserIssues(page);const queries:{vin:string;market:string}[]=[];
 let sourceUnavailable=false;
 await page.route('**/api/crm/vin',async route=>{
  const query=route.request().postDataJSON();queries.push(query);
  const decoder={provider:'nhtsa',status:sourceUnavailable?'unavailable':query.vin===usa?'decoded':'not_found',vehicle:query.vin===usa&&!sourceUnavailable?{make:'HONDA',model:'Accord',modelYear:'2003',manufacturer:'HONDA OF AMERICA MFG., INC.',bodyClass:'Sedan/Saloon',plantCountry:'UNITED STATES (USA)',plantCity:'MARYSVILLE',fuel:'Gasoline',engineCapacityLiters:'2.4'}:{},observedAt:'2026-11-12T12:00:00Z',cached:false};
  await route.fulfill({json:{ok:true,result:{...query,format:'valid',checkDigit:vinCheckDigit(query.vin),decoder,history:{status:'not_connected',sections:vinHistorySections.map(section=>({...section,status:'not_checked'}))}}}});
 });
 await page.goto('/crm/login');await page.getByLabel('Логин',{exact:true}).fill('admin');await page.getByLabel('Пароль',{exact:true}).fill('admin');await page.getByRole('button',{name:'Войти в CRM'}).click();await expect(page).toHaveURL(/\/crm$/);
 await page.getByRole('link',{name:'Проверка VIN',exact:true}).click();await expect(page).toHaveURL(/\/crm\/vin$/);
 await expect(page.getByRole('heading',{name:'Проверка VIN',exact:true})).toBeVisible();
 const input=page.getByLabel('VIN автомобиля',{exact:true}),submit=page.getByRole('button',{name:'Проверить VIN',exact:true});
 await input.fill('WBAFF41**********');await submit.click();await expect(page.locator('#vin-error')).toContainText('Нужен полный VIN');expect(queries).toHaveLength(0);
 await input.fill(usa.toLowerCase());await chooseCustomSelect(page,'Рынок эксплуатации','США');await submit.click();
 await expect(page.getByRole('heading',{name:'Расшифровка автомобиля',exact:true})).toBeVisible();await expect(page.getByText('HONDA',{exact:true})).toBeVisible();await expect(page.getByText('Accord',{exact:true})).toBeVisible();
 const history=page.getByRole('region',{name:'История автомобиля',exact:true});await expect(history.getByText('Не проверено',{exact:true})).toHaveCount(6);
 await expect(page.getByText('Нет данных',{exact:true}).first()).toBeVisible();
 for(const width of [1440,768,390,320]){await page.setViewportSize({width,height:950});await expectNoHorizontalOverflow(page);await page.screenshot({path:info.outputPath(`vin-${width}.png`),fullPage:true});}
 await page.setViewportSize({width:1440,height:950});
 if(info.project.name==='chromium-desktop'){
  // Export the authenticated rendered screen for the visual inspector; no session cookie is exported.
  const snapshot=await page.evaluate(async()=>{
   let css=Array.from(document.styleSheets).map(sheet=>{try{return Array.from(sheet.cssRules).map(rule=>rule.cssText).join('\n');}catch{return '';}}).join('\n');
   const urls=[...new Set([...css.matchAll(/url\(["']?([^\)"']+)["']?\)/g)].map(match=>match[1]).filter(url=>!url.startsWith('data:')))];
   for(const url of urls){try{const response=await fetch(new URL(url,location.href));if(!response.ok)continue;const bytes=new Uint8Array(await response.arrayBuffer());let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);css=css.split(url).join(`data:${response.headers.get('content-type')??'font/woff2'};base64,${btoa(binary)}`);}catch{}}
   const root=document.documentElement.cloneNode(true) as HTMLElement;root.querySelectorAll('script,link,style,nextjs-portal').forEach(node=>node.remove());
   const style=document.createElement('style');style.textContent=css;root.querySelector('head')!.append(style);return '<!DOCTYPE html>'+root.outerHTML;
  });
  await mkdir('.taste-skill/vin-check',{recursive:true});await writeFile('.taste-skill/vin-check/rendered.html',snapshot);
 }
 await input.fill(europe);await expect(page.getByText('HONDA',{exact:true})).toHaveCount(0);
 await chooseCustomSelect(page,'Рынок эксплуатации','Европа');await submit.click();await expect(page.getByText(/Источник не вернул характеристики/)).toBeVisible();expect(queries.at(-1)).toEqual({vin:europe,market:'europe'});
 await input.fill(china);await chooseCustomSelect(page,'Рынок эксплуатации','Китай');await submit.click();await expect(page.getByText(/Источник не вернул характеристики/)).toBeVisible();expect(queries.at(-1)).toEqual({vin:china,market:'china'});
 sourceUnavailable=true;await submit.click();await expect(page.getByText(/Не удалось получить ответ NHTSA/)).toBeVisible();await expect(history.getByText('Не проверено',{exact:true})).toHaveCount(6);
 await expect(submit).toBeEnabled();expect(issues).toEqual([]);
});
