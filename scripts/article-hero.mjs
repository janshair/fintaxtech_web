// Finds the hero image of a blog article from its "featuredImage" frontmatter, so the social
// scripts work whether the hero is a JPEG photo or a PNG illustration.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, resolve } from 'node:path';

const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };

export async function articleHero(slug) {
  const article = `src/content/blog/${slug}.md`;
  let path = `src/assets/blog/${slug}/${slug}-hero.png`;
  if (existsSync(article)) {
    const match = (await readFile(article, 'utf8')).match(/^featuredImage:\s*['"]?([^'"\n]+?)['"]?\s*$/m);
    if (match) path = resolve(dirname(article), match[1]);
  }
  const type = types[extname(path).toLowerCase()];
  if (!type) throw new Error(`Unsupported hero image type: ${path}`);
  return { path, type, dataURL: `data:${type};base64,${(await readFile(path)).toString('base64')}` };
}
