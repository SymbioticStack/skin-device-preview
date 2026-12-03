import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('4.8 draft, original uploads and publication history are isolated from 4.7',async()=>{
  const base=await mkdtemp(join(tmpdir(),'sd48-isolation-'));
  const password=randomBytes(24).toString('hex');
  const processes=[];
  async function open(version,port){
    const origin='http://127.0.0.1:'+port;
    const prefix=version==='4.7'?'site-4.7-gpt/':'site-4.8-gpt/';
    const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('../../'+prefix,import.meta.url),env:{...process.env,PORT:String(port),SD47_PASSWORD:password,SD47_STATE_DIR:join(base,version)},stdio:['ignore','pipe','inherit']});
    processes.push(child);
    const route=await new Promise((ok,fail)=>{child.stdout.once('data',x=>ok(x.toString().trim()));child.once('exit',code=>fail(Error('Server '+code)));});
    let cookie;
    const request=(path,body)=>fetch(route+'api/'+path,{method:body===undefined?'GET':'POST',headers:{Origin:origin,...cookie&&{Cookie:cookie}},body:Buffer.isBuffer(body)?body:JSON.stringify(body)});
    const login=await request('login',{user:'editor',secret:password});
    cookie=login.headers.get('set-cookie').split(';')[0];
    return {request,route};
  }
  try{
    const a=await open('4.7',4297),b=await open('4.8',4298);
    const a0=await (await a.request('state')).json(),b0=await (await b.request('state')).json();
    assert.notEqual(a0.history[0].id,b0.history[0].id);
    const photo=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf7sAAAAASUVORK5CYII=','base64');
    const up=await (await b.request('upload',photo)).json();
    assert.ok(up.url);
    assert.equal((await fetch(new URL(up.url,a.route))).status,404);
    b0.data.cosmetology.lead='Изолированное сохранение 4.8';
    const b1=await (await b.request('save',{revision:b0.revision,data:b0.data})).json();
    assert.equal(b1.revision,b0.revision+1);
    assert.equal((await b.request('publish',{revision:b1.revision})).status,200);
    const b2=await (await b.request('state')).json();
    assert.equal(b2.history.length,2);
    const copy=await (await b.request('content')).json();
    assert.equal(copy.cosmetology.lead,'Изолированное сохранение 4.8');
    assert.deepEqual(await (await a.request('state')).json(),a0);
  }finally{processes.forEach(x=>x.kill());await rm(base,{recursive:true,force:true});}
});
