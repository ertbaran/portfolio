const hero = document.querySelector('.hero');
const controls = document.querySelector('.controls');
const dialog = document.querySelector('dialog');
const english = document.documentElement.lang === 'en';
const [rotation, previous, next] = controls.querySelectorAll('button');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

// The gallery defines the newest-first order, including ties within a year.
const featured = new Map([...hero.querySelectorAll('.slide')].map(slide =>
  [slide.querySelector('.cta').hash.slice(1), slide]
));
const template = hero.querySelector('.slide');
const slides = [];
for (const card of document.querySelectorAll('.grid article')) {
  if (featured.has(card.id)) {
    const slide = featured.get(card.id);
    slide.hidden = true;
    slides.push(slide);
    continue;
  }
  const slide = template.cloneNode(true);
  slide.hidden = true;
  slide.className = 'slide extra';
  const art = card.querySelector('.art');
  const scene = slide.querySelector('.scene');
  scene.removeAttribute('src');
  scene.removeAttribute('fetchpriority');
  scene.dataset.src = card.dataset.large || art.querySelector('img').getAttribute('src');
  if (!art.classList.contains('wide') || document.body.classList.contains('apps')) {
    slide.classList.add('contained');
  }
  const label = card.querySelector('.meta > span:last-child').textContent;
  const heading = card.dataset.heading || card.querySelector('.card-title').textContent.split(' (')[0];
  slide.querySelector('h2').textContent = heading;
  const category = {
    'date-windows': english ? 'Desktop' : 'Masaüstü',
    'date-android': english ? 'Mobile' : 'Mobil',
    shutdown: 'WinForms', counting: 'WinForms', harcamaTakip: 'Kotlin'
  }[card.id];
  slide.querySelector('.tag').textContent = [category, label].filter(Boolean).join('　/　');
  slide.querySelector('.platforms').replaceWith(card.querySelector('.platforms').cloneNode(true));
  slide.querySelector('p').textContent = card.dataset.intro ||
    (english ? 'A map I designed for Counter-Strike community servers.' :
               'Counter-Strike topluluk sunucuları için tasarladığım haritalardan biri.');
  slide.querySelector('.cta').hash = card.id;
  slides.push(slide);
}
hero.replaceChildren(...slides);

let current = 0;
let playing = !motion.matches;
let visible = true;
let timer;
let press = null;
const pad = n => String(n).padStart(2, '0');

function schedule() {
  clearTimeout(timer);
  hero.setAttribute('aria-live', playing ? 'off' : 'polite');
  rotation.classList.toggle('paused', !playing);
  rotation.title = playing
    ? (english ? 'Pause slideshow' : 'Otomatik geçişi duraklat')
    : (english ? 'Play slideshow' : 'Otomatik geçişi başlat');
  rotation.setAttribute('aria-label', rotation.title);
  if (playing && visible && !press && !document.hidden && !dialog.open && !hero.querySelector(':focus-visible')) {
    timer = setTimeout(() => changeSlide(1), 7000);
  }
}

function loadScene(slide) {
  const image = slide.querySelector('.scene');
  if (image.dataset.src) {
    image.src = image.dataset.src;
    delete image.dataset.src;
  }
  image.loading = 'eager';
}

function changeSlide(step) {
  slides[current].hidden = true;
  current = (current + step + slides.length) % slides.length;
  loadScene(slides[current]);
  slides[current].hidden = false;
  controls.querySelector('.position').textContent = pad(current + 1) + ' / ' + pad(slides.length);
  if (!navigator.connection?.saveData) loadScene(slides[(current + 1) % slides.length]);
  schedule();
}

controls.hidden = slides.length < 2;
previous.addEventListener('click', () => changeSlide(-1));
next.addEventListener('click', () => changeSlide(1));
rotation.addEventListener('click', () => {
  playing = !playing;
  schedule();
});
motion.addEventListener('change', () => {
  playing = !motion.matches;
  schedule();
});
document.addEventListener('visibilitychange', schedule);
dialog.addEventListener('close', schedule);
hero.addEventListener('focusin', schedule);
hero.addEventListener('focusout', () => queueMicrotask(schedule));
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  schedule();
}).observe(hero);
changeSlide(0);

function addGallery(article, image) {
  const sources = [image.src, ...article.dataset.gallery.split(' ')];
  const bar = document.createElement('div');
  bar.className = 'screenshots';
  const counter = document.createElement('span');
  counter.setAttribute('aria-live', 'polite');
  const title = image.alt;
  let index = 0;

  function select(step) {
    index = (index + step + sources.length) % sources.length;
    image.src = sources[index];
    counter.textContent = (index + 1) + ' / ' + sources.length;
    image.alt = title + ' — ' + counter.textContent;
  }

  function arrow(step, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = step < 0 ? '←' : '→';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => select(step));
    return button;
  }

  bar.append(
    arrow(-1, english ? 'Previous screenshot' : 'Önceki ekran görüntüsü'),
    counter,
    arrow(1, english ? 'Next screenshot' : 'Sonraki ekran görüntüsü')
  );
  image.classList.add('screenshot');
  image.classList.toggle('vertical', !!article.querySelector('.portrait'));
  image.after(bar);
  select(0);
}

function showProject(article) {
  const title = document.createElement('h2');
  title.id = 'project-name';
  title.textContent = article.querySelector('.card-title').textContent;
  const image = article.querySelector('img').cloneNode();
  image.removeAttribute('width');
  image.removeAttribute('height');
  image.loading = 'eager';
  image.removeAttribute('srcset');
  if (article.dataset.large && !article.dataset.gallery) image.src = article.dataset.large;
  image.alt = title.textContent;
  dialog.querySelector('.project').replaceChildren(
    title, article.querySelector('.meta').cloneNode(true),
    image, article.querySelector('.info').cloneNode(true)
  );
  if (article.dataset.gallery) addGallery(article, image);
  connectImage(image, article);
  dialog.showModal();
  schedule();
  dialog.scrollTop = 0;
}

// A held pointer previews the selected frame without following its link.
const preview = document.createElement('img');
preview.className = 'image-preview';
preview.alt = '';
preview.hidden = true;

function endPress(event) {
  if (!press || (event?.pointerId != null && event.pointerId !== press.id)) return;
  clearTimeout(press.delay);
  preview.hidden = true;
  preview.remove();
  press = null;
  schedule();
}

function connectImage(image, article) {
  const links = [...article.querySelectorAll('.links a[href^="https:"]')];
  const destination = links.find(link => /microsoft\.com|play\.google\.com|itch\.io|steamcommunity\.com/.test(link.hostname)) || links[0];
  let held = false;
  image.draggable = false;
  image.title = english ? 'Press and hold to enlarge' : 'Büyütmek için basılı tut';
  image.addEventListener('contextmenu', event => {
    if (press) event.preventDefault();
  });
  image.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    endPress();
    held = false;
    image.setPointerCapture(event.pointerId);
    clearTimeout(timer);
    const delay = setTimeout(() => {
      held = true;
      const large = image.closest('.art') && !article.dataset.gallery
        ? article.dataset.large : null;
      preview.src = large || image.currentSrc || image.src;
      (dialog.open ? dialog : document.body).append(preview);
      preview.hidden = false;
    }, 350);
    press = { id: event.pointerId, delay };
  });
  image.addEventListener('click', event => {
    if (!held && !destination) return;
    event.preventDefault();
    event.stopPropagation();
    if (!held) destination.click();
    held = false;
  });
}

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
  window.addEventListener(type, endPress);
}
dialog.addEventListener('close', endPress);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) endPress();
});
for (const slide of slides) {
  connectImage(slide.querySelector('.scene'), document.querySelector(slide.querySelector('.cta').hash));
}
for (const article of document.querySelectorAll('.grid article')) {
  const image = article.querySelector('.art img');
  if (image.matches('.portrait img, .apps .art img')) {
    // Reuse the browser's selected source without bypassing lazy loading.
    const setBackdrop = () => image.parentElement.style.setProperty('--backdrop', `url("${image.currentSrc}")`);
    image.addEventListener('load', setBackdrop);
    if (image.complete && image.naturalWidth) setBackdrop();
  }
  connectImage(image, article);
}

if (typeof dialog.showModal === 'function') {
  document.querySelectorAll('summary, .cta').forEach(trigger => {
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.addEventListener('click', event => {
      const article = trigger.closest('article') || document.querySelector(trigger.hash);
      if (!article) return;
      event.preventDefault();
      showProject(article);
    });
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
}
