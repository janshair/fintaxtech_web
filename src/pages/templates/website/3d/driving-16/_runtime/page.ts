// Page behaviour for Steady On. Everything here works without WebGL: the 3D
// island (controller.ts) only mirrors what this file decides.
import { gsap } from 'gsap';
import { stage } from './controller';
import {
  demoCaptions,
  drivingDemo as c,
  gearboxes,
  lengths,
  lessons,
  manoeuvres,
  pickups,
  type DemoId,
  type Gearbox,
} from '../../../../../../content/driving-demo';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  scope.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) => [
  ...scope.querySelectorAll<T>(selector),
];
const speak = (node: HTMLElement, text: string) => {
  node.textContent = '';
  requestAnimationFrame(() => (node.textContent = text));
};
const identity = () => window.drivingIdentity.read();
const schoolName = () => identity().name || window.drivingIdentity.sample;
const still = (id: DemoId) => `${c.route}demo-${id}.webp`;
const lessonById = (id: string) => lessons.find((l) => l.id === id) ?? lessons[0];
const manoeuvre = (id: string) => manoeuvres.find((m) => m.id === id)!;
const stillAlt = (id: DemoId, label: string) =>
  `Illustrated still: the white learner car on the road island, ${label.toLowerCase()}. ${demoCaptions[id][0]}`;

// LOADER: red, red and amber, green, and away. At most 1.5 s, skippable,
// once per session (identity.js decides), never with reduced motion.
const loader = $('[data-loader]');
function endLoader() {
  if (loader.classList.contains('is-done')) return;
  loader.classList.add('is-done');
  setTimeout(() => (root.dataset.loader = 'done'), 250);
}
if (root.dataset.loader === 'on') {
  // Everything, the 250 ms fade included, is over 1.5 s after the page opened.
  const left = Math.max(0, 1250 - performance.now()) / 1000;
  const k = Math.max(0.3, left / 1.45);
  const line = $('[data-loader-line]');
  const tl = gsap.timeline({ onComplete: endLoader });
  tl.set('.lamp-red', { opacity: 1 })
    .call(() => (line.textContent = 'Red and amber. Get ready…'), [], 0.42 * k)
    .to('.lamp-amber', { opacity: 1, duration: 0.08 }, 0.42 * k)
    .call(() => (line.textContent = 'Green. Off we go.'), [], 0.85 * k)
    .to('.lamp-red, .lamp-amber', { opacity: 0.16, duration: 0.08 }, 0.85 * k)
    .to('.lamp-green', { opacity: 1, duration: 0.08 }, 0.85 * k)
    .to('.loader-car', { x: '120vw', duration: 0.5 * k, ease: 'power2.in' }, 0.95 * k)
    .to('.loader-road i', { x: '-40%', duration: 0.5 * k, ease: 'power2.in' }, 0.95 * k);
  $('[data-loader-skip]').addEventListener('click', () => {
    tl.kill();
    endLoader();
  });
  addEventListener('keydown', (event) => event.key === 'Escape' && (tl.kill(), endLoader()), {
    once: true,
  });
}

// LESSONS: tap one and the car shows it on the island.
const lessonButtons = $$<HTMLButtonElement>('[data-lesson]');
const lessonPoster = $<HTMLImageElement>('[data-lesson-poster]');
const lessonNow = $('[data-lesson-now]');
const lessonCaption = $('[data-lesson-caption]');
function selectLesson(id: string, play = true) {
  const l = lessonById(id);
  lessonButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lesson === l.id)));
  lessonPoster.src = still(l.demo);
  lessonPoster.alt = stillAlt(l.demo, l.name);
  lessonNow.textContent = l.name;
  lessonCaption.textContent = demoCaptions[l.demo][0];
  if (play) stage.lesson(l.demo);
}
lessonButtons.forEach((b) => b.addEventListener('click', () => selectLesson(b.dataset.lesson!)));

// Captions follow the car: each demo step says what it is doing.
stage.onSay((id, index, where) => {
  const text = demoCaptions[id as DemoId]?.[index];
  if (!text) return;
  if (where === 'lessons') lessonCaption.textContent = text;
  else if (where === 'book' && book.step === 1) {
    bookNow.textContent = manoeuvre(id)?.label ?? '';
    bookLine.textContent = text;
  }
});
stage.onIdle(() => {
  if (book.step === 1 && book.practise.length) {
    bookNow.textContent = 'All done';
    bookLine.textContent = 'The car’s having a breather. Tick another, or watch them again.';
  }
});

// INSIDE THE CAR: the 3D cabin reports which part is lit; without 3D, scroll does.
const partList = $('[data-part-labels]');
function lightPart(index: number) {
  $$('[data-part]', partList).forEach((li, i) => li.classList.toggle('is-active', i === index));
}
stage.onPart(lightPart);
const insideTrack = $('[data-layers]');
addEventListener(
  'scroll',
  () => {
    if (stage.live()) return;
    const t = insideTrack.getBoundingClientRect();
    const p = -t.top / Math.max(1, t.height - innerHeight);
    lightPart(p >= 0 && p <= 1 ? Math.min(5, Math.floor(p * 6)) : -1);
  },
  { passive: true },
);

// PRACTISE AND BOOK: four steps.
const form = $<HTMLFormElement>('[data-book-form]');
const stepsEl = $$<HTMLFieldSetElement>('[data-step]', form);
const stepButtons = $$<HTMLButtonElement>('[data-goto]', form);
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const nextLabel = $('[data-next-label]');
const status = $('[data-book-status]');
const bookPoster = $<HTMLImageElement>('[data-book-poster]');
const bookNow = $('[data-book-now]');
const bookLine = $('[data-book-line]');
const replay = $<HTMLButtonElement>('[data-replay]');
const postcode = $<HTMLInputElement>('#postcode');
const postcodeError = $('[data-postcode-error]');
const card = $('[data-card]');
const cardStatus = $('[data-card-status]');
const book = {
  step: 0,
  gearbox: 'manual' as Gearbox,
  practise: [] as DemoId[],
  lesson: lessons[0].id,
  hours: 1,
};
const POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?(?:\s*\d[A-Z]{2})?$/;
const cleanPostcode = (v: string) => v.trim().toUpperCase().replace(/\s+/g, ' ');
const labels = ['Next: practise', 'Next: lesson', 'Next: pick-up', 'Get my lesson card'];

function showStage() {
  // What the box beside the form shows (the 3D, or a still without it).
  if (book.step === 0) {
    const g = gearboxes.find((x) => x.id === book.gearbox)!;
    bookPoster.src = `${c.route}cabin-${g.id}.webp`;
    bookPoster.alt = `Illustrated still: inside the learner car from above, with ${
      g.id === 'manual'
        ? 'a manual gear stick and three pedals'
        : 'an automatic selector and two pedals'
    }.`;
    bookNow.textContent = g.label;
    bookLine.textContent = g.line;
  } else if (book.step === 1) {
    const last = book.practise.at(-1);
    bookPoster.src = last ? still(last) : `${c.route}hero.webp`;
    bookPoster.alt = last
      ? stillAlt(last, manoeuvre(last).label)
      : 'Illustrated still of the road island.';
    if (!last) {
      bookNow.textContent = 'Pick something';
      bookLine.textContent = 'Roundabouts, parking, hills: tick what you want more practice at.';
    } else if (!stage.live()) {
      bookNow.textContent = book.practise.map((id) => manoeuvre(id).label).join(', ');
      bookLine.textContent = manoeuvre(last).line;
    }
  } else {
    bookPoster.src = `${c.route}hero.webp`;
    bookPoster.alt = 'Illustrated still of the road island.';
    const l = lessonById(book.lesson);
    if (book.step === 2) {
      bookNow.textContent = l.name;
      bookLine.textContent = `${lengths.find((x) => x.hours === book.hours)!.label}. ${l.line}`;
    } else {
      bookNow.textContent = 'Pick-up';
      bookLine.textContent = pinLabel();
    }
  }
}

function render() {
  const { step } = book;
  stepsEl.forEach((f, i) => (f.hidden = i !== step));
  stepButtons.forEach((b, i) => {
    if (i === step) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    const done = i < step && (i !== 1 || book.practise.length > 0);
    b.dataset.state = done ? 'done' : '';
    const reachable = i <= 1 || book.practise.length > 0;
    b.setAttribute('aria-disabled', String(!reachable));
  });
  back.setAttribute('aria-disabled', String(step === 0));
  next.setAttribute('aria-disabled', String(step === 1 && !book.practise.length));
  nextLabel.textContent = labels[step];
  replay.hidden = book.practise.length === 0;
  showStage();
}

function goStep(step: number, focus = true) {
  if (step > 1 && !book.practise.length) step = 1;
  book.step = Math.max(0, Math.min(3, step));
  if (book.step === 3) fillDays();
  render();
  stage.step(book.step);
  if (!focus) return;
  const scope = stepsEl[book.step];
  // On phones the island is pinned over the top of the form: bring the new
  // step's question up to just below it.
  const pinned = $('.book-stage');
  if (getComputedStyle(pinned).position === 'sticky' && innerWidth < 861) {
    const below = pinned.getBoundingClientRect().bottom;
    const bar = $('.stepbar', form).getBoundingClientRect().top;
    if (bar < below || bar > innerHeight * 0.7)
      scrollTo({ top: scrollY + bar - below - 8, behavior: reduced.matches ? 'auto' : 'smooth' });
  }
  (
    scope.querySelector<HTMLElement>('input:checked') ??
    scope.querySelector<HTMLElement>('input, button')
  )?.focus({
    preventScroll: true,
  });
}

form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name === 'gearbox') {
    book.gearbox = input.value as Gearbox;
    stage.gearbox(book.gearbox);
    render();
    speak(
      status,
      `${gearboxes.find((g) => g.id === book.gearbox)!.label}. The car opens up to show the pedals and gears.`,
    );
  }
  if (input.name === 'practise') {
    const id = input.value as DemoId;
    if (input.checked && book.practise.length >= 3) {
      input.checked = false;
      speak(status, 'That’s three already. Untick one to swap it.');
      return;
    }
    book.practise = input.checked ? [...book.practise, id] : book.practise.filter((x) => x !== id);
    stage.practise(book.practise, input.checked ? [id] : []);
    render();
    if (input.checked) {
      bookNow.textContent = manoeuvre(id).label;
      bookLine.textContent = stage.live() ? demoCaptions[id][0] : manoeuvre(id).line;
    }
    speak(
      status,
      input.checked
        ? `${manoeuvre(id).label} added. ${book.practise.length} of 3. ${demoCaptions[id][0]}`
        : `${manoeuvre(id).label} removed.`,
    );
  }
  if (input.name === 'lesson') {
    book.lesson = input.value;
    render();
  }
  if (input.name === 'length') {
    book.hours = Number(input.value);
    setClock(book.hours);
    fillTimes();
    render();
  }
  if (input.name === 'day') fillTimes();
  if (input.name === 'pickup') {
    dropPin();
    render();
  }
});
replay.addEventListener('click', () => {
  stage.practise(book.practise, book.practise, true);
  speak(status, `Watching ${book.practise.length === 1 ? 'it' : 'them'} again.`);
});
postcode.addEventListener('input', () => {
  postcodeError.textContent = '';
  postcode.removeAttribute('aria-invalid');
  const v = cleanPostcode(postcode.value);
  if (POSTCODE.test(v)) dropPin();
});
postcode.addEventListener('blur', () => {
  const v = cleanPostcode(postcode.value);
  if (v) postcode.value = v;
});

stepButtons.forEach((b, i) =>
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') {
      speak(status, 'Pick at least one thing to practise first.');
      return;
    }
    goStep(i);
  }),
);
back.addEventListener('click', () => {
  if (book.step > 0) goStep(book.step - 1);
});
function advance() {
  if (book.step === 1 && !book.practise.length) {
    speak(status, 'Pick at least one thing to practise first.');
    stepsEl[1].querySelector<HTMLInputElement>('input')?.focus();
    return;
  }
  if (book.step < 3) return goStep(book.step + 1);
  issueCard();
}
next.addEventListener('click', advance);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  advance();
});

// Lesson length: a dashboard clock fills to the chosen time.
const clockFill = $<SVGPathElement>('[data-clock-fill]');
const needle = $<SVGGElement>('[data-clock-needle]');
const clockLabel = $('[data-clock-label]');
gsap.set(clockFill, { strokeDasharray: 1, strokeDashoffset: 1 });
gsap.set(needle, { svgOrigin: '100 112', rotation: -90 });
function setClock(hours: number) {
  const t = hours / 2;
  const d = reduced.matches ? 0 : 0.7;
  gsap.to(clockFill, { strokeDashoffset: 1 - t, duration: d, ease: 'power2.out', overwrite: true });
  gsap.to(needle, { rotation: -90 + 180 * t, duration: d, ease: 'back.out(1.6)', overwrite: true });
  clockLabel.textContent = lengths.find((l) => l.hours === hours)!.label;
}

// Days and times from the lesson hours, starting tomorrow.
const pad = (n: number) => String(n).padStart(2, '0');
const clock = (h: number) => `${Math.floor(h)}:${pad(Math.round((h % 1) * 60))}`;
function lessonDays() {
  const out: { label: string; date: Date }[] = [];
  const now = new Date();
  for (let i = 1; out.length < 5 && i < 15; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (!c.open[d.getDay()]) continue;
    const label =
      i === 1
        ? 'Tomorrow'
        : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    out.push({ label, date: d });
  }
  return out;
}
let days = lessonDays();
function fillChips(box: HTMLElement, name: string, values: string[], keep?: string) {
  const chosen = keep && values.includes(keep) ? keep : values[0];
  box.replaceChildren(
    ...values.map((value) => {
      const label = document.createElement('label');
      label.className = 'chip';
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = value;
      input.checked = value === chosen;
      const span = document.createElement('span');
      span.textContent = value;
      label.append(input, span);
      return label;
    }),
  );
}
function fillTimes() {
  const picked = $<HTMLInputElement>('input[name="day"]:checked', form)?.value;
  const day = days.find((d) => d.label === picked) ?? days[0];
  const [opens, closes] = c.open[day.date.getDay()]!;
  const times: string[] = [];
  for (let h = opens + 0.5; h + book.hours <= closes && times.length < 6; h += 1.5)
    times.push(clock(h));
  const keep = $<HTMLInputElement>('input[name="time"]:checked', form)?.value;
  fillChips($('[data-times]', form), 'time', times, keep);
}
function fillDays() {
  days = lessonDays();
  const keep = $<HTMLInputElement>('input[name="day"]:checked', form)?.value;
  fillChips(
    $('[data-days]', form),
    'day',
    days.map((d) => d.label),
    keep,
  );
  fillTimes();
}

// The pin drops on the drawn map: where depends on the postcode, so it moves
// when you change it. Nothing leaves the page.
const pin = $<SVGGElement>('[data-pin]');
const pinBody = $<SVGGElement>('[data-pin-body]');
const pinText = $('[data-pin-label]');
const pickupLabel = () => {
  const v = $<HTMLInputElement>('input[name="pickup"]:checked', form)?.value ?? 'home';
  return pickups.find((p) => p.id === v)!.label;
};
function pinLabel() {
  const pc = cleanPostcode(postcode.value);
  return `Pick-up: ${pickupLabel()}${POSTCODE.test(pc) ? ', ' + pc : ''}`;
}
let lastPin = '';
function dropPin() {
  const pc = cleanPostcode(postcode.value);
  const key = pickupLabel() + (POSTCODE.test(pc) ? pc : '');
  pinText.textContent = pinLabel();
  if (book.step === 3) bookLine.textContent = pinLabel();
  if (key === lastPin) return;
  lastPin = key;
  let hash = 7;
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const x = 46 + (hash % 228),
    y = 52 + ((hash >>> 8) % 96);
  gsap.set(pin, { attr: { transform: `translate(${x} ${y})` } });
  if (reduced.matches) return;
  gsap.fromTo(
    pinBody,
    { y: -70, opacity: 0 },
    { y: 0, opacity: 1, duration: 0.7, ease: 'bounce.out', overwrite: true },
  );
  gsap.fromTo(
    '.pin-shadow',
    { scale: 0.2, svgOrigin: '0 0' },
    { scale: 1, duration: 0.7, ease: 'power2.out' },
  );
}

// The lesson card.
const initials = (name: string) =>
  (name.match(/[\p{L}\p{N}]+/gu) || [])
    .slice(0, 2)
    .map((w) => Array.from(w.toUpperCase())[0])
    .join('') || 'SO';
function issueCard() {
  const pc = cleanPostcode(postcode.value);
  if (!POSTCODE.test(pc)) {
    postcodeError.textContent = pc
      ? 'That doesn’t look like a postcode. The first half is fine, like LS6.'
      : 'Add a postcode so we know where to pick you up. The first half is fine.';
    postcode.setAttribute('aria-invalid', 'true');
    postcode.focus();
    return;
  }
  postcode.value = pc;
  const data = new FormData(form);
  const l = lessonById(book.lesson);
  const length = lengths.find((x) => x.hours === book.hours)!;
  const gear = gearboxes.find((g) => g.id === book.gearbox)!;
  const practising = book.practise.map((id) => manoeuvre(id).label).join(', ');
  $('[data-card-ref]').textContent =
    `${initials(schoolName())}-${1000 + Math.floor(Math.random() * 9000)}`;
  $('[data-card-gearbox]').textContent = gear.label;
  $('[data-card-practise]').textContent = practising;
  $('[data-card-lesson]').textContent = `${l.name}, ${length.label}`;
  $('[data-card-when]').textContent = `${data.get('day')}, ${data.get('time')}`;
  $('[data-card-pickup]').textContent = `${pickupLabel()}, ${pc}`;
  card.hidden = false;
  if (!reduced.matches)
    gsap.fromTo(
      card,
      { y: 40, rotate: -2.5, opacity: 0 },
      { y: 0, rotate: 0, opacity: 1, duration: 0.6, ease: 'back.out(1.4)' },
    );
  card.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  card.focus({ preventScroll: true });
  speak(
    cardStatus,
    `Lesson card for ${schoolName()}: ${gear.label}, practising ${practising}. ${l.name}, ${length.label}, ${data.get('day')} at ${data.get('time')}, pick-up from ${pickupLabel().toLowerCase()}, ${pc}. Demo: nothing is booked or paid.`,
  );
}

function reset() {
  book.step = 0;
  book.practise = [];
  book.lesson = lessons[0].id;
  book.hours = 1;
  form.reset();
  card.hidden = true;
  postcodeError.textContent = '';
  postcode.removeAttribute('aria-invalid');
  lastPin = '';
  setClock(1);
  stage.practise([], []);
  stage.gearbox('manual');
  book.gearbox = 'manual';
  fillDays();
  goStep(0);
  speak(status, 'Started again. Manual or automatic?');
}
$('[data-reset]').addEventListener('click', reset);

// Every "Book" link opens the flow; a lesson's link picks that lesson.
function openBook(link: HTMLElement) {
  const id = link.dataset.lessonBook;
  if (id) {
    book.lesson = id;
    const input = $$<HTMLInputElement>('input[name="lesson"]', form).find((i) => i.value === id);
    if (input) input.checked = true;
  }
  if (!card.hidden) card.hidden = true;
  render();
}

// Road-strip wipe between sections: tarmac with a dashed centre line sweeps across.
const wipe = $('[data-wipe-layer]');
const focusTarget: Record<string, string> = {
  book: '#book-title',
  lessons: '#lessons-title',
  find: '#find-title',
  inside: '#inside-title',
};
let wiping = false;
function go(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  const jump = () => {
    section.scrollIntoView({ block: 'start' });
    const url = new URL(location.href);
    url.hash = id;
    history.replaceState(history.state, '', url);
    const t = focusTarget[id] ? document.querySelector<HTMLElement>(focusTarget[id]) : null;
    if (t) {
      if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
      t.focus({ preventScroll: true });
    }
  };
  if (reduced.matches || wiping) return jump();
  wiping = true;
  gsap
    .timeline({ onComplete: () => ((wiping = false), gsap.set(wipe, { visibility: 'hidden' })) })
    .set(wipe, { visibility: 'visible', xPercent: -101 })
    .to(wipe, { xPercent: 0, duration: 0.36, ease: 'power3.in' })
    .call(jump)
    .to(wipe, { xPercent: 101, duration: 0.42, ease: 'power3.out' }, '+=0.05');
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-wipe], a[data-book]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
  const id = link.hash.slice(1);
  if (!['top', 'lessons', 'inside', 'book', 'find'].includes(id)) return;
  event.preventDefault();
  if (link.dataset.book !== undefined) openBook(link);
  go(id);
});

// Navigation state.
const navLinks = $$<HTMLAnchorElement>('.bar nav a');
const sectionWatcher = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      navLinks.forEach((link) => {
        if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    }
  },
  { rootMargin: '-50% 0px -50% 0px' },
);
for (const id of ['top', 'lessons', 'inside', 'book', 'find'])
  sectionWatcher.observe(document.getElementById(id)!);

addEventListener('driving-3d-change', () => render());
addEventListener('driving-identity-change', () => {
  const ref = $('[data-card-ref]');
  if (!card.hidden)
    ref.textContent = `${initials(schoolName())}-${ref.textContent!.split('-').at(-1)}`;
});

selectLesson(lessons[0].id, false);
fillDays();
setClock(1);
dropPin();
render();
