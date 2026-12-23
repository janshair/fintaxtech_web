// Page behaviour for the dog groomer demo. Everything here works without WebGL:
// the 3D dog (controller.ts) only mirrors what this file decides, and stills
// and line drawings stand in for it when 3D is off.
import { gsap } from 'gsap';
import { stage, type Show } from './controller';
import { ENDS, playGroom } from './grooms';
import { forget, recall, remember, type Booking, type Choice } from './memory';
import { sketch, type Drawn } from './sketch';
import type { StillName } from './views';
import {
  coats,
  colours,
  groomingDemo,
  nailsIncluded,
  ribbons,
  services,
  sizes,
  wears,
  type ServiceId,
} from '../../../../../../content/grooming-demo';
import {
  bindSceneLinks,
  reducedMotion,
  root,
  runLoader,
  toggleInView,
  watchNav,
} from '../../../../../../lib/three-template/runtime';

const $ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) =>
  scope.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string, scope: ParentNode = document) => [
  ...scope.querySelectorAll<T>(selector),
];
const quiet = () => reducedMotion.matches;
const status = $('[data-flow-status]');
const say = (text: string, box = status) => {
  if (box.textContent === text) box.textContent = '';
  requestAnimationFrame(() => (box.textContent = text));
};
const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

runLoader(1200); // gone, fade included, inside a second and a half

// Scene changes: a wave of suds rises over the page, then pops.
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'book', 'tag'],
  focus: { top: '#hero-title', book: '#book-title', tag: '#tag-title' },
  cover: 560,
  leave: 620,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['grooms', 'included', 'contact']);
toggleInView($('[data-footer]'), 0.2);

// ---- Meet the table ----------------------------------------------------------------
const note = $('[data-hero-note]');
const play = $<HTMLButtonElement>('[data-hero-play]');
const { says } = groomingDemo.hero;
const noteAt = (g: number) =>
  g < 0.02
    ? groomingDemo.hero.note
    : g < 0.25
      ? says.bath
      : g < 0.38
        ? says.rinse
        : g < 0.56
          ? says.dry
          : g < 0.84
            ? says.trim
            : g < 0.97
              ? says.finish
              : says.after;
let running: gsap.core.Tween | undefined;
const playLabel = (text: string, icon: string) => {
  const span = $('span', play);
  if (span.textContent === text) return;
  span.textContent = text;
  $('use', play).setAttribute('href', icon);
};
stage.onHero((g) => {
  const text = noteAt(g);
  if (note.textContent !== text) note.textContent = text;
  if (!running)
    playLabel(g > 0.97 ? 'Play it again' : 'Play the groom', g > 0.97 ? '#i-again' : '#i-play');
});
let heroStill = false;
play.addEventListener('click', () => {
  if (!stage.live()) {
    // No 3D: straight to how it ends, and back.
    heroStill = !heroStill;
    stage.show('hero', { still: heroStill ? 'double-groomed' : 'double-scruffy' });
    note.textContent = heroStill ? says.after : groomingDemo.hero.stillNote;
    playLabel(heroStill ? 'Scruffy again' : 'Show the groom', heroStill ? '#i-again' : '#i-play');
    return say(
      heroStill ? 'The dog is groomed and wearing a bandana.' : 'The dog is scruffy again.',
    );
  }
  if (running) return void running.progress(1);
  const at = { g: 0 };
  playLabel('Skip to the bandana', '#i-arrow');
  say('Playing the groom: bath, rinse, dry, trim, then a big shake.');
  running = gsap.to(at, {
    g: 1,
    duration: 5,
    ease: 'none',
    onUpdate: () => stage.heroPlay(Math.min(at.g, 0.9999)),
    onComplete: () => {
      running = undefined;
      stage.heroPlay(1);
      say('All done. The dog is groomed and wearing a bandana.');
    },
  });
});

// ---- Choose a groom ----------------------------------------------------------------
const serviceButtons = $$<HTMLButtonElement>('[data-service]');
const serviceLine = $('[data-service-line]');
const replay = $<HTMLButtonElement>('[data-replay]');
const SERVICE_STILL: Record<ServiceId, StillName> = {
  full: 'double-groomed',
  bath: 'bath',
  puppy: 'puppy',
  tidy: 'tidy',
  nails: 'nails',
  deshed: 'shed',
  strip: 'strip',
};
let service: ServiceId = 'full';
// One groom at a time, wherever it was asked for.
let act:
  { box: 'grooms' | 'book'; line: gsap.core.Timeline; button: HTMLButtonElement } | undefined;
function perform(box: 'grooms' | 'book', id: ServiceId, button: HTMLButtonElement) {
  act?.line.progress(1);
  const label = $('span', button);
  if (!stage.live()) {
    Object.assign(stage.drives[box], { ...ENDS[id] });
    button.hidden = true;
    return;
  }
  button.hidden = false;
  label.textContent = 'Skip';
  const line = playGroom(
    id,
    stage.drives[box],
    (view, focus = '') => stage.show(box, { view, focus }),
    () => stage.kick(400),
    () => {
      label.textContent = 'Show me again';
      act = undefined;
    },
  );
  act = { box, line, button };
}
function pickService(id: ServiceId, animate = true) {
  service = id;
  serviceButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.service === id)));
  serviceLine.textContent = services.find((s) => s.id === id)!.line;
  // Each one on the sort of dog that needs it.
  stage.show('grooms', {
    size: id === 'puppy' ? 'small' : 'medium',
    coat: id === 'strip' ? 'wiry' : 'double',
    colour: id === 'strip' ? 'pewter' : id === 'puppy' ? 'patches' : 'oat',
    knots: id === 'puppy' ? 0 : 1,
    still: SERVICE_STILL[id],
  });
  if (animate) perform('grooms', id, replay);
  // On a phone the tools sit below the dog: bring it back to see the change.
  const box = $('[data-anchor="grooms"]').getBoundingClientRect();
  if (animate && innerWidth <= 900 && box.top < -40)
    $('.grooms-model').scrollIntoView({ block: 'start', behavior: quiet() ? 'auto' : 'smooth' });
}
serviceButtons.forEach((b) =>
  b.addEventListener('click', () => pickService(b.dataset.service as ServiceId)),
);
replay.addEventListener('click', () => {
  if (act?.box === 'grooms') act.line.progress(1);
  else perform('grooms', service, replay);
});

// ---- Book a drop-off ---------------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$<HTMLFieldSetElement>('[data-step]');
const bar = $$<HTMLButtonElement>('[data-goto]');
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finish = $<HTMLButtonElement>('[data-finish]');
const bookReplay = $<HTMLButtonElement>('[data-book-replay]');
const againLine = $('[data-again-line]');
const dogName = $<HTMLInputElement>('#dog-name');
const postcode = $<HTMLInputElement>('#postcode');
const owner = $<HTMLInputElement>('#owner');
const extraNote = $<HTMLInputElement>('#note');
const tick = (name: string) => $<HTMLInputElement>(`input[name="${name}"]`, form);
const LAST = steps.length;
const flow = { step: 1, reached: 1 };
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
const check = (name: string, v: string) => {
  const input = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${v}"]`);
  if (input) input.checked = true;
};
const tidyText = (s: string) => s.trim().replace(/\s+/g, ' ');
const named = <T extends { id: string; label: string }>(list: readonly T[], id: string) =>
  list.find((x) => x.id === id)!;
const drawn = (b?: Booking): Drawn => ({
  size: (b?.size ?? value('size')) as Drawn['size'],
  coat: (b?.coat ?? value('coat')) as Drawn['coat'],
  colour: (b?.colour ?? value('colour')) as Drawn['colour'],
  wear: (b?.wear ?? value('wear')) as Drawn['wear'],
  ribbon: b?.ribbon ?? value('ribbon'),
});

// The dog in the booking box: what has been chosen so far.
function sync() {
  const groom = flow.step >= 3 ? (value('groom') as ServiceId | '') : '';
  const coat = value('coat') as Show['coat'];
  const condition = value('condition');
  const still: StillName =
    groom && groom !== 'nails'
      ? `${coat}-groomed`
      : condition === 'knotted' && coat === 'double'
        ? 'knotted'
        : `${coat}-scruffy`;
  stage.show('book', {
    size: value('size') as Show['size'],
    coat,
    colour: value('colour') as Show['colour'],
    knots: condition === 'tidy' ? 0 : condition === 'knotted' ? 2 : 1,
    wear: value('wear') as Show['wear'],
    ribbon: named(ribbons, value('ribbon')).hex,
    words: tidyText(dogName.value),
    still,
  });
  $('[data-book-drawing]').innerHTML = sketch(drawn());
}
// Rough coat while it is being described; the finished groom after that.
let settled = '';
function settle() {
  const groom = flow.step >= 3 ? (value('groom') as ServiceId | '') : '';
  const key = groom || 'before';
  if (act?.box === 'book') act.line.progress(1);
  if (key === settled) return;
  settled = key;
  stage.show('book', { view: 'whole', focus: '' });
  const extra = groom && tick('nails').checked ? { nails: 1 } : {};
  stage.jump('book', groom ? { ...ENDS[groom], worn: 1, ...extra } : { worn: 1 });
}
function drawChoices() {
  const base = drawn();
  sizes.forEach(
    (s) =>
      ($(`[data-size-drawing="${s.id}"]`).innerHTML = sketch({
        ...base,
        size: s.id,
        wear: 'none',
      })),
  );
  coats.forEach(
    (o) =>
      ($(`[data-coat-drawing="${o.id}"]`).innerHTML = sketch({
        ...base,
        coat: o.id,
        wear: 'none',
      })),
  );
}
function extrasFor(groom: string) {
  const has = nailsIncluded.includes(groom as ServiceId);
  $('[data-nails-option]').hidden = has;
  $('[data-nails-note]').hidden = !has;
  if (has) tick('nails').checked = false;
  $('[data-ribbons]').hidden = value('wear') === 'none';
}
function groomNote() {
  const box = $('[data-groom-note]'),
    coat = value('coat');
  const odd = value('groom') === 'strip' && coat !== 'wiry';
  box.hidden = !odd;
  box.textContent = odd
    ? `Hand-stripping is for wiry coats. Yours is ${small(named(coats, coat).label).replace(' coat', '-coated')}, so we’d reach for the clippers instead.`
    : '';
}

dogName.addEventListener('input', () => {
  $('.step-error', steps[0]).textContent = '';
  dogName.removeAttribute('aria-invalid');
  sync();
});
form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const { name } = input;
  if (input.type !== 'text') $('.step-error', steps[flow.step - 1]).textContent = '';
  if (name === 'dog' && dogName.value.trim() && value('wear') === 'bandana')
    say(`The bandana now says ${tidyText(dogName.value)}.`);
  if (name === 'size') say(`The dog is now ${input.value}.`);
  if (name === 'coat' || name === 'colour')
    say(
      `The coat is now ${small(named(coats, value('coat')).label)}, ${small(named(colours, value('colour')).label)}.`,
    );
  if (name === 'condition') {
    $('[data-knotted]').hidden = input.value !== 'knotted';
    if (input.value !== 'knotted')
      say(input.value === 'tidy' ? 'The coat is now tidy.' : 'The coat is now a bit tangled.');
  }
  if (name === 'groom') {
    say(named(services, input.value).line);
    settled = input.value;
  }
  if (name === 'wear')
    say(
      input.value === 'none' ? 'Nothing on. Just the dog.' : `The dog is wearing a ${input.value}.`,
    );
  if (name === 'ribbon') say(`It’s now ${small(named(ribbons, input.value).label)}.`);
  groomNote();
  extrasFor(value('groom'));
  if (['size', 'coat', 'colour'].includes(name)) drawChoices();
  sync();
  if (name === 'groom') perform('book', input.value as ServiceId, bookReplay);
  if (name === 'cologne' && input.checked) {
    say('Spritz.');
    spritz();
  }
  if (name === 'nails') nailExtra(input.checked);
});
function spritz() {
  if (!stage.live()) return;
  gsap.fromTo(
    stage.drives.book,
    { spritz: 0.001 },
    { spritz: 1, duration: 1.9, ease: 'none', overwrite: 'auto', onUpdate: () => stage.kick(300) },
  );
}
let clip: gsap.core.Timeline | undefined;
function nailExtra(on: boolean) {
  clip?.kill();
  const d = stage.drives.book;
  if (!on || !stage.live()) {
    d.nails = on ? 1 : 0;
    stage.show('book', { view: 'whole', focus: '' });
    return;
  }
  stage.show('book', { view: 'paws', focus: 'paws' });
  clip = gsap
    .timeline({ onUpdate: () => stage.kick(300) })
    .fromTo(d, { nails: 0.001 }, { nails: 1, duration: 2.4, delay: 0.5, ease: 'none' })
    .add(() => stage.show('book', { view: 'whole', focus: '' }));
}
bookReplay.addEventListener('click', () => {
  if (act?.box === 'book') act.line.progress(1);
  else perform('book', value('groom') as ServiceId, bookReplay);
});

const tidyPostcode = (raw: string) => {
  const v = raw.toUpperCase().replace(/\s+/g, '');
  return /^[A-Z]{1,2}\d[A-Z\d]?\d[A-Z]{2}$/.test(v) ? v.slice(0, -3) + ' ' + v.slice(-3) : '';
};
// What's missing from a step, and the control that would put it right.
function problem(step: number): [string, string] | null {
  const need: [string, string][][] = [
    [['visit', 'Have we met your dog before?']],
    [['condition', 'And how is it today? Be honest, we’ve seen worse.']],
    [['groom', 'Pick a groom. “Full groom” covers most dogs.']],
    [],
    [
      ['day', 'Pick a day.'],
      ['time', 'Morning or afternoon?'],
    ],
  ];
  if (step === 1 && !dogName.value.trim()) return ['dog', 'What do we call your dog?'];
  const gap = need[step - 1].find(([name]) => !value(name));
  if (gap) return gap;
  if (step === LAST && !tidyPostcode(postcode.value))
    return ['postcode', 'Add your postcode, like AB1 2CD.'];
  if (step === LAST && !owner.value.trim()) return ['owner', 'And who’s doing the drop-off?'];
  return null;
}
function showStep(n: number, focus = true) {
  const from = flow.step;
  flow.step = n;
  flow.reached = Math.max(flow.reached, n);
  steps.forEach((fs) => (fs.hidden = Number(fs.dataset.step) !== n));
  bar.forEach((b) => {
    const i = Number(b.dataset.goto);
    if (i === n) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    b.disabled = i > flow.reached;
    b.closest('li')!.dataset.state = i < n ? 'done' : i === n ? 'now' : 'later';
  });
  back.hidden = n === 1;
  next.hidden = n === LAST;
  finish.hidden = n !== LAST;
  bookReplay.hidden = !stage.live() || !value('groom');
  $$('.step-error').forEach((e) => (e.textContent = ''));
  $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
  const current = steps[n - 1];
  if (focus) $('legend', current).focus({ preventScroll: true });
  if (!quiet() && from !== n)
    gsap.fromTo(
      current,
      { opacity: 0, x: n > from ? 26 : -26 },
      { opacity: 1, x: 0, duration: 0.36, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  // Keep the top of the step in view, clear of the bar or of the pinned dog.
  if (focus) {
    const phone = innerWidth <= 900;
    const clear = phone ? $('.book-model').offsetHeight + 10 : $('.bar').offsetHeight + 24;
    const at = (phone ? form : $('.stepbar')).getBoundingClientRect().top;
    if (phone || at < clear)
      scrollTo({ top: at + scrollY - clear, behavior: quiet() ? 'auto' : 'smooth' });
  }
  sync();
  settle();
}
// Every step up to `last` has to be complete before moving past it.
function advance() {
  const gap = problem(flow.step);
  if (gap) {
    $('.step-error', steps[flow.step - 1]).textContent = gap[1];
    const input = form.querySelector<HTMLInputElement>(`input[name="${gap[0]}"]`);
    if (input?.type === 'text') input.setAttribute('aria-invalid', 'true');
    input?.focus();
    return;
  }
  if (flow.step < LAST) showStep(flow.step + 1);
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
bar.forEach((b) =>
  b.addEventListener('click', () => {
    const to = Number(b.dataset.goto);
    // Jumping ahead still stops at the first thing that's missing.
    for (let i = flow.step; i < to; i++)
      if (problem(i)) {
        if (i !== flow.step) showStep(i);
        return advance();
      }
    showStep(to);
  }),
);

// ---- The tag -----------------------------------------------------------------------
const tag = $('[data-tag]');
const tagScene = $('[data-tag-scene]');
const nextCard = $('[data-next-card]');
const collect = (): Booking => ({
  dog: tidyText(dogName.value),
  size: value('size'),
  visit: 'back',
  coat: value('coat'),
  colour: value('colour'),
  condition: value('condition'),
  groom: value('groom'),
  wear: value('wear'),
  ribbon: value('ribbon'),
  cologne: tick('cologne').checked,
  nails: tick('nails').checked,
  postcode: tidyPostcode(postcode.value),
  owner: tidyText(owner.value),
});
const extrasOf = (b: Booking) =>
  [
    b.wear !== 'none' &&
      `${named(wears, b.wear).label} in ${small(named(ribbons, b.ribbon).label)}`,
    b.cologne && 'cologne',
    b.nails && 'nail trim',
  ].filter((x): x is string => !!x);
const summary = (b: Booking) =>
  [named(services, b.groom).label, ...extrasOf(b).map(small)].join(', ') + '.';
form.addEventListener('submit', (event) => {
  event.preventDefault();
  for (let i = 1; i < flow.step; i++) if (problem(i)) return (showStep(i), advance());
  if (flow.step < LAST || problem(LAST)) return advance();
  const b = collect();
  last = b;
  remember(b);
  fillTag(b);
  go('tag');
  setTimeout(
    () => {
      tag.scrollIntoView({
        block: tag.offsetHeight > innerHeight * 0.8 ? 'start' : 'center',
        behavior: quiet() ? 'auto' : 'smooth',
      });
      tag.focus({ preventScroll: true });
      // It swings to a stop, like a tag on a hook.
      if (!quiet())
        gsap.fromTo(
          tag,
          { rotate: 9, y: -60 },
          { rotate: 0, y: 0, duration: 1.5, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' },
        );
    },
    quiet() ? 0 : 640,
  );
});
const initials = () =>
  ($('.brand [data-business]').textContent ?? '')
    .match(/[\p{L}\p{N}]+/gu)
    ?.filter((w, i, all) => all.length < 3 || !/^the$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || 'DG';
function fillTag(b: Booking) {
  const put = (key: string, text: string) =>
    $$(`[data-t-${key}]`).forEach((n) => (n.textContent = text));
  put('dog', b.dog);
  put('ref', `${initials()}-${1000 + Math.floor(Math.random() * 9000)}`);
  put('groom', named(services, b.groom).label);
  const extras = extrasOf(b).join(', ');
  $('[data-t-extras-row]').hidden = !extras;
  put('extras', extras.charAt(0).toUpperCase() + extras.slice(1));
  put('when', `${value('day')}, ${small(value('time'))}, with ${b.owner}`);
  put('postcode', b.postcode);
  const words = tidyText(extraNote.value);
  $('[data-t-note-row]').hidden = !words;
  put('note', words);
  $('[data-t-drawing]').innerHTML = sketch(drawn(b));
  $('[data-next-drawing]').innerHTML = sketch(drawn(b));
  $('[data-next-name]').textContent = `${b.dog}’s`;
  $('[data-next-line]').textContent = summary(b);
  tag.hidden = false;
  nextCard.hidden = false;
  tagScene.hidden = false;
}

// ---- Same again --------------------------------------------------------------------
let last = recall();
const welcome = $('[data-welcome]');
function greet() {
  welcome.hidden = !last;
  if (!last) return;
  $('[data-welcome-name]').textContent = last.dog;
  $('[data-welcome-line]').textContent =
    `${summary(last)} No phone tag. Same groom, new date, done.`;
  $('[data-welcome-dog]').innerHTML = sketch(drawn(last));
}
greet();
function fill(b: Booking) {
  dogName.value = b.dog;
  for (const key of [
    'size',
    'visit',
    'coat',
    'colour',
    'condition',
    'groom',
    'wear',
    'ribbon',
  ] as Choice[])
    check(key, b[key]);
  tick('cologne').checked = b.cologne;
  tick('nails').checked = b.nails;
  postcode.value = b.postcode;
  owner.value = b.owner;
  extraNote.value = '';
  $$<HTMLInputElement>('input[name="day"], input[name="time"]', form).forEach(
    (i) => (i.checked = false),
  );
  $('[data-knotted]').hidden = b.condition !== 'knotted';
  groomNote();
  extrasFor(b.groom);
  drawChoices();
}
function sameAgain(step: number) {
  if (!last) return;
  fill(last);
  flow.reached = LAST;
  settled = '';
  againLine.hidden = false;
  againLine.textContent = `Same again for ${last.dog}: ${small(summary(last))} Just pick a day.`;
  showStep(step, false);
  go('book');
  setTimeout(() => $('legend', steps[step - 1]).focus({ preventScroll: true }), quiet() ? 0 : 640);
  say(
    step === LAST
      ? againLine.textContent
      : `Everything from last time is filled in for ${last.dog}.`,
  );
}
$$('[data-same]').forEach((b) => b.addEventListener('click', () => sameAgain(LAST)));
$('[data-change]').addEventListener('click', () => sameAgain(1));
$('[data-forget]').addEventListener('click', () => {
  forget();
  last = null;
  greet();
  say('Forgotten. Nothing is kept on this device.');
  $<HTMLElement>('#hero-title').focus({ preventScroll: true });
});

// Start again clears the booking. The last one stays remembered until "Forget us".
function restart() {
  form.reset();
  $('[data-knotted]').hidden = true;
  againLine.hidden = true;
  groomNote();
  extrasFor('');
  tag.hidden = true;
  nextCard.hidden = true;
  tagScene.hidden = true;
  Object.assign(flow, { step: 1, reached: 1 });
  settled = '';
  drawChoices();
  showStep(1, false);
  greet();
  say('Started again. Back to step 1.');
}
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    const fromTag = !!b.closest('#tag');
    if (fromTag) {
      go('book');
      setTimeout(restart, quiet() ? 0 : 570);
    } else {
      restart();
      $<HTMLElement>('#book-title').focus();
    }
  }),
);

// Every booking button opens this flow. From a service, its groom is ticked.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-book]');
    if (!link?.hasAttribute('data-book-service')) return;
    check('groom', service);
    settled = '';
    groomNote();
    extrasFor(service);
    showStep(1, false);
  },
  true,
);
addEventListener('dog-still', () => {
  note.textContent = groomingDemo.hero.stillNote;
  playLabel('Show the groom', '#i-play');
  act?.line.progress(1);
  replay.hidden = bookReplay.hidden = true;
});

if (quiet()) {
  note.textContent = groomingDemo.hero.stillNote;
  playLabel('Show the groom', '#i-play');
  replay.hidden = true;
}
pickService('full', false);
extrasFor('');
drawChoices();
showStep(1, false);
root.dataset.flow = 'ready';
