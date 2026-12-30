'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import CustomSelect from '@/components/CustomSelect';
import {normalizeVin,validateVin,vinHistorySections,freeVinSources,type VinCheckResult,type VinMarket,type VinVehicleData} from '@/lib/domain/vin';
import styles from './VinCheck.module.css';
const marketOptions=[{value:'unknown',label:'Неизвестен'},{value:'europe',label:'Европа'},{value:'usa',label:'США'},{value:'china',label:'Китай'}];
const fields:Array<{key:keyof VinVehicleData;label:string}>=[{key:'make',label:'Марка'},{key:'model',label:'Модель'},{key:'modelYear',label:'Модельный год'},{key:'manufacturer',label:'Производитель'},{key:'bodyClass',label:'Кузов'},{key:'plantCountry',label:'Страна производства'},{key:'plantCity',label:'Город сборки'},{key:'fuel',label:'Топливо'},{key:'engineCapacityLiters',label:'Объём двигателя, л'},{key:'powerHp',label:'Мощность, л.с.'},{key:'transmission',label:'Коробка передач'},{key:'drive',label:'Привод'}];
export default function VinCheck(){
  const [vin,setVin]=useState(''),[market,setMarket]=useState<VinMarket>('unknown');
  const [result,setResult]=useState<VinCheckResult>(),[error,setError]=useState(''),[loading,setLoading]=useState(false);
  const [copyMessage,setCopyMessage]=useState('');
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  function reset(){controller.current?.abort();setLoading(false);setResult(undefined);setError('');setCopyMessage('');}
  async function submit(event:FormEvent){
    event.preventDefault();const parsed=validateVin(vin);
    if(!parsed.ok){setError(parsed.error);setResult(undefined);return;}
    controller.current?.abort();const request=new AbortController();controller.current=request;
    setVin(parsed.vin);setLoading(true);setError('');setResult(undefined);
    try{
      const response=await fetch('/api/crm/vin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({vin:parsed.vin,market}),signal:request.signal});
      const payload=await response.json();
      if(!response.ok)throw new Error(typeof payload.error==='string'?payload.error:'Не удалось проверить VIN. Повторите запрос.');
      if(payload.ok!==true||payload.result?.vin!==parsed.vin||payload.result?.market!==market||payload.result?.format!=='valid'||!payload.result.decoder||payload.result.history?.status!=='not_connected')throw new Error('Не удалось прочитать ответ проверки. Повторите запрос.');
      if(!request.signal.aborted)setResult(payload.result);
    }catch(caught){if(!request.signal.aborted)setError(caught instanceof Error?caught.message:'Не удалось проверить VIN. Повторите запрос.');}
    finally{if(!request.signal.aborted)setLoading(false);}
  }
  const decoder=result?.decoder;
  const hasData=decoder&&['decoded','partial'].includes(decoder.status);
  const sources=[...freeVinSources].sort((a,b)=>Number(b.market===market)-Number(a.market===market));
  return <div className={styles.screen}>
    <div className="crm-heading"><div><h1>Проверка VIN</h1><p>Идентификация автомобиля и доступность его истории.</p></div></div>
    <div className={styles.workspace}>
      <section className={styles.formPanel} aria-labelledby="vin-form-title">
        <h2 id="vin-form-title">Введите полный VIN</h2>
        <form onSubmit={submit} noValidate>
          <label htmlFor="vin-number">VIN автомобиля</label>
          <input id="vin-number" name="vin" value={vin} maxLength={32} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false}
            aria-describedby={`vin-hint${error?' vin-error':''}`} aria-invalid={Boolean(error)} placeholder="17 символов" className={styles.vinInput}
            onChange={event=>{reset();setVin(event.target.value.toUpperCase());}}/>
          <p id="vin-hint" className={styles.hint}>Латинские буквы и цифры. Подходит VIN автомобиля из Европы, США или Китая; доступность данных зависит от источника.</p>
          <CustomSelect label="Рынок эксплуатации" value={market} options={marketOptions} onChange={value=>{reset();setMarket(value as VinMarket);}}/>
          <p className={styles.hint}>Проверки этого рынка будут первыми в списке. Страна сборки может отличаться.</p>
          {error&&<p id="vin-error" role="alert" className={styles.error}>{error}</p>}
          <button type="submit" className={styles.submit} disabled={loading||!normalizeVin(vin)}>{loading?'Получаем данные…':'Проверить VIN'}</button>
          {loading&&<p role="status" className={styles.hint}>Проверяем формат и запрашиваем расшифровку у источника.</p>}
        </form>
        <div className={styles.coverage}>
          <h3>Что доступно сейчас</h3>
          <p>Проверка формата и расшифровка NHTSA. Источник ориентирован на автомобили для рынка США; для Европы и Китая данные могут быть неполными.</p>
          <p>Универсальной бесплатной истории по всем странам здесь нет. Для отдельных проверок используйте государственные и страховые источники справа.</p>
          <a href="https://vpic.nhtsa.dot.gov/api/Home/Index/FAQ" target="_blank" rel="noreferrer">О покрытии NHTSA</a>
        </div>
      </section>
      <div className={styles.results} aria-live="polite" aria-busy={loading}>
        {!result&&!loading&&<section className={styles.panel} aria-labelledby="vin-start-title">
          <h2 id="vin-start-title">Что можно узнать об автомобиле</h2>
          <p>После проверки здесь появятся найденные характеристики, источник и время получения. Отсутствующие сведения будут отмечены отдельно.</p>
          <dl className={styles.scopeRows}><div><dt>Идентификация</dt><dd>Марка, модель, модельный год и доступные характеристики</dd></div><div><dt>История автомобиля</dt><dd>Отдельные бесплатные проверки на сайтах источников</dd></div><div><dt>Скрытый VIN в объявлении</dt><dd>Нужен полный номер от продавца или из открытого текста</dd></div></dl>
        </section>}
        {loading&&<section className={styles.panel}><h2>Расшифровка автомобиля</h2><p>Ожидаем ответ источника…</p></section>}
        {result&&decoder&&<>
          <section className={styles.panel} aria-labelledby="vin-result-title">
            <div className={styles.sectionHeading}><h2 id="vin-result-title">{hasData?'Расшифровка автомобиля':'Расшифровка недоступна'}</h2><span className={styles.source}>NHTSA vPIC</span></div>
            <p className={styles.resultVin}>{result.vin}</p>
            <p className={styles.hint}>Формат VIN соответствует 17-символьной записи. Это не подтверждает подлинность автомобиля и его историю.</p>
            {decoder.status==='partial'&&<p className={styles.notice}>Получена частичная расшифровка. Сверьте найденные характеристики с документами автомобиля.</p>}
            {decoder.status==='not_found'&&<p className={styles.notice}>Источник не вернул характеристики для этого VIN. Это не означает, что VIN неверный: автомобиль может отсутствовать в покрытии NHTSA.</p>}
            {decoder.status==='unavailable'&&<p className={styles.notice}>Не удалось получить ответ NHTSA{decoder.failure==='timeout'?' за отведённое время':''}. Повторите проверку. История автомобиля не проверялась.</p>}
            {hasData&&<dl className={styles.facts}>{fields.map(field=><div key={field.key}><dt>{field.label}</dt><dd>{decoder.vehicle[field.key]??<span className={styles.missing}>Нет данных</span>}</dd></div>)}</dl>}
            <details className={styles.digit}><summary>Контрольная цифра</summary><p>{result.checkDigit.matches?'Расчёт по правилу США совпадает с девятым символом VIN.':'Расчёт по правилу США не совпадает с девятым символом VIN.'} Это правило не применяется одинаково ко всем рынкам; совпадение не подтверждает историю автомобиля.</p></details>
            <p className={styles.stamp}>{decoder.cached?'Сохранённый ответ':'Ответ источника'} от {new Date(decoder.observedAt).toLocaleString('ru-RU')}. <a href="https://www.nhtsa.gov/vin-decoder" target="_blank" rel="noreferrer">О расшифровке VIN</a></p>
          </section>
          <section className={styles.panel} aria-labelledby="vin-history-title">
            <div className={styles.sectionHeading}><h2 id="vin-history-title">История автомобиля</h2><span className={styles.source}>Не проверена</span></div>
            <p>Автоматические сведения об истории для этого VIN не получены. Используйте бесплатные проверки ниже. Отсутствие сведений не означает отсутствие событий.</p>
            <dl className={styles.history}>{vinHistorySections.map(section=><div key={section.id}><dt>{section.label}</dt><dd>Не проверено</dd></div>)}</dl>
          </section>
        </>}
        <section className={styles.panel} aria-labelledby="vin-free-title">
          <div className={styles.sectionHeading}><h2 id="vin-free-title">Бесплатные проверки</h2>{validateVin(vin).ok&&<button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(normalizeVin(vin));setCopyMessage('VIN скопирован');}catch{setCopyMessage('Скопируйте VIN из поля ввода вручную.');}}}>Скопировать VIN</button>}</div>
          {copyMessage&&<p role="status" className={styles.hint}>{copyMessage}</p>}
          <p className={styles.hint}>Проверки открываются на сайтах источников. Их результаты не добавляются в отчёт CRM автоматически.</p>
          <ul className={styles.freeChecks}>
            {sources.map(source=><li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a><p>{source.description}</p></li>)}
          </ul>
          {validateVin(vin).ok&&<a href={`https://www.google.com/search?q=${encodeURIComponent('"'+normalizeVin(vin)+'"')}`} target="_blank" rel="noreferrer">Искать VIN в открытых публикациях</a>}
        </section>
      </div>
    </div>
  </div>;
}
