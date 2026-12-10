// Page behaviour for Saucy Shapes. Everything here works without WebGL: the 3D
// bowl (controller.ts) only mirrors what this file decides.
import { stage } from './controller';
import {
  finishes,
  heats,
  pastaDemo as c,
  pastas,
  proteins,
  sauces,
  veggies,
  type Recipe,
} from '../../../../../../content/pasta-demo';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = <T extends Element = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = <T extends Element = HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const status = $('[data-builder-status]');
const say = (text: string, region = status) => {
  region.textContent = '';
  requestAnimationFrame(() => (region.textContent = text));
};
const empty = (): Recipe => ({ sauce: '', heat: '', protein: '', veg: [], pasta: '', finish: [] });
const clone = (r: Recipe): Recipe => ({ ...r, veg: [...r.veg], finish: [...r.finish] });
const same = (a: Recipe, b: Recipe) =>
  a.sauce === b.sauce &&
  (a.heat || '') === (b.heat || '') &&
  a.protein === b.protein &&
  a.pasta === b.pasta &&
  [...a.veg].sort().join() === [...b.veg].sort().join() &&
  [...a.finish].sort().join() === [...b.finish].sort().join();
const find = <T extends { id: string; label: string }>(list: readonly T[], id: string) =>
  list.find((x) => x.id === id);
const label = <T extends { id: string; label: string }>(list: readonly T[], id: string) =>
  find(list, id)?.label ?? '';
const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
const posterName = (name: string) =>
  'bowl-' + name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');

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

// Names: a signature bowl keeps its name; anything else gets one made up.
function bowlName(r: Recipe) {
  const match = c.menu.find((bowl) => same(bowl.recipe, r));
  if (match) return match.name;
  const sauce = find(sauces, r.sauce),
    pasta = find(pastas, r.pasta);
  if (!sauce || !pasta) return '';
  return `The ${r.heat === 'hot' && sauce.heat ? 'Extra ' : ''}${sauce.word} ${pasta.noun}`;
}
const sauceText = (r: Recipe) => {
  const sauce = find(sauces, r.sauce);
  if (!sauce) return '';
  return sauce.heat && r.heat ? `${sauce.label}, ${lower(label(heats, r.heat))}` : sauce.label;
};
function describe(r: Recipe) {
  return {
    sauce: sauceText(r) || 'Chef’s choice',
    protein: label(proteins, r.protein) || 'No meat',
    veg: r.veg.map((id) => label(veggies, id)).join(', ') || 'None',
    pasta: label(pastas, r.pasta) || 'Penne',
    finish: r.finish.map((id) => label(finishes, id)).join(', ') || 'Nothing, thanks',
  };
}

// The flat bowl seen from above: the builder's picture without WebGL.
function drawFlat(svg: SVGSVGElement, r: Recipe) {
  svg.querySelector('[data-flat-sauce]')!.setAttribute('fill', find(sauces, r.sauce)?.colour ?? 'transparent');
  const on = new Set([
    'pasta:' + r.pasta,
    'protein:' + r.protein,
    ...r.veg.map((id) => 'veg:' + id),
    ...r.finish.map((id) => 'finish:' + id),
  ]);
  svg.querySelectorAll<SVGGElement>('[data-flat]').forEach((g) => {
    g.setAttribute('display', on.has(g.dataset.flat!) ? 'inline' : 'none');
  });
}
const flatBuild = $<SVGSVGElement>('#flat-build');
const flatCollect = $<SVGSVGElement>('#flat-collect');

// MENU: the bowl nearest the middle of the screen fills the 3D bowl.
const pickButtons = $$<HTMLButtonElement>('[data-pick]');
const heroSlot = $('[data-anchor="hero"]');
let activeBowl = -1;
function selectBowl(index: number) {
  if (index === activeBowl) return;
  activeBowl = index;
  const bowl = c.menu[index];
  pickButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  $('[data-menu-name]').textContent = bowl.name;
  $$<HTMLImageElement>('[data-menu-poster]').forEach((img) => {
    img.src = `${c.route}${posterName(bowl.name)}.webp`;
    img.alt = `${bowl.name} in a green bowl`;
  });
  heroSlot.setAttribute(
    'aria-label',
    `A 3D bowl of ${bowl.name}. ${bowl.line} Drag, swipe or use the arrow keys to spin it.`,
  );
  root.style.setProperty('--wipe', find(sauces, bowl.recipe.sauce)?.colour ?? '');
  stage.setMenu(bowl.recipe);
  updateCollect();
}
pickButtons.forEach((button, i) => {
  button.addEventListener('click', () => selectBowl(i));
  button.addEventListener('focus', () => selectBowl(i));
});
const rowWatcher = new IntersectionObserver(
  (entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) selectBowl(Number((entry.target as HTMLElement).dataset.pick));
  },
  { rootMargin: '-46% 0px -46% 0px' },
);
pickButtons.forEach((button) => rowWatcher.observe(button));

// BUILD: five steps, one bowl, every tap shows straight away.
const form = $<HTMLFormElement>('[data-builder]');
const stepSets = $$<HTMLFieldSetElement>('[data-step]');
const stepButtons = $$<HTMLButtonElement>('[data-goto]');
const heatBox = $<HTMLFieldSetElement>('[data-heat]');
const undoButton = $<HTMLButtonElement>('[data-undo]');
const backButton = $<HTMLButtonElement>('[data-back]');
const nextButton = $<HTMLButtonElement>('[data-next]');
const doneBox = $('[data-done]');
const toCollect = $<HTMLAnchorElement>('[data-to-collect]');
const STEP_NAMES = ['sauce', 'protein', 'veggies', 'pasta', 'finish'];
const MAX_VEG = 3;
let r = empty();
let step = 0;
let done = false;
let built = false; // a bowl finished in the builder, for the ticket
const undoStack: Recipe[] = [];

const complete = (i: number) =>
  i === 0 ? !!r.sauce : i === 1 ? !!r.protein : i === 3 ? !!r.pasta : true;
// The furthest step you can jump to: everything before it is done.
const reachable = () => {
  let i = 0;
  while (i < 4 && complete(i)) i++;
  return i;
};
const ready = () => complete(0) && complete(1) && complete(3);

function syncInputs() {
  form.querySelectorAll<HTMLInputElement>('input').forEach((input) => {
    if (input.name === 'sauce') input.checked = input.value === r.sauce;
    if (input.name === 'heat') input.checked = input.value === (r.heat || 'medium');
    if (input.name === 'protein') input.checked = input.value === r.protein;
    if (input.name === 'veg') input.checked = r.veg.includes(input.value);
    if (input.name === 'pasta') input.checked = input.value === r.pasta;
    if (input.name === 'finish') input.checked = r.finish.includes(input.value);
  });
}

function refresh(animate: boolean) {
  stepSets.forEach((set, i) => (set.hidden = i !== step || done));
  stepButtons.forEach((button, i) => {
    const required = i === 0 || i === 1 || i === 3;
    button.dataset.state =
      i === step && !done ? 'now' : i < step || done || (required && complete(i)) ? 'done' : 'todo';
    if (i === step && !done) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
    button.setAttribute('aria-disabled', String(i > reachable()));
  });
  const sauce = find(sauces, r.sauce);
  heatBox.hidden = !sauce?.heat;
  const vegCount = r.veg.length;
  $('[data-veg-count]').textContent =
    vegCount === MAX_VEG ? 'That’s three. Lovely.' : `Pick up to three. ${vegCount} of 3 in.`;
  form.querySelectorAll<HTMLInputElement>('input[name="veg"]').forEach((input) => {
    input.closest('label')!.classList.toggle('is-full', vegCount >= MAX_VEG && !input.checked);
  });
  undoButton.setAttribute('aria-disabled', String(!undoStack.length));
  backButton.setAttribute('aria-disabled', String(step === 0 && !done));
  nextButton.hidden = done;
  $('[data-next-label]').textContent = step === 4 ? 'Name my bowl' : `Next: ${STEP_NAMES[step + 1]}`;
  doneBox.hidden = !done;
  // The running summary beside the bowl.
  const name = bowlName(r);
  const bits = [
    sauceText(r),
    r.protein && r.protein !== 'none' ? lower(label(proteins, r.protein)) : '',
    ...r.veg.map((id) => lower(label(veggies, id))),
    r.pasta ? lower(label(pastas, r.pasta)) : '',
  ].filter(Boolean);
  $('[data-so-far-label]').textContent = done ? 'Your bowl is called' : 'Your bowl so far';
  $('[data-bowl-name]').textContent = done
    ? name
    : bits.length
      ? bits.slice(0, 4).join(', ') + (bits.length > 4 ? '…' : '')
      : 'An empty bowl. For now.';
  $('[data-done-name]').textContent = name;
  drawFlat(flatBuild, r);
  stage.setBuild(clone(r), animate);
  updateCollect();
}

function change(next: Recipe, message: string) {
  undoStack.push(clone(r));
  if (undoStack.length > 40) undoStack.shift();
  r = next;
  if (done && !ready()) done = false;
  if (done) built = true;
  refresh(true);
  say(message);
}

form.addEventListener('change', (event) => {
  const input = event.target as HTMLInputElement;
  const next = clone(r);
  let message = '';
  if (input.name === 'sauce') {
    next.sauce = input.value;
    next.heat = find(sauces, input.value)?.heat ? next.heat || 'medium' : '';
    message = `${label(sauces, input.value)} poured in.${next.heat ? ' How hot? Medium for now.' : ''}`;
  } else if (input.name === 'heat') {
    next.heat = input.value;
    message = `${label(heats, input.value)} it is.`;
  } else if (input.name === 'protein') {
    next.protein = input.value;
    message = input.value === 'none' ? 'No meat. Fair enough.' : `${label(proteins, input.value)} dropped in.`;
  } else if (input.name === 'veg') {
    if (input.checked && r.veg.length >= MAX_VEG) {
      input.checked = false;
      say('That’s three already. Take one out first.');
      return;
    }
    next.veg = input.checked ? [...r.veg, input.value] : r.veg.filter((id) => id !== input.value);
    message = input.checked
      ? `${label(veggies, input.value)} in. ${next.veg.length} of 3.`
      : `${label(veggies, input.value)} out. ${next.veg.length} of 3.`;
  } else if (input.name === 'pasta') {
    next.pasta = input.value;
    message = `${label(pastas, input.value)} tumbled in and tossed through.`;
  } else if (input.name === 'finish') {
    next.finish = input.checked ? [...r.finish, input.value] : r.finish.filter((id) => id !== input.value);
    message = input.checked ? `${label(finishes, input.value)} sprinkled on.` : `${label(finishes, input.value)} off.`;
  } else return;
  change(next, message);
});

function goStep(next: number, focus = true) {
  done = false;
  step = Math.max(0, Math.min(4, next));
  refresh(false);
  if (focus) stepSets[step].querySelector<HTMLInputElement>('input:checked, input')?.focus({ preventScroll: true });
}
const missing = ['Pick a sauce first.', 'Pick a protein first, or “No meat”.', '', 'Pick a pasta shape first.', ''];
nextButton.addEventListener('click', () => {
  if (!complete(step)) {
    say(missing[step]);
    stepSets[step].querySelector<HTMLInputElement>('input')?.focus();
    return;
  }
  if (step < 4) return goStep(step + 1);
  if (!ready()) return goStep(reachable());
  done = true;
  built = true;
  refresh(false);
  say(`Done. Your bowl is called ${bowlName(r)}.`);
  toCollect.focus();
});
backButton.addEventListener('click', () => {
  if (done) return goStep(4);
  if (step > 0) goStep(step - 1);
});
stepButtons.forEach((button, i) =>
  button.addEventListener('click', () => {
    if (i > reachable()) return say(missing[reachable()] || 'Finish this step first.');
    goStep(i);
  }),
);
undoButton.addEventListener('click', () => {
  const previous = undoStack.pop();
  if (!previous) return;
  r = previous;
  if (done && !ready()) done = false;
  if (step > reachable()) step = reachable();
  syncInputs();
  refresh(true);
  say('Undone.');
});
$('[data-reset]').addEventListener('click', () => {
  if (!same(r, empty())) undoStack.push(clone(r));
  r = empty();
  done = false;
  built = false;
  step = 0;
  syncInputs();
  refresh(true);
  say('Fresh bowl. Start with a sauce.');
});

// “Make this mine”: the builder opens with that bowl already in it.
function prefill(index: number) {
  const bowl = c.menu[index];
  if (!same(r, bowl.recipe)) undoStack.push(clone(r));
  r = clone(bowl.recipe);
  done = false;
  step = 0;
  syncInputs();
  refresh(false);
  say(`${bowl.name} is in the bowl. Change anything you like.`);
}

// COLLECT
// Real collection times: the next six quarter-hours that are open, at least
// twenty minutes from now.
function slots() {
  const out: { label: string; day: string }[] = [];
  const t = new Date(Date.now() + 20 * 60000);
  t.setSeconds(0, 0);
  t.setMinutes(Math.ceil(t.getMinutes() / 15) * 15);
  const today = new Date().toDateString();
  const tomorrow = new Date(Date.now() + 86400000).toDateString();
  for (let guard = 0; out.length < 6 && guard < 7 * 96; guard++, t.setMinutes(t.getMinutes() + 15)) {
    const open = c.openHours[t.getDay()];
    const hour = t.getHours() + t.getMinutes() / 60;
    if (!open || hour < open[0] + 0.25 || hour > open[1] - 0.25) continue;
    const day =
      t.toDateString() === today
        ? 'Today'
        : t.toDateString() === tomorrow
          ? 'Tomorrow'
          : t.toLocaleDateString('en-GB', { weekday: 'long' });
    const time = t.toLocaleTimeString('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(' ', '');
    out.push({ label: `${day} ${time}`, day });
  }
  return out;
}
function fillSlots() {
  const list = slots();
  if (!list.length) return;
  const inputs = $$<HTMLInputElement>('[name="time"]');
  inputs.forEach((input, i) => {
    const slot = list[i];
    input.closest('label')!.hidden = !slot;
    if (!slot) return;
    input.value = slot.label;
    input.nextElementSibling!.textContent = slot.label;
  });
  const days = new Set(list.map((s) => s.day));
  $('[data-times-legend]').textContent =
    days.size === 1 && days.has('Today') ? 'Collect today' : 'Collection time';
}
fillSlots();
setInterval(fillSlots, 5 * 60000);

function finished() {
  if (built && ready()) return { name: bowlName(r), recipe: clone(r) };
  const bowl = c.menu[Math.max(0, activeBowl)];
  return { name: bowl.name, recipe: clone(bowl.recipe) };
}
function updateCollect() {
  const bowl = finished();
  drawFlat(flatCollect, bowl.recipe);
  stage.setFinished(bowl.recipe);
  $('[data-collect-intro]').textContent =
    built && ready()
      ? `${bowl.name} is nearly ready. Pick a time and skip the queue. It’ll be lidded, labelled and waiting on the counter.`
      : `Not built one yet? We’ll do you a ${bowl.name}. Pick a time and skip the queue.`;
}
const ticket = $('[data-ticket]');
$<HTMLFormElement>('[data-times]').addEventListener('submit', (event) => {
  event.preventDefault();
  const bowl = finished();
  const time = $<HTMLInputElement>('[name="time"]:checked').value;
  const d = describe(bowl.recipe);
  $('[data-ticket-name]').textContent = bowl.name;
  $('[data-ticket-sauce]').textContent = d.sauce;
  $('[data-ticket-protein]').textContent = d.protein;
  $('[data-ticket-veg]').textContent = d.veg;
  $('[data-ticket-pasta]').textContent = d.pasta;
  $('[data-ticket-finish]').textContent = d.finish;
  $('[data-ticket-time]').textContent = time;
  $('[data-ticket-number]').textContent = 'No. ' + String(100 + Math.floor(Math.random() * 900));
  ticket.hidden = false;
  $('[data-ticket-actions]').hidden = false;
  // Restart the print animation when a second sticker is printed.
  ticket.style.animation = 'none';
  void ticket.offsetWidth;
  ticket.style.animation = '';
  ticket.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' });
  ticket.focus({ preventScroll: true });
  say(
    `Lid sticker ready: ${bowl.name}, collect ${time}. Demo: nothing is ordered or paid.`,
    $<HTMLElement>('#announcement'),
  );
});

// A swirl of sauce between MENU, BUILD and COLLECT.
const wipe = $('[data-wipe-layer]');
const focusTarget: Record<string, string> = { build: '#build-title', collect: '#collect-title' };
function go(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  const jump = () => {
    section.scrollIntoView({ block: 'start' });
    const url = new URL(location.href);
    url.hash = id;
    window.history.replaceState(window.history.state, '', url);
    if (focusTarget[id]) $(focusTarget[id]).focus({ preventScroll: true });
  };
  if (reduced.matches || wipe.classList.length > 1) return jump();
  wipe.classList.add('is-covering');
  setTimeout(() => {
    jump();
    wipe.classList.replace('is-covering', 'is-leaving');
    setTimeout(() => wipe.classList.remove('is-leaving'), 520);
  }, 440);
}
document.addEventListener('click', (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('a[data-wipe], a[data-order]');
  if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey) return;
  const id = link.hash.slice(1);
  if (!['menu', 'build', 'collect'].includes(id)) return;
  event.preventDefault();
  if (link.dataset.make) prefill(Number(link.dataset.make));
  go(id);
});

// Navigation state and the footer steam.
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
for (const id of ['menu', 'build', 'collect', 'find']) sectionWatcher.observe(document.getElementById(id)!);
const footer = $('[data-footer]');
new IntersectionObserver(([entry]) => footer.classList.toggle('is-in', entry.isIntersecting), {
  threshold: 0.3,
}).observe(footer);

selectBowl(0);
syncInputs();
refresh(false);
