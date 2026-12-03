import { readFileSync, writeFileSync } from 'node:fs';
import { projectContent, createSeed } from './model.mjs';

// Keep the verified 4.6 presentation bundle. The adapter checks each seam
// before replacing it and aborts if the upstream bundle changes.
const source = new URL('../site-4.6/assets/index-C9ebFz-d.js', import.meta.url);
let js = readFileSync(source, 'utf8');
function replaceOnce(before, after) {
  if (js.split(before).length !== 2) throw Error('Seam changed: ' + before.slice(0, 100));
  js = js.replace(before, () => after);
}
replaceOnce('const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/Admin-DFCVe1kK.js","assets/Admin-T6gaYoTP.css"])))=>i.map(i=>d[i]);', 'import { Visual, updateDescription } from "./visual.mjs";');
const adminStart = js.indexOf('Ve=(0,l.lazy)(');
const adminEnd = js.indexOf(';function He()', adminStart);
if (adminStart < 0 || adminEnd < 0) throw Error('Old admin seam changed');
js = js.slice(0, adminStart) + 'Ve=()=>null' + js.slice(adminEnd);
const loadStart = js.indexOf('async function Ke(){');
const loadEnd = js.indexOf('Ke().then(', loadStart);
if (loadStart < 0 || loadEnd < 0) throw Error('Content loader seam changed');
js = js.slice(0, loadStart) + `async function Ke(){
  const draft=new URLSearchParams(location.search).has('draft');
  const endpoint=draft?'api/preview':'api/content';
  const res=await fetch(endpoint,{cache:'no-store'});
  if(res.ok && res.headers.get('content-type')?.includes('application/json'))return {c:await res.json(),src:draft?'draft':'published'};
  if(draft)throw Error('Protected draft');
  const snapshot=await fetch('snapshot.json',{cache:'no-store'});
  if(!snapshot.ok)throw Error('Content unavailable');
  return {c:await snapshot.json(),src:'snapshot'};
}` + js.slice(loadEnd);
for (const [section, fn] of [['cosmetology','N'],['education','Te']]) {
  const start = js.indexOf('function '+fn+'({r:e})');
  const end = js.indexOf('function ', start+10);
  let region = js.slice(start,end);
  if (!region.includes('(0,p.jsx)(xe,{id:t.heroProductId,eager:!0})')) throw Error(section);
  region = region.replace('(0,p.jsx)(xe,{id:t.heroProductId,eager:!0})', '(0,p.jsx)(Visual,{slot:t.heroVisual,jsx:p.jsx,eager:!0})');
  region = region.replace('(0,p.jsx)(\`h3\`,{children:e.title})', '(0,p.jsx)(\`h3\`,{children:e.title}),(0,p.jsx)(Visual,{slot:e.visual,jsx:p.jsx})');
  if (section==='cosmetology') region=region.replace('(t.galleryMedia??[]).map', '(0,p.jsx)(Visual,{slot:t.galleryVisual,jsx:p.jsx}),(t.galleryMedia??[]).map');
  if (section==='education') {
    region=region.replace('t.formatMedia&&(0,p.jsx)(Se,{id:t.formatMedia})', '(0,p.jsx)(Visual,{slot:t.formatVisual,jsx:p.jsx,fallback:t.formatMedia&&(0,p.jsx)(Se,{id:t.formatMedia})})');
    const thumbnail = 'n&&(0,p.jsx)(`span`,{className:`card-thumb`,children:(0,p.jsx)(`img`,{src:n.photo,alt:n.title,loading:`lazy`})})';
    if (!region.includes(thumbnail)) throw Error('Education thumbnail seam changed');
    region=region.replace(thumbnail, '!e.visual&&'+thumbnail);
  }
  js=js.slice(0,start)+region+js.slice(end);
}
replaceOnce('function Se({id:e})', 'function Se({id:e})');
replaceOnce('n?(0,p.jsx)(`img`,{src:n.url,alt:``}):`фото`', '(0,p.jsx)(Visual,{slot:e.visual,jsx:p.jsx,fallback:n?(0,p.jsx)(`img`,{src:n.url,alt:``}):null})');
replaceOnce('case`photo`:return e.mediaId?(0,p.jsx)(Se,{id:e.mediaId},t):null;', 'case`photo`:return (0,p.jsx)(Visual,{slot:e.visual,jsx:p.jsx,fallback:e.mediaId?(0,p.jsx)(Se,{id:e.mediaId},t):null},t);case`pdf`:return e.href?(0,p.jsx)(`a`,{className:`b`,href:e.href,target:`_blank`,rel:`noopener`,children:e.text||`Документ PDF`},t):null;');
replaceOnce('let t=e.section&&n!==`info`', 'updateDescription(n,e,w.content);let t=e.section&&n!==`info`');
replaceOnce('Тестовые данные каталога 1.3.0 · ассортимент и цены требуют подтверждения', 'Тестовый ассортимент · актуальные условия уточняйте');
replaceOnce('photo:e.photos?.[0]?.url??``','photo:e.visual?.hidden?`./assets/neutral.svg`:e.visual?.url||e.photos?.[0]?.url||`./assets/neutral.svg`');
replaceOnce('...b.filter(e=>e.showInHero)', '...b.filter(e=>e.showInHero).map(e=>({...e,photo:e.heroVisual?.hidden?`./assets/neutral.svg`:e.heroVisual?.url||e.photo}))');
replaceOnce('href:e.href,photo:e.photo})))', 'href:e.href,photo:e.promoVisual?.hidden?`./assets/neutral.svg`:e.promoVisual?.url||e.photo})));for(const o of (e.offers??[])){const p=b.find(p=>p.id===o.productId);if(!o.title||o.status!==`подтверждено`||(o.from&&Date.now()<Date.parse(o.from))||(o.to&&Date.now()>Date.parse(o.to)))continue;S.push({id:o.id,title:o.title,kicker:o.kicker||`Предложение`,priceLabel:o.summary||p?.priceLabel||``,href:o.href||p?.href||`#/kontakty/zayavka`,photo:o.visual?.url||p?.photo||`./assets/neutral.svg`})}');
replaceOnce('t.specialist?.visible!==!1', 't.specialist?.visible!==!1&&Boolean(t.specialist?.name||t.specialist?.visual)');
replaceOnce('t.teacher?.visible!==!1', 't.teacher?.visible!==!1&&Boolean(t.teacher?.name||t.teacher?.visual)');
replaceOnce('children:[e.format,`. `,e.schedule,`.`]', 'children:[e.summary,e.format&&` · `+e.format,e.schedule&&` · `+e.schedule,e.duration&&` · `+e.duration,e.price&&` · `+e.price]');
replaceOnce('default:return null}})]})})})}):(0,p.jsx)(Ee,{r:e})}', 'default:return null}}),t.faq?.length?(0,p.jsx)(_e,{items:t.faq}):null]})})})}):(0,p.jsx)(Ee,{r:e})}');
replaceOnce('children:r},n===`catalog`&&e.section?`p`:n)', 'children:[r,n===`home`&&(w.content.faqs?.length||w.content.reviews?.length)?(0,p.jsxs)(`section`,{className:`band shell`,children:[w.content.faqs?.length?(0,p.jsx)(_e,{items:w.content.faqs}):null,w.content.reviews?.filter(x=>x.status===`подтверждено`).map(x=>(0,p.jsxs)(`blockquote`,{children:[x.text,x.author&&(0,p.jsx)(`cite`,{children:x.author})]},x.id))]}):null]},n===`catalog`&&e.section?`p`:n)');
replaceOnce('`Цена по запросу`','`Уточнить стоимость`');
replaceOnce('children:`Суммы публикуются только после подтверждения актуального прайса заказчицей.`','children:`Стоимость зависит от процедуры и зоны. Уточните её при записи.`');
replaceOnce('children:`Без фото пациентов и «до/после» на первом плане. Только материалы с подтверждёнными правами и согласиями.`','children:`Консультация помогает выбрать процедуру и уточнить условия записи.`');
replaceOnce('(0,p.jsx)(`h1`,{children:`SKIN DEVICE`})','(0,p.jsx)(`h1`,{children:`Контакты SKIN DEVICE`})');
// Scoped substitutions keep each editable string attached to its own route.
function within(name, edit) {
  const start=js.lastIndexOf('function '+name+'(');
  const end=js.indexOf('function ',start+10);
  if(start<0||end<0)throw Error('Missing component '+name);
  js=js.slice(0,start)+edit(js.slice(start,end))+js.slice(end);
}
function swap(source, before, after) {
  if(source.split(before).length!==2)throw Error('Missing or ambiguous seam: '+before.slice(0,100));
  return source.replace(before,()=>after);
}
function texts(source,scope,rows) {
  for(const [literal,key] of rows){
    const from='children:'+JSON.stringify(literal).replace(/^"|"$/g,'`');
    source=swap(source,from,'children:sdCopy('+JSON.stringify(scope)+','+JSON.stringify(key)+','+JSON.stringify(literal)+')');
  }
  return source;
}
function link(source,scope,label,key,href,hrefKey){
  return swap(source,'href:'+href+',children:`'+label+'`','href:sdCopy('+JSON.stringify(scope)+','+JSON.stringify(hrefKey)+','+href+'),children:sdCopy('+JSON.stringify(scope)+','+JSON.stringify(key)+','+JSON.stringify(label)+')');
}
replaceOnce('import { Visual, updateDescription } from "./visual.mjs";',
  'import { Visual, updateDescription } from "./visual.mjs";import { editorialValue } from "../copy.mjs";const sdCopy=(scope,key,fallback)=>editorialValue(w.content.settings,scope,key,fallback);const sdPerson=(record)=>record?.visible!==false&&record?.status==="подтверждено"&&Boolean(record?.name?.trim());');
within('N',source=>{
  const prefix=',(0,p.jsx)(`section`,{className:`band`,id:`';
  const index=id=>source.indexOf(prefix+id+'`');
  const g=index('galereya'), p=index('specialist'), f=index('faq');
  if(!(g>0&&p>g&&f>p))throw Error('Cosmetology section order changed');
  let gallery=source.slice(g,p);
  const remove=gallery.indexOf(',(0,p.jsx)(`p`,{className:`sub-h`,children:`Оборудование из каталога`})');
  if(remove<0)throw Error('Gallery product list missing');
  gallery=gallery.slice(0,remove)+']})})})';
  gallery=swap(gallery,'(t.galleryMedia??[]).map(e=>(0,p.jsx)(Se,{id:e},e))',
    '(t.galleryMedia??[]).some(e=>te(e))&&(0,p.jsx)(`div`,{className:`cos-gallery`,children:t.galleryMedia.filter(e=>te(e)).map(e=>(0,p.jsx)(Se,{id:e},e))})');

  const person=source.slice(p,f).replace(prefix+'specialist`',',(sdPerson(t.specialist)?(0,p.jsx)(`section`,{className:`band`,id:`specialist`')+':null)';
  source=source.slice(0,g)+person+gallery+source.slice(f);
  source=swap(source,'[`galereya`,`Галерея`],[`specialist`,`Специалист`]','...(sdPerson(t.specialist)?[[`specialist`,`Специалист`]]:[]),[`galereya`,`Галерея`]');
  source=swap(source,'(0,p.jsx)(`p`,{className:`kicker`,children:`Кто проводит процедуры`})','(0,p.jsx)(`h2`,{id:`h-spec`,children:sdCopy("cos","specialist",`Кто проводит процедуры`)})');
  source=swap(source, '(sdPerson(t.specialist)?(0,p.jsx)(`section`,{className:`band`,id:`specialist`', '((0,p.jsx)(`section`,{className:`band`,id:`specialist`');
  source=swap(source, 'title:`Специалист`})]})})}):null)', 'title:`Специалист`})]})})}))');
  source=swap(source, '...(sdPerson(t.specialist)?[[`specialist`,`Специалист`]]:[])', '[`specialist`,sdPerson(t.specialist)?`Специалист`:`Перед записью`]');
  source=swap(source, 'children:sdCopy("cos","specialist",`Кто проводит процедуры`)', 'children:sdPerson(t.specialist)?sdCopy("cos","specialist",`Кто проводит процедуры`):`Кабинет и консультация`');
  source=swap(source, '(0,p.jsx)(Ce,{p:t.specialist??{},title:`Специалист`})', 'sdPerson(t.specialist)?(0,p.jsx)(Ce,{p:t.specialist,title:`Специалист`}):(0,p.jsx)(Visual,{slot:t.specialist?.visual,jsx:p.jsx})');
  source=swap(source,'t.specialist?.visible!==!1&&Boolean(t.specialist?.name||t.specialist?.visual)&&','');
  source=swap(source,'(0,p.jsx)(`p`,{children:e.summary})','(0,p.jsx)(`p`,{children:e.description||e.summary})');
  source=swap(source,'topic:r,cta:`Записаться`','topic:r,cta:sdCopy("cos","submit",`Записаться`)');
  source=link(source,'cos','Записаться','primary','M(`kosmetologiya`,`zapis`)','primaryHref');
  source=link(source,'cos','Смотреть услуги','secondary','M(`kosmetologiya`,`uslugi`)','secondaryHref');
  return texts(source,'cos',[['Косметологические процедуры на профессиональном оборудовании','h1'],['Направления процедур','services'],['Цены по процедурам и зонам','prices'],['Кабинет и оборудование','gallery'],['Косметология','faq'],['Записаться','book']].filter(([s])=>s!=='Косметология'))
    .replace('id:`h-faq`,children:`Косметология`','id:`h-faq`,children:sdCopy("cos","faq",`Косметология`)')
    .replace('sdCopy("cos","gallery","Кабинет и оборудование")','sdCopy("cos","gallery","Кабинет и процедуры")');
});
within('Te',source=>{
  source=link(source,'edu','Оставить заявку','primary','M(`obuchenie`,`zayavka`)','primaryHref');
  source=link(source,'edu','Направления','secondary','M(`obuchenie`,`napravleniya`)','secondaryHref');
  source=swap(source,'topic:r,cta:`Оставить заявку`','topic:r,cta:sdCopy("edu","submit",`Оставить заявку`)');
  source=swap(source,'id:`h-faq`,children:`Обучение`','id:`h-faq`,children:sdCopy("edu","faq",`Обучение`)');
  source=swap(source,'t.teacher?.visible!==!1&&Boolean(t.teacher?.name||t.teacher?.visual)&&(0,p.jsx)(Ce,{p:t.teacher??{},title:`Преподаватель`})','sdPerson(t.teacher)?(0,p.jsx)(Ce,{p:t.teacher,title:`Преподаватель`}):(0,p.jsx)(Visual,{slot:t.teacher?.visual,jsx:p.jsx})');
  source=swap(source,'children:`Кто обучает`','children:sdPerson(t.teacher)?`Кто обучает`:`Учебная среда`');
  source=swap(source,'className:`cards six`','className:`cards six programs-grid`');
  source=swap(source,'children:n.map((e,t)=>{let n=e.productId?D(e.productId):void 0;return','children:n.map((e,t)=>{return');
  source=swap(source,'!e.visual&&n&&(0,p.jsx)(`span`,{className:`card-thumb`,children:(0,p.jsx)(`img`,{src:n.photo,alt:n.title,loading:`lazy`})}),','');
  source=swap(source,'(0,p.jsx)(Visual,{slot:e.visual,jsx:p.jsx})','(0,p.jsx)(`div`,{className:`program-media`,children:(0,p.jsx)(Visual,{slot:e.visual,jsx:p.jsx})})');
  source=swap(source,'(0,p.jsxs)(`p`,{children:[e.summary,e.format&&` · `+e.format,e.schedule&&` · `+e.schedule,e.duration&&` · `+e.duration,e.price&&` · `+e.price]})','(0,p.jsx)(`p`,{className:`program-summary`,children:[e.summary,e.status===`подтверждено`&&e.format].filter(Boolean).join(` · `)})');

  return texts(source,'edu',[['Обучение работе на косметологическом оборудовании','h1'],['Чему можно научиться','programs'],['Онлайн и офлайн · теория и практика','formats'],['Документ об обучении','certificate'],['Оставить заявку','book']]);
});
within('Ee',source=>{
  source=swap(source,'children:n===`price`?`Узнать стоимость`:`Подобрать аппарат`','children:n===`price`?sdCopy("contacts","price",`Узнать стоимость`):sdCopy("contacts","selection",`Подобрать аппарат`)');
  source=swap(source,'cta:n===`price`?`Запросить стоимость`:`Отправить заявку`','cta:n===`price`?sdCopy("contacts","priceSubmit",`Запросить стоимость`):sdCopy("contacts","submit",`Отправить заявку`)');
  source=swap(source,'children:t.phone||t.email||(0,p.jsx)(A,{})','children:[t.phone,t.email].filter(Boolean).join(" · ")||(0,p.jsx)(A,{})');
  source=swap(source,'children:(0,p.jsx)(A,{t:`ссылки ждут подтверждения`})','children:t.contactsStatus===`подтверждено`?[t.telegramUrl&&(0,p.jsx)(`a`,{href:t.telegramUrl,children:`Telegram`},"tg"),t.whatsappUrl&&(0,p.jsx)(`a`,{href:t.whatsappUrl,children:`WhatsApp`},"wa")].filter(Boolean):(0,p.jsx)(A,{t:`ссылки ждут подтверждения`})');
  return texts(source,'contacts',[['Контакты SKIN DEVICE','h1'],['Открыть на карте','map'],['Покупка и сервис','support']]);
});
within('he',source=>texts(swap(swap(source,'children:re.catalogLead','children:sdCopy("catalog","lead",re.catalogLead)'), 'heading:`Все позиции`','heading:sdCopy("catalog","listing",`Все позиции`)'),'catalog',[['Каталог оборудования','h1']]));
within('pe',source=>{
  source=swap(source,'children:re.heroTitle','children:sdCopy("home","h1",re.heroTitle)');
  source=swap(source,'children:re.heroText','children:sdCopy("home","lead",re.heroText)');
  source=swap(source,'href:`#/katalog`,children:re.ctaCatalog','href:sdCopy("home","catalogHref",`#/katalog`),children:sdCopy("home","catalogButton",re.ctaCatalog)');
  source=swap(source,'href:`#/kontakty/zayavka`,children:re.ctaAsk','href:sdCopy("home","requestHref",`#/kontakty/zayavka`),children:sdCopy("home","requestButton",re.ctaAsk)');
  source=swap(source,'heading:`Каталог оборудования`,compact','heading:sdCopy("home","products",`Каталог оборудования`),compact');
  return texts(source,'home',[['Обучение работе на оборудовании','courses'],['Косметологические процедуры','services'],['Подобрать аппарат под задачу','selection']]);
});
replaceOnce('function Se({id:e}){let t=te(e);return t?', 'function Se({id:e}){let t=te(e);if(t?.provider===`rutube`&&t.providerId)return (0,p.jsx)(Visual,{slot:{...t,active:`archive`,cover:te(t.coverId)?.url},jsx:p.jsx});return t?');
replaceOnce('e.offer||`Информация на сайте носит справочный характер и не является публичной офертой.`',
  'sdCopy("navigation","footer",e.offer||`Информация на сайте носит справочный характер и не является публичной офертой.`)');
replaceOnce('updateDescription(n,e,w.content);','updateDescription(n,e,w.content);const seoRecord=n===`cos`?w.content.cosmetology:n===`edu`?w.content.education:n===`info`?w.content.pages.find(x=>x.slug===e.section):null;if(seoRecord?.seoTitle)document.title=seoRecord.seoTitle;');

replaceOnce('function je({page:e}){let t=Ae[e]??[`Подобрать аппарат`,`#/kontakty/zayavka`]',
  'function je({page:e}){let t=Ae[e]?[sdCopy(e,"primary",Ae[e][0]),sdCopy(e,"primaryHref",Ae[e][1])]:[sdCopy("navigation","request",`Подобрать аппарат`),sdCopy("navigation","requestHref",`#/kontakty/zayavka`)]');
js=js.replaceAll('ke.map(', 'ke.map(x=>({...x,label:sdCopy("navigation",x.current,x.label),href:sdCopy("navigation",x.current+"Href",x.href)})).map(');
within('Oe',source=>swap(source,'t.description&&(0,p.jsxs)','(t.description||t.manufacturer||t.kit||t.warranty||t.photos?.length>1)&&(0,p.jsxs)')
 .replace('children:t.description})','children:t.description}),(0,p.jsx)(`p`,{children:t.manufacturer}),(0,p.jsx)(`p`,{children:t.kit}),(0,p.jsx)(`p`,{children:t.warranty}),(0,p.jsx)(`div`,{className:`tiles`,children:t.photos?.slice(1).map(i=>(0,p.jsx)(`img`,{src:i.url,alt:i.alt||t.title,loading:`lazy`},i.url))})'));
within('De',source=>source.replace('children:e.text},t);case`text`','children:e.text||e.title},t);case`text`'));
writeFileSync(new URL('./assets/public.mjs', import.meta.url), js);
const legacy = JSON.parse(readFileSync(new URL('../site-4.0-data/content.json', import.meta.url), 'utf8'));
writeFileSync(new URL('./snapshot.json', import.meta.url), JSON.stringify(projectContent(createSeed(legacy))));
