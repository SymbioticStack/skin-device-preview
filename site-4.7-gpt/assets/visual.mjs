export function Visual({ slot, jsx, fallback = null, eager = false }) {
  if (!slot) return fallback;
  if (slot.hidden) return null;
  const content = slot.url ? (slot.provider === 'rutube'
    ? jsx('details', { className:'video sd47-video',
      onToggle: event => {
        const panel = event.currentTarget;
        const frame = panel.querySelector('iframe');
        if (panel.open && !frame.hasAttribute('src')) frame.src=slot.url;
        if (!panel.open) frame.removeAttribute('src');
      },
      children: [
        jsx('summary',{children:[slot.cover ? jsx('img',{src:slot.cover,alt:'',loading:'lazy'}) : null,jsx('span',{children:'Смотреть видео'})]},'cover'),
        jsx('iframe',{title:slot.alt || 'Видео',allowFullScreen:true,loading:'lazy'},'player'),
      ] })
    : jsx('img', { src: slot.url, alt: slot.alt ?? '', loading: eager ? 'eager' : 'lazy', fetchPriority: eager ? 'high' : 'auto', decoding: 'async',
      style: { objectPosition: slot.position ?? '50% 50%' },
      onError: e => { e.currentTarget.hidden = true; e.currentTarget.parentElement.dataset.failed = 'true'; } }))
    : null;
  return jsx('figure', { className: 'sd47-visual', 'data-tone': slot.tone ?? 'jade', 'data-variant': slot.active, 'data-image': slot.url ? 'set' : undefined,
    children: [content, slot.caption ? jsx('figcaption', { children: slot.caption }, 'caption') : null] });
}
export function updateDescription(page, route, data) {
  const record = page === 'catalog' && route.section ? data.products.find(item => item.slug === route.section)
    : page === 'info' ? data.pages.find(item => item.slug === route.section)
    : page === 'cos' ? data.cosmetology : page === 'edu' ? data.education : data.settings;
  const value = record?.seoDescription || record?.summary || record?.lead || data.settings?.seoDescription || '';
  document.querySelector('meta[name="description"]')?.setAttribute('content', value);
}
