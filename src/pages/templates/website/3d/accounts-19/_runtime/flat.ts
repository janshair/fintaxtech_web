// The binder drawn flat in HTML, for when 3D is off (no WebGL, reduced motion,
// slow rendering) or not loaded yet: a lever arch file standing up, spine
// label with the business name, coloured tabs peeking out for each kind of
// help picked, and what the records are kept in now sitting beside it.
// Every value is set as text, never as markup.
import { records, services, tabs, type ServiceId, type RecordsId } from '../../../../../../content/accounts-demo';

export type FlatState = {
  name: string;
  who: string; // label printed under the name
  spine: string; // cloth colour
  help: ServiceId[];
  records: RecordsId | '';
};
const ICON: Record<string, string> = { box: 'box', stack: 'sheet', tablet: 'tablet', single: 'lonely' };
const el = (tag: string, cls: string, text?: string) => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export function drawFlat(box: HTMLElement, s: FlatState) {
  const binder = el('div', 'fb');
  binder.style.setProperty('--spine', s.spine);
  const spine = el('div', 'fb-spine');
  const label = el('div', 'fb-label');
  label.append(el('span', 'fb-name', s.name));
  if (s.who) label.append(el('span', 'fb-who', s.who));
  spine.append(label, el('i', 'fb-hole'));
  const cover = el('div', 'fb-cover');
  const tabList = el('div', 'fb-tabs');
  const chosen = services.filter((x) => s.help.includes(x.id));
  const list = chosen.length
    ? chosen.map((x) => ({ text: x.short, colour: tabs.find((t) => t.id === x.tab)?.colour ?? '#b9b4a6' }))
    : tabs.map((t) => ({ text: t.label, colour: t.colour }));
  list.forEach((t, i) => {
    const tab = el('span', 'fb-tab', t.text);
    tab.style.setProperty('--c', t.colour);
    tab.style.setProperty('--i', String(i));
    tabList.append(tab);
  });
  binder.append(tabList, cover, spine);
  const parts: HTMLElement[] = [binder];
  const r = records.find((x) => x.id === s.records);
  if (r) {
    const pile = el('div', 'fb-source');
    pile.innerHTML = `<svg aria-hidden="true"><use href="#i-${ICON[r.source]}"></use></svg>`;
    pile.append(el('span', '', r.label));
    parts.push(pile);
  }
  box.replaceChildren(...parts);
  const help = chosen.map((x) => x.label.toLowerCase()).join(', ');
  box.setAttribute(
    'aria-label',
    `A ring binder labelled ${s.name}${s.who ? `, ${s.who.toLowerCase()}` : ''}` +
      (help ? `, with tabs for ${help}` : ', with tabs for receipts, bank, sales, wages and tax') +
      (r ? `. Beside it: ${r.label.toLowerCase()}.` : '.'),
  );
}
