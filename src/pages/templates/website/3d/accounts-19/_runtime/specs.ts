// The divider tabs the binder is built with: the five sections, and one tab
// for each kind of help (SORT IT step 2), coloured by the section it lives in.
import type { DividerSpec } from './scene';
import { services, tabs } from '../../../../../../content/accounts-demo';

const tabIndex = (id: string) => tabs.findIndex((t) => t.id === id);
export const sectionSpecs: DividerSpec[] = tabs.map((t, i) => ({
  id: t.id,
  label: t.label,
  colour: t.colour,
  tab: i,
}));
export const helpSpecs: DividerSpec[] = services.map((s) => ({
  id: 'h-' + s.id,
  label: s.short,
  colour: s.tab ? tabs[tabIndex(s.tab)].colour : '#b9b4a6',
  tab: s.tab ? tabIndex(s.tab) : -1,
}));
