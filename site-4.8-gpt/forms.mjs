import { editorial } from './copy.mjs';
const field = (key,label,type='text',extra={}) => ({key,label,type,...extra});
const line = field, text = (k,l)=>field(k,l,'textarea'), toggle = (k,l)=>field(k,l,'checkbox');
const multiselect=(key,label,kind)=>field(key,label,'multi',{kind});
const seq = (k,l,f)=>field(k,l,'list',{fields:f});
const pick = (k,l,options)=>field(k,l,'select',{options});
const related = (k,l,kind)=>field(k,l,'related',{kind});
const scene = (k,l)=>field(k,l,'visual');
const order = field('sortOrder','Порядок','number');
const visibility = toggle('visible','Показывать на сайте');
const trust = pick('status','Проверка материала',['черновик','требует проверки','подтверждено']);
const basics = [line('title','Название'),trust,visibility,order];
const seo = [line('seoTitle','SEO-заголовок'),text('seoDescription','Описание для поиска')];
const qa = [line('q','Вопрос'),text('a','Ответ'),visibility];
const cta = [line('cta','Текст кнопки'),line('href','Адрес ссылки')];
const person = [line('name','Имя'),line('role','Роль'),text('about','О специалисте'),trust,visibility,scene('visual','Портрет')];
const money = (k,l)=>field(k,l,'money');
const photo = [line('url','Адрес фото'),line('alt','Описание для доступности')];
const block = [pick('type','Тип блока',['text','heading','list','photo','video','gallery','pdf','cta']),line('title','Заголовок'),text('text','Текст или название ссылки'),line('href','Ссылка или PDF'),multiselect('mediaIds','Файлы галереи','media'),field('items','Элементы списка','lines'),related('mediaId','Видео / фото','media'),scene('visual','Изображение и обложка'),visibility,trust];
const groups = {
  products:[['Товар',[...basics,line('slug','Адрес карточки'),line('externalId','Внешний ID'),related('categoryId','Категория','categories'),line('subcategoryId','Код подкатегории'),line('manufacturer','Производитель'),text('summary','Краткое описание'),text('description','Полное описание'),money('priceCents','Цена, ₽'),money('oldPriceCents','Прежняя цена, ₽'),toggle('archived','В архиве')]],['Характеристики и медиа',[seq('specs','Характеристики',[line('label','Параметр'),line('value','Значение')]),text('kit','Комплектация'),text('warranty','Условия гарантии'),scene('visual','Изображение карточки'),scene('heroVisual','Изображение в Hero'),scene('promoVisual','Изображение в баннере'),seq('photos','Галерея',photo)]],['Продвижение',[toggle('showInHero','Показывать в Hero'),toggle('showInCatalogPromo','Показывать в рекламном баннере каталога'),toggle('isNew','Новинка'),line('promoKicker','Подпись в баннере'),...seo]]],
  categories:[['Категория',[line('name','Название'),related('parentId','Родительская категория','categories'),visibility,order,trust]]],
  'cosmetology.services':[['Услуга',[...basics,text('summary','Краткое описание'),text('description','Описание'),line('duration','Продолжительность'),text('preparation','Подготовка'),text('contraindications','Ограничения'),scene('visual','Изображение'),...seo]]],
  'cosmetology.prices':[['Цена по зоне',[line('zone','Зона'),line('what','Процедура'),line('price','Стоимость'),trust,visibility]]],
  'education.directions':[['Программа',[...basics,text('summary','Описание программы'),line('format','Формат'),line('duration','Продолжительность'),line('schedule','Расписание'),line('price','Стоимость'),related('productId','Связанное оборудование','products'),line('documentUrl','Документ PDF'),scene('visual','Изображение'),...seo]]],
  'education.formats':[['Формат',[...basics,text('text','Условия')]]],
  pages:[['Страница',[...basics,line('slug','Адрес страницы'),...seo]],['Содержание',[seq('blocks','Блоки страницы',block),seq('faq','Вопросы и ответы',qa)]]],
  media:[['Файл',[line('title','Название'),pick('provider','Тип',['image','rutube']),pick('sourceKind','Источник',['design','archive','upload']),line('url','Адрес файла или видео RuTube'),related('coverId','Обложка видео','media'),line('alt','Описание изображения'),line('caption','Подпись'),line('section','Раздел использования'),text('note','Происхождение и права'),trust,toggle('hidden','Скрыт'),toggle('allowedForReview','Разрешён показ в тестовой версии'),field('order','Порядок','number')]]],
  offers:[['Предложение',[...basics,line('kicker','Подпись'),text('summary','Описание'),related('productId','Товар','products'),...cta,line('from','Начало','datetime-local'),line('to','Окончание','datetime-local'),scene('visual','Оформление')]]],
  ticker:[['Бегущая строка',[toggle('enabled','Показывать'),line('text','Сообщение'),line('href','Ссылка'),pick('preset','Цветовая схема',['light','dark','green','gold']),field('speed','Скорость','number'),field('weight','Насыщенность шрифта','number'),line('from','Начало','datetime-local'),line('to','Окончание','datetime-local'),field('areas','Разделы показа (home, catalog, cos, edu, contacts)','lines')]]],
  faqs:[['Вопрос',[...qa,trust,order]]],
  'cosmetology.faq':[['Вопрос',qa]],
  'education.faq':[['Вопрос',qa]],
  reviews:[['Отзыв',[...basics,line('author','Автор'),text('text','Текст'),scene('visual','Материал')]]],
  'settings.editorial':Object.entries(editorial).map(([scope,[label,fields]])=>[label,Object.entries(fields).map(([key,[title,value]])=>field(scope+'.'+key,title,'text',{placeholder:value}))]),
  settings:[['Компания и контакты',[line('companyName','Название компании'),text('about','О компании'),line('address','Адрес студии'),line('phone','Телефон'),line('email','Электронная почта'),pick('contactsStatus','Проверка контактов',['требует проверки','подтверждено']),line('hours','Часы работы'),line('telegramUrl','Telegram'),line('whatsappUrl','WhatsApp'),line('mapUrl','Ссылка на карту'),text('contactsLead','Подводка к контактам'),text('requisites','Реквизиты')]],['Поисковые настройки',seo],['Правовые материалы и аналитика',[text('privacy','Политика обработки данных'),text('consent','Согласие на обработку данных'),line('consentLabel','Подпись поля согласия'),text('cookieText','Текст уведомления о cookie'),line('metrikaId','ID Яндекс Метрики'),line('formEndpoint','Адрес согласованного приёмщика')]]],
  'cosmetology.meta':[['Страница',[text('lead','Вводный текст'),text('servicesAside','Примечание к списку услуг'),...seo,scene('heroVisual','Главное изображение'),scene('galleryVisual','Галерея'),multiselect('galleryMedia','Материалы галереи','media')]]],
  'education.meta':[['Страница',[text('lead','Вводный текст'),...seo,text('certificate','Информация о документах'),scene('heroVisual','Главное изображение'),scene('formatVisual','Изображение форматов'),related('videoMediaId','Видео программы','media')]]],
  'cosmetology.specialist':[['Специалист',person]], 'education.teacher':[['Преподаватель',person]],
};
export const schema = groups;
export const navigation = [
 ['overview','Обзор','▦'],['products','Товары','▤'],['categories','Категории','◫'],
 ['cosmetology.services','Косметология','◇'],['education.directions','Обучение','◉'],
 ['pages','Информационные страницы','▣'],['media','Медиатека','▧'],['offers','Рекламные блоки','◐'],
 ['faqs','FAQ и отзывы','☷'],['settings','Настройки сайта','⚙'],['history','Публикация и история','↺'],
];
export const tabs = {
  'cosmetology.services':[['cosmetology.services','Услуги'],['cosmetology.prices','Цены по зонам'],['cosmetology.specialist','Специалист'],['cosmetology.faq','FAQ'],['cosmetology.meta','Оформление страницы']],
  'education.directions':[['education.directions','Программы'],['education.formats','Форматы'],['education.teacher','Преподаватель'],['education.faq','FAQ'],['education.meta','Оформление страницы']],
  settings:[['settings','Компания и контакты'],['settings.editorial','Тексты страниц']],
  offers:[['offers','Предложения'],['ticker','Бегущая строка']],
  faqs:[['faqs','FAQ'],['reviews','Отзывы']],
};
export const sectionTitle = key => navigation.find(x=>x[0]===key)?.[1] ?? Object.values(tabs).flat().find(x=>x[0]===key)?.[1] ?? key;
