// Writes the social copy that goes with an article's music-free video, for posting by hand on
// TikTok, YouTube Shorts and LinkedIn (Facebook and Instagram are posted by social-post-meta.mjs).
//
// Usage: node scripts/social-video-copy.mjs <slug> <out.txt> [<video info.json>]
//
// Everything is taken from social/posts/<slug>.json and the article's frontmatter tags, so the
// wording matches what was approved for Facebook and Instagram. Carousel wording such as
// "Swipe through for the key points" is removed, because the video is not swiped.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const WEBSITE = 'https://fintaxtech.co.uk/';
const SWIPE_RE = /\s*Swipe through[^.\n]*[.:]?/gi;
const READ_MORE_RE = /^To read the full article\b/i;

const hashtags = (text) => [...new Set(String(text).match(/#[A-Za-z][A-Za-z0-9]*/g) || [])];
const clean = (text) => text.replace(SWIPE_RE, '').replace(/[ \t]+$/gm, '').trim();
const timestamp = (seconds) => {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Pulls the `tags: [A, B]` list out of an article's frontmatter. */
export function articleTags(markdown) {
  const line = String(markdown).match(/^tags:\s*\[(.*)\]\s*$/m);
  return line ? line[1].split(',').map((t) => t.trim().replace(/^['"]|['"]$/g, '')).filter(Boolean) : [];
}

/**
 * Builds the copy file for one article.
 * @param {object} post social/posts/<slug>.json
 * @param {{ tags?: string[], email?: string, video?: { seconds?: number, coverAt?: number } }} [extra]
 */
export function videoCopy(post, { tags = [], email = '', video = {} } = {}) {
  const lines = post.facebook.message.split('\n');
  const hook = lines[0].trim();
  const paragraphs = lines.slice(1).join('\n').split(/\n\s*\n/);
  const body = clean(paragraphs.filter((p) => p.trim() && !READ_MORE_RE.test(p.trim()) && !p.trim().startsWith('#')).join('\n\n'));
  const tagsFound = hashtags(`${post.instagram?.caption || ''} ${post.facebook.message}`);
  const pick = (n, extra = []) => [...new Set([...tagsFound.slice(0, n), ...extra])].join(' ');
  const points = (post.cards || []).map((c) => c.heading);
  const cover = video.coverAt
    ? `If the app lets you upload a cover image, use ${post.slug}-thumbnail.jpg. If it only lets you pick a frame, choose ${timestamp(video.coverAt)}, where the opening question is fully on screen.`
    : `Upload ${post.slug}-thumbnail.jpg as the cover image.`;
  const ytTitle = post.title.length <= 100 ? post.title : `${post.title.slice(0, 97).replace(/\s+\S*$/, '')}...`;
  const studioTags = [...new Set([...tags, post.category, 'small business'].filter(Boolean).map((t) => t.toLowerCase()))].join(', ');
  const question = 'Which of these would make the biggest difference to your business? Tell us below.';

  return `FINTAXTECH
Social copy for: ${post.title}
Article: ${post.url}
Video: ${post.slug}-video-no-music.mp4${video.seconds ? ` (${video.seconds} seconds, 1080 x 1920, no music)` : ''}
Thumbnail: ${post.slug}-thumbnail.jpg

Add music from each app's own library when you upload. Facebook and Instagram are posted automatically, so this file covers TikTok, YouTube Shorts and LinkedIn.


TIKTOK

Caption
${hook}
${points.length ? `\n${points.map((p) => `→ ${p}`).join('\n')}\n` : ''}
Full guide on our blog: fintaxtech.co.uk/blog
Follow for more practical guides for small businesses.

${pick(4)}

Cover
${cover}

Suggested comment
${question}


YOUTUBE SHORTS

Title
${ytTitle}

Description
${hook}

${body}

Read the full guide: ${post.url}

${pick(2, ['#Shorts'])}

Studio tags (optional)
${studioTags}

Thumbnail
${cover}

Suggested pinned comment
Read the full guide on our blog: ${post.url}


LINKEDIN

Post
${hook}

${body}
${points.length ? `\nThe key points:\n${points.map((p, i) => `${i + 1}. ${p}`).join('\n')}\n` : ''}
Read the full guide: ${post.url}

${pick(3)}

Suggested comment
${question}


CONTACT DETAILS
FinTaxTech
${email ? `${email}\n` : ''}${WEBSITE}
`;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [slug, out, infoPath] = process.argv.slice(2);
  if (!slug || !out) throw new Error('Usage: node scripts/social-video-copy.mjs <slug> <out.txt> [<video info.json>]');
  const post = JSON.parse(await readFile(`social/posts/${slug}.json`, 'utf8'));
  const tags = articleTags(await readFile(`src/content/blog/${slug}.md`, 'utf8').catch(() => ''));
  const video = infoPath ? JSON.parse(await readFile(infoPath, 'utf8')) : {};
  const { company } = await import('../src/content/site.ts');
  await writeFile(out, videoCopy(post, { tags, email: company.email, video }));
  console.log(`Wrote ${out}`);
}
