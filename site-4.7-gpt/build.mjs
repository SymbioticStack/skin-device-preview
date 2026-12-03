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
writeFileSync(new URL('./assets/public.mjs', import.meta.url), js);
const legacy = JSON.parse(readFileSync(new URL('../site-4.0-data/content.json', import.meta.url), 'utf8'));
writeFileSync(new URL('./snapshot.json', import.meta.url), JSON.stringify(projectContent(createSeed(legacy))));
