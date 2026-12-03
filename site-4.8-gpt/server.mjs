import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { createSeed, projectContent, validate, with48Defaults } from './model.mjs';
import { lessonMedia } from './hosting/lesson-media.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const lessonDir=process.env.SD48_LESSONS_DIR && path.resolve(process.env.SD48_LESSONS_DIR);
const dir = path.resolve(process.env.SD47_STATE_DIR || path.join(root,'.state'));
const base = '/site-4.8-gpt/';
const port = Number(process.env.PORT || 4177);
const bind = process.env.HOST || '127.0.0.1';
const configuredOrigin = process.env.SD47_ORIGIN || `http://${bind}:${port}`;
const secure = new URL(configuredOrigin).protocol === 'https:';
const username = process.env.SD47_USER || 'editor';
const password = process.env.SD47_PASSWORD;
if (bind !== '127.0.0.1' && !secure) throw Error('A non-loopback deployment requires an HTTPS origin.');
if (!password || password.length < 16) throw Error('Set SD47_PASSWORD to a dedicated password of at least 16 characters.');
const salt = randomBytes(24);
const hash = scryptSync(password, salt, 64);
const expiry = 8 * 60 * 60 * 1000;
const sessions = new Map(), attempts = new Map();
fs.mkdirSync(path.join(dir,'uploads'),{recursive:true,mode:0o700});
const savePath = path.join(dir,'state.json');
const read = file => JSON.parse(fs.readFileSync(file,'utf8'));
const time = () => new Date().toISOString();
const id = () => randomBytes(12).toString('hex');
const seed = () => createSeed(read(path.join(root,'../site-4.0-data/content.json')));
if (!fs.existsSync(savePath)) {
  const snapshot = seed();
  write({ draft:snapshot, revision:0, savedAt:null, published:[{id:id(),date:time(),label:'Базовый снимок 4.6',data:snapshot}] });
}
function write(state) {
  const temp = path.join(dir,`state-${id()}.tmp`);
  try {
    fs.writeFileSync(temp, JSON.stringify(state), { mode:0o600, flag:'wx' });
    fs.renameSync(temp,savePath);
  } finally { fs.rmSync(temp,{force:true}); }
}
function summary(s) {
  return { revision:s.revision,savedAt:s.savedAt,history:s.published.map(({id,date,label})=>({id,date,label})), dirty:JSON.stringify(s.draft)!==JSON.stringify(s.published[0].data) };
}
function json(res, code, payload) {
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});
  res.end(JSON.stringify(payload));
}
async function body(req, limit = 6_000_000) {
  const chunks = [];
  let count = 0;
  for await (const chunk of req) {
    count += chunk.length;
    if (count > limit) { const e = Error('Размер файла или данных превышает лимит.'); e.status=413; throw e; }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
async function parse(req, limit) { return JSON.parse((await body(req,limit)).toString()); }
function cookie(value, age) { return `sd47=${value}; Path=${base}; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`; }
function sessionId(req) { return /(?:^|; )sd47=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]; }
function imageExtension(buffer) {
  if (buffer.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))) return 'png';
  if (buffer.subarray(0,3).equals(Buffer.from('ffd8ff','hex'))) return 'jpg';
  if (buffer.length>12 && buffer.toString('ascii',0,4)==='RIFF' && buffer.toString('ascii',8,12)==='WEBP') return 'webp';
}
const types = {'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
function file(res, filename) {
  if (!fs.statSync(filename,{throwIfNoEntry:false})?.isFile()) return json(res,404,{error:'Файл не найден.'});
  res.writeHead(200,{'Content-Type':types[path.extname(filename)] || 'application/octet-stream'});
  fs.createReadStream(filename).pipe(res);
}
function publicationErrors(d) {
  const errors = validate(d);
  for (const item of d.media ?? []) {
    if (item.allowedForReview && !item.hidden && item.sourceKind !== 'archive' && /^\/site-4\.8-gpt\/uploads\//.test(item.url)) {
      if (!fs.existsSync(path.join(dir, 'uploads', path.basename(item.url)))) errors.push('Отсутствует оригинал файла: '+item.title);
    }
  }
  return errors;
}
http.createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' https: data: blob:; frame-src https://rutube.ru; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  try {
    const url = new URL(req.url,configuredOrigin);
    if (url.pathname === '/') { res.writeHead(302,{Location:base}); res.end(); return; }
    if (!url.pathname.startsWith(base)) return json(res,404,{error:'Страница не найдена.'});
    const route = url.pathname.slice(base.length);
    const sid = sessionId(req), auth = !!sid && (sessions.get(sid) || 0) > Date.now();
    const get = req.method === 'GET';
    if (!get && req.method !== 'HEAD' && req.headers.origin !== configuredOrigin) return json(res,403,{error:'Источник запроса не совпадает с адресом редактора.'});
    if (route === 'api/login' && req.method === 'POST') {
      const now = Date.now();
      for (const [key,x] of attempts) if (x.until <= now) attempts.delete(key);
      for (const [key,until] of sessions) if (until <= now) sessions.delete(key);
      const addr = req.socket.remoteAddress, limit = attempts.get(addr) || {count:0,until:now+60_000};
      if (limit.count >= 8) return json(res,429,{error:'Слишком много попыток. Подождите минуту.'});
      const {user,secret} = await parse(req,4096);
      if (user !== username || typeof secret !== 'string' || secret.length > 200 || !timingSafeEqual(hash,scryptSync(secret,salt,64))) {
        limit.count++;
        attempts.set(addr,limit);
        return json(res,401,{error:'Неверное имя пользователя или пароль.'});
      }
      attempts.delete(addr);
      sessions.delete(sid);
      const key = randomBytes(32).toString('hex');
      sessions.set(key,now+expiry);
      res.setHeader('Set-Cookie',cookie(key,expiry/1000));
      return json(res,200,{ok:true});
    }
    if (get && route === 'api/content') return json(res,200,projectContent(read(savePath).published[0].data));
    if (get && route === 'api/session') return json(res,200,{authenticated:auth,available:true});
    if (route.startsWith('api/')) {
      if (!auth) return json(res,401,{error:'Войдите в редактор.'});
      if ((get || req.method==='HEAD') && route.startsWith('api/lessons/')) {
        const name=route.slice('api/lessons/'.length);
        const exists=name=>lessonDir && fs.existsSync(path.join(lessonDir,name));
        if (name==='index.json') return json(res,200,['site','cms'].filter(id=>exists(id+'.mp4')&&exists(id+'.vtt')));
        const match=/^(site|cms)\.(mp4|vtt)$/.exec(name);
        if (!match || !exists(name)) return json(res,404,{error:'Материал не найден.'});
        const media=lessonMedia(fs.readFileSync(path.join(lessonDir,name)),match[2],new Request(url,{method:req.method,headers:req.headers}));
        res.writeHead(media.status,Object.fromEntries(media.headers));
        res.end(media.body?Buffer.from(await media.arrayBuffer()):undefined);
        return;
      }

      if (get && route === 'api/state') {
        const s = read(savePath);
        return json(res,200,{...summary(s),data:with48Defaults(s.draft),publishedIds:s.published[0].data.products.filter(p=>p.visible!==false&&!p.archived).map(p=>p.id)});
      }
      if (get && route === 'api/backup') {
        res.setHeader('Content-Disposition','attachment; filename="skin-device-47-backup.json"');
        return json(res,200,read(savePath).draft);
      }
      if (get && route === 'api/preview') return json(res,200,projectContent(read(savePath).draft));
      if (req.method !== 'POST') return json(res,405,{error:'Метод не поддерживается.'});
      if (route === 'api/logout') {
        sessions.delete(sid);
        res.setHeader('Set-Cookie',cookie('',0));
        return json(res,200,{ok:true});
      }
      if (route === 'api/upload') {
        const image = await body(req, 5_000_000);
        const ext = imageExtension(image);
        if (!ext) return json(res,415,{error:'Загрузите JPG, PNG или WebP.'});
        const key = createHash('sha256').update(image).digest('hex')+'.'+ext;
        const dest = path.join(dir,'uploads',key);
        if (!fs.existsSync(dest)) fs.writeFileSync(dest,image,{mode:0o600,flag:'wx'});
        return json(res,201,{url:base+'uploads/'+key});
      }
      const payload = await parse(req);
      const s = read(savePath);
      if (payload.revision !== s.revision) return json(res,409,{error:'Версия изменилась в другой вкладке. Сохраните локальную копию правок перед перезагрузкой.'});
      if (route === 'api/save') {
        const issues = publicationErrors(payload.data);
        if (issues.length) return json(res,422,{error:'Проверьте данные.',issues});
        s.draft = payload.data;
      } else if (route === 'api/publish') {
        const issues = publicationErrors(s.draft);
        if (issues.length) return json(res,422,{error:'Публикация остановлена.',issues});
        s.published.unshift({id:id(),date:time(),label:'Тестовая публикация',data:s.draft});
      } else if (route === 'api/rollback') {
        const old = s.published.find(x=>x.id===payload.id);
        if (!old) return json(res,404,{error:'Версия не найдена.'});
        s.published.unshift({id:id(),date:time(),label:'Откат к '+old.date,data:old.data});
      } else return json(res,404,{error:'Операция недоступна.'});
      s.revision++;
      if (route === 'api/save') s.savedAt=time();
      write(s);
      return json(res,200,{...summary(s),publishedIds:s.published[0].data.products.filter(p=>p.visible!==false&&!p.archived).map(p=>p.id)});
    }
    if (!get) return json(res,405,{error:'Метод не поддерживается.'});
    if (/^uploads\/[\da-f]{64}\.(?:png|jpg|webp)$/.test(route)) {
      if (!auth && !JSON.stringify(projectContent(read(savePath).published[0].data)).includes(JSON.stringify(base+route))) return json(res,404,{error:'Файл не найден.'});
      return file(res,path.join(dir,route));
    }
    if (!route || ['index.html','boot.mjs','admin.mjs','model.mjs','forms.mjs','copy.mjs','help.mjs','lessons.mjs','logo.webp','icons.svg','favicon.svg','snapshot.json'].includes(route) || /^assets\/[a-z][a-z.-]+\.(mjs|css|svg|webp)$/.test(route)) return file(res,path.join(root,route || 'index.html'));
    return json(res,404,{error:'Страница не найдена.'});
  } catch (error) {
    console.error('Request rejected:', error.code || error.name);
    if (!res.headersSent) json(res,error.status || (error instanceof SyntaxError ? 400 : 500),{error:'Запрос не обработан. Проверьте данные и повторите.'});
  }
}).listen(port,bind,()=>console.log(configuredOrigin+base));
