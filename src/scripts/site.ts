const nav = document.getElementById('nav')!;
const burger = document.getElementById('burger')!;

const onScroll = () => nav.classList.toggle('solid', scrollY > 40);
onScroll();
addEventListener('scroll', onScroll, { passive: true });

function setMenu(open: boolean) {
  nav.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', (open ? burger.dataset.labelClose : burger.dataset.labelOpen) ?? '');
  document.body.style.overflow = open ? 'hidden' : '';
}
burger.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.querySelectorAll('.drawer a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !nav.classList.contains('open')) return;
  setMenu(false);
  burger.focus();
});

const reveal = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        reveal.unobserve(e.target);
      }
    }),
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
);
document.querySelectorAll<HTMLElement>('.rv').forEach((el, i) => {
  el.style.transitionDelay = `${(i % 4) * 60}ms`;
  reveal.observe(el);
});

const menuLinks = [...document.querySelectorAll<HTMLAnchorElement>('.menu a')];
const spy = new IntersectionObserver(
  (entries) =>
    entries.forEach((e) => {
      if (e.isIntersecting) {
        menuLinks.forEach((l) => l.classList.toggle('on', l.getAttribute('href') === `#${e.target.id}`));
      }
    }),
  { rootMargin: '-45% 0px -50% 0px' },
);
document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));

// Switching language keeps the reader on the same section.
document.querySelectorAll<HTMLAnchorElement>('[data-lang-link]').forEach((a) =>
  a.addEventListener('click', (event) => {
    if (!location.hash) return;
    event.preventDefault();
    location.href = a.href.split('#')[0] + location.hash;
  }),
);

// Opening slides after the first: fetched once the page has loaded, never with reduced motion.
const still = matchMedia('(prefers-reduced-motion: reduce)');
function loadDeferred() {
  if (still.matches || document.readyState !== 'complete') return;
  document.querySelectorAll<HTMLElement>('picture > [data-srcset], picture > [data-src]').forEach((el) => {
    const { srcset, src } = el.dataset;
    if (srcset) el.setAttribute('srcset', srcset);
    if (src) el.setAttribute('src', src);
    el.removeAttribute('data-srcset');
    el.removeAttribute('data-src');
  });
}
if (document.readyState === 'complete') loadDeferred();
else addEventListener('load', loadDeferred);
still.addEventListener('change', loadDeferred);
