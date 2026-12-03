export const modeNames = { design: 'Дизайнерское оформление', archive: 'Архивный оригинал', upload: 'Новый материал' };
export const trustStates = ['черновик', 'требует проверки', 'подтверждено'];
export const slot = (archive = '', tone = 'jade') => ({ active: 'design', archive, upload: '', design: '', hidden: false, alt: '', caption: '', x: 50, y: 50, tone });
export const thematicMedia = {
  studio: ['Кабинет косметологии', 'Иллюстрация кабинета с креслом для процедур и косметологическим аппаратом'],
  laser: ['Диодная лазерная эпиляция', 'Иллюстрация манипулы диодного лазера с прямоугольным рабочим окном'],
  rf: ['Микроигольчатый RF-лифтинг', 'Иллюстрация RF-манипулы и отдельного учебного картриджа'],
  tattoo: ['Удаление татуажа', 'Иллюстрация лазерной манипулы рядом с учебным образцом пигмента'],
  carbon: ['Карбоновый пилинг', 'Иллюстрация карбонового состава, кисти и лазерного аппликатора'],
  training: ['Обучение работе с лазером', 'Иллюстрация учебного места с лазерной установкой и тренировочным образцом'],
  practice: ['Практические занятия', 'Иллюстрация рабочего стола с защитными очками и учебным образцом'],
  smas: ['Обучение SMAS-лифтингу', 'Иллюстрация ультразвуковой манипулы и учебного образца'],
  fractional: ['Фракционный лазер', 'Иллюстрация насадки фракционного лазера и учебного образца'],
  body: ['Криолиполиз', 'Иллюстрация охлаждающих аппликаторов для работы с телом'],
  consultation: ['Консультация', 'Иллюстрация зоны консультации с двумя креслами и круглым столом'],
};

const serviceThemes = { 'svc-laser':'laser', 'svc-rf':'rf', 'svc-tattoo':'tattoo', 'svc-carbon':'carbon' };
const courseThemes = { 'edu-laser':'laser', 'edu-tattoo':'tattoo', 'edu-smas':'smas', 'edu-fractional':'fractional', 'edu-rf':'rf', 'edu-body':'body' };

// Supply design defaults to existing snapshots without changing storage or
// overwriting a saved archive, upload, crop, hidden flag, or explicit design.
export function withThematicDefaults(input) {
  const d = structuredClone(input);
  if (!d.cosmetology || !d.education || !Array.isArray(d.media) || d.thematicDefaults === 1) return d;
  d.thematicDefaults = 1;
  for (const [key,[title,alt]] of Object.entries(thematicMedia)) {
    const id = 'sd-theme-'+key;
    if (!d.media.some(item=>item.id===id)) d.media.push({
      id, title, alt, sourceKind:'design', provider:'image', url:'./assets/theme-'+key+'.webp',
      caption: ['studio','training','consultation'].includes(key) ? 'Тематическая иллюстрация' : '',
      status:'подтверждено', allowedForReview:true, hidden:false, section:'Дизайнерская серия',
      note:'Постановочная иллюстрация. Не фото кабинета, специалиста или результата процедуры.',
    });
  }
  function fill(record, field, key, tone='jade') {
    if (!key) return;
    const value = record[field] ?? slot('',tone);
    if (!value.design) record[field] = { ...value, design:'sd-theme-'+key };
  }
  fill(d.cosmetology,'heroVisual','studio');
  fill(d.cosmetology,'galleryVisual','consultation');
  fill(d.education,'heroVisual','training','warm');
  fill(d.education,'formatVisual','practice','warm');
  for (const service of d.cosmetology.services ?? []) fill(service,'visual',serviceThemes[service.id]);
  for (const course of d.education.directions ?? []) fill(course,'visual',courseThemes[course.id],'warm');
  return d;
}
const oldWarranty = 'Условия гарантии и сервисного обслуживания зависят от модели. Запросите условия и перечень работ перед покупкой.';
const servicePages = {
  garantiya: [
    {type:'heading',text:'Что покрывает гарантия',visible:true},
    {type:'text',text:'Срок и объём обязательств зависят от модели и условий покупки. Перед заказом запросите гарантийные условия для выбранного аппарата и проверьте документы к поставке.',visible:true},
    {type:'heading',text:'Как обратиться',visible:true},
    {type:'text',text:'Сообщите модель, серийный номер, дату покупки и опишите неисправность. Приложите документ о покупке, если он сохранился.',visible:true},
    {type:'cta',text:'Уточнить гарантийные условия',href:'#/kontakty/zayavka',visible:true},
  ],
  servis: [
    {type:'heading',text:'Диагностика, обслуживание и ремонт',visible:true},
    {type:'text',text:'Сообщите модель аппарата, признаки неисправности и обстоятельства сбоя. Это поможет уточнить, какое обслуживание или диагностика потребуется.',visible:true},
    {type:'heading',text:'Как передать аппарат',visible:true},
    {type:'text',text:'Перед отправкой согласуйте способ передачи, комплектацию и контакт получателя. Объём работ и условия уточняются по результатам диагностики.',visible:true},
    {type:'cta',text:'Запросить консультацию по сервису',href:'#/kontakty/zayavka',visible:true},
  ],
};
const courseSummaries = {
  'edu-laser':'Для специалистов, которые хотят освоить работу с оборудованием для лазерной эпиляции.',
  'edu-tattoo':'Для мастеров татуажа и специалистов, которых интересует лазерное удаление пигмента.',
  'edu-smas':'Для косметологов, которые знакомятся с аппаратной методикой SMAS-лифтинга.',
  'edu-fractional':'Для специалистов аппаратной косметологии, которым нужно разобраться в работе фракционного лазера.',
  'edu-rf':'Для специалистов, которые хотят изучить оборудование для RF-лифтинга и LPG-массажа.',
  'edu-body':'Для специалистов по коррекции фигуры, которых интересуют криолиполиз и аппаратные процедуры для тела.',
};

export function with48Defaults(input) {
  const d=withThematicDefaults(input);
  if (!d.settings) return d;
  if (d.structure48 !== 1) {
    d.structure48=1;
    const cosmetics=d.cosmetology;
    if(cosmetics?.galleryProducts?.length && !cosmetics.galleryMedia?.length){
      cosmetics.galleryMedia=[
        'sd-theme-studio','sd-theme-laser','sd-theme-rf','sd-theme-tattoo','sd-theme-carbon',
      ];
    }
    for (const page of d.pages??[]) {
      if (Object.hasOwn(servicePages,page.slug) && page.blocks?.[0]?.text===oldWarranty)
        page.blocks=structuredClone(servicePages[page.slug]);
    }
  }
  if (d.presentation48 !== 1) {
    d.presentation48=1;
    for (const course of d.education?.directions??[]) {
      const legacy='Профессиональное обучение по направлению «'+course.title+'». Программа, продолжительность и стоимость сообщаются при записи.';
      if (course.summary===legacy && Object.hasOwn(courseSummaries,course.id)) course.summary=courseSummaries[course.id];
    }
    const profiles=[[d.cosmetology?.specialist,'studio','jade'],[d.education?.teacher,'practice','warm']];
    for (const [profile,key,tone] of profiles) {
      if (!profile || profile.visual?.design) continue;
      profile.visual={...(profile.visual??slot('',tone)),design:'sd-theme-'+key};
    }
  }
  return d;
}

export function createSeed(legacy) {
  const d = structuredClone(legacy);
  d.settings.formEndpoint = '';
  d.settings.metrikaId = '';
  d.offers = [];
  d.faqs = [];
  d.reviews = [];
  d.homeVisual = slot();
  d.products.forEach(p => { p.priceCents = null; p.oldPriceCents = null; p.isPromo = false; p.archived = false; });
  d.media.forEach(m => { m.sourceKind = 'archive'; m.allowedForReview = false; });
  const safeEquipment = d.products.find(p => p.photos?.[0]?.url);
  if (safeEquipment) {
    d.media.push({ id: 'legacy-equipment-example', provider:'image', url:safeEquipment.photos[0].url, title:'Архивное фото оборудования', alt:'Косметологический аппарат', sourceKind:'archive', allowedForReview:true, hidden:false, status:'требует проверки', note:safeEquipment.sourcePage });
  }
  d.cosmetology.lead = 'Аппаратная косметология в Тихорецке. Выберите процедуру и уточните стоимость и условия записи.';
  d.cosmetology.servicesAside = '';
  d.cosmetology.heroVisual = slot('legacy-equipment-example');
  d.cosmetology.galleryVisual = slot('legacy-equipment-example');
  d.cosmetology.galleryMedia = [];
  d.cosmetology.specialist.visible = false;
  d.cosmetology.specialist.visual = slot();
  d.cosmetology.services.forEach(s => { s.visual = slot(); });
  const rf = d.cosmetology.services.find(s => /rf/i.test(s.title)) ?? d.cosmetology.services[0];
  if (rf) rf.visual.archive = 'legacy-equipment-example';
  d.cosmetology.prices.forEach(p => { p.price = ''; });
  if (d.cosmetology.faq[0]) d.cosmetology.faq[0].a = 'Выберите процедуру и свяжитесь со студией, чтобы уточнить свободное время и условия записи.';
  d.education.heroVisual = slot('legacy-equipment-example', 'warm');
  d.education.formatVisual = slot('legacy-equipment-example', 'warm');
  d.education.formatMedia = '';
  d.education.videoMediaId = '';
  d.education.teacher.visible = false;
  d.education.teacher.visual = slot('', 'warm');
  d.education.directions.forEach(s => { s.visual = slot('', 'warm'); });
  const neutral = {
    garantiya: 'Условия гарантии и сервисного обслуживания зависят от модели. Запросите условия и перечень работ перед покупкой.',
    rassrochka: 'Уточните доступные варианты оплаты для выбранного аппарата.',
    kredit: 'Возможность финансирования и требования уточняются для конкретной покупки.',
    'oplata-dostavka': 'Способ, стоимость и сроки доставки рассчитываются после уточнения модели и пункта назначения.',
  };
  d.pages.forEach(p => {
    if(p.slug==='oferta') p.visible=false;
    p.blocks = p.blocks.filter(b => ['text','cta','heading','list'].includes(b.type));
    if (p.slug in neutral) {
      p.blocks = [{ type:'text', text:neutral[p.slug], visible:true }, { type:'cta', text:'Получить консультацию', href:'#/kontakty/zayavka', visible:true }];
    }
    if (/гарант|сервис/i.test(p.title) && p.slug==='servis') p.blocks=[{type:'text',text:neutral.garantiya,visible:true}];
    if (/соц|материн/i.test(p.title)) p.blocks = [{type:'text', text:'Уточните комплект документов на выбранную модель для подачи заявки на социальный контракт.', visible:true}];
    if (/сертиф/i.test(p.title)) p.blocks = [{type:'text', text:'Запросите документы на конкретную модель перед покупкой.', visible:true}];
  });
  return with48Defaults(d);
}
export function safeUrl(value) {
  if (typeof value !== 'string' || /[\s\\]/.test(value)) return '';
  if (value === '#/' || /^#\/[a-z\d][^<>]*$/i.test(value) || /^\/(?:site-4\.[78]-gpt\/)?uploads\/[\da-f]{64}\.(?:png|jpg|webp)$/i.test(value)) return value;
  const match = /^\.\/assets\/theme-([a-z]+)\.webp$/.exec(value);
  if (match && Object.hasOwn(thematicMedia, match[1])) return value;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}
export function projectContent(input) {
  const d = with48Defaults(input);
  const items = new Map((d.media ?? []).map(item => [item.id, item]));
  const usable = item => item && !item.hidden && item.allowedForReview === true && safeUrl(item.url);
  function clean(record) {
    if (Array.isArray(record)) return record.filter(x => x == null || typeof x !== 'object' || (!x.archived && x.visible !== false)).map(clean);
    if (!record || typeof record !== 'object') return record;
    if (Object.hasOwn(modeNames, record.active)) {
      const match = items.get(record[record.active]);
      return { active:record.active, hidden:!!record.hidden, tone:record.tone, position:`${Math.max(0,Math.min(100,Number(record.x ?? 50) || 0))}% ${Math.max(0,Math.min(100,Number(record.y ?? 50) || 0))}%`,
        url:record.hidden ? '' : usable(match) || '', provider:match?.provider, alt:record.alt || match?.alt || '',
        caption:record.caption || match?.caption || '', cover:usable(items.get(match?.coverId)) || '' };
    }
    return Object.fromEntries(Object.entries(record).filter(([k]) => !['register','sourcePage','source','note','permission'].includes(k))
      .map(([k,v]) => [k, /^(url|href|documentUrl|mapUrl|telegramUrl|whatsappUrl|formEndpoint|[a-z]+Href)$/i.test(k) ? safeUrl(v) : clean(v)]));
  }
  d.settings.formEndpoint = ''; // No implicit dispatch from this owner-review deployment.
  d.settings.metrikaId = '';
  d.media = d.media.filter(usable);
  return clean(d);
}
export function validate(data) {
  const errors = [];
  if (!data || typeof data !== 'object') return ['Ожидается резервная копия сайта.'];
  for (const key of ['settings','ticker','cosmetology','education']) {
    if (!data[key] || typeof data[key] !== 'object' || Array.isArray(data[key])) errors.push('Отсутствует раздел ' + key);
  }
  for (const key of ['products','categories','media','pages','offers','reviews','faqs']) {
    if (!Array.isArray(data[key])) { errors.push('Отсутствует список ' + key); continue; }
    const seen = new Set();
    for (const item of data[key]) {
      const id = item?.id ?? item?.slug;
      if (typeof id !== 'string' || !id || seen.has(id)) errors.push('Пустой или повторный идентификатор: ' + key);
      seen.add(id);
    }
  }
  if (errors.length) return errors;
  const categories = new Set(data.categories.map(c => c.id));
  const slugs = new Set();
  for (const p of data.products) {
    if (!p.title?.trim?.() || !/^[\p{L}\d]+(?:-[\p{L}\d]+)*$/iu.test(p.slug ?? '') || slugs.has(p.slug)) errors.push('Проверьте название и уникальный адрес товара: ' + p.id);
    slugs.add(p.slug);
    if (!categories.has(p.categoryId)) errors.push('Выберите категорию: ' + p.title);
    if (p.priceCents != null && (!Number.isSafeInteger(p.priceCents) || p.priceCents < 0)) errors.push('Некорректная цена: ' + p.title);
  }
  if (data.products.filter(p => p.visible !== false && !p.archived && p.status === 'подтверждено').length > 100) errors.push('Допускается до 100 подтверждённых видимых товаров.');
  for (const m of data.media) {
    if (m.url && (!m.hidden || m.allowedForReview) && (!safeUrl(m.url) || (m.provider === 'rutube' && !/^https:\/\/rutube\.ru\/play\/embed\/[a-f0-9]{32}\/?$/i.test(m.url)))) errors.push('Некорректная ссылка медиа: ' + m.title);
    if (m.allowedForReview === true && m.sourceKind === 'archive' && /^(?:ba-|rev-|dip-)/.test(m.id) && m.status !== 'подтверждено') errors.push('Подтвердите права для архивного материала: ' + m.title);
  }
  return [...new Set(errors)].slice(0,40);
}
export function mergeProducts(current, incoming) {
  const items = new Map(current.map(p => [p.externalId || p.id,p]));
  const seen = new Set();
  for (const record of incoming) {
    if (!record || typeof record.externalId !== 'string' || !record.externalId.trim() || seen.has(record.externalId)) throw Error('Укажите уникальный внешний ID в каждой строке.');
    seen.add(record.externalId);
    const old = items.get(record.externalId);
    items.set(record.externalId, old ? { ...old,...record,id:old.id,slug:old.slug } : {...record, id:record.externalId, visible:false, status:'требует проверки'});
  }
  return [...items.values()];
}
