// Page behaviour for the electrician demo. Everything here works without WebGL:
// the 3D board (controller.ts) only mirrors what this file decides, and stills
// and HTML switches stand in for it when 3D is off.
import { gsap } from 'gsap';
import { applyWanted, clear, finish, flip, perform, useCircuits, wired } from './acts';
import { circuits, createCircuits, type CircuitId } from './circuits';
import { slotOf, stage } from './controller';
import { dress, flicker, followCircuits, homeOf, ticks } from './home';
import { forget, recall, remember, tidyPostcode, type Saved } from './memory';
import { miniBoard } from './mini';
import points from './still-points.json';
import { REST, type Pose, type StillName, type ViewName } from './views';
import {
  ages,
  amounts,
  bedrooms,
  electricalDemo as c,
  outdoors,
  parkings,
  properties,
  rooms,
  services,
  symptoms,
  type ServiceId,
} from '../../../../../../content/electrical-demo';
import {
  bindSceneLinks,
  businessName,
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
const say = (text: string, box = $('[data-flow-status]')) => {
  if (box.textContent === text) box.textContent = '';
  requestAnimationFrame(() => (box.textContent = text));
};
const small = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const tidyText = (s: string) => s.trim().replace(/\s+/g, ' ');
const list = (words: string[]) =>
  words.length < 2 ? (words[0] ?? '') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
const named = <T extends { id: string; label: string }>(all: readonly T[], id: string) =>
  all.find((x) => x.id === id)!;
const circuitName = (id: string) => circuits.find((x) => x.id === id)?.name ?? '';

runLoader(1240);

// Scene changes: a cable runs across the page, goes live, and the next scene is on.
const COVER = 520;
const go = bindSceneLinks({
  layer: $('[data-wipe-layer]'),
  scenes: ['top', 'book', 'done'],
  focus: { top: '#hero-title', book: '#book-title', done: '#done-title' },
  cover: COVER,
  leave: 520,
});
watchNav($$<HTMLAnchorElement>('.bar nav a'), ['top', 'work', 'inside', 'book', 'contact']);
toggleInView($('[data-festoon]'), 0.6);

// ---- One state for the board, the drawings and the switches --------------------------
const state = createCircuits();
useCircuits(state);
followCircuits(state);
stage.bind(state);
state.watch(({ id, on }) => {
  const button = $(`[data-switch="${id}"]`);
  button?.setAttribute('aria-checked', String(on));
  if (button) $('[data-word]', button).textContent = on ? 'On' : 'Off';
  click(on);
});

// The switch sound is off until someone asks for it, and is made here, not loaded.
let audio: AudioContext | undefined;
let lastClick = 0;
const sound = $('[data-sound]');
sound.addEventListener('click', () => {
  const on = sound.getAttribute('aria-pressed') !== 'true';
  sound.setAttribute('aria-pressed', String(on));
  $('[data-sound-word]').textContent = on ? 'on' : 'off';
  if (on) {
    audio ??= new AudioContext();
    void audio.resume().then(() => click(true));
  }
});
function click(on: boolean) {
  if (!audio || sound.getAttribute('aria-pressed') !== 'true') return;
  if (performance.now() - lastClick < 60) return;
  lastClick = performance.now();
  const now = audio.currentTime;
  // A short knock of plastic on plastic, a little lower on the way down.
  const noise = audio.createBuffer(1, audio.sampleRate * 0.05, audio.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audio.sampleRate * 0.006));
  const source = audio.createBufferSource();
  source.buffer = noise;
  const band = audio.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = on ? 2300 : 1500;
  band.Q.value = 1.4;
  const gain = audio.createGain();
  gain.gain.value = 0.35;
  source.connect(band).connect(gain).connect(audio.destination);
  source.start(now);
}

// ---- The board -----------------------------------------------------------------------
const hero = $('[data-hero]');
const hint = $('[data-hint]');
const tripCard = $('[data-trip-card]');
const heroStatus = $('[data-hero-status]');
const TRIPS = 'kitchen';
let tripTimer = 0,
  hasTripped = false;
function pressSwitch(id: CircuitId) {
  if (state.tripped() === id) return showTripCard(true);
  flip('hero', id, !state.on[id]);
  // The switches can still be on screen once the board has moved on.
  if (stage.mode() !== 'hero') applyWanted('hero');
  say(`${circuitName(id)} ${state.on[id] ? 'on' : 'off'}.`, heroStatus);
}
$$('[data-switch]').forEach((b) =>
  b.addEventListener('click', () => {
    if (stage.mode() !== 'hero') applyWanted('hero');
    pressSwitch(b.dataset.switch as CircuitId);
  }),
);
function tripNow() {
  if (hasTripped || !state.on[TRIPS]) return;
  if (stage.mode() !== 'hero' && scrollY > innerHeight * 0.5) return armTrip(1500);
  hasTripped = true;
  const drop = () => {
    flip('hero', TRIPS, false, true);
    stage.show('hero', { still: 'tripped' });
    say('The Kitchen circuit has tripped, and part of the home has gone dark.', heroStatus);
    setTimeout(
      () => {
        hint.hidden = false;
        placeHint();
      },
      quiet() ? 0 : 450,
    );
  };
  if (quiet()) return drop();
  void flicker(TRIPS);
  setTimeout(drop, 900);
}
function armTrip(after: number) {
  clearTimeout(tripTimer);
  tripTimer = window.setTimeout(tripNow, after);
}
addEventListener('board-live', () => armTrip(2600));
addEventListener('board-still', () => {
  armTrip(1200);
  placeHint();
});
if (quiet()) armTrip(2600);

// The note points at the breaker, wherever the board has turned to.
function placeHint() {
  if (hint.hidden && tripCard.hidden) return;
  // The live board leaves the hero as you scroll. The note stays behind.
  const away = stage.live() && stage.mode() !== 'hero';
  for (const el of [hint, tripCard]) el.style.visibility = away ? 'hidden' : '';
  if (away) return;
  const base = hero.getBoundingClientRect();
  let at = stage.at(TRIPS);
  if (!at) {
    // On the picture, the breaker is where the still was rendered with it.
    const r = slotOf('hero').getBoundingClientRect();
    const k = Math.min(r.width / 1100, r.height / 960);
    at = {
      x: r.left + r.width / 2 + (points[TRIPS][0] - 0.5) * 1100 * k,
      y: r.top + r.height / 2 + (points[TRIPS][1] - 0.5) * 960 * k,
    };
  }
  for (const el of [hint, tripCard]) {
    if (el.hidden) continue;
    const half = el.offsetWidth / 2;
    const x = at.x - base.left,
      left = Math.min(innerWidth - half - 12, Math.max(half + 12, x));
    el.style.left = `${left}px`;
    el.style.top = `${at.y - base.top}px`;
    el.style.setProperty('--point', `${x - left}px`);
  }
}
stage.onFrame(placeHint);
addEventListener('resize', placeHint);
function showTripCard(focus: boolean) {
  hint.hidden = true;
  tripCard.hidden = false;
  placeHint();
  say(c.hero.tripped, heroStatus);
  if (focus) tripCard.focus({ preventScroll: true });
  if (!quiet())
    gsap.fromTo(
      tripCard,
      { opacity: 0, scale: 0.94 },
      { opacity: 1, scale: 1, duration: 0.28, ease: 'back.out(1.7)', clearProps: 'opacity,scale' },
    );
}
hint.addEventListener('click', () => showTripCard(true));
$('[data-trip-close]').addEventListener('click', () => {
  tripCard.hidden = true;
  slotOf('hero').focus({ preventScroll: true });
});

// ---- What needs doing? -----------------------------------------------------------------
const jobRows = $$('[data-job-row]');
const workStatus = $('[data-work-status]');
let job: ServiceId = 'fault',
  jobSeen = false;
function pickJob(id: ServiceId, play = true) {
  job = id;
  jobRows.forEach((li) => {
    const on = li.dataset.jobRow === id;
    $('[data-service]', li).setAttribute('aria-expanded', String(on));
    $('.job-panel', li).hidden = !on;
    li.toggleAttribute('data-open', on);
  });
  if (!play) return;
  jobSeen = true;
  perform('work', id, () =>
    say(`The board now shows: ${small(named(services, id).label)}.`, workStatus),
  );
}
$$('[data-service]').forEach((b) =>
  b.addEventListener('click', () => pickJob(b.dataset.service as ServiceId)),
);
$$('[data-replay]').forEach((b) => b.addEventListener('click', () => perform('work', job)));
pickJob('fault', false);

stage.onMode((m) => {
  if (m !== 'work') finish('work');
  applyWanted(m);
  if (m === 'work' && !jobSeen) pickJob(job);
  if (m === 'hero' && !hasTripped && root.dataset.three !== undefined) armTrip(2200);
});
stage.onTap((m, id) => {
  if (m === 'hero' && id) pressSwitch(id);
  if (m === 'work' && id) {
    finish('work');
    flip('work', id, !state.on[id]);
    say(`${circuitName(id)} ${state.on[id] ? 'on' : 'off'}.`, workStatus);
  }
  if (m === 'book' && id && flow.step === 3 && value('job') === 'fault' && id !== 'ev') {
    check('circuit', id);
    changed('circuit');
  }
});

// ---- Book a visit ------------------------------------------------------------------------
const form = $<HTMLFormElement>('[data-flow]');
const steps = $$('.step', form);
const bar = $$<HTMLButtonElement>('[data-goto]', form);
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const finishButton = $<HTMLButtonElement>('[data-finish]');
const postcode = $<HTMLInputElement>('#postcode');
const noteBox = $<HTMLInputElement>('#note');
const photo = $<HTMLInputElement>('[data-photo]');
const photoLine = $('[data-photo-line]');
const photoText = photoLine.textContent!.trim();
const kept = $('[data-kept]');
const mapNote = $('[data-map-note]');
const pin = $('[data-pin]');
const LAST = steps.length;
// `known`: the property was remembered, so step 2 can be passed by.
const flow = { step: 1, reached: 1, known: false };
const value = (name: string) =>
  form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.value ?? '';
const values = (name: string) =>
  $$<HTMLInputElement>(`input[name="${name}"]:checked`, form).map((i) => i.value);
const check = (name: string, v: string) => {
  const input = form.querySelector<HTMLInputElement>(`input[name="${name}"][value="${v}"]`);
  if (input) input.checked = true;
};
const uncheck = (...names: string[]) =>
  names.forEach((name) =>
    $$<HTMLInputElement>(`input[name="${name}"]`, form).forEach((i) => (i.checked = false)),
  );

// Everything answered so far, as one picture: how the board stands, which
// circuits are out and what is drawn on the home.
function picture() {
  const j = value('job') as ServiceId | '',
    step = flow.step;
  const pose: Pose = { ...REST };
  let view: ViewName = 'front',
    still: StillName = 'closed';
  const off: CircuitId[] = [];
  let tripped: CircuitId | null = null;
  let tested: readonly CircuitId[] = [];
  const has: (string | false)[] = [
    value('property') === 'flat' && 'is-flat',
    value('property') === 'business' && 'is-shop',
    value('landlord') === 'yes' && 'is-let',
    value('time') === 'Morning' && step === LAST && 'is-morning',
    value('time') === 'Afternoon' && step === LAST && 'is-afternoon',
  ];
  if (step === 2 && value('age') === 'old') {
    pose.era = 1;
    still = 'old';
  }
  if (j === 'fault' && step !== 2) {
    const id = value('circuit') as CircuitId | 'unsure' | '';
    if (id && id !== 'unsure' && value('symptom') !== 'flicker') {
      off.push(id);
      tripped = id;
    }
    if (step === 3) {
      view = 'row';
      pose.open = 1;
      still = 'open';
    } else if (id === TRIPS) still = 'tripped';
  }
  if (j === 'sockets' && step !== 2) values('room').forEach((r) => has.push(`x-${r}`));
  if (j === 'sockets' && step === 3) has.push('pick-rooms');
  if (j === 'ev' && step !== 2) {
    pose.ev = 1;
    has.push('has-ev', value('parking') && `park-${value('parking')}`);
    if (step === 3) {
      view = 'open';
      pose.open = 1;
      still = 'ev';
    }
  }
  if (j === 'eicr' && step !== 2) {
    tested = wired;
    if (step === 3) {
      view = 'open';
      pose.open = 1;
      still = 'open';
    }
  }
  if (j === 'rewire' && step === 3) {
    has.push('wiring');
    view = 'open';
    pose.open = 1;
    still = 'open';
  }
  if (j === 'outdoor' && step !== 2) {
    const want = values('outdoor');
    if (want.includes('shed')) has.push('has-shed');
    if (want.includes('socket')) has.push('has-garden-socket');
    if (want.includes('lights')) has.push('has-garden-lights');
    if (step === 3) {
      view = 'open';
      pose.open = 1;
      still = 'open';
    }
  }
  return { pose, view, still, off, tripped, tested, has };
}
let pose: gsap.core.Tween | undefined;
function draw(glide = false) {
  clear('book');
  const p = picture();
  const look = stage.looks.book;
  pose?.kill();
  const { open, lift, explode, ...direct } = p.pose;
  stage.show('book', { view: p.view, still: p.still, open, lift, explode });
  pose = gsap.to(look, {
    ...direct,
    duration: quiet() || !stage.live() ? 0 : look.era !== direct.era ? 1.7 : 0.9,
    ease: 'none',
    onUpdate: () => stage.kick(400),
  });
  const zoom = p.view === 'row';
  if (pin.hasAttribute('data-zoom') !== zoom) {
    if (glide || zoom) stage.glide();
    pin.toggleAttribute('data-zoom', zoom);
  }
  dress('book', ...p.has);
  ticks('book', p.tested);
  stage.tick(p.tested);
  p.off.forEach((id) => flip('book', id, false, id === p.tripped));
  writeNote();
}
// The surveyor's note beside the drawing: what we know so far, in pen.
function writeNote() {
  const lines: string[] = [];
  const j = value('job');
  if (j) lines.push(named(services, j).label.replace(/ \(.*/, ''));
  if (flow.known || flow.reached > 1) lines.push(propertyLine());
  if (flow.step >= 3) lines.push(detailLine());
  if (flow.step === LAST)
    lines.push([value('day'), small(value('time'))].filter(Boolean).join(' '));
  mapNote.textContent = '';
  for (const text of lines.filter(Boolean)) {
    const span = document.createElement('span');
    span.textContent = text;
    mapNote.append(span);
  }
}
function propertyLine() {
  const built = { old: 'before 1970', mid: '1970–2000', new: 'newer', unsure: '' }[value('age')];
  return [
    value('property') && named(properties, value('property')).label,
    built,
    value('landlord') === 'yes' && 'let out',
  ]
    .filter(Boolean)
    .join(', ');
}
function detailLine() {
  const j = value('job') as ServiceId;
  if (j === 'fault') {
    const s = symptoms.find((x) => x.id === value('symptom'));
    const id = value('circuit');
    if (!id) return s?.label ?? '';
    if (id === 'unsure') return `Not sure which circuit${s ? `. ${s.label}` : ''}`;
    // "Lights up circuit trips now and then"
    return `${circuitName(id)} circuit${s ? ` ${s.chart}` : ''}`;
  }
  if (j === 'sockets')
    return [
      list(
        values('room').map((r, i) => (i ? small(named(rooms, r).label) : named(rooms, r).label)),
      ),
      value('amount') && small(named(amounts, value('amount')).label),
    ]
      .filter(Boolean)
      .join(', ');
  if (j === 'ev')
    return (
      {
        driveway: 'Parks on the driveway',
        garage: 'Parks in the garage',
        street: 'Parks on the street',
      }[value('parking')] ?? ''
    );
  if (j === 'outdoor') {
    const all = values('outdoor').map((o) => small(named(outdoors, o).label));
    const text = list(all);
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
  const n = value('bedrooms'),
    shop = value('property') === 'business';
  const size =
    n && `${named(bedrooms, n).label} ${shop ? 'room' : 'bedroom'}${n === '1' ? '' : 's'}`;
  const people =
    value('occupied') &&
    (value('occupied') === 'no'
      ? 'empty at the moment'
      : shop
        ? 'open for business'
        : j === 'eicr'
          ? 'tenants living there'
          : 'lived in');
  return [size, people].filter(Boolean).join(', ');
}
// The questions in step 3 depend on the job and the place.
function askFor() {
  const j = value('job'),
    shop = value('property') === 'business';
  $$('[data-for]', form).forEach((d) => (d.hidden = !d.dataset.for!.split(' ').includes(j)));
  $('[data-details-title]').textContent =
    {
      fault: 'What’s it doing?',
      sockets: 'Where do you want them?',
      ev: 'Where will it live?',
      outdoor: 'What’s the plan outside?',
      upgrade: 'How big is the place?',
      rewire: 'How big is the place?',
      eicr: 'How big is the place?',
    }[j] ?? 'Tell us a bit more';
  $('[data-size-title]').textContent = shop ? 'Roughly how many rooms?' : 'How many bedrooms?';
  $('[data-people-title]').textContent = shop
    ? 'Is it open for business at the moment?'
    : j === 'eicr'
      ? 'Are there tenants living there?'
      : 'Is anyone living there at the moment?';
  $('[data-hot]').hidden = j !== 'fault' || value('symptom') !== 'hot';
  const street = value('parking') === 'street' ? c.street : '';
  if ($('[data-street]').textContent !== street) $('[data-street]').textContent = street;
}
const SAYS: Record<string, () => string> = {
  property: () =>
    `${named(properties, value('property')).label}. The drawing has changed to match.`,
  landlord: () => (value('landlord') === 'yes' ? 'Noted: it’s let out.' : 'Noted.'),
  age: () =>
    value('age') === 'old'
      ? 'The board now shows an old-style fuse board.'
      : `${named(ages, value('age')).label}. The board shows a modern consumer unit.`,
  circuit: () =>
    value('circuit') === 'unsure'
      ? 'Not sure. That’s fine, we’ll find it.'
      : `${circuitName(value('circuit'))} chosen. Its breaker is down and its part of the home is dark.`,
  room: () =>
    `Extra sockets drawn in: ${list(values('room').map((r) => small(named(rooms, r).label))) || 'no rooms yet'}.`,
  parking: () => `${named(parkings, value('parking')).label}.`,
};
function changed(name: string) {
  $('.step-error', steps[flow.step - 1]).textContent = '';
  askFor();
  if (name === 'job') {
    pose?.kill();
    writeNote();
    perform('book', value('job') as ServiceId);
    say(named(services, value('job')).line);
    return;
  }
  draw();
  if (name === 'symptom') {
    const id = value('circuit') as CircuitId | 'unsure' | '';
    if (value('symptom') === 'flicker' && id && id !== 'unsure' && !quiet()) void flicker(id);
  }
  if (SAYS[name]) say(SAYS[name]());
}
form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input === photo) {
    const file = photo.files?.[0];
    photoLine.textContent = file ? `${file.name}. It hasn’t left your device.` : photoText;
    return;
  }
  if (input.name === 'postcode') {
    const tidy = tidyPostcode(postcode.value);
    if (tidy) postcode.value = tidy;
  }
  if (input.type === 'text') return;
  changed(input.name);
});
form.addEventListener('input', (event) => {
  (event.target as HTMLElement).removeAttribute('aria-invalid');
});
// Rooms can be tapped on the drawing. The checkboxes do the same from a keyboard.
homeOf('book').addEventListener('click', (event) => {
  const room = (event.target as Element).closest<SVGElement>('[data-room]')?.dataset.room;
  if (!room || flow.step !== 3 || value('job') !== 'sockets') return;
  const box = $<HTMLInputElement>(`input[name="room"][value="${room}"]`, form);
  box.checked = !box.checked;
  changed('room');
});

// What's missing from a step, and the control that would put it right.
function problem(step: number): [string, string] | null {
  const j = value('job');
  const need: Record<string, string> =
    step === 1
      ? { job: 'Pick a job. “Fault finding” is fine if you don’t know what’s wrong.' }
      : step === 2
        ? {
            property: 'What sort of place is it?',
            landlord: 'Are you the landlord?',
            age: 'Roughly when was it built? “Not sure” is fine.',
          }
        : step === 3
          ? j === 'fault'
            ? {
                circuit: 'Tap the breaker that trips, or pick “Not sure”.',
                symptom: 'What’s it doing? Pick the nearest.',
              }
            : j === 'sockets'
              ? { room: 'Pick at least one room.', amount: 'Roughly how many? A guess will do.' }
              : j === 'ev'
                ? { parking: 'Where does the car park?' }
                : j === 'outdoor'
                  ? { outdoor: 'Pick at least one.' }
                  : { bedrooms: 'Pick a size.', occupied: 'Yes or no?' }
          : { day: 'Pick a day.', time: 'Morning or afternoon?' };
  const gap = Object.entries(need).find(([name]) => !value(name));
  if (gap) return gap;
  if (step === LAST && !tidyPostcode(postcode.value))
    return ['postcode', 'Add your postcode, like AB1 2CD.'];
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
    const open = i <= flow.reached || (i === 2 && flow.known);
    b.disabled = !open;
    b.closest('li')!.dataset.state =
      i === n ? 'now' : i < n || (i === 2 && flow.known) ? 'done' : 'later';
  });
  back.hidden = n === 1;
  next.hidden = n === LAST;
  finishButton.hidden = n !== LAST;
  $$('.step-error').forEach((e) => (e.textContent = ''));
  $$('[aria-invalid]', form).forEach((e) => e.removeAttribute('aria-invalid'));
  kept.hidden = !flow.known;
  if (flow.known)
    $('[data-kept-line]').textContent =
      `${[postcode.value, propertyLine()].filter(Boolean).join(': ')}.`;
  const current = steps[n - 1];
  askFor();
  if (n > 1 || from !== n || !value('job')) draw(true);
  if (focus) $('legend', current).focus({ preventScroll: true });
  if (!quiet() && from !== n)
    gsap.fromTo(
      current,
      { opacity: 0, x: n > from ? 26 : -26 },
      { opacity: 1, x: 0, duration: 0.34, ease: 'power3.out', clearProps: 'opacity,transform' },
    );
  // Keep the top of the step in view, clear of the bar or of the pinned board.
  if (focus) {
    const pinned = innerWidth <= 900;
    const clearOf = $('.bar').offsetHeight + (pinned ? pin.offsetHeight + 8 : 20);
    const at = (pinned ? current : $('.stepbar')).getBoundingClientRect().top;
    if (pinned || at < clearOf)
      scrollTo({ top: at + scrollY - clearOf, behavior: quiet() ? 'auto' : 'smooth' });
  }
}
function advance() {
  const gap = problem(flow.step);
  if (gap) {
    $('.step-error', steps[flow.step - 1]).textContent = gap[1];
    const input = form.querySelector<HTMLInputElement>(`input[name="${gap[0]}"]`);
    if (input?.type === 'text') input.setAttribute('aria-invalid', 'true');
    input?.focus();
    return;
  }
  // A remembered property doesn't need asking about again.
  if (flow.step === 1 && flow.known && !problem(2)) return showStep(3);
  if (flow.step < LAST) showStep(flow.step + 1);
}
next.addEventListener('click', advance);
back.addEventListener('click', () => showStep(Math.max(1, flow.step - 1)));
$('[data-goto-property]').addEventListener('click', () => showStep(2));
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

// ---- The circuit chart -------------------------------------------------------------------
const doneScene = $('[data-done]');
const chart = $('[data-chart]');
const another = $('[data-another]');
let last = recall();
form.addEventListener('submit', (event) => {
  event.preventDefault();
  for (let i = 1; i < LAST; i++)
    if (problem(i)) {
      if (i !== flow.step) showStep(i);
      return advance();
    }
  if (flow.step < LAST || problem(LAST)) return advance();
  postcode.value = tidyPostcode(postcode.value);
  last = {
    property: value('property'),
    landlord: value('landlord'),
    age: value('age'),
    job: value('job'),
    bedrooms: value('bedrooms'),
    postcode: postcode.value,
  };
  remember(last);
  fillChart(last);
  greet();
  go('done');
  setTimeout(
    () => {
      chart.scrollIntoView({
        block: chart.offsetHeight > innerHeight * 0.8 ? 'start' : 'center',
        behavior: quiet() ? 'auto' : 'smooth',
      });
      chart.focus({ preventScroll: true });
    },
    quiet() ? 0 : COVER + 60,
  );
});
function fillChart(b: Saved) {
  const put = (key: string, text: string) => ($(`[data-c-${key}]`).textContent = text);
  const identity = window.templateIdentity as unknown as { initials: (name: string) => string };
  put('ref', `${identity.initials(businessName())}-${1000 + Math.floor(Math.random() * 9000)}`);
  put('job', named(services, b.job).label);
  put('property', propertyLine());
  put('details', detailLine());
  put('visit', `${value('day')} ${small(value('time'))}`);
  put('postcode', b.postcode);
  const words = tidyText(noteBox.value);
  $('[data-c-note-row]').hidden = !words;
  put('note', words);
  const file = photo.files?.[0];
  $('[data-c-photo-row]').hidden = !file;
  put('photo', file?.name ?? '');
  const circle =
    b.job === 'fault' && value('circuit') !== 'unsure'
      ? (value('circuit') as CircuitId)
      : b.job === 'ev'
        ? 'ev'
        : b.job === 'outdoor'
          ? 'outside'
          : null;
  $('[data-c-board]').innerHTML = miniBoard(circle, b.job === 'fault', b.job === 'ev');
  $('[data-next-postcode]').textContent = b.postcode;
  $('[data-next-property]').textContent = `${propertyLine()}. Already filled in.`;
  another.hidden = b.landlord !== 'yes';
  doneScene.hidden = false;
}

// ---- Book again ----------------------------------------------------------------------------
const welcome = $('[data-welcome]');
function greet() {
  welcome.hidden = !last;
  if (last) $('[data-welcome-postcode]').textContent = last.postcode;
}
greet();
function wipeAnswers() {
  form.reset();
  noteBox.value = '';
  photo.value = '';
  photoLine.textContent = photoText;
  Object.assign(flow, { step: 1, reached: 1, known: false });
  clear('book');
}
function begin(kind: 'same' | 'new' | 'another') {
  wipeAnswers();
  if (last && kind === 'same') {
    for (const key of ['property', 'landlord', 'age', 'bedrooms'] as const) check(key, last[key]);
    postcode.value = last.postcode;
    flow.known = true;
  }
  if (kind === 'another') check('landlord', 'yes');
  showStep(1, false);
}
function open(kind: 'same' | 'new' | 'another') {
  begin(kind);
  go('book');
  setTimeout(() => $('legend', steps[0]).focus({ preventScroll: true }), quiet() ? 0 : COVER + 60);
  say(
    kind === 'same' && last
      ? `Everything about ${last.postcode} is filled in. Pick a job.`
      : 'A new booking. Pick a job.',
  );
}
$$('[data-again]').forEach((b) => b.addEventListener('click', () => open('same')));
$('[data-elsewhere]').addEventListener('click', () => open('new'));
another.addEventListener('click', () => open('another'));
$('[data-forget]').addEventListener('click', () => {
  forget();
  last = null;
  greet();
  $<HTMLElement>('#hero-title').focus({ preventScroll: true });
  say('Forgotten. Nothing is kept on this device.', heroStatus);
});
// Start again clears the booking. The address stays remembered until it's forgotten.
$$('[data-restart]').forEach((b) =>
  b.addEventListener('click', () => {
    const fromChart = !!b.closest('#done');
    if (fromChart) {
      open('new');
      setTimeout(() => (doneScene.hidden = true), quiet() ? 0 : COVER + 40);
      return;
    }
    wipeAnswers();
    doneScene.hidden = true;
    showStep(1, false);
    say('Started again. Back to step 1.');
    $('legend', steps[0]).focus({ preventScroll: true });
    $('#book').scrollIntoView({ block: 'start', behavior: quiet() ? 'auto' : 'smooth' });
  }),
);

// Every booking button opens this flow. From a job, that job is already picked.
document.addEventListener(
  'click',
  (event) => {
    const link = (event.target as Element).closest<HTMLElement>('[data-book]');
    const id = link?.dataset.job as ServiceId | undefined;
    if (!link) return;
    // Once a visit is booked, every Book button starts the next one.
    if (!doneScene.hidden) begin(last ? 'same' : 'new');
    if (!id) return;
    check('job', id);
    if (link.dataset.circuitPick) check('circuit', link.dataset.circuitPick);
    showStep(1, false);
    changed('job');
    if (flow.reached < 2) next.focus({ preventScroll: true });
  },
  true,
);

// ---- The light switch in the footer ------------------------------------------------------
const cord = $('[data-cord]');
cord.addEventListener('click', () => {
  const on = cord.getAttribute('aria-checked') !== 'true';
  cord.setAttribute('aria-checked', String(on));
  $('[data-cord-word]').textContent = on ? 'on' : 'off';
  $('[data-footer]').toggleAttribute('data-lit', on);
  click(on);
  if (!quiet())
    gsap
      .timeline()
      .to('.cord .swing', { y: 14, duration: 0.09, ease: 'power2.in' })
      .to('.cord .swing', { y: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' });
});

showStep(1, false);
stage.locate();
root.dataset.flow = 'ready';
