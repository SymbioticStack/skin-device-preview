const admin = /^#\/admin(?:[/?]|$)/;
let surface = admin.test(location.hash);
addEventListener('hashchange', () => {
  if (surface !== admin.test(location.hash)) location.reload();
});
if (surface) {
  document.title = 'Редактор · SKIN DEVICE';
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = new URL('./assets/admin.css', import.meta.url);
  document.head.append(style);
  import('./admin.mjs');
} else {
  import('./assets/public.mjs');
}
