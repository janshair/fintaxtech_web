// Page behaviour for Spudger & Co. Everything here works without WebGL: the 3D
// device (controller.ts) only mirrors what this file decides.
import { stage } from './controller';
import {
  devices,
  repairsDemo as c,
  type Device,
  type DeviceId,
  type Problem,
} from '../../../../../../content/repairs-demo';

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
const device = (id: string) => devices.find((d) => d.id === id) ?? devices[0];
const posterAlt = (d: Device) =>
  `A ${d.noun} on the bench, with a rounded body, glass and metal finish and no brand marks`;
const poster = (kind: 'device' | 'layers', id: DeviceId) => `${c.route}${kind}-${id}.webp`;
const identity = () => window.repairsIdentity.read();
const shopName = () => identity().name || window.repairsIdentity.sample;

// Loader: at most 1.5 s from navigation, skippable, once per session.
const loader = $('[data-loader]');
function endLoader() {
  if (loader.classList.contains('is-done')) return;
  loader.classList.add('is-done');
  setTimeout(() => (root.dataset.loader = 'done'), 450);
}
if (root.dataset.loader === 'on') {
  setTimeout(endLoader, Math.max(0, 1500 - performance.now()));
  $('[data-loader-skip]').addEventListener('click', endLoader);
  addEventListener('keydown', (event) => event.key === 'Escape' && endLoader(), { once: true });
}

// DEVICES: the hero switcher, and the same choice in the layers section.
const heroSlot = $('[data-anchor="hero"]');
const layerList = $('[data-layer-labels]');
let heroDevice: DeviceId = 'phone';
let repairTouched = false;
function setHeroDevice(id: DeviceId, announce = true) {
  const d = device(id);
  heroDevice = d.id;
  $$<HTMLButtonElement>('[data-hero-device]').forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.heroDevice === d.id)),
  );
  const img = $<HTMLImageElement>('[data-device-poster]');
  img.src = poster('device', d.id);
  img.alt = posterAlt(d);
  heroSlot.setAttribute(
    'aria-label',
    `A 3D ${d.noun}, turning slowly on the bench. Drag, swipe or use the arrow keys to spin it.`,
  );
  $('[data-bench-tag]').textContent = d.label.toUpperCase();
  $('[data-layers-noun]').textContent = d.noun;
  const layersImg = $<HTMLImageElement>('[data-layers-poster]');
  layersImg.src = poster('layers', d.id);
  layersImg.alt = `A ${d.noun} taken apart into ${d.layers.length} layers: ${d.layers
    .map((l) => l.label.toLowerCase())
    .join(', ')}.`;
  layerList.replaceChildren(
    ...d.layers.map((l, i) => {
      const li = document.createElement('li');
      li.dataset.layer = String(i);
      const strong = document.createElement('strong');
      strong.textContent = l.label;
      const span = document.createElement('span');
      span.textContent = l.text;
      li.append(strong, span);
      return li;
    }),
  );
  stage.setHero(d.id);
  // Until someone picks a device in the repair flow, follow the hero.
  if (!repairTouched && repair.step === 0) setRepairDevice(d.id, false);
  if (announce) speak($('#announcement'), `Showing the ${d.noun}.`);
}
$$<HTMLButtonElement>('[data-hero-device]').forEach((b) =>
  b.addEventListener('click', () => setHeroDevice(b.dataset.heroDevice as DeviceId)),
);

// Layers: the 3D scene reports which layer is lit; without 3D, scroll does.
function lightLayer(index: number) {
  $$('[data-layer]', layerList).forEach((li, i) => li.classList.toggle('is-active', i === index));
}
stage.onLayer(lightLayer);
const layersTrack = $('[data-layers]');
addEventListener(
  'scroll',
  () => {
    if (stage.live()) return;
    const t = layersTrack.getBoundingClientRect();
    const p = -t.top / Math.max(1, t.height - innerHeight);
    const count = device(heroDevice).layers.length;
    lightLayer(p >= 0 && p <= 1 ? Math.min(count - 1, Math.floor(p * count)) : -1);
  },
  { passive: true },
);

// WHAT WE FIX: the line in the middle of the screen (or tapped) lights its part.
const fixButtons = $$<HTMLButtonElement>('[data-fix]');
let activeFix = -1;
function selectFix(index: number) {
  if (index === activeFix) return;
  activeFix = index;
  const f = c.fixes[index];
  const d = device(f.device);
  const layer = d.layers.find((l) => l.id === f.part)!;
  fixButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === index)));
  $('[data-fix-now]').textContent = `the ${d.noun}’s ${layer.label.toLowerCase()}`;
  const img = $<HTMLImageElement>('[data-fix-poster]');
  img.src = poster('device', d.id);
  img.alt = posterAlt(d);
  stage.setFix(d.id, f.part);
}
fixButtons.forEach((b, i) => {
  b.addEventListener('click', () => selectFix(i));
  b.addEventListener('focus', () => selectFix(i));
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && selectFix(i));
});
const rowWatcher = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) selectFix(Number((entry.target as HTMLElement).dataset.fix));
  },
  { rootMargin: '-48% 0px -48% 0px' },
);
fixButtons.forEach((b) => rowWatcher.observe(b));

// REPAIR: four steps. Every tap changes the device straight away.
const form = $<HTMLFormElement>('[data-repair]');
const stepsEl = $$<HTMLFieldSetElement>('[data-step]', form);
const stepButtons = $$<HTMLButtonElement>('[data-goto]', form);
const back = $<HTMLButtonElement>('[data-back]');
const next = $<HTMLButtonElement>('[data-next]');
const nextLabel = $('[data-next-label]');
const status = $('[data-repair-status]');
const deviceStatus = $('[data-device-status]');
const fixGo = $<HTMLButtonElement>('[data-fix-go]');
const fixSkip = $<HTMLButtonElement>('[data-fix-skip]');
const fixedNote = $('[data-fixed-note]');
const badge = $('[data-fault-badge]');
const repair = {
  step: 0,
  device: 'phone' as DeviceId,
  problem: '' as string,
  fixed: false,
  fixing: false,
};
const problem = (): Problem | undefined =>
  device(repair.device).problems.find((p) => p.id === repair.problem);

function sync() {
  const d = device(repair.device);
  const p = problem();
  stage.setRepair(d.id, p?.fault ?? '', p?.part ?? '', repair.fixed);
  $$<HTMLImageElement>('[data-repair-poster]').forEach((img) => {
    img.src = poster('device', d.id);
    img.alt = posterAlt(d);
  });
  // Without 3D, a label on the picture says what the model would show.
  badge.hidden = !p || repair.fixed;
  badge.textContent = p ? p.label : '';
  $$('[data-stamp]').forEach((s) => (s.hidden = !repair.fixed));
  render();
}

function setRepairDevice(id: DeviceId, user = true) {
  if (user) repairTouched = true;
  const changed = repair.device !== id;
  repair.device = id;
  $$<HTMLInputElement>('input[name="device"]', form).forEach((i) => (i.checked = i.value === id));
  $$('[data-problems-for]', form).forEach((g) => (g.hidden = g.dataset.problemsFor !== id));
  if (changed) {
    repair.problem = '';
    repair.fixed = false;
    $$<HTMLInputElement>('input[name="problem"]', form).forEach((i) => (i.checked = false));
  }
  sync();
}

function render() {
  const { step } = repair;
  const d = device(repair.device);
  const p = problem();
  stepsEl.forEach((f, i) => (f.hidden = i !== step));
  stepButtons.forEach((b, i) => {
    if (i === step) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
    const done = i < step || (i === 1 && Boolean(p)) || (i === 2 && repair.fixed) || i === 0;
    b.dataset.state = i !== step && done ? 'done' : '';
    const reachable = i <= 1 || (i === 2 && Boolean(p)) || (i === 3 && Boolean(p));
    b.setAttribute('aria-disabled', String(!reachable));
  });
  back.setAttribute('aria-disabled', String(step === 0));
  const blocked = step === 1 && !p;
  next.setAttribute('aria-disabled', String(blocked || repair.fixing));
  nextLabel.textContent = ['Next: problem', 'Next: the fix', 'Next: drop off'][step];
  // Fix step
  $('[data-plan]').textContent = p ? p.plan : '';
  $('[data-fix-hint]').textContent = p ? `${d.label} · ${p.label}` : '';
  $('[data-fix-label]').textContent = p?.part ? 'Fix it' : 'Have a look';
  fixGo.hidden = repair.fixed;
  fixGo.setAttribute('aria-disabled', String(repair.fixing));
  fixSkip.hidden = !repair.fixing;
  fixedNote.hidden = !repair.fixed;
  if (p) {
    const part = d.layers.find((l) => l.id === p.part);
    $('[data-fixed-text]').textContent = part
      ? `Fixed. New ${part.label.toLowerCase()} in, closed up, tick on.`
      : 'Looked over, closed up. We’ll tell you exactly what we found.';
  }
  deviceStatus.textContent = p
    ? repair.fixed
      ? `${d.label}: fixed.`
      : `${d.label}: ${p.shows}`
    : `${d.label} on the bench.`;
}

function goStep(step: number, focus = true) {
  if (step >= 3) return go('dropoff');
  if (step >= 2 && !problem()) step = 1;
  repair.step = Math.max(0, step);
  render();
  if (!focus) return;
  const scope =
    repair.step === 1
      ? stepsEl[1].querySelector<HTMLElement>('[data-problems-for]:not([hidden])')!
      : stepsEl[repair.step];
  (
    scope.querySelector<HTMLElement>('input:checked') ?? scope.querySelector<HTMLElement>('input, button')
  )?.focus({ preventScroll: true });
}

form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.name === 'device') {
    setRepairDevice(input.value as DeviceId);
    speak(status, `${device(input.value).label} on the bench.`);
  }
  if (input.name === 'problem') {
    const [, id] = input.value.split(':');
    repair.problem = id;
    repair.fixed = false;
    sync();
    const p = problem()!;
    speak(status, `${p.label}. ${p.shows}${p.part ? ' The faulty part lifts out and glows.' : ''}`);
  }
});
stepButtons.forEach((b, i) =>
  b.addEventListener('click', () => {
    if (b.getAttribute('aria-disabled') === 'true') return;
    goStep(i);
  }),
);
back.addEventListener('click', () => {
  if (repair.step > 0 && !repair.fixing) goStep(repair.step - 1);
});
next.addEventListener('click', () => {
  if (next.getAttribute('aria-disabled') === 'true') {
    if (repair.step === 1) speak(status, 'Pick a problem first, or choose “Something else”.');
    return;
  }
  goStep(repair.step + 1);
});
function finishFix() {
  repair.fixing = false;
  repair.fixed = true;
  sync();
  speak(status, $('[data-fixed-text]').textContent ?? 'Fixed.');
  next.focus({ preventScroll: true });
}
fixGo.addEventListener('click', () => {
  if (repair.fixing || repair.fixed || !problem()) return;
  repair.fixing = true;
  render();
  fixSkip.focus({ preventScroll: true });
  speak(status, 'Fixing it.');
  if (reduced.matches || !stage.live()) return finishFix();
  stage.fix(finishFix);
});
fixSkip.addEventListener('click', () => stage.skipFix());
function reset() {
  repair.step = 0;
  repair.problem = '';
  repair.fixed = false;
  repair.fixing = false;
  repairTouched = false;
  $$<HTMLInputElement>('input[name="problem"]', form).forEach((i) => (i.checked = false));
  dropoff.reset();
  ticket.hidden = true;
  setRepairDevice(heroDevice, false);
}
$$('[data-reset]').forEach((b) =>
  b.addEventListener('click', () => {
    reset();
    if (b.closest('#dropoff')) go('repair');
    else goStep(0);
    speak(status, 'Started again. Pick the device.');
  }),
);

// Every "book" link opens the repair flow; a line from What we fix pre-picks it.
function book(link: HTMLElement) {
  const d = link.dataset.device as DeviceId | undefined;
  const p = link.dataset.problem;
  if (d) {
    setRepairDevice(d);
    if (p) {
      repair.problem = p;
      repair.fixed = false;
      const input = $$<HTMLInputElement>('input[name="problem"]', form).find((i) => i.value === `${d}:${p}`);
      if (input) input.checked = true;
      sync();
    }
    repair.step = p ? 1 : 0;
  } else if (repair.step > 2) repair.step = 0;
  render();
}

// DROP OFF
const dropoff = $<HTMLFormElement>('[data-dropoff]');
const ticket = $('[data-ticket]');
const dropStatus = $('[data-dropoff-status]');
const pad = (n: number) => String(n).padStart(2, '0');
const clock = (h: number) => `${Math.floor(h)}:${pad(Math.round((h % 1) * 60))}`;
function openDays() {
  const out: { label: string; date: Date }[] = [];
  const now = new Date();
  for (let i = 0; out.length < 6 && i < 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    const hours = c.open[d.getDay()];
    if (!hours) continue;
    // Today only counts if there's still time to drop something off.
    if (i === 0 && now.getHours() + now.getMinutes() / 60 > hours[1] - 1) continue;
    const label =
      i === 0
        ? 'Today'
        : i === 1
          ? 'Tomorrow'
          : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    out.push({ label, date: d });
  }
  return out;
}
let days = openDays();
function fillChips(box: HTMLElement, name: string, values: string[], keep?: string) {
  const chosen = keep && values.includes(keep) ? keep : values[0];
  box.replaceChildren(
    ...values.map((value) => {
      const label = document.createElement('label');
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
  const day = days.find((d) => d.label === $<HTMLInputElement>('input[name="day"]:checked', dropoff)?.value) ?? days[0];
  const [opens, closes] = c.open[day.date.getDay()]!;
  const now = new Date();
  const isToday = day.date.toDateString() === now.toDateString();
  const earliest = isToday ? now.getHours() + now.getMinutes() / 60 + 0.5 : 0;
  const times: string[] = [];
  for (let h = Math.ceil(opens * 2) / 2; h <= closes - 1; h += 1.5) if (h >= earliest) times.push(clock(h));
  const keep = $<HTMLInputElement>('input[name="time"]:checked', dropoff)?.value;
  fillChips($('[data-times]', dropoff), 'time', times.length ? times : [clock(closes - 1)], keep);
}
function fillDays() {
  days = openDays();
  const keep = $<HTMLInputElement>('input[name="day"]:checked', dropoff)?.value;
  fillChips($('[data-days]', dropoff), 'day', days.map((d) => d.label), keep);
  fillTimes();
}
dropoff.addEventListener('change', (event) => {
  if ((event.target as HTMLInputElement).name === 'day') fillTimes();
});
function summary() {
  const d = device(repair.device);
  const p = problem();
  $('[data-summary]').textContent = p
    ? repair.fixed
      ? `Your ${d.noun}, ${p.label.toLowerCase()}. You’ve seen the fix; now bring it in.`
      : `Your ${d.noun}, ${p.label.toLowerCase()}. We’ll take a proper look when it’s here.`
    : `Your ${d.noun}. Not sure what’s wrong? We’ll take a proper look when it’s here.`;
}
const initials = (name: string) =>
  (name.match(/[\p{L}\p{N}]+/gu) || [])
    .slice(0, 2)
    .map((w) => Array.from(w.toUpperCase())[0])
    .join('') || 'SC';
dropoff.addEventListener('submit', (event) => {
  event.preventDefault();
  const d = device(repair.device);
  const p = problem();
  const data = new FormData(dropoff);
  const how = data.get('how') === 'wait' ? 'Wait in store' : 'Drop it off';
  const note = String(data.get('note') || '').trim();
  $('[data-ticket-ref]').textContent = `${initials(shopName())}-${1000 + Math.floor(Math.random() * 9000)}`;
  $('[data-ticket-device]').textContent = d.label;
  $('[data-ticket-problem]').textContent = p ? p.label : 'We’ll have a look';
  $('[data-ticket-how]').textContent = how;
  $('[data-ticket-when]').textContent = `${data.get('day')}, ${data.get('time')}`;
  $('[data-ticket-note]').textContent = note;
  $('[data-ticket-note-row]').hidden = !note;
  ticket.hidden = false;
  // Restart the print animation when a second ticket is taken.
  ticket.style.animation = 'none';
  void ticket.offsetWidth;
  ticket.style.animation = '';
  ticket.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  ticket.focus({ preventScroll: true });
  speak(
    dropStatus,
    `Repair ticket ready for your ${d.noun}: ${how.toLowerCase()}, ${data.get('day')} at ${data.get('time')}. Demo: nothing is booked or paid.`,
  );
});

// Scan-line wipe between DEVICES, REPAIR and DROP OFF.
const wipe = $('[data-wipe-layer]');
const focusTarget: Record<string, string> = { repair: '#repair-title', dropoff: '#dropoff-title' };
function go(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  if (id === 'dropoff') {
    summary();
    fillDays();
    stage.setRepair(repair.device, problem()?.fault ?? '', problem()?.part ?? '', repair.fixed);
  }
  const jump = () => {
    section.scrollIntoView({ block: 'start' });
    const url = new URL(location.href);
    url.hash = id;
    history.replaceState(history.state, '', url);
    if (focusTarget[id]) $(focusTarget[id]).focus({ preventScroll: true });
  };
  if (reduced.matches || wipe.classList.length > 1) return jump();
  wipe.classList.add('is-covering');
  setTimeout(() => {
    jump();
    wipe.classList.replace('is-covering', 'is-leaving');
    setTimeout(() => wipe.classList.remove('is-leaving'), 480);
  }, 380);
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-wipe], a[data-book]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
  const id = link.hash.slice(1);
  if (!['devices', 'repair', 'dropoff'].includes(id)) return;
  event.preventDefault();
  if (link.dataset.book !== undefined) book(link);
  if (link.dataset.gotoStep !== undefined) goStep(Number(link.dataset.gotoStep), false);
  if (link.dataset.backToFix !== undefined) goStep(problem() ? 2 : 1, false);
  go(id);
});

// Navigation state and the footer charge.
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
for (const id of ['devices', 'repair', 'dropoff', 'find']) sectionWatcher.observe(document.getElementById(id)!);
const footer = $('[data-footer]');
const pct = $('[data-charge]');
let charging = 0;
new IntersectionObserver(
  ([entry]) => {
    footer.classList.toggle('is-in', entry.isIntersecting);
    cancelAnimationFrame(charging);
    if (!entry.isIntersecting) return;
    const start = performance.now();
    const run = (now: number) => {
      const t = reduced.matches ? 1 : Math.min(1, (now - start) / 1600);
      pct.textContent = Math.round((1 - Math.pow(1 - t, 3)) * 100) + '%';
      if (t < 1) charging = requestAnimationFrame(run);
    };
    charging = requestAnimationFrame(run);
  },
  { threshold: 0.4 },
).observe(footer);

addEventListener('repairs-3d-change', () => sync());
addEventListener('repairs-identity-change', () => {
  if (!ticket.hidden) $('[data-ticket-ref]').textContent = `${initials(shopName())}-${$('[data-ticket-ref]').textContent!.split('-').at(-1)}`;
});

setHeroDevice('phone', false);
selectFix(0);
fillDays();
sync();
