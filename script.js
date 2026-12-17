// ---- NAV: stronger background once scrolled ----
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 20);
}, { passive: true });

// ---- BACK TO TOP: appears after scrolling past the first screen ----
const toTop = document.getElementById('toTop');
toTop.hidden = false;
window.addEventListener('scroll', () => {
  toTop.classList.toggle('show', window.scrollY > 600);
}, { passive: true });
// Eased scroll driven frame-by-frame: identical on every device, and not dependent on the
// browser's smooth-scroll implementation. Duration scales with distance; any touch/wheel/key stops it.
let scrollAnim = 0;
function glideToTop() {
  cancelAnimationFrame(scrollAnim);
  const startY = window.scrollY;
  if (startY < 2) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dur = reduce ? 250 : Math.min(1100, Math.max(550, startY * 0.35));
  const t0 = performance.now();
  const ease = t => 1 - Math.pow(1 - t, 3); // easeOutCubic
  const stop = () => { cancelAnimationFrame(scrollAnim); cleanup(); };
  const cleanup = () => ['wheel', 'touchstart', 'keydown'].forEach(ev => window.removeEventListener(ev, stop));
  ['wheel', 'touchstart', 'keydown'].forEach(ev => window.addEventListener(ev, stop, { passive: true }));
  (function step(now) {
    const p = Math.min(1, (now - t0) / dur);
    window.scrollTo({ top: Math.round(startY * (1 - ease(p))), behavior: 'instant' });
    if (p < 1) scrollAnim = requestAnimationFrame(step); else cleanup();
  })(t0);
}
toTop.addEventListener('click', glideToTop);

// ---- MOBILE MENU ----
const menuBtn = document.getElementById('menuBtn');
const menuClose = document.getElementById('menuClose');
const mobileMenu = document.getElementById('mobileMenu');
function setMenu(open) {
  mobileMenu.classList.toggle('open', open);
  mobileMenu.setAttribute('aria-hidden', String(!open));
  menuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (open) menuClose.focus(); else menuBtn.focus({ preventScroll: true });
}
menuBtn.addEventListener('click', () => setMenu(true));
menuClose.addEventListener('click', () => setMenu(false));
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  mobileMenu.classList.remove('open');
  mobileMenu.setAttribute('aria-hidden', 'true');
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.style.overflow = '';
}));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && mobileMenu.classList.contains('open')) setMenu(false); });

// ---- SCROLL REVEALS ----
const io = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in');
      io.unobserve(entry.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.reveal').forEach((el, i) => {
  el.style.transitionDelay = (i % 3) * 70 + 'ms';
  io.observe(el);
});

// ---- LIVE PROJECT PREVIEWS ----
// Each .vp[data-live] loads the real site in a scaled-down iframe on top of its screenshot,
// so the card always reflects the latest deploy. Screenshots remain as the placeholder and as
// the fallback on phones / reduced-data mode. Sites that forbid framing (X-Frame-Options or
// frame-ancestors, e.g. Campus Barter) simply have no data-live and keep their screenshot.
const wide = window.matchMedia('(min-width: 900px)').matches;
const saveData = navigator.connection && navigator.connection.saveData;
if (wide && !saveData) {
  const ro = new ResizeObserver(entries => entries.forEach(({ target }) => {
    const f = target.querySelector('iframe');
    if (f) f.style.transform = 'scale(' + target.clientWidth / 1280 + ')';
  }));
  document.querySelectorAll('.vp[data-live]').forEach(vp => {
    const f = document.createElement('iframe');
    f.src = vp.dataset.live;
    f.loading = 'lazy';
    f.tabIndex = -1;
    f.title = 'Live preview';
    f.setAttribute('aria-hidden', 'true');
    f.setAttribute('sandbox', 'allow-scripts allow-same-origin');
    f.addEventListener('load', () => { f.classList.add('on'); vp.classList.add('is-live'); });
    vp.appendChild(f);
    ro.observe(vp);
  });
}

// ---- CONTACT FORM: submit via fetch to Formspree, no page reload ----
const form = document.querySelector('form.fm');
const note = document.getElementById('formNote');
if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('.send');
    const label = btn.textContent;
    btn.textContent = 'Sending…';
    btn.disabled = true;
    note.className = 'form-note';
    note.textContent = '';
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      if (res.ok) {
        form.reset();
        note.classList.add('ok');
        note.textContent = "Message sent — thank you! I'll get back to you soon.";
      } else {
        throw new Error('bad response');
      }
    } catch (err) {
      note.classList.add('err');
      note.textContent = 'Something went wrong. Please try again, or message me on WhatsApp.';
    } finally {
      btn.textContent = label;
      btn.disabled = false;
    }
  });
}
