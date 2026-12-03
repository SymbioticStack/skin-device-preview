import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

test('Work worker, actual SQLite migration and storage interface',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'sd47-worker-'));
  const sql=new DatabaseSync(':memory:');
  const bucket=new Map();
  try{
    await mkdir(join(dir,'.openai'));
    await writeFile(join(dir,'.openai/hosting.json'),'{}');
    execFileSync(process.execPath,[new URL('../build.mjs',import.meta.url).pathname]);
    execFileSync(process.execPath,[new URL('../hosting/prepare.mjs',import.meta.url).pathname,dir]);
    sql.exec(await readFile(join(dir,'drizzle/0000_cms.sql'),'utf8'));
    const DB={
      prepare(query){
        return {bind(...params){
          return {
            async first(){return sql.prepare(query).get(...params)??null;},
            async all(){return {results:sql.prepare(query).all(...params)};},
            async run(){return {meta:sql.prepare(query).run(...params)};},
          };
        },...Object.fromEntries(['first','all','run'].map(k=>[k,()=>DB.prepare(query).bind()[k]()]))};
      },
      async batch(statements){
        sql.exec('BEGIN');try{
          const values=[];for(const statement of statements)values.push(await statement.run());
          sql.exec('COMMIT');return values;
        }catch(e){sql.exec('ROLLBACK');throw e;}
      },
    };
    const BUCKET={async head(k){return bucket.get(k)??null;},async put(k,body){bucket.set(k,{body});},async get(k){return bucket.get(k)??null;}};
    const worker=(await import(pathToFileURL(join(dir,'worker/index.mjs')))).default;
    const origin='https://owner-preview.example';
    const request=(route,body,signedIn=true,originHeader=origin)=>worker.fetch(new Request(origin+'/'+route,{method:body===undefined?'GET':'POST',
      headers:{Origin:originHeader,...signedIn&&{'oai-authenticated-user-id':'test-owner'}},body:body instanceof Uint8Array?body:JSON.stringify(body)}),{DB,BUCKET});
    assert.equal((await request('',undefined,false)).status,200);
    assert.equal((await request('api/state',undefined,false)).status,401);
    const old=await (await request('api/content',undefined,false)).json();
    assert.equal(old.products.length,105);
    const start=await (await request('api/state')).json();
    assert.equal(start.revision,0);
    assert.equal((await request('api/save',{revision:0,data:start.data},true,'https://other.example')).status,403);
    const testImage=Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf7sAAAAASUVORK5CYII=','base64'));
    const photo=await (await request('api/upload',testImage)).json();
    assert.equal((await request(photo.url.slice(1),undefined,false)).status,404);
    start.data.products[0].priceCents=710000;
    start.data.cosmetology.services[0].visual.active='upload';
    start.data.cosmetology.services[0].visual.upload='qa';
    start.data.media.push({id:'qa',url:photo.url,provider:'image',title:'QA',allowedForReview:true});
    const save=await request('api/save',{revision:0,data:start.data});
    assert.equal(save.status,200,await save.clone().text());
    assert.equal((await request('api/save',{revision:0,data:start.data})).status,409);
    assert.deepEqual(await (await request('api/content',undefined,false)).json(),old);
    const publish=await request('api/publish',{revision:1});
    assert.equal(publish.status,200,await publish.clone().text());
    assert.equal((await (await request('api/content')).json()).products[0].priceCents,710000);
    assert.equal((await request(photo.url.slice(1),undefined,false)).status,200);
    assert.equal((await request('api/rollback',{revision:2,id:'baseline-46'})).status,200);
    assert.deepEqual(await (await request('api/content',undefined,false)).json(),old);
    assert.equal((await (await request('api/preview')).json()).products[0].priceCents,710000);
  }finally{sql.close();await rm(dir,{recursive:true,force:true});}
});
