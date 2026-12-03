import { mergeProducts, modeNames, safeUrl, slot, validate } from './model.mjs';
import { navigation, schema, sectionTitle, tabs } from './forms.mjs';
import { commonSteps, guide } from './help.mjs';
import { lessons } from './lessons.mjs';

const root = document.querySelector('#root');
root.className = 'sd-admin';
let saved, data, page = 'overview', active = -1, working, search = '', status = '', category = '', notice = '', failure = '', busy = false;
let mobileNavigation = false, offset = 0;
const themeMedia=matchMedia('(prefers-color-scheme: dark)');
let theme=localStorage.getItem('sd48-theme')||'system';
if(!['system','light','dark'].includes(theme))theme='system';
function applyTheme(){root.dataset.theme=theme==='system'?(themeMedia.matches?'dark':'light'):theme;}
themeMedia.addEventListener('change',applyTheme);
applyTheme();

const by = (path, from=data) => path?.split('.').reduce((value,k)=>value?.[k],from);
const put = (path,value,from=data) => {const keys=path.split('.');const key=keys.pop(); keys.reduce((v,k)=>v[k]??={},from)[key]=value;};
const keyOf = x => x?.title || x?.name || x?.zone || x?.q || x?.slug || x?.id || 'Без названия';
const esc = value => String(value??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const isChanged = () => saved && JSON.stringify(data)!==JSON.stringify(saved.data);
const workingChanged = () => working && JSON.stringify(working)!==JSON.stringify(record());
const record = () => page.endsWith('.meta') ? by(page.split('.')[0]) : Array.isArray(by(page)) ? by(page)[active] : by(page);
const showTime = value => value ? new Date(value).toLocaleString('ru-RU',{dateStyle:'short',timeStyle:'short'}) : '—';
const statuses = x => {
  if (x.hidden || x.archived || x.visible === false) return 'Скрыт';
  if (page !== 'products') return 'Разрешён показ';
  return saved.publishedIds.includes(x.id) ? 'Опубликован' : 'В черновике';
};
const options = (values,value) => values.map(([k,label])=>`<option value="${esc(k)}"${k===String(value??'')?' selected':''}>${esc(label)}</option>`).join('');
const types = {text:'Текст',heading:'Заголовок',list:'Условия',photo:'Фото',video:'Видео',gallery:'Галерея',pdf:'Ссылка PDF',cta:'Кнопка',image:'Изображение',rutube:'Видео RuTube',design:'Дизайнерский',archive:'Архивный',upload:'Загрузка',light:'Светлая',dark:'Тёмная',green:'Зелёная',gold:'Тёплая'};
const btn = (label, action, css='',attrs='') => `<button class="btn ${css}" type="button" data-action="${action}" ${attrs}>${label}</button>`;
async function api(path, method, payload) {
  const res = await fetch('api/'+path, {method:method??'GET',headers:payload instanceof File?{}:payload ? {'Content-Type':'application/json'}:{},body:payload instanceof File?payload:payload?JSON.stringify(payload):undefined});
  if (!(res.headers.get('content-type')||'').includes('application/json')) throw Error('Для входа нужен работающий сервер CMS 4.8 GPT.');
  const result = await res.json();
  if (!res.ok) throw Error([result.error,...(result.issues??[])].join('\n'));
  return result;
}
function gate(message) {
  root.innerHTML=`<main class="login"><div class="brand"><span>SD</span> SKIN DEVICE</div><h1>Вход в редактор</h1><p>Управление тестовой версией 4.8 GPT</p>
  ${message?`<p class="alert" role="alert">${esc(message)}</p>`:''}
  <form id="login"><label>Пользователь<input name="user" autocomplete="username" required></label><label>Пароль<input name="secret" type="password" autocomplete="current-password" required></label><button class="btn primary">Войти</button></form>
  <a href="./#/">К сайту</a></main>`;
}
const foundGroup = () => Object.entries(tabs).find(([,arr])=>arr.some(([id])=>id===page));
function dashboard() {
  const review = [...data.products,...data.media,...data.cosmetology.services,...data.education.directions,...data.pages];
  const metrics = [['Товаров',data.products.length,'products'],['В тестовой публикации',saved.publishedIds.length,'products'],['Требуют проверки',review.filter(x=>x.status==='требует проверки').length,'media'],['Скрытых записей',review.filter(x=>x.hidden||x.visible===false||x.archived).length,'media']];
  return `<div class="metrics">${metrics.map(([label,count,key])=>`<button class="metric" data-action="nav" data-key="${key}"><span>${label}</span><strong>${count}</strong></button>`).join('')}</div>
  <div class="overview-grid"><section class="panel"><h2>Рабочее состояние</h2><dl><div><dt>Изменения</dt><dd>${isChanged()?'Есть несохранённые':saved.dirty?'Черновик отличается от публикации':'Черновик совпадает с публикацией'}</dd></div><div><dt>Сохранение</dt><dd>${showTime(saved.savedAt)}</dd></div><div><dt>Публикация</dt><dd>${showTime(saved.history[0]?.date)}</dd></div><div><dt>Ошибки валидации</dt><dd>${validate(data).length}</dd></div></dl></section>
  <section class="panel"><h2>Быстрые действия</h2><div class="quick">${[['products','Открыть каталог'],['cosmetology.services','Редактировать услуги'],['media','Открыть медиатеку'],['history','История публикаций']].map(([key,l])=>btn(l,'nav','',`data-key="${key}"`)).join('')}</div></section></div>`;
}
function history() {
  return `<section class="panel"><h2>Публикация для проверки</h2><p>Черновик сохраняется на сервере. Публикация меняет данные тестового сайта. Резервный снимок хранится в истории.</p><div class="actions">
  ${btn('Опубликовать тестовую версию','publish','primary')}${btn('Экспорт резервной копии','backup')}${btn('Импорт резервной копии','import-backup')}</div></section>
  <section class="panel"><h2>История публикаций</h2><ul class="revisions">${saved.history.map((x,i)=>`<li><div><strong>${esc(x.label)}</strong><small>${showTime(x.date)}</small></div>${i?btn('Восстановить','rollback','',`data-key="${x.id}"`):'<span class="pill good">Текущая версия</span>'}</li>`).join('')}</ul></section>`;
}
function list(items) {
  const filtered = items.map((item,index)=>({item,index})).filter(({item})=>[keyOf(item),item.id,item.slug].join(' ').toLowerCase().includes(search.toLowerCase()) &&
    (!status || (status==='Скрыт' ? statuses(item)==='Скрыт' : item.status===status)) && (!category || item.categoryId===category));
  const shown = filtered.slice(offset,offset+25);
  return `<section class="panel list"><div class="toolrow"><input aria-label="Поиск по разделу" id="search" type="search" placeholder="Поиск по названию или ID" value="${esc(search)}">
  <select id="filter-status" aria-label="Фильтр по статусу">${options([['','Все статусы'],['Скрыт','Скрыт'],['требует проверки','Требует проверки'],['подтверждено','Подтверждено'],['черновик','Черновик']],status)}</select>
  ${page==='products'?`<select id="filter-category" aria-label="Фильтр по категории">${options([['','Все категории'],...data.categories.map(x=>[x.id,x.name])],category)}</select>`:''}
  ${btn(page==='products'?'Добавить товар':'Добавить','add','primary')}${page==='products'?btn('Импорт товаров','import-products'):''}${page==='media'?btn('Загрузить фото','upload-media'):''}</div>
  <div class="grid-table"><div class="grid-head"><span>Название</span><span>Проверка</span><span>Показ</span><span>Порядок</span></div>
  ${shown.map(({item,index})=>`<button class="grid-row" data-action="edit" data-index="${index}"><span class="item"><strong>${esc(keyOf(item))}</strong><small>${esc(item.categoryId ? data.categories.find(x=>x.id===item.categoryId)?.name : item.slug || item.caption || item.id || '')}</small></span><span class="pill ${item.status==='подтверждено'?'good':'muted'}">${esc(item.status||'черновик')}</span><span class="pill">${statuses(item)}</span><span>${esc(item.sortOrder??item.order??'—')}</span></button>`).join('') || '<p class="empty">Записей в этом списке пока нет.</p>'}
  </div><div class="pagination"><span>${filtered.length ? offset+1:0}–${Math.min(offset+25,filtered.length)} из ${filtered.length}</span>${offset?btn('Назад','prev'):''}${offset+25<filtered.length?btn('Далее','next'):''}</div></section>`;
}
function fieldInput(f, object, prefix='') {
  const key = prefix+f.key, current = object?.[f.key], name=esc(key);
  if (f.type==='visual') return visualField(key,f.label,current??slot());
  if (f.type==='list') return `<fieldset class="nested"><legend>${f.label}</legend>${(Array.isArray(current)?current:[]).map((child,i)=>`<details class="nested-row"><summary>${esc(child.title||child.text||child.label||child.q||types[child.type]||('Строка '+(i+1)))}</summary><div class="inputs">${f.fields.map(x=>fieldInput(x,child,key+'.'+i+'.')).join('')}</div><div class="actions">
  ${btn('Выше','move','',`data-key="${name}" data-index="${i}" data-delta="-1"`)}${btn('Ниже','move','',`data-key="${name}" data-index="${i}" data-delta="1"`)}${btn('Убрать строку','remove-row','',`data-key="${name}" data-index="${i}"`)}</div></details>`).join('')}${btn('Добавить строку','add-row','',`data-key="${name}"`)}</fieldset>`;
  if (f.type==='checkbox') return `<label class="switch"><input data-key="${name}" type="checkbox" ${(current??(f.key==='visible'))?'checked':''}><span>${f.label}</span></label>`;
  let input;
  if (f.type==='textarea'||f.type==='lines') input=`<textarea data-key="${name}" data-type="${f.type}" rows="4">${esc(Array.isArray(current)?current.join('\n'):current)}</textarea>`;
  if(f.type==='multi'){
    const selected=new Set(current??[]);
    const rows=(by(f.kind)??[]).map(x=>`<label class="switch"><input type="checkbox" data-key="${name}" data-choice="${esc(x.id)}" ${selected.has(x.id)?'checked':''}><span>${esc(keyOf(x))}${x.hidden?' · скрыт':''}</span></label>`).join('');
    return `<fieldset class="nested full"><legend>${f.label}</legend><div class="media-picker">${rows||'Медиатека пуста.'}</div></fieldset>`;
  }
  if (f.type==='select'||f.type==='related') {
    const choices=f.options ? f.options.map(x=>[x,types[x]??x]) : (by(f.kind)??[]).map(x=>[x.id,keyOf(x)]);
    input=`<select data-key="${name}">${options([['','Выберите'],...choices],current)}</select>`;
  }
  input??=`<input data-key="${name}" data-type="${f.type}" type="${['date','datetime-local','number'].includes(f.type)?f.type:f.type==='money'?'number':'text'}" ${f.type==='money'?'step="0.01" min="0"':''} value="${esc(f.type==='money'&&current!=null?current/100:current)}" ${f.placeholder?`placeholder="${esc(f.placeholder)}"`:''}>`;
  return `<label class="field ${['textarea','lines'].includes(f.type)?'full':''}"><span>${f.label}</span>${input}</label>`;
}
function visualField(key,label,v) {
  return `<fieldset class="nested full"><legend>${label}</legend><div class="variant-grid">${Object.entries(modeNames).map(([m,title])=>{
    const item=data.media.find(x=>x.id===v[m]), url=safeUrl(item?.url);
    return `<div class="variant ${v.active===m?'current':''}"><div class="mini sd47-visual" data-tone="${esc(v.tone)}">${url && item?.provider==='image'? `<img alt="" src="${esc(url)}" loading="lazy">`:url?'Видео':''}</div>
    ${btn(title,'variant','',`data-key="${esc(key)}" data-mode="${m}" aria-pressed="${v.active===m}"`)}
    <label class="field"><span>Файл из медиатеки</span><select data-key="${esc(key)}.${m}">${options([['','Без файла'],...data.media.filter(x=>x.sourceKind===m || v[m]===x.id).map(x=>[x.id,keyOf(x)])],v[m])}</select></label>
    ${m==='upload'?btn('Загрузить изображение','upload-slot','',`data-key="${esc(key)}"`):''}</div>`;
  }).join('')}</div><div class="inputs">
  ${fieldInput({key:'hidden',label:'Скрыть изображение',type:'checkbox'},v,key+'.')}
  ${fieldInput({key:'tone',label:'Палитра',type:'select',options:['jade','warm']},v,key+'.')}
  ${fieldInput({key:'x',label:'Положение по горизонтали (%)',type:'number'},v,key+'.')}
  ${fieldInput({key:'y',label:'Положение по вертикали (%)',type:'number'},v,key+'.')}
  ${fieldInput({key:'alt',label:'Alt-текст',type:'text'},v,key+'.')}
  ${fieldInput({key:'caption',label:'Подпись',type:'text'},v,key+'.')}</div></fieldset>`;
}
function editor() {
  const name=page.endsWith('.meta')||active===-1?sectionTitle(page):keyOf(working);
  return `<section class="panel editor"><div class="editor-heading"><div><h2>${esc(name)}</h2>${working.id?`<small>ID ${esc(working.id)}</small>`:''}</div>
  <div class="actions">${btn('Отмена','cancel')}${btn('Сохранить','save-record','primary')}</div></div>
  ${page==='media'&&working.url?`<p><a href="${esc(safeUrl(working.url)||'#')}" target="_blank" rel="noopener">Открыть оригинал</a></p>`:''}
  ${(schema[page]??[]).map(([legend,fields])=>`<fieldset class="group"><legend>${legend}</legend><div class="inputs">${fields.map(f=>fieldInput(f,working)).join('')}</div></fieldset>`).join('')}</section>`;
}
function render() {
  const group=foundGroup(), listData=by(page);
  root.innerHTML=`<div class="workspace"><aside class="nav ${mobileNavigation?'open':''}" aria-label="Разделы редактора">
  <a class="brand" href="./#/admin"><span>SD</span><strong>SKIN DEVICE<small>Редактор · 4.8 GPT</small></strong></a>
  <nav>${navigation.map(([id,label,icon])=>`<button data-action="nav" data-key="${id}" ${(group?.[0]??page)===id?'aria-current="page"':''}><span aria-hidden="true">${icon}</span>${label}</button>`).join('')}</nav>
  <footer><a class="btn" href="./#/" target="_blank" rel="noopener">Открыть сайт</a>${btn('Выйти','logout')}</footer></aside>
  <main class="desk">
  <header class="top">${btn('Меню','menu','mobile',`aria-expanded="${mobileNavigation}"`)}<div><h1>${esc(sectionTitle(group?.[0]??page))}</h1><p>${isChanged()||workingChanged()?'Есть несохранённые правки':saved.dirty?'Изменения в черновике':'Тестовая версия'}</p></div><div class="actions"><label class="theme-label">Тема<select id="theme" aria-label="Тема редактора">${options([['system','Системная'],['light','Светлая'],['dark','Тёмная']],theme)}</select></label>${btn('Как пользоваться','help')}${btn('Обучение и инструкции','lessons')}<a class="btn" href="./?draft=1#/" target="_blank" rel="noopener">Предпросмотр черновика</a></div></header>
  ${notice?`<p class="flash" role="status">${esc(notice)}</p>`:''}${failure?`<p class="alert" role="alert">${esc(failure)}</p>`:''}
  ${group?`<div class="tabs">${group[1].map(([id,label])=>btn(label,'nav',id===page?'selected':'',`data-key="${id}"`)).join('')}</div>`:''}
  <div class="content" ${busy?'aria-busy="true"':''}>${page==='overview'?dashboard():page==='history'?history():working?editor():Array.isArray(listData)?list(listData):'<p>Раздел недоступен.</p>'}</div>
  </main></div><dialog class="help-dialog" aria-labelledby="sd48-help-title"></dialog>`;
}
function go(next) {
  if ((isChanged()||workingChanged()) && !confirm('Закрыть несохранённые правки?')) return;
  data=structuredClone(saved.data); page=next; active=-1; working=null; search=status=category=''; offset=0; mobileNavigation=false;
  if (schema[page] && !Array.isArray(by(page))) working=structuredClone(record()??{});
  render();
}
function fresh() {
  const id=crypto.randomUUID();
  if (page==='media') return {id,title:'',provider:'image',sourceKind:'upload',hidden:true,allowedForReview:false,status:'черновик'};
  if (page==='pages') return {slug:'',title:'',blocks:[],visible:false,status:'черновик'};
  if (page==='products') return {id,externalId:id,slug:'',title:'',priceCents:null,categoryId:data.categories[0]?.id,visible:false,status:'черновик',photos:[],specs:[]};
  return {id,title:'',visible:false,status:'черновик'};
}
function lessonId() {
  const query=location.hash.split('?')[1]??'';
  const id=new URLSearchParams(query).get('lesson');
  return lessons.some(lesson=>lesson.id===id)?id:'';
}
async function showLessons(selected='') {
  const panel=root.querySelector('dialog');
  if (panel.open) panel.close();
  panel.innerHTML=`<form method="dialog" class="help-top"><div><small>Редактор · 4.8 GPT</small><h2 id="sd48-help-title">Обучение и инструкции</h2></div><button class="btn" autofocus>Закрыть</button></form>
  <div class="lesson-list">
    ${lessons.map(lesson=>`<article><h3>${esc(lesson.title)}</h3><p>${esc(lesson.description)}</p><a class="btn" href="./#/admin?lesson=${lesson.id}">Ссылка на урок</a><div class="lesson-player" data-lesson="${lesson.id}"></div></article>`).join('')}
  </div>`;
  panel.showModal();
  const available=await api('lessons/index.json').catch(()=>[]);
  for (const player of panel.querySelectorAll('.lesson-player')) {
    const id=player.dataset.lesson;
    if (!available.includes(id)) {
      player.innerHTML='<p class="muted">Видео пока недоступно. Текстовая справка открывается кнопкой «Как пользоваться».</p>';
      continue;
    }
    const label=lessons.find(lesson=>lesson.id===id).title;
    player.innerHTML=`<video controls playsinline preload="none" aria-label="${esc(label)}" src="./api/lessons/${id}.mp4"><track kind="captions" src="./api/lessons/${id}.vtt" srclang="ru" label="Русский" default></video>`;
  }
  if (selected) panel.querySelector('[data-lesson="'+selected+'"]')?.scrollIntoView({block:'nearest'});
}
addEventListener('hashchange',()=>{if(saved&&lessonId())void showLessons(lessonId());});

async function load() { saved=await api('state'); data=structuredClone(saved.data); render(); }
async function save() {
  const errors=validate(data);
  if(errors.length) throw Error(errors.join('\n'));
  Object.assign(saved,await api('save','POST',{revision:saved.revision,data}));
  saved.data=structuredClone(data);
}
function pick(accept) {
  return new Promise(resolve=>{
    const i=document.createElement('input');i.type='file';i.accept=accept;
    i.addEventListener('change',()=>resolve(i.files?.[0]),{once:true});
    i.addEventListener('cancel',()=>resolve(null),{once:true}); i.click();
  });
}
async function upload(key) {
  const f=await pick('image/png,image/jpeg,image/webp');
  if (!f) return;
  const {url}=await api('upload','POST',f);
  const old=data.media.find(x=>x.url===url);
  const item=old??{...fresh(),id:crypto.randomUUID(),title:f.name,url,provider:'image',sourceKind:'upload',hidden:false,allowedForReview:true,status:'требует проверки'};
  if(!old) data.media.push(item);
  if(key) {
    const current=by(key,working)??slot(); current.upload=item.id; current.active='upload'; put(key,current,working);
  } else {active=data.media.indexOf(item); working=structuredClone(item);}
  notice='Оригинал загружен. Сохраните запись для использования файла.';
}
function update(event) {
  const el=event.target;
  const key=el.dataset.key;
  if(!working || !key || !el.matches('input,textarea,select')) return;
  let v=el.value;
  if(el.dataset.choice){
    const choices=new Set(by(key,working)??[]);
    if(el.checked)choices.add(el.dataset.choice);else choices.delete(el.dataset.choice);
    put(key,[...choices],working);return;
  }
  if(el.type==='checkbox') v=el.checked;
  if(el.type==='number') v=v===''?null:Number(v);
  if(el.dataset.type==='money'&&v!==null) v=Math.round(v*100);
  if(el.dataset.type==='lines') v=v.split('\n').map(s=>s.trim()).filter(Boolean);
  if(page==='media'&&key==='url'&&working.provider==='rutube') {
    const match=/^https:\/\/rutube\.ru\/(?:play\/embed|video)\/([a-f\d]{32})\/?(?:\?.*)?$/i.exec(v);
    if(match){working.providerId=match[1];v='https://rutube.ru/play/embed/'+match[1];}
  }
  put(key,v,working);
}
root.addEventListener('input',event=>{
  if(event.target.id==='search') {
    const p=event.target.selectionStart; search=event.target.value; offset=0; render(); const field=document.querySelector('#search');field?.focus();field?.setSelectionRange(p,p);
  } else update(event);
});
root.addEventListener('change',event=>{
  if(event.target.id==='theme'){theme=event.target.value;localStorage.setItem('sd48-theme',theme);applyTheme();return;}
  if(event.target.id==='filter-status'){status=event.target.value;offset=0;render();}
  else if(event.target.id==='filter-category'){category=event.target.value;offset=0;render();}
  else update(event);
});
root.addEventListener('submit',async e=>{
  if(e.target.id!=='login')return;
  e.preventDefault();
  const values=Object.fromEntries(new FormData(e.target));e.target.reset();
  try { await api('login','POST',values); await load(); }
  catch(err) { gate(err.message); }
});
root.addEventListener('click',async e=>{
  const button=e.target.closest('button[data-action]');
  if(!button||busy)return;
  const {action,key,mode}=button.dataset, index=Number(button.dataset.index);
  notice=failure='';
  if(action==='lessons'){await showLessons();return;}
  if(action==='help'){
    const panel=root.querySelector('dialog');
    const [title,...steps]=guide[foundGroup()?.[0]??page]??guide.overview;
    panel.innerHTML=`<form method="dialog" class="help-top"><div><small>Редактор · 4.8 GPT</small><h2 id="sd48-help-title">${esc(title)}</h2></div><button class="btn" autofocus>Закрыть</button></form>
    <ol>${[...steps,...(page==='history'||page==='overview'?[]:commonSteps)].map(step=>`<li>${esc(step)}</li>`).join('')}</ol>
    ${page==='products'?'<details class="help-transcript"><summary>Текст первого урока</summary><p>Откройте товары и создайте карточку. Выберите категорию и задайте адрес. Сохраните черновик, проверьте его и только затем запускайте публикацию.</p></details>':''}`;
    panel.showModal();
    return;
  }
  if(action==='nav') {go(key);return;}
  if(action==='menu'){mobileNavigation=!mobileNavigation;render();return;}
  busy=true;
  try {
    if(action==='edit'){active=index;working=structuredClone(record());}
    if(action==='add'){active=by(page).length;working=fresh();}
    if(action==='cancel') { if((workingChanged()||isChanged())&&!confirm('Отменить внесённые правки?'))return; data=structuredClone(saved.data);working=Array.isArray(by(page))?null:structuredClone(record()??{});active=-1; }
    if(action==='save-record') {
      const current=structuredClone(data);
      try {
        if(page.endsWith('.meta')) put(page.split('.')[0],working);
        else if(Array.isArray(by(page))) by(page)[active]=working;
        else put(page,working);
        await save();
      } catch(err){data=current;throw err;}
      working=Array.isArray(by(page))?null:structuredClone(record()??{});active=-1;notice='Изменения сохранены в черновике.';
    }
    if(action==='variant'){const v=by(key,working)??slot();v.active=mode;put(key,v,working);}
    if(action==='add-row'){const v=by(key,working)??[];v.push({visible:true});put(key,v,working);}
    if(action==='remove-row'&&confirm('Убрать строку из черновика?'))by(key,working).splice(index,1);
    if(action==='move'){const list=by(key,working),i=index+Number(button.dataset.delta);if(i>=0&&i<list.length)[list[i],list[index]]=[list[index],list[i]];}
    if(action==='prev')offset-=25;
    if(action==='next')offset+=25;
    if(action==='upload-media'||action==='upload-slot')await upload(key);
    if(action==='import-products'||action==='import-backup'){
      const input=await pick('.json,application/json');
      if(input){
        const parsed=JSON.parse(await input.text()), previous=data;
        try {
          if(action==='import-backup') {if(!confirm('Заменить черновик содержимым резервной копии?'))return;data=parsed;}
          else {if(!Array.isArray(parsed))throw Error('Для импорта товаров нужен JSON-массив записей.');data={...data,products:mergeProducts(data.products,parsed)};}
          await save();notice='Импорт сохранён в черновик.';
        }catch(err){data=previous;throw err;}
      }
    }
    if(action==='backup')location.href='api/backup';
    if(action==='publish'&&confirm('Обновить тестовый сайт сохранённым черновиком?')){
      Object.assign(saved, await api('publish','POST',{revision:saved.revision}));notice='Тестовая версия опубликована.';
    }
    if(action==='rollback'&&confirm('Восстановить эту публикацию? Черновик сохранится отдельно.')){
      Object.assign(saved,await api('rollback','POST',{revision:saved.revision,id:key}));notice='Публикация восстановлена.';
    }
    if(action==='logout'){const response=await api('logout','POST',{});saved=null;if(response.redirect){location.href=response.redirect;return;}gate();return;}
  } catch(err){failure=err.message;}
  finally {busy=false;if(saved) render();}
});
addEventListener('beforeunload',event=>{
  if(isChanged()||workingChanged()){event.preventDefault();event.returnValue='';}
});
try {
  const session=await api('session');
  if (session?.authenticated) { await load(); if (lessonId()) void showLessons(lessonId()); } else gate();
} catch(err){gate(err.message);}
