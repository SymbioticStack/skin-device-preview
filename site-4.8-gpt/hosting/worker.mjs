import { projectContent, validate, with48Defaults } from '../model.mjs';
import { assets, initial, lessonAssets } from './bundle.mjs';
import { lessonMedia } from './lesson-media.mjs';

const headers = {
  'Cache-Control':'private, no-store', 'X-Robots-Tag':'noindex, nofollow', 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; frame-src https://rutube.ru; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
};
const types={html:'text/html; charset=utf-8',mjs:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',svg:'image/svg+xml',jpg:'image/jpeg',webp:'image/webp',png:'image/png'};
const json=(value,status=200,extra={})=>new Response(JSON.stringify(value),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8',...extra}});
const error=(message,status)=>json({error:message},status);
const now=()=>new Date().toISOString();
const current=db=>db.prepare('SELECT * FROM cms_publications ORDER BY sequence DESC LIMIT 1').first();
const state=db=>db.prepare('SELECT * FROM cms_state WHERE singleton=1').first();
const publicData=row=>projectContent(JSON.parse(row?.data??initial));
async function seed(db) {
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO cms_state VALUES (1,0,NULL,?)').bind(initial),
    db.prepare('INSERT OR IGNORE INTO cms_publications (id,date,label,data) SELECT ?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM cms_publications)').bind('baseline-46',now(),'Базовый снимок 4.6',initial),
  ]);
}
async function status(db, includeData=false) {
  const [s,p,history]=await Promise.all([state(db),current(db),db.prepare('SELECT id,date,label FROM cms_publications ORDER BY sequence DESC').all()]);
  return {revision:s.revision,savedAt:s.saved_at,dirty:s.draft!==p.data,history:history.results,
    publishedIds:publicData(p).products.map(p=>p.id),...(includeData?{data:with48Defaults(JSON.parse(s.draft))}:{})};
}
async function limitedBody(req,limit) {
  let total=0;const chunks=[];const reader=req.body?.getReader();
  if(!reader)return new Uint8Array();
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      total+=value.byteLength;
      if(total>limit){await reader.cancel();const e=Error('Размер превышает лимит.');e.status=413;throw e;}
      chunks.push(value);
    }
  }finally{reader.releaseLock();}
  const out=new Uint8Array(total);let offset=0;
  for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.length;}
  return out;
}
function imageType(b){
  if([137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x))return 'png';
  if(b[0]===255&&b[1]===216&&b[2]===255)return 'jpg';
  if(String.fromCharCode(...b.slice(0,4))==='RIFF'&&String.fromCharCode(...b.slice(8,12))==='WEBP')return 'webp';
}
export default {async fetch(req,env){
  const u=new URL(req.url);
  const route=u.pathname.replace(/^\//,'');
  const get=req.method==='GET';
  const signedIn=Boolean(req.headers.get('oai-authenticated-user-id'));
  try{
    if(get&&Object.hasOwn(assets,route||'index.html')){
      const [asset,type]=assets[route||'index.html'];
      return new Response(type==='webp'?Uint8Array.from(atob(asset),c=>c.charCodeAt(0)):asset,{headers:{...headers,'Content-Type':types[type]??'application/octet-stream'}});
    }
    const db=env.DB;
    if(get&&route==='api/content')return json(publicData(await current(db)));
    if(get&&route==='api/session')return json({authenticated:signedIn,available:true,hosted:true});
    if(get&&/^uploads\/[a-f0-9]{64}\.(?:jpg|png|webp)$/.test(route)){
      if(!signedIn&&!JSON.stringify(publicData(await current(db))).includes(JSON.stringify('/'+route)))return error('Файл не найден.',404);
      const file=await env.BUCKET.get(route);
      return file?new Response(file.body,{headers:{...headers,'Content-Type':types[route.split('.').at(-1)]}}):error('Файл не найден.',404);
    }
    if(!route.startsWith('api/'))return error('Страница не найдена.',404);
    // The Work Site has an owner-only access policy. Its dispatcher strips
    // untrusted identity headers and supplies the signed-in visitor ID.
    if(!signedIn)return error('Доступ к редактору требует входа в ChatGPT.',401);
    if ((get || req.method === 'HEAD') && route.startsWith('api/lessons/')) {
      const file = route.slice('api/lessons/'.length);
      if (file === 'index.json') return json(['site','cms'].filter(id=>lessonAssets[id+'.mp4'] && lessonAssets[id+'.vtt']));
      const match = /^(site|cms)\.(mp4|vtt)$/.exec(file);
      if (!match || !Object.hasOwn(lessonAssets,file)) return error('Материал не найден.',404);
      const bytes = Uint8Array.from(atob(lessonAssets[file]),char=>char.charCodeAt(0));
      return lessonMedia(bytes,match[2],req,headers);
    }

    if(!get&&(req.method!=='POST'||req.headers.get('Origin')!==u.origin))return error('Источник запроса не совпадает с адресом редактора.',403);
    if(!await state(db))await seed(db);
    if(get&&route==='api/state')return json(await status(db,true));
    if(get&&route==='api/preview')return json(projectContent(JSON.parse((await state(db)).draft)));
    if(get&&route==='api/backup')return json(JSON.parse((await state(db)).draft),200,{'Content-Disposition':'attachment; filename="skin-device-48-backup.json"'});
    if(get)return error('Операция недоступна.',404);
    if(route==='api/logout')return json({redirect:'/signout-with-chatgpt?return_to=%2F'});
    if(route==='api/upload'){
      const bytes=await limitedBody(req,5_000_000);
      const ext=imageType(bytes);
      if(!ext)return error('Загрузите JPG, PNG или WebP.',415);
      const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
      const hash=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');
      const name='uploads/'+hash+'.'+ext;
      if(!await env.BUCKET.head(name))await env.BUCKET.put(name,bytes,{httpMetadata:{contentType:types[ext]}});
      return json({url:'/'+name},201);
    }
    const payload=JSON.parse(new TextDecoder().decode(await limitedBody(req,850_000)));
    if(!Number.isSafeInteger(payload.revision))return error('Проверьте версию черновика.',400);
    const s=await state(db);
    if(s.revision!==payload.revision)return error('Версия изменилась в другой вкладке. Сохраните локальную копию правок перед перезагрузкой.',409);
    let result;
    if(route==='api/save'){
      const issues=validate(payload.data);
      if(issues.length)return json({error:'Проверьте данные.',issues},422);
      result=await db.prepare('UPDATE cms_state SET revision=revision+1, draft=?,saved_at=? WHERE singleton=1 AND revision=?')
        .bind(JSON.stringify(payload.data),now(),payload.revision).run();
    }else if(route==='api/publish'||route==='api/rollback'){
      let snapshot=s.draft, label='Тестовая публикация';
      if(route==='api/rollback'){
        const old=await db.prepare('SELECT * FROM cms_publications WHERE id=?').bind(payload.id).first();
        if(!old)return error('Версия не найдена.',404);
        snapshot=old.data;label='Откат к '+old.date;
      }else{
        const d=JSON.parse(snapshot);
        const issues=validate(d);
        for(const m of d.media??[]){
          if(!m.hidden&&m.allowedForReview&&/^\/uploads\//.test(m.url)&&!await env.BUCKET.head(m.url.slice(1)))issues.push('Отсутствует оригинал файла: '+m.title);
        }
        if(issues.length)return json({error:'Публикация остановлена.',issues},422);
      }
      const operations=await db.batch([
        db.prepare('INSERT INTO cms_publications (id,date,label,data) SELECT ?,?,?,? FROM cms_state WHERE singleton=1 AND revision=?')
          .bind(crypto.randomUUID(),now(),label,snapshot,payload.revision),
        db.prepare('UPDATE cms_state SET revision=revision+1 WHERE singleton=1 AND revision=?').bind(payload.revision),
      ]);
      result=operations[1];
    }else return error('Операция недоступна.',404);
    if(!result.meta.changes)return error('Версия изменилась. Обновите редактор после сохранения правок.',409);
    return json(await status(db));
  }catch(e){return error(e.status===413?'Размер превышает лимит.':'Данные временно недоступны. Проверьте ввод и повторите.',e.status??(e instanceof SyntaxError?400:500));}
}};
