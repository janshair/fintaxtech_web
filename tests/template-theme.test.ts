import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  templateTheme,
  contrast,
  readable,
  shade,
  type TemplateID,
} from '../src/lib/template-theme';
import { templatePalettes } from '../src/content/template-palettes';
import { THEME as barber } from '../src/content/barber-demo';
import { THEME as tailoring } from '../src/content/tailoring-demo';
import { THEME as automotive } from '../src/content/automotive-demo';
import { THEME as cleaning } from '../src/content/cleaning-demo';
import { THEME as juice } from '../src/content/juice-bar-demo';
import { THEME as kitchens } from '../src/content/kitchens-demo';
import { THEME as gym } from '../src/content/gym-demo';
import { THEME as consultant } from '../src/content/consultant-demo';
import { THEME as beauty } from '../src/content/beauty-demo';
import { THEME as wedding } from '../src/content/wedding-demo';
import { THEME as pasta } from '../src/content/pasta-demo';
import { THEME as repairs } from '../src/content/repairs-demo';
import { THEME as driving } from '../src/content/driving-demo';
import { THEME as consulting } from '../src/content/consulting-demo';
import { THEME as garden } from '../src/content/garden-demo';
import { THEME as accounts } from '../src/content/accounts-demo';
import { THEME as joinery } from '../src/content/joinery-demo';
import { THEME as design } from '../src/content/design-demo';
import { THEME as roofing } from '../src/content/roofing-demo';
import { THEME as grooming } from '../src/content/grooming-demo';
import { THEME as electrical } from '../src/content/electrical-demo';
import { THEME as photography } from '../src/content/photography-demo';
import { THEME as dental } from '../src/content/dental-demo';
import { THEME as optical } from '../src/content/optical-demo';
import { THEME as physio } from '../src/content/physio-demo';
const themes = {
  'barber-01': barber,
  'tailoring-02': tailoring,
  'automotive-03': automotive,
  'cleaning-04': cleaning,
  'juice-bar-05': juice,
  'kitchens-13': kitchens,
  'gym-06': gym,
  'consultant-07': consultant,
  'beauty-08': beauty,
  'wedding-09': wedding,
  'pasta-14': pasta,
  'repairs-15': repairs,
  'driving-16': driving,
  'consulting-17': consulting,
  'garden-18': garden,
  'accounts-19': accounts,
  'joinery-20': joinery,
  'design-21': design,
  'roofing-22': roofing,
  'grooming-23': grooming,
  'electrical-24': electrical,
  'photography-25': photography,
  'dental-26': dental,
  'optical-27': optical,
  'physio-28': physio,
};

describe('build-time template colours', () => {
  for (const [id, theme] of Object.entries(themes)) {
    it(`${id} preserves its authored palette and exposes editable primary colours`, () => {
      const result = templateTheme(id as TemplateID, theme);
      expect(result.brand).toBe(templatePalettes[id as TemplateID].brand);
      expect(result.accent).toBe(templatePalettes[id as TemplateID].accent);
      for (const original of Object.keys(templatePalettes[id as TemplateID].tones))
        expect(result.variables['--tone-' + original.slice(1)]).toBe(original);
      const route = ['juice-bar-05', 'kitchens-13', 'pasta-14', 'repairs-15', 'driving-16', 'consulting-17', 'garden-18', 'accounts-19', 'joinery-20', 'design-21', 'roofing-22', 'grooming-23', 'electrical-24', 'photography-25', 'dental-26', 'optical-27', 'physio-28'].includes(id) ? '3d' : 'motion';
      const page = readFileSync(`src/pages/templates/website/${route}/${id}/index.astro`, 'utf8');
      expect(page).toContain(`templateTheme('${id}', THEME)`);
      expect(page).toContain('style={theme.style}');
      expect(page).not.toContain("searchParams.get('brand')");
    });
    it(`${id} changes the rendered style and all palette derivatives for a test theme`, () => {
      const result = templateTheme(id as TemplateID, { brand: '#1E3A8A', accent: '#E11D48' });
      expect(result.style).toContain('--brand:#1e3a8a;--accent:#e11d48');
      expect(result.variables['--tone-' + templatePalettes[id as TemplateID].brand.slice(1)]).toBe(
        '#1e3a8a',
      );
      for (const role of ['brand', 'accent'])
        expect(
          contrast(result.variables['--' + role], result.variables['--on-' + role]),
        ).toBeGreaterThanOrEqual(4.5);
    });
  }
  it('warns and falls back independently for invalid hex, never injecting CSS', () => {
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const result = templateTheme('juice-bar-05', { brand: 'red;display:none', accent: '#12345g' });
    expect(result.brand).toBe(juice.brand);
    expect(result.accent).toBe(juice.accent);
    expect(warning).toHaveBeenCalledTimes(2);
    expect(result.style).not.toContain('display:none');
    warning.mockRestore();
  });
  it('chooses an AA foreground for extreme and midtone primary surfaces', () => {
    for (const background of [
      '#ffffff',
      '#000000',
      '#ffff00',
      '#777777',
      '#e11d48',
      '#1e3a8a',
      '#00ffff',
    ])
      expect(contrast(background, readable(background, '#faf5e9'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast('#000000', '#ffffff')).toBe(21);
    expect(shade('#24372f30', '#24372f', '#1e3a8a')).toBe('#1e3a8a30');
  });
});
