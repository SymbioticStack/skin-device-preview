import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createSeed, projectContent, safeUrl, thematicMedia, withThematicDefaults } from '../model.mjs';

const seed = createSeed(JSON.parse(await readFile(new URL('../../site-4.0-data/content.json',import.meta.url))));
test('all supplied illustrations are present in WebP and safe for the CMS', async () => {
  for (const key of Object.keys(thematicMedia)) {
    const url='./assets/theme-'+key+'.webp';
    assert.equal(safeUrl(url),url);
    const bytes=await readFile(new URL('../'+url,import.meta.url));
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.ok(bytes.length<130_000,key);
  }
  assert.equal(safeUrl('./assets/theme-absent.webp'),'');
});
test('existing snapshots gain artwork without overwriting authored variants', () => {
  const d=structuredClone(seed);
  delete d.thematicDefaults;
  d.media=d.media.filter(item=>item.sourceKind!=='design');
  d.cosmetology.heroVisual={...d.cosmetology.heroVisual,design:'',active:'archive',x:32};
  d.cosmetology.services[0].visual={...d.cosmetology.services[0].visual,design:'',upload:'owner-upload',active:'upload'};
  d.education.heroVisual={...d.education.heroVisual,design:'owner-design'};
  const upgraded=withThematicDefaults(d);
  assert.equal(d.cosmetology.heroVisual.design,'');
  assert.equal(upgraded.cosmetology.heroVisual.active,'archive');
  assert.equal(upgraded.cosmetology.heroVisual.design,'sd-theme-studio');
  assert.equal(upgraded.cosmetology.heroVisual.x,32);
  assert.equal(upgraded.cosmetology.services[0].visual.upload,'owner-upload');
  assert.equal(upgraded.cosmetology.services[0].visual.active,'upload');
  assert.equal(upgraded.education.heroVisual.design,'owner-design');
  assert.deepEqual(withThematicDefaults(upgraded),upgraded);
  upgraded.cosmetology.heroVisual.design='';
  assert.equal(withThematicDefaults(upgraded).cosmetology.heroVisual.design,'');
});
test('all four services and six courses render independent themed design slots', () => {
  const d=structuredClone(seed);
  const a=projectContent(d);
  assert.equal(a.cosmetology.heroVisual.url,'./assets/theme-studio.webp');
  assert.equal(a.education.heroVisual.url,'./assets/theme-training.webp');
  assert.equal(new Set(a.cosmetology.services.map(i=>i.visual.url)).size,4);
  assert.equal(new Set(a.education.directions.map(i=>i.visual.url)).size,6);
  const rf=d.cosmetology.services.find(i=>i.id==='svc-rf');
  rf.visual.active='archive';
  const b=projectContent(d);
  assert.match(b.cosmetology.services.find(i=>i.id==='svc-rf').visual.url,/^https:/);
  assert.equal(b.education.directions.find(i=>i.id==='edu-rf').visual.url,'./assets/theme-rf.webp');
  assert.deepEqual(b.products,a.products);
});

test('cosmetology gallery replaces old product references with thematic media and preserves later edits', () => {
  const d=structuredClone(seed);
  delete d.structure48;
  d.cosmetology.galleryMedia=[];
  d.cosmetology.galleryProducts=['product-from-4-7'];
  const upgraded=projectContent(d);
  assert.deepEqual(upgraded.cosmetology.galleryMedia,[
    'sd-theme-studio','sd-theme-laser','sd-theme-rf','sd-theme-tattoo','sd-theme-carbon',
  ]);
  assert.ok(upgraded.cosmetology.galleryMedia.every(id=>upgraded.media.some(item=>item.id===id)));
  assert.deepEqual(upgraded.products,projectContent(seed).products);
  d.cosmetology.galleryMedia=['sd-theme-consultation'];
  assert.deepEqual(projectContent(d).cosmetology.galleryMedia,['sd-theme-consultation']);
  upgraded.cosmetology.galleryMedia=[];
  assert.deepEqual(projectContent(upgraded).cosmetology.galleryMedia,[]);
});

test('short course summaries migrate old defaults and profiles preserve authored choices', () => {
  const d=structuredClone(seed);
  delete d.presentation48;
  const [first,second]=d.education.directions;
  first.summary='Профессиональное обучение по направлению «'+first.title+'». Программа, продолжительность и стоимость сообщаются при записи.';
  second.summary='Текст редактора';
  d.cosmetology.specialist.visual.design='';
  d.cosmetology.specialist.visual.active='archive';
  d.cosmetology.specialist.visual.hidden=true;
  const p=projectContent(d);
  assert.match(p.education.directions[0].summary,/^Для специалистов/);
  assert.equal(p.education.directions[1].summary,'Текст редактора');
  assert.equal(p.cosmetology.specialist.visual.active,'archive');
  assert.equal(p.cosmetology.specialist.visual.hidden,true);
  assert.equal(p.education.teacher.visual.url,'./assets/theme-practice.webp');
});
