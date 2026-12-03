import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSeed } from '../model.mjs';
const root = fileURLToPath(new URL('../',import.meta.url));
const dest = path.resolve(process.argv[2]);
fs.mkdirSync(path.join(dest,'.openai'),{recursive:true});
const manifest=path.join(dest,'.openai','hosting.json');
const config=JSON.parse(fs.readFileSync(manifest,'utf8'));
delete config.static;
config.d1='DB';
config.r2='BUCKET';
fs.writeFileSync(manifest,JSON.stringify(config,null,2)+'\n');
fs.mkdirSync(path.join(dest,'worker'),{recursive:true});
fs.mkdirSync(path.join(dest,'dist','server'),{recursive:true});
fs.cpSync(path.join(root,'hosting/drizzle'),path.join(dest,'drizzle'),{recursive:true});
const contents=Object.fromEntries(['index.html','boot.mjs','forms.mjs','copy.mjs','help.mjs','lessons.mjs','admin.mjs','model.mjs','favicon.svg','icons.svg','logo.webp',...fs.readdirSync(path.join(root,'assets')).map(x=>'assets/'+x)]
  .map(name=>{const type=path.extname(name).slice(1);return[name,[fs.readFileSync(path.join(root,name),type==='webp'?'base64':'utf8'),type]]}));
const snapshot=createSeed(JSON.parse(fs.readFileSync(path.join(root,'../site-4.0-data/content.json'),'utf8')));
const built=fs.readFileSync(path.join(root,'hosting/worker.mjs'),'utf8').replace(/^import .*;\n/gm,'');
const model=fs.readFileSync(path.join(root,'model.mjs'),'utf8');
const lessonDirectory=process.argv[3] && path.resolve(process.argv[3]);
const lessonAssets = {};
if (lessonDirectory) {
  for (const id of ['site','cms']) {
    for (const ext of ['mp4','vtt']) {
      const name=id+'.'+ext;
      lessonAssets[name]=fs.readFileSync(path.join(lessonDirectory,name)).toString('base64');
    }
  }
}
const lessonCode=fs.readFileSync(path.join(root,'hosting/lesson-media.mjs'),'utf8');
const output=model+'\n'+lessonCode+'\nconst assets='+JSON.stringify(contents)+';\nconst lessonAssets='+JSON.stringify(lessonAssets)+';\nconst initial='+JSON.stringify(JSON.stringify(snapshot))+';\n'+built;
fs.writeFileSync(path.join(dest,'worker','index.mjs'),output);
fs.writeFileSync(path.join(dest,'dist','server','index.js'),output);
