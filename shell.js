// Shared by every page of the Hebrew Calendar (calendar, Help, About), as app.js is in the Parallel Bible:
// offline copy, the Install button, the focus outline, back to top, the back button of the installed app.
{
const btn = document.getElementById('inst');
const note = document.getElementById('instnote');
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  // a page already served by an earlier version reloads once when the new version takes over (not on the first visit)
  let had = !!navigator.serviceWorker.controller, reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (had && !reloaded) { reloaded = true; location.reload(); }
    had = true;
  });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

if (btn && !standalone) {
  let deferred = null;
  if (location.protocol === 'file:') {
    // Opened straight from the folder: browsers cannot install from there, so explain how.
    btn.hidden = false;
    btn.addEventListener('click', () => { note.hidden = !note.hidden; });
  } else {
    addEventListener('beforeinstallprompt', e => {
      e.preventDefault();
      deferred = e;
      btn.hidden = false;
    });
    btn.addEventListener('click', async () => {
      if (!deferred) return;
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      btn.hidden = true;
    });
    addEventListener('appinstalled', () => { btn.hidden = true; note.hidden = true; });
  }
}
}
{
// The focus outline shows only while moving with the Tab key; a click or tap hides it again
const root = document.documentElement;
document.addEventListener('keydown', e => { if (e.key === 'Tab') root.classList.add('kbd'); }, true);
document.addEventListener('pointerdown', () => root.classList.remove('kbd'), true);
}
{
// Back to top: a round button that appears once the page has been scrolled down a screen or more
const btn = document.createElement('button');
btn.id = 'totop'; btn.type = 'button'; btn.hidden = true;
btn.setAttribute('aria-label', 'Back to top'); btn.title = 'Back to top';
btn.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
document.body.appendChild(btn);
const update = () => { btn.hidden = scrollY < innerHeight; };
addEventListener('scroll', update, {passive: true});
addEventListener('resize', update);
update();
btn.addEventListener('click', () => {
  scrollTo({top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  document.querySelector('.home')?.focus({preventScroll: true});
});
}
{
// Back button for the installed app: its window has no browser toolbar, so there is no back arrow.
// Shown only there (not in a browser tab, which has its own, and not on Android, whose phones have
// a system back button), and only when there is a page to go back to.
const top = document.querySelector('.top');
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const android = /Android/i.test(navigator.userAgent);
if (top && installed && !android) {
  const btn = document.createElement('button');
  btn.id = 'back'; btn.type = 'button';
  btn.setAttribute('aria-label', 'Back'); btn.title = 'Back (Alt + ←)';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M19 12H5M11.5 5.5 5 12l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const canGoBack = () => self.navigation && 'canGoBack' in navigation ? navigation.canGoBack : history.length > 1;
  const sync = () => { btn.hidden = !canGoBack(); };
  btn.addEventListener('click', () => history.back());
  top.prepend(btn); sync();
  addEventListener('hashchange', sync); addEventListener('popstate', sync); addEventListener('pageshow', sync);
}
}
// everything is in place: show the page (see .wait in cal.css)
document.documentElement.classList.remove('wait');
