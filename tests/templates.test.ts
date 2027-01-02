import { describe, it, expect, vi } from 'vitest';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import {
  motionTemplates,
  motionGallery,
  threeDGallery,
  threeDTemplates,
  allTemplates,
  barberRedirect,
  landingTemplates,
  placeholderTemplates,
} from '../src/content/templates';
import { motionIndustryPages } from '../src/content/motion-industries';
import { threeDIndustryPages } from '../src/content/three-d-industries';
import { indexablePaths, seoPages } from '../src/content/seo';

describe('website template registry and discovery', () => {
  it('lists unique implemented demos with tracked, lightweight previews', () => {
    expect(motionTemplates.length).toBeGreaterThan(0);
    expect(new Set(allTemplates.map((t) => t.id)).size).toBe(allTemplates.length);
    expect(new Set(allTemplates.map((t) => t.route)).size).toBe(allTemplates.length);
    for (const template of allTemplates) {
      expect(existsSync(`src/pages${template.route}index.astro`)).toBe(true);
      expect(existsSync(`public${template.preview.src}`)).toBe(true);
      expect(statSync(`public${template.preview.src}`).size).toBeLessThan(200_000);
      expect(template.preview.alt.length).toBeGreaterThan(20);
      expect(template.preview.width).toBeGreaterThan(0);
      expect(template.preview.height).toBeGreaterThan(0);
      // 3D demos share their personalisation and name dialog scripts.
      const shared = template.route.startsWith('/templates/website/3d/');
      for (const file of shared ? ['styles.css'] : ['app.js', 'styles.css'])
        expect(existsSync(`public${template.route}${file}`)).toBe(true);
      if (shared)
        for (const file of ['identity.js', 'name-dialog.js'])
          expect(existsSync(`public/templates/website/3d/_shared/${file}`)).toBe(true);
      expect(template.route).toMatch(/^\/templates\/website\/(?:motion|3d)\/[^/]+\/$/);
    }
  });
  it('indexes the 3D and motion catalogues, demos and guides', () => {
    for (const { route } of [
      motionGallery,
      threeDGallery,
      ...allTemplates.filter((t) => !t.noindex),
      ...motionIndustryPages,
      ...threeDIndustryPages,
    ]) {
      expect(indexablePaths.filter((path) => path === route)).toHaveLength(1);
      expect(seoPages[route]?.canonical ?? route).toBe(route);
    }
    for (const { route } of allTemplates.filter((t) => t.noindex)) {
      expect(indexablePaths).not.toContain(route);
      expect(seoPages[route].noindex).toBe(true);
    }
    for (const { route } of [...placeholderTemplates, ...landingTemplates, barberRedirect]) {
      expect(indexablePaths).not.toContain(route);
      expect(seoPages[route]).toMatchObject({ noindex: true, nofollow: true });
    }
    expect(seoPages[barberRedirect.route].canonical).toBe(motionTemplates[0].route);
  });
  it('moves required assets and keeps the old page as only a shared redirect', () => {
    const oldPage = readFileSync(`src/pages${barberRedirect.route}index.astro`, 'utf8');
    expect(oldPage).toContain('StaticRedirect');
    expect(oldPage).not.toContain('name-dialog');
    const demo = readFileSync(`src/pages${motionTemplates[0].route}index.astro`, 'utf8');
    expect(demo).not.toContain(barberRedirect.route);
    expect(demo).toContain(`${motionTemplates[0].route}app.js`);
    expect(existsSync(`public${barberRedirect.route}app.js`)).toBe(false);
  });
});

describe('gym demonstration content', () => {
  const gym = motionTemplates.find((t) => t.id === 'gym-06')!;
  it('keeps its globally unique suffix and ships its own scripts', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(gym.id.split('-').at(-1))).toBe(6);
    for (const file of ['identity.js', 'motion.js'])
      expect(existsSync(`public${gym.route}${file}`)).toBe(true);
  });
  it('provides promotion hooks, marked samples and honest placeholders', async () => {
    const { gymDemo, THEME } = await import('../src/content/gym-demo');
    const source = readFileSync('src/content/gym-demo.ts', 'utf8');
    expect(
      source.startsWith('// Change these hex codes, save, and the whole template recolours.'),
    ).toBe(true);
    const page = readFileSync(`src/pages${gym.route}index.astro`, 'utf8');
    for (const hook of ['hero', 'services', 'gallery', 'motion', 'demo', 'reviews', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    expect(page).toContain('data-sample-price');
    expect(page).not.toContain('data-sample-review');
    expect(page).toContain('Your own customer feedback can appear here.');
    expect(page).toContain('Your own photos go here.');
    expect(page).toContain('Picture your business here?');
    expect(gymDemo).not.toHaveProperty('reviews');
    const css = readFileSync(`public${gym.route}styles.css`, 'utf8');
    for (const hex of Object.values(THEME)) expect(css.toLowerCase()).not.toContain(hex);
    const content = page + JSON.stringify(gymDemo);
    expect(content).not.toMatch(
      /guaranteed|lose \d|weight loss|certified|accredited|insured|award/i,
    );
  });
});

describe('consultant demonstration content', () => {
  const consultant = motionTemplates.find((t) => t.id === 'consultant-07')!;
  it('keeps its globally unique suffix and ships its own scripts', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(consultant.id.split('-').at(-1))).toBe(7);
    for (const file of ['identity.js', 'motion.js'])
      expect(existsSync(`public${consultant.route}${file}`)).toBe(true);
  });
  it('labels every credential, client and result as a placeholder or example', async () => {
    const { consultantDemo, THEME } = await import('../src/content/consultant-demo');
    const source = readFileSync('src/content/consultant-demo.ts', 'utf8');
    expect(
      source.startsWith('// Change these hex codes, save, and the whole template recolours.'),
    ).toBe(true);
    const page = readFileSync(`src/pages${consultant.route}index.astro`, 'utf8');
    for (const hook of ['hero', 'services', 'gallery', 'motion', 'demo', 'reviews', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const text of [
      'data-sample-price',
      'Your own customer feedback can appear here.',
      'Example case study',
      'Your photo here',
      'Your qualification here',
      'Client logo',
      'Picture your business here?',
    ])
      expect(page).toContain(text);
    expect(consultantDemo.role).toBe('Business consultant');
    const css = readFileSync(`public${consultant.route}styles.css`, 'utf8');
    for (const hex of Object.values(THEME)) expect(css.toLowerCase()).not.toContain(hex);
    const { rolePresets } = await import('../src/content/consultant-demo');
    const content = page + JSON.stringify(consultantDemo) + JSON.stringify(rolePresets);
    expect(content).not.toMatch(
      /chartered|certified|accredited|ACCA|CIMA|ICAS|HMRC|regulated by|award-winning|guaranteed|\d+% /i,
    );
  });
  it('gives every role preset complete example copy, matched by keyword', async () => {
    const { rolePresets, consultantDemo } = await import('../src/content/consultant-demo');
    for (const preset of Object.values(rolePresets)) {
      expect(preset.promise.length).toBeGreaterThan(20);
      expect(preset.services).toHaveLength(4);
      for (const service of preset.services) {
        expect(service.price).toBe('Enquire');
        expect(service.detail).toMatch(/^Example · /);
      }
      expect(preset.cases).toHaveLength(3);
      expect(preset.clients).toHaveLength(5);
      expect(preset.topics).toHaveLength(5);
    }
    // The same first-match rule as identity.js; unknown roles keep the consultant copy.
    const presetFor = (role: string) =>
      (Object.keys(rolePresets) as (keyof typeof rolePresets)[]).find((key) =>
        new RegExp(rolePresets[key].match, 'i').test(role),
      ) || 'consultant';
    for (const [role, key] of [
      ['Bookkeeper', 'bookkeeper'],
      ['Chartered accountant', 'bookkeeper'],
      ['Life coach', 'coach'],
      ['Personal trainer', 'coach'],
      ['Web designer', 'designer'],
      ['Marketing consultant', 'designer'],
      ['IT support', 'tech'],
      ['Web developer', 'tech'],
      ['Business consultant', 'consultant'],
      ['Recruitment specialist', 'consultant'],
      ['Architect', 'consultant'],
    ])
      expect(presetFor(role), role).toBe(key);
    expect(consultantDemo.hero.tagline).toBe(rolePresets.consultant.promise);
    expect(consultantDemo.services.map((s) => s.name)).toEqual(
      rolePresets.consultant.services.map((s) => s.name),
    );
  });
});

describe('beauty salon demonstration content', () => {
  const beauty = motionTemplates.find((t) => t.id === 'beauty-08')!;
  it('keeps its globally unique suffix and ships its own scripts', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(beauty.id.split('-').at(-1))).toBe(8);
    for (const file of ['identity.js', 'motion.js'])
      expect(existsSync(`public${beauty.route}${file}`)).toBe(true);
  });
  it('lists every requested treatment with a duration and an enquiry label', async () => {
    const { treatments, treatmentGroups } = await import('../src/content/beauty-demo');
    expect(treatmentGroups.map((group) => group.label)).toEqual([
      'Nails',
      'Lashes',
      'Brows',
      'Extras',
    ]);
    const names = (group: string) =>
      treatments
        .filter((item) => item.group === group)
        .map((item) => item.name)
        .join(' | ');
    for (const word of ['Gel', 'BIAB', 'Acrylic', 'Nail art'])
      expect(names('nails')).toContain(word);
    for (const word of ['Classic', 'Hybrid', 'Volume', 'lift & tint'])
      expect(names('lashes')).toContain(word);
    for (const word of ['shape', 'tint', 'lamination']) expect(names('brows')).toContain(word);
    expect(names('extras').length).toBeGreaterThan(0);
    expect(new Set(treatments.map((item) => item.id)).size).toBe(treatments.length);
    for (const item of treatments) {
      expect(item.duration).toMatch(/\d+ min/);
      expect(item.price).toBe('Enquire');
    }
  });
  it('labels samples, includes salon essentials and makes no restricted or invented claims', async () => {
    const { beautyDemo, treatments, THEME } = await import('../src/content/beauty-demo');
    const source = readFileSync('src/content/beauty-demo.ts', 'utf8');
    expect(
      source.startsWith('// Change these hex codes, save, and the whole template recolours.'),
    ).toBe(true);
    const page = readFileSync(`src/pages${beauty.route}index.astro`, 'utf8');
    for (const hook of ['hero', 'services', 'gallery', 'motion', 'demo', 'reviews', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const text of [
      'data-sample-price',
      'Your own customer feedback can appear here.',
      'Your own photos and Instagram posts go here.',
      'Already use Fresha, Booksy or Treatwell? We’ll connect your booking link.',
      'This is where clients would book and pay a deposit on your finished website.',
      'Demo only — nothing is booked or charged.',
      'Talk to FinTaxTech',
      'Picture your business here?',
      'GIFT VOUCHER · EXAMPLE',
      'CANCELLATIONS &amp; DEPOSITS · PLACEHOLDER',
      'Illustrated example',
    ])
      expect(page).toContain(text);
    expect(beautyDemo.patchTest).toBe(
      'A patch test may be needed 48 hours before your first lash or brow tint — your salon will confirm.',
    );
    expect(beautyDemo.flow.technicians).toEqual(['Any available', 'Amira', 'Jess']);
    expect(beautyDemo.hours.some(([, hours]) => /20:30/.test(hours))).toBe(true);
    const css = readFileSync(`public${beauty.route}styles.css`, 'utf8');
    for (const hex of Object.values(THEME)) expect(css.toLowerCase()).not.toContain(hex);
    const content = page + JSON.stringify(beautyDemo) + JSON.stringify(treatments);
    expect(content).not.toMatch(
      /botox|filler|injectable|anti-wrinkle|safe for (?:everyone|all)|damage.free|best in (?:town|dundee)|lasts? (?:up to )?\d|guaranteed|certified|accredited|insured|award|qualified|partner/i,
    );
  });
});

describe('template sample phone numbers reach FinTaxTech', () => {
  it('uses the company number in every template that had the 01632 demo number', async () => {
    const { company } = await import('../src/content/site');
    const digits = company.whatsapp;
    const samples = [
      (await import('../src/content/juice-bar-demo')).juiceBarDemo.phone,
      (await import('../src/content/pasta-demo')).pastaDemo.phone,
      (await import('../src/content/repairs-demo')).repairsDemo.phone,
      (await import('../src/content/driving-demo')).drivingDemo.phone,
      (await import('../src/content/consulting-demo')).consultingDemo.phone,
      (await import('../src/content/garden-demo')).gardenDemo.phone,
    ];
    for (const phone of samples) {
      expect(phone.display).toBe(company.phone);
      expect(phone.international).toBe(digits);
    }
    const { plumbingDemo } = await import('../src/content/plumbing-demo');
    expect(plumbingDemo.phone.display).toBe(company.phone);
    const { automotiveDemo } = await import('../src/content/automotive-demo');
    expect(automotiveDemo.visit.phone).toBe(company.phone);
    // The static identity scripts repeat the number; keep them in step.
    for (const id of ['pasta-14', 'repairs-15', 'driving-16'])
      expect(readFileSync(`public/templates/website/3d/${id}/identity.js`, 'utf8')).toContain(
        `international: '${digits}'`,
      );
    // juice-bar-05 uses the shared identity script, fed from its content file.
    const juice = readFileSync('src/pages/templates/website/3d/juice-bar-05/index.astro', 'utf8');
    expect(juice).toContain('src="/templates/website/3d/_shared/identity.js"');
    expect(juice).toContain('data-sample-intl={c.phone.international}');
  });
});

describe('3D templates reach FinTaxTech', () => {
  it('shows FinTaxTech phone and WhatsApp in the demo strip and the closing offer', () => {
    expect(threeDTemplates.length).toBeGreaterThan(0);
    for (const t of threeDTemplates) {
      const page = readFileSync(`src/pages${t.route}index.astro`, 'utf8');
      expect(page).toContain(`<AgencyContact template="${t.id}" variant="strip" />`);
      expect(page).toContain(`<AgencyContact template="${t.id}" variant="agency" />`);
    }
  });
});

describe('3D juice bar demonstration content and budgets', () => {
  const route = threeDTemplates[0].route;
  it('reserves the next globally unique suffix', () => {
    expect(threeDTemplates[0].id).toBe('juice-bar-05');
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
  });
  it('ships lightweight static posters for every drink and the layers moment', async () => {
    const { juiceBarDemo } = await import('../src/content/juice-bar-demo');
    const files = [
      'preview.webp',
      'cup-layers.webp',
      ...juiceBarDemo.menu.map((d) => `cup-${d.name.split(' ').at(-1)!.toLowerCase()}.webp`),
    ];
    for (const file of files) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, claims, reviews or placeholders', async () => {
    const { juiceBarDemo } = await import('../src/content/juice-bar-demo');
    expect(juiceBarDemo.menu).toHaveLength(6);
    expect(juiceBarDemo.phone.tel).toBe('+447442906018');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'menu', 'build', 'collect', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'menu', 'layers', 'build', 'collect'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('{c.allergens}');
    expect(page).toContain('Demo: nothing is ordered or paid.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    // Every order button opens the one builder.
    expect(page.match(/data-order/g)!.length).toBeGreaterThanOrEqual(3);
    expect(page).not.toMatch(/data-order[^>]*href="#(?!build)/);
    const content = page + JSON.stringify(juiceBarDemo);
    expect(content).not.toMatch(
      /£|\bprice|calorie|kcal|guarantee|customer feedback|your \w+ here|example/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|curated|made brighter|crafted with love/i,
    );
    expect(content).not.toMatch(
      /detox|boost immunity|burn fat|aid recovery|increase energy|superfood|cleanse|guilt.free|allergen.free|healthy/i,
    );
  });
  it('keeps each base colour and boost topping beside its label', async () => {
    const { juiceBarDemo } = await import('../src/content/juice-bar-demo');
    const labels = [...juiceBarDemo.bases, ...juiceBarDemo.boosts].map((x) => x.label);
    expect(new Set(labels).size).toBe(labels.length);
    for (const base of juiceBarDemo.bases) expect(base.colour).toMatch(/^#[0-9a-f]{6}$/i);
    const ids = juiceBarDemo.boosts.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    // Every boost has a 3D model to fly into the cup.
    const scene = readFileSync(`src/pages${route}_runtime/scene.ts`, 'utf8');
    for (const id of ids) expect(scene).toContain(`kind === '${id}'`);
  });
});

describe('3D pasta shop demonstration content and budgets', () => {
  const pasta = threeDTemplates.find((t) => t.id === 'pasta-14')!;
  const route = pasta.route;
  const poster = (name: string) =>
    'bowl-' + name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '') + '.webp';
  it('takes the next globally unique suffix', () => {
    expect(Number(pasta.id.split('-').at(-1))).toBe(14);
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
  });
  it('ships lightweight static posters for every bowl and the layers moment', async () => {
    const { pastaDemo } = await import('../src/content/pasta-demo');
    for (const file of ['preview.webp', 'bowl-layers.webp', ...pastaDemo.menu.map((b) => poster(b.name))]) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, claims, reviews or placeholders', async () => {
    const { pastaDemo, sauces, proteins, veggies, pastas, finishes } = await import('../src/content/pasta-demo');
    expect(pastaDemo.menu).toHaveLength(6);
    expect(pastaDemo.phone.tel).toBe('+447442906018');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'menu', 'build', 'collect', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'menu', 'layers', 'build', 'collect'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is ordered or paid.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('3D WEBSITE DEMO · 14');
    expect(page.match(/data-order/g)!.length).toBeGreaterThanOrEqual(4);
    expect(page).not.toMatch(/data-order[^>]*href="#(?!build)/);
    const content =
      page + JSON.stringify([pastaDemo, sauces, proteins, veggies, pastas, finishes]);
    expect(content).not.toMatch(/£|\$\d|\bprice|calorie|kcal|allergen|halal|authentic|guarantee|your \w+ here|example/i);
    expect(content).not.toMatch(/elevate|unleash|seamless|journey|curated|crafted with love|next level/i);
    expect(content).not.toMatch(/healthy|nutritio|protein-packed|low.fat|guilt.free|superfood/i);
  });
  it('never opens the name dialog by itself', () => {
    const app = readFileSync(`public${route}app.js`, 'utf8');
    expect(app).not.toMatch(/setTimeout|addEventListener\('scroll'/);
    expect(app).toContain("edit.addEventListener('click', open)");
  });
  it('has a 3D model for every builder option and pre-fills only real options', async () => {
    const { pastaDemo, sauces, proteins, veggies, pastas, finishes } = await import('../src/content/pasta-demo');
    const scene = readFileSync(`src/pages${route}_runtime/scene.ts`, 'utf8');
    for (const id of [...proteins.filter((p) => p.id !== 'none'), ...veggies, ...finishes].map((x) => x.id))
      expect(scene).toMatch(new RegExp(`\\b${id}: \\{ geometry`));
    for (const sauce of sauces) expect(scene).toContain(`${sauce.id}: '${sauce.colour}'`);
    for (const p of pastas) expect(scene).toContain(`'${p.id}'`);
    const ids = (list: readonly { id: string }[]) => list.map((x) => x.id);
    for (const bowl of pastaDemo.menu) {
      expect(ids(sauces)).toContain(bowl.recipe.sauce);
      expect(ids(proteins)).toContain(bowl.recipe.protein);
      expect(ids(pastas)).toContain(bowl.recipe.pasta);
      expect(bowl.recipe.veg.length).toBeLessThanOrEqual(3);
      for (const v of bowl.recipe.veg) expect(ids(veggies)).toContain(v);
      for (const f of bowl.recipe.finish) expect(ids(finishes)).toContain(f);
    }
  });
});

describe('3D gadget repair demonstration content and budgets', () => {
  const repairs = threeDTemplates.find((t) => t.id === 'repairs-15')!;
  const route = repairs.route;
  it('takes the next globally unique suffix', () => {
    expect(Number(repairs.id.split('-').at(-1))).toBe(15);
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
  });
  it('ships lightweight static posters for every device, assembled and apart', async () => {
    const { devices } = await import('../src/content/repairs-demo');
    const files = ['preview.webp', ...devices.flatMap((d) => [`device-${d.id}.webp`, `layers-${d.id}.webp`])];
    for (const file of files) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, promises, claims, brands or placeholders', async () => {
    const { repairsDemo, devices } = await import('../src/content/repairs-demo');
    expect(repairsDemo.phone.tel).toBe('+447442906018');
    expect(devices.map((d) => d.id)).toEqual(['phone', 'tablet', 'laptop', 'watch', 'controller']);
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'fixes', 'repair', 'dropoff', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'fix', 'layers', 'repair', 'dropoff'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked or paid.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('3D WEBSITE DEMO · 15');
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(3);
    const content = page + JSON.stringify([repairsDemo, devices]);
    expect(content).not.toMatch(/£|\$\d|\bprice|warrant|guarantee|no fix|same.day|\bminutes?\b|authori[sz]ed|approved|success rate|your \w+ here|example/i);
    expect(content).not.toMatch(/apple|iphone|ipad|macbook|samsung|galaxy|playstation|xbox|nintendo|pixel\b/i);
    expect(content).not.toMatch(/elevate|unleash|seamless|journey|cutting.edge|one.stop|next level|fast, reliable/i);
    expect(content).not.toMatch(/data (is|stays) safe|your data|100%|99%/i);
  });
  it('never opens the name dialog by itself', () => {
    const app = readFileSync(`public${route}app.js`, 'utf8');
    expect(app).not.toMatch(/setTimeout|addEventListener\('scroll'/);
    expect(app).toContain("edit.addEventListener('click', open)");
  });
  it('builds every layer of every device in the scene, and every fault points at a real layer', async () => {
    const { devices } = await import('../src/content/repairs-demo');
    const scene = readFileSync(`src/pages${route}_runtime/scene.ts`, 'utf8');
    for (const d of devices) {
      for (const layer of d.layers) expect(scene).toContain(`part('${layer.id}'`);
      for (const p of d.problems) {
        if (p.part) expect(d.layers.map((l) => l.id)).toContain(p.part);
      }
    }
    const { repairsDemo } = await import('../src/content/repairs-demo');
    for (const f of repairsDemo.fixes) {
      const d = devices.find((x) => x.id === f.device)!;
      expect(d.layers.map((l) => l.id)).toContain(f.part);
      expect(d.problems.map((p) => p.id)).toContain(f.problem);
    }
  });
});

describe('3D driving school demonstration content and budgets', () => {
  const driving = threeDTemplates.find((t) => t.id === 'driving-16')!;
  const route = driving.route;
  it('takes the next globally unique suffix', () => {
    expect(Number(driving.id.split('-').at(-1))).toBe(16);
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
  });
  it('ships lightweight stills for the hero, the cabin and every demo', async () => {
    const { lessons, manoeuvres } = await import('../src/content/driving-demo');
    const demos = new Set([...lessons.map((l) => l.demo), ...manoeuvres.map((m) => m.id)]);
    const files = ['preview.webp', 'hero.webp', 'inside.webp', 'cabin-manual.webp', 'cabin-auto.webp', ...[...demos].map((d) => `demo-${d}.webp`)];
    for (const file of files) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, promises, claims, brands or placeholders', async () => {
    const mod = await import('../src/content/driving-demo');
    const { drivingDemo, lessons, manoeuvres, parts, demoCaptions } = mod;
    expect(lessons.map((l) => l.id)).toEqual(['first', 'refresher', 'motorway', 'test', 'nervous']);
    expect(manoeuvres).toHaveLength(7);
    for (const m of manoeuvres) expect(demoCaptions[m.id].length).toBeGreaterThan(1);
    expect(parts.map((p) => p.id)).toEqual(['mirrors', 'wheel', 'pedals', 'gear', 'stalks', 'seat']);
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'lessons', 'book', 'contact']) expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'lessons', 'inside', 'book']) expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked or paid.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('3D WEBSITE DEMO · 16');
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(3);
    const content = page + JSON.stringify([drivingDemo, mod]);
    expect(content).not.toMatch(/£|\$\d|\bprices?\b|pass first time|pass rate|guarantee|fast.track|intensive|DVSA|approved|\bgrade|qualified|registered|your \w+ here|example/i);
    expect(content).not.toMatch(/\b(ford|vw|volkswagen|toyota|vauxhall|kia|bmw|audi|nissan|honda)\b|\bmini(?! roundabout)/i);
    expect(content).not.toMatch(/elevate|unleash|seamless|journey|next level/i);
  });
  it('never opens the name dialog by itself', () => {
    const app = readFileSync(`public${route}app.js`, 'utf8');
    expect(app).not.toMatch(/setTimeout|addEventListener\('scroll'/);
    expect(app).toContain("edit.addEventListener('click', open)");
  });
  it('gives every lesson and manoeuvre a demo the scene can play', () => {
    const demos = readFileSync(`src/pages${route}_runtime/demos.ts`, 'utf8');
    for (const id of ['moveoff', 'roundabout', 'speed', 'mix', 'pullover', 'parallel', 'bay', 'hill', 'stop', 'junction'])
      expect(demos).toMatch(new RegExp(`\\b${id}\\b`));
  });
});

describe('3D kitchen and bathroom fitter demonstration', () => {
  const kitchens = threeDTemplates.find((t) => t.id === 'kitchens-13')!;
  it('takes the next globally unique number and joins the 3D gallery', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(kitchens.id.split('-').at(-1))).toBe(13);
    expect(kitchens.route).toBe('/templates/website/3d/kitchens-13/');
  });
  it('ships lightweight posters for every style, the exploded view and the gallery', async () => {
    const { kitchensDemo } = await import('../src/content/kitchens-demo');
    const slug = (name: string) =>
      name
        .toLowerCase()
        .replace(/&/g, 'and')
        .replace(/[^a-z]+/g, '-');
    const files = [
      'preview.webp',
      'layers.webp',
      ...kitchensDemo.styles.map((s) => `style-${slug(s.name)}.webp`),
    ];
    for (const file of files) {
      expect(statSync(`public${kitchens.route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${kitchens.route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, claims, reviews or placeholders', async () => {
    const { kitchensDemo } = await import('../src/content/kitchens-demo');
    expect(kitchensDemo.styles).toHaveLength(6);
    expect(kitchensDemo.phone.tel).toBe('01632960123');
    const page = readFileSync(`src/pages${kitchens.route}index.astro`, 'utf8');
    for (const anchor of ['hero', 'styles', 'layers', 'design', 'visit'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is ordered, booked or paid.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="13">');
    // Every order and booking button opens the one designer.
    expect(page.match(/data-order/g)!.length).toBeGreaterThanOrEqual(3);
    expect(page).not.toMatch(/data-order[^>]*href="#(?!design)/);
    const content = page + JSON.stringify(kitchensDemo);
    expect(content).not.toMatch(/£|\bprice|calorie|kcal|allergen|guarantee|your \w+ here|example/i);
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|curated|crafted with love|next level/i,
    );
  });
});

describe('3D business consultant demonstration', () => {
  const consulting = threeDTemplates.find((t) => t.id === 'consulting-17')!;
  const route = consulting.route;
  it('takes the next globally unique number and joins the 3D gallery', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(consulting.id.split('-').at(-1))).toBe(17);
    expect(route).toBe('/templates/website/3d/consulting-17/');
  });
  it('ships lightweight posters for the pile, the stack and the layers moment', () => {
    for (const file of ['preview.webp', 'pile.webp', 'stack.webp', 'layers.webp']) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, results, credentials, reviews or advice', async () => {
    const mod = await import('../src/content/consulting-demo');
    const { consultingDemo, areas, stages, ways } = mod;
    expect(areas.map((a) => a.id)).toEqual(['sales', 'cash', 'people', 'ops', 'direction']);
    expect(new Set(areas.map((a) => a.shape)).size).toBe(5);
    expect(stages).toHaveLength(4);
    expect(ways).toHaveLength(4);
    expect(consultingDemo.phone.tel).toBe('+447442906018');
    expect(consultingDemo.email).toMatch(/\.test$/);
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'help', 'sort', 'card', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'help', 'work', 'sort', 'book'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="17">');
    // Every booking button opens the one flow.
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(2);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!sort)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\d%|\bROI\b|guarantee|revenue|profit|award|certified|accredited|chartered|\bex-|former|testimonial|your \w+ here|example/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|unlock|empower|synergy|seamless|holistic|bespoke|journey|next level|drive growth|transform your business|game.changer/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero', () => {
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    const runtime = ['page', 'controller', 'scene']
      .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
      .join('\n');
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
  });
});

describe('3D gardener and landscaper demonstration', () => {
  const garden = threeDTemplates.find((t) => t.id === 'garden-18')!;
  const route = garden.route;
  it('takes the next globally unique number and joins the 3D gallery', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(garden.id.split('-').at(-1))).toBe(18);
    expect(route).toBe('/templates/website/3d/garden-18/');
  });
  it('ships lightweight posters for overgrown, tidy and the patio layers', () => {
    for (const file of ['preview.webp', 'overgrown.webp', 'tidy.webp', 'layers.webp']) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, credentials, guarantees, green claims or reviews', async () => {
    const mod = await import('../src/content/garden-demo');
    const { gardenDemo, features, layers, MAX_FEATURES } = mod;
    expect(features.map((f) => f.id)).toEqual([
      'lawn',
      'patio',
      'decking',
      'fencing',
      'planting',
      'path',
      'raised',
    ]);
    expect(MAX_FEATURES).toBe(4);
    expect(layers.map(([name]) => name)).toEqual([
      'Slabs',
      'Bedding mortar',
      'Sub-base',
      'Membrane',
      'Ground',
    ]);
    expect(gardenDemo.phone.tel).toBe('+447442906018');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'services', 'garden', 'card', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'services', 'layers', 'garden', 'visit'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="18">');
    // Every booking button opens the one flow.
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(2);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!garden)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|free quote|insured|insurance|accredited|certified|guarantee|\beco\b|sustainab|since 19|years of experience|award|testimonial|your \w+ here|example/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|next level|transform your outdoor|dream garden|oasis|green-fingered/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero', () => {
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    const runtime = ['page', 'controller', 'scene', 'plan']
      .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
      .join('\n');
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
  });
});

describe('3D accountant and bookkeeper demonstration', () => {
  const accounts = threeDTemplates.find((t) => t.id === 'accounts-19')!;
  const route = accounts.route;
  it('takes the next globally unique number and joins the 3D gallery', () => {
    expect(Number(accounts.id.split('-').at(-1))).toBe(19);
    expect(route).toBe('/templates/website/3d/accounts-19/');
  });
  it('ships lightweight posters for the storm, the tidy binder, the open binder and the sections', () => {
    for (const file of ['preview.webp', 'storm.webp', 'tidy.webp', 'open.webp', 'layers.webp']) {
      expect(statSync(`public${route}${file}`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}`).size).toBeLessThanOrEqual(120_000);
    }
  });
  it('has honest demo content: no prices, credentials, claims, software names or reviews', async () => {
    const mod = await import('../src/content/accounts-demo');
    const { accountsDemo, tabs, services, records } = mod;
    expect(tabs.map((t) => t.label)).toEqual(['Receipts', 'Bank', 'Sales', 'Wages', 'Tax']);
    expect(services).toHaveLength(7);
    expect(records.map((r) => r.source)).toEqual(['box', 'stack', 'tablet', 'single']);
    // A number from Ofcom's drama range, as the brief asks.
    expect(accountsDemo.phone.tel).toBe('01632960123');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'what', 'layers', 'sort', 'card', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'what', 'layers', 'sort', 'call'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked or sent.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="19">');
    // No document upload of any kind.
    expect(page).not.toMatch(/type="file"|upload/i);
    // Every booking button opens the one flow.
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(2);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!sort)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|free consultation|\bsav(e|es|ing|ings)\b|refund|penalt|guarantee|chartered|\bACCA\b|ICAEW|\bAAT\b|CIMA|regulated|HMRC approved|Xero|QuickBooks|\bSage\b|FreeAgent|peace of mind|maximi[sz]e|tax-efficient|deadline|\d%|your \w+ here|example|award|testimonial/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|next level|take the stress out|focus on what you do best|number crunching/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero', () => {
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    const runtime = ['page', 'controller', 'scene', 'flat']
      .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
      .join('\n');
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
  });
});

describe('3D carpenter and joiner demonstration', () => {
  const joinery = threeDTemplates.find((t) => t.id === 'joinery-20')!;
  const route = joinery.route;
  it('takes the next globally unique number and joins the 3D gallery', () => {
    expect(Number(joinery.id.split('-').at(-1))).toBe(20);
    expect(route).toBe('/templates/website/3d/joinery-20/');
  });
  it('ships lightweight posters, close-ups and CC0 wood textures', () => {
    const posters = ['preview', 'hero', 'tenon', 'dovetail'];
    for (const id of ['alcove', 'wardrobe', 'table', 'seat', 'bookcase']) posters.push('piece-' + id, 'layers-' + id);
    for (const file of posters) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(120_000);
    }
    // Phones get the 512px textures; nothing over 1K ships.
    for (const wood of ['oak', 'walnut', 'ash', 'cherry'])
      for (const size of [512, 1024]) expect(statSync(`public${route}wood/${wood}-${size}.webp`).size).toBeLessThanOrEqual(100_000);
    expect(readFileSync(`src/pages${route}_runtime/wood.ts`, 'utf8')).toMatch(/CC0, Poly Haven/);
  });
  it('has honest demo content: no prices, lead times, guarantees, claims or reviews', async () => {
    const mod = await import('../src/content/joinery-demo');
    const { joineryDemo, pieces, woods, paints, finishes, handles } = mod;
    expect(pieces.map((p) => p.id)).toEqual(['alcove', 'wardrobe', 'table', 'seat', 'bookcase']);
    expect(woods.map((w) => w.id)).toEqual(['oak', 'walnut', 'ash', 'cherry', 'painted']);
    expect(paints).toHaveLength(6);
    expect(finishes.map((f) => f.id)).toEqual(['oiled', 'waxed', 'lacquered', 'painted']);
    expect(handles.map((h) => h.id)).toEqual(['none', 'knob', 'bar', 'cutout']);
    // A number from Ofcom's drama range, as the brief asks.
    expect(joineryDemo.phone.tel).toBe('01632960123');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'work', 'layers', 'make', 'ticket', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'work', 'layers', 'make']) expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="20">');
    // The demo photo never leaves the device.
    expect(page).toContain('Nothing is uploaded or sent.');
    expect(page).not.toMatch(/<form[^>]*action=|fetch\(|XMLHttpRequest/);
    // Every booking button opens the one flow.
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(3);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!make)/);
    const runtime = ['page', 'controller', 'scene', 'flat', 'pieces']
      .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
      .join('\n');
    expect(runtime).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|FormData/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|free quote|quotation|lead time|\d+\s*weeks?\b|guarantee|warrant|insured|insurance|qualified|city (&|and) guilds|\bFSC\b|sustainab|eco-|eco friendly|reclaimed|\bawards?\b|testimonial|\breviews?\b|\d+ years|since \d{4}|your \w+ here|\bexample/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|bespoke solutions|crafted with passion|timeless elegance|attention to detail|second to none|next level/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero and ticket', () => {
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    expect(page).toMatch(/data-ticket[^>]*>[\s\S]*data-business/);
    const runtime = ['page', 'controller', 'scene', 'flat']
      .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
      .join('\n');
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    // The maker's mark burnt into the wood follows the name.
    expect(runtime).toMatch(/setMark\(/);
  });
});

describe('3D graphic designer and video editor demonstration', () => {
  const design = threeDTemplates.find((t) => t.id === 'design-21')!;
  const route = design.route;
  const runtimeFiles = ['page', 'controller', 'scene', 'flat', 'studio', 'paint', 'reel', 'brand', 'brief', 'timeline', 'fonts'];
  const runtime = () =>
    runtimeFiles.map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8')).join('\n');
  it('takes the next globally unique number and joins the 3D gallery', () => {
    expect(Number(design.id.split('-').at(-1))).toBe(21);
    expect(route).toBe('/templates/website/3d/design-21/');
  });
  it('ships a light poster, licensed fonts and no video or audio files', () => {
    for (const file of ['preview', 'hero']) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(120_000);
    }
    for (const font of ['syne', 'geist', 'fredoka', 'space-grotesk', 'dm-serif-display', 'caveat'])
      expect(existsSync(`public${route}fonts/OFL-${font}.txt`)).toBe(true);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
    // The clip on the block is drawn on a canvas: nothing to download, nothing to hear.
    expect(runtime()).not.toMatch(/<video|<audio|new Audio|AudioContext|\.mp4|\.webm|\.mp3/);
  });
  it('has honest demo content: no prices, timelines, claims, clients, reviews or reach', async () => {
    const mod = await import('../src/content/design-demo');
    const brand = await import("../src/pages/templates/website/3d/design-21/_runtime/brand");
    const { designDemo, services, layers } = mod;
    expect(services.design).toHaveLength(6);
    expect(services.video).toHaveLength(7);
    expect(layers.map(([name]) => name)).toEqual(['Idea', 'Mark', 'Type', 'Colour', 'Motion', 'How it’s used']);
    expect(brand.palettes).toHaveLength(6);
    expect(Object.keys(brand.typeStyles)).toHaveLength(4);
    // Every palette pairs ink and ground, and every fill with its text, at AA.
    for (const p of brand.palettes) {
      expect(brand.contrast(p.ink.hex, p.bg.hex)).toBeGreaterThanOrEqual(7);
      for (const fill of [p.main, p.second, p.pop])
        expect(brand.contrast(fill.hex, brand.onColour(fill.hex, p))).toBeGreaterThanOrEqual(4.5);
    }
    // A number from Ofcom's drama range, as the brief asks.
    expect(designDemo.phone.tel).toBe('01632960123');
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    for (const hook of ['hero', 'services', 'layers', 'shape', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'services', 'layers', 'shape']) expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked or sent.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toContain('name="robots"');
    expect(page).toContain('<DemoStrip number="21">');
    expect(page).toContain('and online');
    expect(page).not.toMatch(/<form[^>]*action=|fetch\(|XMLHttpRequest/);
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(4);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!shape)/);
    expect(runtime()).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|FormData/);
    // Words people read: the page (without link targets), the content file and
    // everything drawn on the block's faces.
    const names = brand.palettes.flatMap((p: { name: string; bg: { name: string }; ink: { name: string }; main: { name: string }; second: { name: string }; pop: { name: string } }) => [p.name, p.bg.name, p.ink.name, p.main.name, p.second.name, p.pop.name]);
    const words = JSON.stringify(mod) + JSON.stringify(brand.bizInfo) + JSON.stringify(names);
    const content = page.replace(/href="[^"]*"/g, '') + words;
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bquote|turnaround|\d+\s*(hours?|days?|weeks?)\b|guarantee|\bawards?\b|testimonial|\breviews?\b|\bclients?\b|portfolio|case stud|\bviews\b|followers|engagement|go viral|subscribers|\d+ years|since \d{4}|\bprint|\bexample/i,
    );
    expect(words).not.toMatch(/\bpop\b/i);
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|crafted with passion|bring your vision|next level|stand out from the crowd|in today's|cutting-edge|tiktok|instagram|facebook/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero and brief', () => {
    const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    expect(page).toMatch(/data-brief [\s\S]*data-business/);
    expect(runtime()).not.toMatch(/name-dialog|showModal|#change-name/);
    // The visitor's own block starts as "Your Business", apart from the studio's name.
    expect(runtime()).toMatch(/name: 'Your Business'/);
  });
});

describe('wedding supplier demonstration content', () => {
  const wedding = motionTemplates.find((t) => t.id === 'wedding-09')!;
  it('keeps its globally unique suffix and ships its own scripts', () => {
    const suffixes = allTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(suffixes.length);
    expect(Number(wedding.id.split('-').at(-1))).toBe(9);
    for (const file of ['identity.js', 'motion.js'])
      expect(existsSync(`public${wedding.route}${file}`)).toBe(true);
  });
  it('gives every supplier preset complete example copy, matched by keyword', async () => {
    const { presets, supplierTypes } = await import('../src/content/wedding-demo');
    expect([...supplierTypes]).toEqual(['photographer', 'florist', 'cakes']);
    for (const key of supplierTypes) {
      const preset = presets[key];
      expect(preset.hero.tagline.length).toBeGreaterThan(20);
      expect(preset.scene.steps).toHaveLength(3);
      expect(preset.gallery).toHaveLength(6);
      expect(preset.packages).toHaveLength(3);
      for (const item of preset.packages) expect(item.price).toBe('Enquire');
      expect(preset.process).toHaveLength(4);
      expect(preset).not.toHaveProperty('reviews');
      const faqs = preset.faqs.map(([q, a]) => q + ' ' + a).join(' ');
      for (const topic of [/travel|deliver/i, /deposit/i, /available/i])
        expect(faqs).toMatch(topic);
    }
    expect(presets.florist.faqs.map((f) => f.join(' ')).join(' ')).toMatch(/season/i);
    expect(presets.cakes.faqs.map((f) => f.join(' ')).join(' ')).toMatch(/dietary/i);
    // The same first-match rule as identity.js; unknown types keep the photographer copy.
    const presetFor = (type: string) =>
      (Object.keys(presets) as (keyof typeof presets)[]).find((key) =>
        new RegExp(presets[key].match, 'i').test(type),
      ) || 'photographer';
    for (const [type, key] of [
      ['photographer', 'photographer'],
      ['Wedding Photography', 'photographer'],
      ['florist', 'florist'],
      ['Flowers', 'florist'],
      ['cakes', 'cakes'],
      ['Cake maker', 'cakes'],
      ['BAKERY', 'cakes'],
      ['Videographer', 'photographer'],
      ['DJ', 'photographer'],
    ])
      expect(presetFor(type), type).toBe(key);
  });
  it('labels samples, includes supplier essentials and makes no invented claims', async () => {
    const { weddingDemo, presets, allergenLine, THEME } =
      await import('../src/content/wedding-demo');
    const source = readFileSync('src/content/wedding-demo.ts', 'utf8');
    expect(
      source.startsWith('// Change these hex codes, save, and the whole template recolours.'),
    ).toBe(true);
    // The Instagram and Pinterest placeholder links live in their own component.
    const page =
      readFileSync(`src/pages${wedding.route}index.astro`, 'utf8') +
      readFileSync('src/components/templates/WeddingSocialLinks.astro', 'utf8');
    for (const hook of ['hero', 'services', 'gallery', 'motion', 'demo', 'reviews', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const text of [
      'data-sample-price',
      'Example package ·',
      'Your own customer feedback can appear here.',
      'Your own photos go here.',
      'This is where couples would check availability and send an enquiry on your finished',
      'Demo only — nothing is sent.',
      'Talk to FinTaxTech',
      'Picture your business here?',
      'data-social="instagram"',
      'data-social="pinterest"',
      'Your Instagram and Pinterest go here',
      'MEET US',
      'example: booked',
    ])
      expect(page).toContain(text);
    expect(weddingDemo.badge).toBe('Now booking 2027 weddings · example');
    expect(allergenLine).toBe(
      'Ask about allergens and dietary requirements — your baker will confirm.',
    );
    const css = readFileSync(`public${wedding.route}styles.css`, 'utf8');
    for (const hex of Object.values(THEME)) expect(css.toLowerCase()).not.toContain(hex);
    const content = page + JSON.stringify(weddingDemo) + JSON.stringify(presets);
    expect(content).not.toMatch(
      /guaranteed|perfect day|award|featured in|as seen in|allergen.free|nut.free|certified|accredited|insured|(?<!\d)\d{1,3}\+? (?:happy )?(?:weddings|couples)|hundreds of|partner/i,
    );
  });
});

describe('motion template link previews', () => {
  // Crawlers ignore ?name=, so previews must never show the demo's own business.
  it('use a neutral title, description and 1200×630 image with no demo business name', async () => {
    const { templateSocial } = await import('../src/content/templates');
    const demoNames: Record<string, string> = {
      'barber-01': (await import('../src/content/barber-demo')).barberDemo.defaultName,
      'tailoring-02': (await import('../src/content/tailoring-demo')).tailoringDemo.name,
      'automotive-03': (await import('../src/content/automotive-demo')).automotiveDemo.name,
      'cleaning-04': (await import('../src/content/cleaning-demo')).cleaningDemo.name,
      'gym-06': (await import('../src/content/gym-demo')).gymDemo.name,
      'consultant-07': (await import('../src/content/consultant-demo')).consultantDemo.name,
      'beauty-08': (await import('../src/content/beauty-demo')).beautyDemo.name,
      'wedding-09': (await import('../src/content/wedding-demo')).weddingDemo.name,
      'plumbing-10': (await import('../src/content/plumbing-demo')).plumbingDemo.name,
    };
    expect(motionTemplates.map((t) => t.id)).toEqual(Object.keys(demoNames));
    for (const template of motionTemplates) {
      const social = templateSocial(template);
      expect(template.seoTitle).toBe(`${template.trade} Website Template, Animated | FinTaxTech`);
      expect(template.seoTitle.length).toBeLessThan(60);
      expect(seoPages[template.route].title).toBe(template.seoTitle);
      expect(social.description).toBe(
        'Preview a website made for your business. Designed by FinTaxTech.',
      );
      for (const text of [
        template.seoTitle,
        template.seoDescription,
        social.alt,
        social.description,
      ])
        expect(text, template.id).not.toContain(demoNames[template.id]);
      const png = readFileSync(`public${social.image}`);
      expect(png.subarray(1, 4).toString()).toBe('PNG');
      expect([png.readUInt32BE(16), png.readUInt32BE(20)], template.id).toEqual([1200, 630]);
      expect(png.length).toBeLessThan(150_000);
      const page = readFileSync(`src/pages${template.route}index.astro`, 'utf8');
      expect(page).toContain('templateSocial(');
      expect(page).not.toContain('template.preview.alt');
    }
  });
});

describe('placeholder website template', () => {
  it('registers a tracked, noindex demo with its own gallery and category card', async () => {
    const { placeholderTemplates, placeholderGallery, galleryTemplates, websiteCategories } =
      await import('../src/content/templates');
    const [template] = placeholderTemplates;
    expect(template.id).toBe('placeholder-11');
    // Suffixes stay unique across every category.
    const suffixes = galleryTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(galleryTemplates.length);
    expect(template.route).toBe(`${placeholderGallery.route}${template.id}/`);
    expect(existsSync(`src/pages${template.route}index.astro`)).toBe(true);
    expect(existsSync(`src/pages${placeholderGallery.route}index.astro`)).toBe(true);
    for (const file of ['app.js', 'identity.js', 'styles.css', 'preview.webp'])
      expect(existsSync(`public${template.route}${file}`)).toBe(true);
    expect(statSync(`public${template.preview.src}`).size).toBeLessThan(200_000);
    expect(indexablePaths.filter((p) => p === placeholderGallery.route)).toHaveLength(1);
    expect(indexablePaths).not.toContain(template.route);
    expect(seoPages[template.route]).toMatchObject({ noindex: true, nofollow: true });
    expect(websiteCategories.map((c) => c.featuredId)).toContain(template.id);
    // The template website brief still offers only the full-site designs.
    expect(allTemplates.map((t) => t.id)).not.toContain(template.id);
  });

  it('shows the package scope with example contact details and no invented claims', async () => {
    const { placeholderDemo: c, THEME } = await import('../src/content/placeholder-demo');
    const { placeholderTemplates } = await import('../src/content/templates');
    const { templatePalettes } = await import('../src/content/template-palettes');
    expect(templatePalettes['placeholder-11']).toMatchObject(THEME);
    const { company } = await import('../src/content/site');
    expect(c.email).toBe(company.email);
    expect(c.phone.international).toBe('447442906018');
    expect(c.footnote).toContain('Example business');
    expect(c.footnote).toContain('reach FinTaxTech');
    const page = readFileSync(`src/pages${c.route}index.astro`, 'utf8');
    for (const hook of [
      'data-business',
      'data-tagline',
      'data-email',
      'data-whatsapp',
      'data-call',
      'data-phone',
      'data-edit',
    ])
      expect(page).toContain(hook);
    expect(page).toContain('https://wa.me/${c.phone.international}');
    expect(page).toContain('tel:+${c.phone.international}');
    expect(page).toContain('mailto:${c.email}');
    expect(page).toContain('noindex,nofollow');
    expect(page.match(/<h1/g)).toHaveLength(1);
    const text = JSON.stringify(c) + JSON.stringify(placeholderTemplates);
    expect(text).not.toMatch(/£|award|trusted by|years of experience|\d+\s?reviews/i);
    // Link previews are read before ?name= applies, so they name no business.
    for (const value of [placeholderTemplates[0].seoTitle, placeholderTemplates[0].seoDescription])
      expect(value).not.toContain(c.name);
    const identity = readFileSync(`public${c.route}identity.js`, 'utf8');
    expect(identity).not.toMatch(/innerHTML|localStorage|sessionStorage|fetch\(/);
  });
});

describe('landing page website template', () => {
  it('registers a tracked, noindex demo with its own gallery and category card', async () => {
    const {
      landingTemplates,
      landingGallery,
      galleryTemplates,
      websiteCategories,
      placeholderRedirect,
    } = await import('../src/content/templates');
    const [template] = landingTemplates;
    expect(template.id).toBe('landing-12');
    const suffixes = galleryTemplates.map((t) => Number(t.id.split('-').at(-1)));
    expect(new Set(suffixes).size).toBe(galleryTemplates.length);
    expect(template.route).toBe(`${landingGallery.route}${template.id}/`);
    for (const file of ['app.js', 'identity.js', 'styles.css', 'preview.webp'])
      expect(existsSync(`public${template.route}${file}`)).toBe(true);
    expect(statSync(`public${template.preview.src}`).size).toBeLessThan(200_000);
    expect(indexablePaths.filter((p) => p === landingGallery.route)).toHaveLength(1);
    expect(seoPages[template.route]).toMatchObject({ noindex: true, nofollow: true });
    expect(websiteCategories.map((c) => c.featuredId)).toContain(template.id);
    expect(allTemplates.map((t) => t.id)).not.toContain(template.id);
    // The placeholder's first address still leads to it.
    expect(seoPages[placeholderRedirect.route]).toMatchObject({
      canonical: placeholderRedirect.destination,
      noindex: true,
    });
  });

  it('covers the package scope, contacts FinTaxTech and marks the business as an example', async () => {
    const { landingDemo: c, THEME } = await import('../src/content/landing-demo');
    const { placeholderDemo } = await import('../src/content/placeholder-demo');
    const { templatePalettes } = await import('../src/content/template-palettes');
    expect(templatePalettes['landing-12']).toMatchObject(THEME);
    expect(c.phone).toEqual(placeholderDemo.phone);
    expect(c.footer.note).toContain('Example business');
    expect(c.services.note).toContain('Example services');
    const page = readFileSync(`src/pages${c.route}index.astro`, 'utf8');
    // Headline and call to action, introduction, services, and contact.
    for (const hook of ['hero-title', 'id="about"', 'id="services"', 'id="contact"'])
      expect(page).toContain(hook);
    for (const link of [
      'tel:+${c.phone.international}',
      'mailto:${c.email}',
      'https://wa.me/${c.phone.international}',
    ])
      expect(page).toContain(link);
    expect(page).toContain('noindex,nofollow');
    expect(page.match(/<h1/g)).toHaveLength(1);
    const text = JSON.stringify(c);
    expect(text).not.toMatch(
      /£|award|trusted by|years of experience|\d+\s?reviews|NICEIC|accredited/i,
    );
    const identity = readFileSync(`public${c.route}identity.js`, 'utf8');
    expect(identity).not.toMatch(/innerHTML|localStorage|sessionStorage|fetch\(/);
  });
});

describe('3D roofer demonstration', () => {
  const roofing = threeDTemplates.find((t) => t.id === 'roofing-22')!;
  const route = roofing.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtime = ['page', 'controller', 'scene', 'sketch', 'views', 'faults', 'rain']
    .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
    .join('\n');
  it('takes the next globally unique number, joins the 3D gallery and is open to search', () => {
    expect(Number(roofing.id.split('-').at(-1))).toBe(22);
    expect(route).toBe('/templates/website/3d/roofing-22/');
    expect(roofing.noindex).toBeUndefined();
    expect(indexablePaths.filter((path) => path === route)).toHaveLength(1);
  });
  it('ships a light still for every roof, fault and layer view, and licensed fonts', () => {
    const files = ['preview', 'hero', 'hero-s', 'card', 'window'];
    for (const kind of ['slate', 'tile', 'flat']) files.push(`${kind}-rain`, `${kind}-sun`, `layers-${kind}`);
    for (const fault of ['slip', 'gutter', 'flashing', 'moss']) files.push(`${fault}-before`, `${fault}-after`);
    for (const file of files) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(135_000);
    }
    for (const font of ['dela-gothic-one', 'work-sans', 'covered-by-your-grace'])
      expect(existsSync(`public${route}fonts/OFL-${font}.txt`), font).toBe(true);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
  });
  it('has honest demo content: no prices, promises, claims, schemes or brands', async () => {
    const mod = await import('../src/content/roofing-demo');
    expect(mod.services).toHaveLength(7);
    expect(mod.areas).toHaveLength(7);
    expect(mod.faults.map((f) => f.id)).toEqual(['slip', 'gutter', 'flashing', 'moss']);
    expect(mod.layers.flat.map((l) => l.id)).toEqual(['membrane', 'insulation', 'vapour', 'deck', 'joists']);
    // Calls, WhatsApp and email reach FinTaxTech.
    expect(mod.roofingDemo.phone).toEqual({
      display: '+44 7442 906018',
      tel: '+447442906018',
      international: '447442906018',
    });
    expect(mod.roofingDemo.email).toBe('ask@fintaxtech.co.uk');
    for (const hook of ['hero', 'services', 'layers', 'book', 'card', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'services', 'layers', 'book']) expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('Nothing is uploaded.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).toContain('<DemoStrip number="22">');
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page + runtime).not.toMatch(/fetch\(|XMLHttpRequest|sendBeacon|FormData/);
    // Every booking button opens the one flow.
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(3);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!book)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|free (quote|survey)|24\/7|same day|\bhours\b|guarantee|warrant|insur(ed|ance)|accredited|approved|\bawards?\b|\breviews?\b|\d+ years|since \d{4}|storm-proof|never leak|your \w+ here|\bexample/i,
    );
    expect(content).not.toMatch(
      /NFRC|CompetentRoofer|TrustMark|Which\?|Checkatrade|Velux|Marley|Redland|Sandtoft|Firestone/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|trusted experts|solutions|peace of mind|no job too small|second to none|next level|look no further/i,
    );
  });
  it('never opens the name dialog by itself and personalises the hero, sign and slate', () => {
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/class="lead">\s*<strong data-business>/);
    expect(page).toMatch(/data-card[^>]*>[\s\S]*data-business/);
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    expect(runtime).toMatch(/setName\(/);
  });
});

describe('3D dog groomer demonstration', () => {
  const grooming = threeDTemplates.find((t) => t.id === 'grooming-23')!;
  const route = grooming.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtime = ['page', 'grooms', 'controller', 'scene', 'fur', 'dog', 'volumes', 'worker', 'workshop', 'views', 'sketch', 'memory']
    .map((f) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8'))
    .join('\n');
  it('takes the next globally unique number, joins the 3D gallery and is open to search', () => {
    expect(Number(grooming.id.split('-').at(-1))).toBe(23);
    expect(route).toBe('/templates/website/3d/grooming-23/');
    expect(grooming.noindex).toBeUndefined();
    expect(indexablePaths.filter((path) => path === route)).toHaveLength(1);
  });
  it('ships a light still for every coat and groom, and licensed fonts', () => {
    const files = ['preview', 'hero-s', 'knotted', 'bath', 'dry', 'trim', 'nails', 'ears', 'tidy', 'shed', 'puppy', 'strip', 'peek'];
    for (const coat of ['smooth', 'double', 'curly', 'wiry']) files.push(`${coat}-scruffy`, `${coat}-groomed`);
    for (const file of files) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(135_000);
    }
    for (const font of ['sour-gummy', 'wix-madefor-text', 'gochi-hand'])
      expect(existsSync(`public${route}fonts/OFL-${font}.txt`), font).toBe(true);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
  });
  it('has honest demo content: no prices, promises, health claims, breeds or stock phrases', async () => {
    const mod = await import('../src/content/grooming-demo');
    expect(mod.services).toHaveLength(7);
    expect(mod.stages.map((s) => s.id)).toEqual(['bath', 'dry', 'trim', 'nails', 'ears', 'finish']);
    expect(mod.coats.map((c) => c.id)).toEqual(['smooth', 'double', 'curly', 'wiry']);
    expect(mod.colours).toHaveLength(6);
    // Calls, WhatsApp and email reach FinTaxTech.
    expect(mod.groomingDemo.phone).toEqual({
      display: '07442 906018',
      tel: '07442906018',
      international: '447442906018',
    });
    expect(mod.groomingDemo.email).toBe('ask@fintaxtech.co.uk');
    for (const hook of ['hero', 'grooms', 'layers', 'book', 'tag', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'grooms', 'included', 'book', 'peek'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).toContain('<DemoStrip number="23">');
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page.match(/data-book/g)!.length).toBeGreaterThanOrEqual(3);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!book)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bfree\b|same day|\bminutes\b|\bhours\b|guarantee|insur(ed|ance)|accredited|qualified|certified|\bawards?\b|\breviews?\b|\d+ years|since \d{4}|your \w+ here|\bexample|01632/i,
    );
    expect(content).not.toMatch(
      /stress-free|fear-free|cage-free|calming|natural|organic|medicated|\bvets?\b|allerg|\bskin\b|\bteeth\b|\bflea|gland/i,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|pamper|fur baby|like family|home from home|second to none|next level|look no further/i,
    );
  });
  it('keeps the last booking on this device only', () => {
    expect(page + runtime).not.toMatch(/XMLHttpRequest|sendBeacon|FormData/);
    // The one request is the studio light picture.
    expect((page + runtime).match(/fetch\(/g)).toHaveLength(1);
    const memory = readFileSync(`src/pages${route}_runtime/memory.ts`, 'utf8');
    expect(memory.match(/localStorage/g)!.length).toBeLessThanOrEqual(memory.match(/try \{/g)!.length);
    expect(page).toContain('We only remember it on this device.');
  });
  it('never opens the name dialog by itself and personalises the tag and bandana', () => {
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/data-tag[^>]*>[\s\S]*data-business/);
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    expect(runtime).toMatch(/setWords\(/);
  });
});

describe('3D electrician demonstration', () => {
  const electrical = threeDTemplates.find((t) => t.id === 'electrical-24')!;
  const route = electrical.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const read = (f: string) => readFileSync(`src/pages${route}_runtime/${f}.ts`, 'utf8');
  const runtime = [
    'page',
    'acts',
    'circuits',
    'controller',
    'home',
    'light',
    'map',
    'memory',
    'mini',
    'old',
    'parts',
    'prints',
    'scene',
    'views',
  ]
    .map(read)
    .join('\n');
  it('takes the next globally unique number, joins the 3D gallery and is open to search', () => {
    expect(Number(electrical.id.split('-').at(-1))).toBe(24);
    expect(route).toBe('/templates/website/3d/electrical-24/');
    expect(electrical.noindex).toBeUndefined();
    expect(indexablePaths.filter((path) => path === route)).toHaveLength(1);
  });
  it('ships a light still for every state of the board, and licensed fonts', () => {
    for (const file of ['preview', 'hero-s', 'closed', 'tripped', 'open', 'ev', 'old', 'inside']) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(135_000);
    }
    const fonts = readdirSync(`public${route}fonts`);
    expect(fonts.filter((f) => f.startsWith('OFL-'))).toHaveLength(3);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
  });
  it('has honest demo content: no prices, promises, schemes, brands or DIY advice', async () => {
    const mod = await import('../src/content/electrical-demo');
    expect(mod.services.map((s) => s.id)).toEqual([
      'fault',
      'upgrade',
      'rewire',
      'sockets',
      'ev',
      'eicr',
      'outdoor',
    ]);
    expect(mod.parts).toHaveLength(8);
    // Calls, WhatsApp and email reach FinTaxTech.
    expect(mod.electricalDemo.phone).toEqual({
      display: '07442 906018',
      tel: '07442906018',
      international: '447442906018',
    });
    expect(mod.electricalDemo.email).toBe('ask@fintaxtech.co.uk');
    for (const hook of ['hero', 'work', 'inside', 'book', 'chart', 'contact'])
      expect(page).toContain(`data-capture="${hook}"`);
    for (const anchor of ['hero', 'work', 'inside', 'book'])
      expect(page).toContain(`data-anchor="${anchor}"`);
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).toContain('<DemoStrip number="24">');
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!book)/);
    const content = page + JSON.stringify(mod);
    expect(content).toContain(
      'If anything is sparking, smoking or smells of burning, keep clear and call us now. If there’s a fire, call 999.',
    );
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bfree\b|24\/7|same day|emergency|\bminutes\b|\bhours\b|guarantee|warrant|insur(ed|ance)|accredited|approved|registered|qualified|certified|\bawards?\b|\breviews?\b|\d+ years|since \d{4}|your \w+ here|\bexample|01632/i,
    );
    expect(content).not.toMatch(
      /NICEIC|NAPIT|ELECSA|Part P\b|18th|BS ?7671|TrustMark|Checkatrade|\bgrants?\b|OZEV|Zappi|Ohme|Tesla|Pod Point|Hager|Wylex|Schneider|\bMK\b|legally|must have/,
    );
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|powering|peace of mind|no job too small|trusted|second to none|next level|look no further|reset (it|the)/i,
    );
  });
  it('keeps the last property on this device only', () => {
    expect(page + runtime).not.toMatch(/XMLHttpRequest|sendBeacon|FormData|fetch\(/);
    const memory = read('memory');
    expect(memory.match(/localStorage/g)!.length).toBeLessThanOrEqual(
      memory.match(/try \{/g)!.length,
    );
    expect(page).toContain('We remember the address on this device only.');
  });
  it('never opens the name dialog by itself and prints the name on the door and chart', () => {
    expect(page).toContain('src="/templates/website/3d/_shared/name-dialog.js"');
    expect(page).toMatch(/data-chart[\s\S]*data-business/);
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    expect(runtime).toMatch(/setName\(/);
  });
});

describe('3D photographer demonstration', () => {
  const photography = threeDTemplates.find((t) => t.id === 'photography-25')!;
  const route = photography.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtime = readdirSync(`src/pages${route}_runtime`)
    .filter((f) => f.endsWith('.ts'))
    .map((f) => readFileSync(`src/pages${route}_runtime/${f}`, 'utf8'))
    .join('\n');
  it('takes the next globally unique number, joins the 3D gallery and is open to search', () => {
    expect(Number(photography.id.split('-').at(-1))).toBe(25);
    expect(route).toBe('/templates/website/3d/photography-25/');
    expect(photography.noindex).toBeUndefined();
    expect(indexablePaths.filter((path) => path === route)).toHaveLength(1);
  });
  it('credits every photo it ships, with a source and a licence', async () => {
    const { photos } = await import('../src/content/photography-demo');
    const credits = readFileSync(`public${route}CREDITS.md`, 'utf8');
    const files = readdirSync(`public${route}photos`).filter((f) => f !== 'strip.webp');
    expect(files).toHaveLength(Object.keys(photos).length * 2);
    for (const [id, photo] of Object.entries(photos)) {
      expect(photo.alt.length, id).toBeGreaterThan(15);
      for (const size of ['s', 'l']) expect(files).toContain(`${id}-${size}.webp`);
      const row = credits.split('\n').find((line) => line.startsWith(`| ${id} |`));
      expect(row, id).toMatch(/https:\/\//);
      expect(row, id).toMatch(/licen[cs]e/i);
    }
  });
  it('ships a light still for every lens, and licensed fonts', () => {
    for (const file of ['preview', 'camera-hero-s', 'camera-portrait', 'camera-zoom', 'camera-macro', 'camera-wide', 'camera-back', 'lens-apart']) {
      expect(statSync(`public${route}${file}.webp`).size).toBeGreaterThan(1000);
      expect(statSync(`public${route}${file}.webp`).size).toBeLessThanOrEqual(80_000);
    }
    expect(readdirSync(`public${route}fonts`).filter((f) => f.endsWith('.txt'))).toHaveLength(3);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
  });
  it('has honest demo content: no prices, promises, brands or stock phrases', async () => {
    const mod = await import('../src/content/photography-demo');
    expect(mod.shoots.map((s) => s.id)).toEqual(['portraits', 'family', 'headshots', 'wedding', 'event', 'product', 'food', 'property']);
    expect(mod.parts).toHaveLength(6);
    expect(mod.photographyDemo.phone).toEqual({
      display: '07442 906018',
      tel: '07442906018',
      international: '447442906018',
    });
    expect(mod.photographyDemo.email).toBe('ask@fintaxtech.co.uk');
    expect(page).toContain('Demo: nothing is booked.');
    expect(page).toContain('Sample photos for demonstration, used under their licences.');
    expect(page).toContain('<p>{websiteDemoNotice}</p>');
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page).not.toMatch(/data-book[^>]*href="#(?!plan)/);
    const content = page + JSON.stringify(mod);
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bpackages?\b|\bfree\b|same day|\bdays\b|\bweeks\b|guarantee|insur(ed|ance)|accredited|qualified|\bawards?\b|\bpublished\b|featured in|\d+ years|since \d{4}|\bprints?\b|\balbums?\b|\bframing\b|\bexample|01632/i,
    );
    expect(content).not.toMatch(/Canon|Nikon|Sony|Fujifilm|Leica|Hasselblad|Sigma|Tamron|Zeiss/);
    expect(content).not.toMatch(
      /elevate|unleash|seamless|journey|capturing|precious|last a lifetime|through my lens|passionate|second to none|next level/i,
    );
  });
  it('keeps the last booking on this device only and never opens the name dialog', () => {
    expect(page + runtime).not.toMatch(/XMLHttpRequest|sendBeacon|FormData|fetch\(/);
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
  });
});
describe('3D dental practice demonstration', () => {
  const dental = threeDTemplates.find((t) => t.id === 'dental-26')!;
  const route = dental.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtimeFiles = Object.fromEntries(
    readdirSync(`src/pages${route}_runtime`)
      .filter((f) => f.endsWith('.ts'))
      .map((f) => [f, readFileSync(`src/pages${route}_runtime/${f}`, 'utf8')]),
  );
  const runtime = Object.values(runtimeFiles).join('\n');
  it('takes the next globally unique number, joins the 3D gallery and stays out of search', () => {
    expect(Number(dental.id.split('-').at(-1))).toBe(26);
    expect(route).toBe('/templates/website/3d/dental-26/');
    expect(dental.noindex).toBe(true);
    expect(indexablePaths).not.toContain(route);
  });
  it('ships a light still for every treatment and both layer passes, and licensed files', async () => {
    const { treatments } = await import('../src/content/dental-demo');
    const stills = ['preview', 'still-rest', 'apart-tooth', 'apart-implant', ...treatments.map((t) => `still-${t.show}`)];
    for (const file of stills) {
      const { size } = statSync(`public${route}${file}.webp`);
      expect(size, file).toBeGreaterThan(1000);
      expect(size, file).toBeLessThanOrEqual(80_000);
    }
    expect(statSync(`public${route}tooth.bin`).size).toBeLessThanOrEqual(260_000);
    expect(readdirSync(`public${route}fonts`).filter((f) => f.endsWith('.txt'))).toHaveLength(2);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
    const credits = readFileSync(`public${route}CREDITS.md`, 'utf8');
    expect(credits).toMatch(/Poly Haven/);
    expect(credits).toMatch(/CC0/);
  });
  it('follows the healthcare advertising rules', async () => {
    const mod = await import('../src/content/dental-demo');
    expect(mod.treatments).toHaveLength(8);
    expect(mod.layers.map(([id]) => id)).toEqual(['enamel', 'dentine', 'pulp', 'root', 'gum', 'bone']);
    expect(mod.implantLayers.map(([id]) => id)).toEqual(['crown', 'abutment', 'post', 'bone']);
    expect(mod.TALK).toBe('We’ll talk through options and risks at your appointment.');
    expect(mod.treatments.find((t) => t.id === 'whitening')!.line).toContain(
      'Whitening isn’t suitable for everyone; we’ll check at your appointment.',
    );
    expect(mod.EMERGENCY).toBe(
      'Dental pain? Book the earliest slot below or call us. If you have swelling that affects your breathing or swallowing, or bleeding that won’t stop, call 999 or go to A&E. Out of hours, call NHS 111.',
    );
    for (const words of [
      'Demo: nothing is booked.',
      'Fictional practice for demonstration. Not a real dental practice, and nothing here is medical advice.',
      'Example opening hours',
      'We’ll ask about your health privately at your visit.',
    ])
      expect(page.replace(/\s+/g, ' ')).toContain(words);
    const content = (page + JSON.stringify(mod) + runtimeFiles['page.ts'] + runtimeFiles['plan.ts']).replace(/step-free/gi, '');
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bfree\b|\bfinance\b|0%|pain-?free|painless|won.t feel|guarantee|permanent|\bbest\b|\bleading\b|\bawards?\b|award-|specialist|consultant|cosmetic dentist|\bGDC\b|\bCQC\b|\bBDA\b|sedation|botox|anti-wrinkle|before and after|01632/i,
    );
    expect(content).not.toMatch(/Invisalign|\bZoom\b|Enlighten|Straumann|Nobel/);
    expect(content).not.toMatch(/\bNHS\b(?! 111)/);
    expect(content).not.toMatch(
      /dream smile|smile makeover|hollywood|state-of-the-art|cutting-edge|world-class|second to none|next level|elevate|unleash|seamless|journey/i,
    );
  });
  it('asks for nothing about health, and sends nothing', () => {
    expect(page).not.toMatch(/<textarea|symptoms?|medication|medical history/i);
    expect(page).not.toMatch(/<form[^>]*action=/);
    // The only thing fetched is the model itself.
    expect(Object.keys(runtimeFiles).filter((f) => /fetch\(/.test(runtimeFiles[f]))).toEqual(['load.ts']);
    expect(page + runtime).not.toMatch(/XMLHttpRequest|sendBeacon|FormData|gtag|dataLayer/);
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
  });
  it('remembers only a first name, an appointment and a time of day', async () => {
    const memory = await import('../src/pages/templates/website/3d/dental-26/_runtime/memory');
    const saved = JSON.stringify({ name: 'Asha', type: 'checkup', time: 'morning', mobile: '07000' });
    expect(memory.parse(saved)).toMatchObject({ name: 'Asha', type: 'checkup', time: 'morning' });
    expect(JSON.stringify(memory.parse(saved))).not.toContain('07000');
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { setItem: (k: string, v: string) => store.set(k, v) });
    memory.remember({ ...memory.parse(saved)!, nervous: true, access: true });
    vi.unstubAllGlobals();
    expect([...store]).toEqual([
      ['dental-26-last', '{"name":"Asha","type":"checkup","time":"morning"}'],
    ]);
    for (const bad of [null, '', '{', '[]', '{"name":"","type":"checkup","time":"morning"}', '{"name":"A","type":"no","time":"morning"}', '{"name":"A","type":"checkup","time":"no"}'])
      expect(memory.parse(bad), String(bad)).toBeNull();
  });
  it('offers only days the practice is open, in the visitor’s own future', async () => {
    const { daysFor, slotsFor, earliest, empty, missing } = await import(
      '../src/pages/templates/website/3d/dental-26/_runtime/plan'
    );
    const now = new Date(2026, 11, 31, 20, 0);
    for (const time of ['morning', 'afternoon', 'evening'] as const)
      for (const day of daysFor(time, now)) {
        const on = new Date(day + 'T12:00');
        expect(on.getTime()).toBeGreaterThan(now.getTime());
        expect([0, 6]).not.toContain(on.getDay());
        if (time === 'evening') expect(on.getDay()).not.toBe(5);
      }
    for (const day of daysFor('saturday', now)) expect(new Date(day + 'T12:00').getDay()).toBe(6);
    expect(slotsFor('morning', daysFor('morning', now)[0]).length).toBeGreaterThan(0);
    expect(earliest(now)).toBeTruthy();
    expect(missing(empty(), 1, now)).toMatchObject({ at: 'been' });
  });
});
describe('3D optician demonstration', () => {
  const optical = threeDTemplates.find((t) => t.id === 'optical-27')!;
  const route = optical.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtimeFiles = Object.fromEntries(
    readdirSync(`src/pages${route}_runtime`)
      .filter((f) => /\.[jt]s$/.test(f))
      .map((f) => [f, readFileSync(`src/pages${route}_runtime/${f}`, 'utf8')]),
  );
  const runtime = Object.values(runtimeFiles).join('\n');
  it('takes the next globally unique number, joins the 3D gallery and stays out of search', () => {
    expect(Number(optical.id.split('-').at(-1))).toBe(27);
    expect(route).toBe('/templates/website/3d/optical-27/');
    expect(optical.noindex).toBe(true);
    expect(indexablePaths).not.toContain(route);
  });
  it('ships a light still for every frame, colour and service, and licensed files', async () => {
    const { services, shapes, finishes } = await import('../src/content/optical-demo');
    const all = [...finishes.acetate, ...finishes.metal];
    expect([shapes.length, finishes.acetate.length, finishes.metal.length]).toEqual([6, 6, 4]);
    const stills = [
      ...['preview', 'hero-start', 'hero', 'apart'],
      ...services.map((s) => `care-${s.id}`),
      ...shapes.flatMap((s) => all.map((f) => `frames/${s.id}-${f.id}`)),
    ];
    for (const file of stills) {
      const { size } = statSync(`public${route}${file}.webp`);
      expect(size, file).toBeGreaterThan(1000);
      expect(size, file).toBeLessThanOrEqual(80_000);
    }
    expect(readdirSync(`public${route}fonts`).filter((f) => f.endsWith('.txt'))).toHaveLength(2);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
    const credits = readFileSync(`public${route}CREDITS.md`, 'utf8');
    expect(credits).toMatch(/Poly Haven/);
    expect(credits).toMatch(/CC0/);
  });
  it('follows the healthcare advertising rules', async () => {
    const mod = await import('../src/content/optical-demo');
    expect(mod.services).toHaveLength(6);
    expect(mod.pairParts.map(([id]) => id)).toEqual(['front', 'pads', 'hinge', 'temple', 'lens', 'coats']);
    expect(mod.URGENT).toBe(
      'Sudden loss of vision, a painful red eye, or new flashes and floaters? Don’t wait for a routine appointment. Call NHS 111 or go to A&E.',
    );
    for (const words of [
      'Demo: nothing is booked.',
      'Website template by FinTaxTech. Fictional optician for demonstration. Not a real practice, and nothing here is medical advice.',
      'Example opening hours',
      'Picks are just ideas. We’ll help you find what suits you in person.',
      'Please bring your current glasses or contact lenses. We’ll ask about your eyes privately at your visit.',
      'We’ll tell you when your next one is due.',
    ])
      expect(page.replace(/\s+/g, ' ')).toContain(words);
    const content = (page + JSON.stringify(mod) + runtimeFiles['page.ts'] + runtimeFiles['plan.ts']).replace(
      /step-free/gi,
      '',
    );
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bfree\b|2 for 1|voucher|protect|blue light|\bstrain\b|headache|guarantee|better vision|\bGOC\b|registered|qualified|specialist|\bbest\b|\bawards?\b|01632|symptom/i,
    );
    expect(content).not.toMatch(
      /Ray-?Ban|Oakley|Transitions|Zeiss|Essilor|Varilux|Hoya|Acuvue|Specsavers|Vision Express|\bBoots\b/,
    );
    expect(content).not.toMatch(/\bNHS\b(?! 111)/);
    expect(content).not.toMatch(
      /round faces|face shape|see the world clearly|crystal clear|perfect pair|state-of-the-art|cutting-edge|second to none|next level|elevate|unleash|seamless|journey/i,
    );
  });
  it('asks for nothing about health, uses no camera, and sends nothing', () => {
    expect(page).not.toMatch(/<textarea|medication|medical history/i);
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page + runtime).not.toMatch(
      /XMLHttpRequest|sendBeacon|FormData|gtag|dataLayer|getUserMedia|mediaDevices/,
    );
    expect(runtimeFiles['page.ts'] + runtimeFiles['memory.ts'] + runtimeFiles['controller.ts']).not.toMatch(
      /fetch\(/,
    );
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    // The mobile number and email have no name, so nothing can read them by it.
    expect(page).toMatch(/<input id="mobile" type="tel"/);
    expect(page).toMatch(/<input id="email" type="email"/);
  });
  it('remembers only a first name, an appointment, a time of day and frame picks', async () => {
    const memory = await import('../src/pages/templates/website/3d/optical-27/_runtime/memory');
    const saved = JSON.stringify({
      name: 'Asha',
      type: 'exam',
      time: 'morning',
      mobile: '07000',
      picks: [
        ['round', 'honey', 'clear'],
        ['round', 'nonsense', 'clear'],
        'x',
        ['pilot', 'gold', 'reactive'],
        ['oval', 'black', 'grey'],
        ['square', 'rose', 'brown'],
      ],
    });
    const parsed = memory.parse(saved);
    expect(parsed.visit).toEqual({ name: 'Asha', type: 'exam', time: 'morning' });
    expect(parsed.picks.map((p) => p.shape)).toEqual(['round', 'pilot', 'oval']);
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    memory.remember({ visit: { ...parsed.visit!, mobile: '07000' } as never, picks: parsed.picks.slice(0, 1) });
    expect([...store]).toEqual([
      ['optical-27-last', '{"name":"Asha","type":"exam","time":"morning","picks":[["round","honey","clear"]]}'],
    ]);
    memory.remember({ visit: null, picks: [] });
    expect(store.size).toBe(0);
    vi.unstubAllGlobals();
    for (const bad of [null, '', '{', '[]', '3', '{"name":"","type":"exam","time":"morning"}', '{"name":"A","type":"no","time":"morning"}'])
      expect(memory.parse(bad), String(bad)).toEqual({ visit: null, picks: [] });
  });
  it('offers only days the shop is open, in the visitor’s own future', async () => {
    const { daysFor, slotsFor, empty, missing } = await import(
      '../src/pages/templates/website/3d/optical-27/_runtime/plan'
    );
    const now = new Date(2026, 11, 31, 20, 0);
    for (const time of ['morning', 'afternoon', 'saturday'] as const)
      for (const day of daysFor(time, now)) {
        const on = new Date(day + 'T12:00');
        expect(on.getTime()).toBeGreaterThan(now.getTime());
        expect(on.getDay()).not.toBe(0);
        expect(on.getDay() === 6).toBe(time === 'saturday');
        expect(slotsFor(time, day).length).toBeGreaterThan(0);
      }
    expect(missing(empty(), 1, now)).toMatchObject({ at: 'type' });
    expect(missing({ ...empty(), been: 'new', whom: 'child' }, 2, now)).toMatchObject({ at: 'person' });
  });
});
describe('3D physiotherapy demonstration', () => {
  const physio = threeDTemplates.find((t) => t.id === 'physio-28')!;
  const route = physio.route;
  const page = readFileSync(`src/pages${route}index.astro`, 'utf8');
  const runtimeFiles = Object.fromEntries(
    readdirSync(`src/pages${route}_runtime`)
      .filter((f) => /\.[jt]s$/.test(f))
      .map((f) => [f, readFileSync(`src/pages${route}_runtime/${f}`, 'utf8')]),
  );
  const runtime = Object.values(runtimeFiles).join('\n');
  it('takes the next globally unique number, joins the 3D gallery and stays out of search', () => {
    expect(Number(physio.id.split('-').at(-1))).toBe(28);
    expect(route).toBe('/templates/website/3d/physio-28/');
    expect(physio.noindex).toBe(true);
    expect(indexablePaths).not.toContain(route);
  });
  it('ships light stills of every joint, and licensed files', async () => {
    const { joints } = await import('../src/content/physio-demo');
    const files = ['preview', ...joints.flatMap((j) => ['rest', 'bent', 'apart'].map((s) => `${j.id}-${s}`))];
    expect(files).toHaveLength(13);
    for (const file of files) {
      const { size } = statSync(`public${route}${file}.webp`);
      expect(size, file).toBeGreaterThan(1000);
      expect(size, file).toBeLessThanOrEqual(95_000);
    }
    for (const j of joints) expect(statSync(`public${route}${j.id}.bin`).size, j.id).toBeLessThan(180_000);
    expect(readdirSync(`public${route}fonts`).filter((f) => f.endsWith('.txt'))).toHaveLength(2);
    expect(existsSync(`public${route}three-LICENSE.txt`)).toBe(true);
    expect(readFileSync(`public${route}CREDITS.md`, 'utf8')).toMatch(/Poly Haven[^\n]*CC0/);
  });
  it('names every piece of every joint once', async () => {
    const { joints, help } = await import('../src/content/physio-demo');
    const { JOINTS } = await import('../src/pages/templates/website/3d/physio-28/_runtime/joints');
    for (const j of joints) {
      const real = JOINTS[j.id];
      const pieces = [
        ...Object.keys(real.bones),
        ...real.bands.map((b) => b.id),
        ...(real.discs ?? []).map((_, i) => `disc${i + 1}`),
      ];
      expect(j.parts.flatMap((p) => p.keys).sort(), j.id).toEqual(pieces.sort());
    }
    expect(help.map((h) => h.joint)).toEqual(
      ['knee', 'shoulder', 'ankle', 'spine', 'ankle', 'knee', 'spine'],
    );
  });
  it('follows the healthcare advertising rules', async () => {
    const mod = await import('../src/content/physio-demo');
    expect(mod.help).toHaveLength(7);
    expect(mod.moments).toHaveLength(4);
    expect(mod.URGENT).toBe(
      'Call 999 or go to A&E if you have back pain with new numbness around your bottom or genitals, trouble peeing or pooing, or weakness in both legs, or if you’ve had a serious accident. Not sure? Call NHS 111.',
    );
    for (const words of [
      'Demo: nothing is booked.',
      'Website template by FinTaxTech. Fictional clinic for demonstration. Not a real practice, and nothing here is medical advice.',
      'Example opening hours',
      'We’ll ask what’s going on privately, at your visit.',
      'Wear something comfortable you can move in.',
      'You can bring someone with you.',
    ])
      expect(page.replace(/\s+/g, ' ')).toContain(words);
    const content = (
      page +
      JSON.stringify(mod) +
      runtimeFiles['page.ts'] +
      runtimeFiles['plan.ts'] +
      physio.description
    ).replace(/step-free|stepfree/gi, '');
    expect(content).not.toMatch(
      /£|\$\d|\bprices?\b|\bfree\b|packages?\b|\bcures?\b|\bfix(es|ed)?\b|\bheal(s|ing)?\b|\brelie(f|ve|ves)\b|pain-free|guarantee|proven|\bbest\b|leading|\bawards?\b|specialist|consultant|\bDr\b|HCPC|\bCSP\b|\bCQC\b|insurer|insurance|01632/i,
    );
    expect(content).not.toMatch(
      /sciatica|arthritis|acupuncture|shockwave|injection|holistic|tailored|elevate|unleash|seamless|journey|second to none|next level|hands-on|physiotherapists?\b|symptom/i,
    );
    expect(content).not.toMatch(/\bNHS\b(?! 111)/);
  });
  it('asks for nothing about health, and sends nothing', () => {
    expect(page).not.toMatch(/<textarea|medication|medical history/i);
    expect(page).not.toMatch(/<form[^>]*action=/);
    expect(page + runtime).not.toMatch(/XMLHttpRequest|sendBeacon|FormData|gtag|dataLayer/);
    expect(runtimeFiles['page.ts'] + runtimeFiles['memory.ts'] + runtimeFiles['controller.ts']).not.toMatch(
      /\bfetch\(/,
    );
    expect(runtime).not.toMatch(/name-dialog|showModal|#change-name/);
    // The mobile number and email have no name, so nothing can read them by it.
    expect(page).toMatch(/<input id="mobile" type="tel"/);
    expect(page).toMatch(/<input id="email" type="email"/);
  });
  it('remembers only a first name, clinic or video, and a time of day', async () => {
    const memory = await import('../src/pages/templates/website/3d/physio-28/_runtime/memory');
    const parsed = memory.parse(
      JSON.stringify({ name: 'Asha', place: 'video', time: 'early', mobile: '07000', joint: 'knee' }),
    );
    expect(parsed).toEqual({ name: 'Asha', place: 'video', time: 'early' });
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    memory.remember({ ...parsed!, mobile: '07000', joint: 'knee' } as never);
    expect([...store]).toEqual([['physio-28-last', '{"name":"Asha","place":"video","time":"early"}']]);
    memory.remember(null);
    expect(store.size).toBe(0);
    vi.unstubAllGlobals();
    for (const bad of [null, '', '{', '[]', '3', '{"name":"","place":"clinic","time":"day"}', '{"name":"A","place":"home","time":"day"}'])
      expect(memory.parse(bad), String(bad)).toBeNull();
  });
  it('offers only times the clinic is open, in the visitor’s own future', async () => {
    const { daysFor, slotsFor, empty, missing, nextType, placesFor } = await import(
      '../src/pages/templates/website/3d/physio-28/_runtime/plan'
    );
    const now = new Date(2026, 11, 31, 20, 0);
    for (const time of ['early', 'day', 'evening'] as const)
      for (const day of daysFor(time, now)) {
        const on = new Date(day + 'T12:00');
        expect(on.getTime()).toBeGreaterThan(now.getTime());
        expect(on.getDay()).not.toBe(0);
        if (time !== 'day') expect(on.getDay()).not.toBe(6);
        for (const slot of slotsFor(time, day)) {
          const hour = Number(slot.split(':')[0]);
          expect(hour).toBeGreaterThanOrEqual(on.getDay() === 6 ? 9 : 7);
          expect(hour).toBeLessThan(on.getDay() === 6 ? 13 : 20);
        }
      }
    expect(nextType('first')).toBe('follow');
    expect(nextType('massage')).toBe('massage');
    expect(placesFor('massage').map((p) => p.id)).toEqual(['clinic']);
    expect(missing({ ...empty(), type: 'call' }, 1, now)).toBeNull();
    expect(missing({ ...empty(), type: 'first' }, 1, now)).toMatchObject({ at: 'place' });
  });
});
