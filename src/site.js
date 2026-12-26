import { createField } from './points.js';

const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

function whenVisible(el, fn) {
  new IntersectionObserver((es) => es.forEach((e) => fn(e.isIntersecting)), { threshold: 0.1 }).observe(el);
}
function follow(area, field) {
  area.addEventListener('pointermove', (e) => field.point(e));
  area.addEventListener('pointerleave', () => field.point(null));
}

// Home hero: the project list drives the shape.
const hero = $('.hero');
if (hero) {
  const links = $$('.picker a', hero), caption = $('.stage-caption', hero), label = $('.stage-label', hero);
  const toggle = $('.stage-toggle', hero), open = $('.stage-open', hero);
  const field = createField($('canvas', hero), links[0].dataset.shape, { onLabel: (l) => (label.textContent = l) });
  let at = 0, timer = 0, auto = !still, seen = true;

  function show(i) {
    if (i === at) return;
    at = i;
    const a = links[i];
    links.forEach((l, k) => l.classList.toggle('on', k === i));
    hero.style.setProperty('--ground', a.dataset.color);
    caption.textContent = a.dataset.caption;
    open.href = a.href; open.textContent = `Open ${a.dataset.name}`;
    field.set(a.dataset.shape);
  }
  function schedule() {
    clearInterval(timer);
    hero.classList.toggle('auto', auto && seen);
    toggle.textContent = auto ? 'Pause' : 'Play';
    if (auto && seen) timer = setInterval(() => show((at + 1) % links.length), 7000);
  }
  links.forEach((a, i) => {
    const pick = () => { auto = false; schedule(); show(i); };
    a.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && pick());
    a.addEventListener('focus', () => a.matches(':focus-visible') && pick());
  });
  toggle.addEventListener('click', () => { auto = !auto; schedule(); });
  if (still) toggle.hidden = true;
  follow($('.stage', hero), field);
  whenVisible(hero, (v) => { seen = v; v ? field.play() : field.pause(); schedule(); });
}

// Project panels move only while someone is on them.
$$('.panel').forEach((p) => {
  const field = createField($('canvas', p), p.dataset.shape);
  p.addEventListener('pointerenter', () => field.play());
  p.addEventListener('pointerleave', () => field.pause());
  p.addEventListener('focus', () => field.play());
  p.addEventListener('blur', () => field.pause());
  follow(p, field);
});

// Case study header.
const cover = $('.cover');
if (cover) {
  const label = $('.stage-label', cover);
  const field = createField($('canvas', cover), cover.dataset.shape, { onLabel: (l) => (label.textContent = l) });
  follow($('.stage', cover), field);
  whenVisible(cover, (v) => (v ? field.play() : field.pause()));
}

// Architecture: select a part, or step through a request.
$$('.arch').forEach((arch) => {
  const nodes = $$('.node', arch), steps = JSON.parse($('script', arch).textContent);
  const title = $('.arch-title', arch), text = $('.arch-text', arch), count = $('.arch-count', arch);
  const [prev, next] = $$('.arch-step', arch);
  let step = -1;
  const mark = (id) => nodes.forEach((n) => n.setAttribute('aria-pressed', n.dataset.id === id));
  nodes.forEach((n) => n.addEventListener('click', () => {
    step = -1; mark(n.dataset.id);
    title.textContent = n.dataset.name; text.textContent = n.dataset.detail; count.textContent = '';
    prev.disabled = true; next.textContent = 'Follow a request';
  }));
  function go(i) {
    step = i;
    const s = steps[i], n = nodes.find((x) => x.dataset.id === s.node);
    mark(s.node);
    title.textContent = n.dataset.name; text.textContent = s.text;
    count.textContent = `Step ${i + 1} of ${steps.length}`;
    prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? 'Start again' : 'Next step';
  }
  next.addEventListener('click', () => go(step + 1 >= steps.length ? 0 : step + 1));
  prev.addEventListener('click', () => go(Math.max(0, step - 1)));
});

// Highlight the current section in the case study menu.
const toc = $$('.toc a');
if (toc.length) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) toc.forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${e.target.id}`));
  }), { rootMargin: '-20% 0px -70% 0px' });
  toc.forEach((a) => io.observe($(a.hash)));
}

$$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
  await navigator.clipboard.writeText(b.dataset.copy);
  const was = b.textContent;
  b.textContent = 'Address copied';
  setTimeout(() => (b.textContent = was), 2000);
}));
