// How the large letters behind the glasses are set. The 3D scene imports this, and
// the page also runs it as it is before the first paint (see index.astro), so it is
// plain JavaScript with no imports.

/**
 * One line for a short name, two for a longer one, and a stand-in for a name too
 * long to read at this size (the name itself is always in the top bar).
 * @param {string} text
 * @returns {string[]}
 */
export function setLines(text) {
  const words = text.trim().split(/\s+/);
  const whole = words.join(' ');
  if (Array.from(whole).length > 34) return ['See the', 'difference'];
  if (whole.length <= 13 || words.length < 2) return [whole];
  let best = [whole];
  let least = Infinity;
  for (let i = 1; i < words.length; i++) {
    const pair = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const longest = Math.max(pair[0].length, pair[1].length);
    if (longest < least) {
      least = longest;
      best = pair;
    }
  }
  return best;
}
/**
 * Letter size: as large as asked, unless the longest line would be wider than `room`.
 * @param {string[]} lines
 * @param {number} size
 * @param {number} room
 */
export function fitLines(lines, size, room) {
  const longest = Math.max(...lines.map((l) => l.length), 1);
  return Math.min(lines.length > 1 ? size * 0.66 : size, room / (0.53 * longest));
}
/**
 * Baseline of line `i`, in letter heights below the middle of the block.
 * @param {number} i
 * @param {number} count
 */
export function baseline(i, count) {
  return 0.305 - 0.49 * (count - 1) + 0.98 * i;
}
/**
 * Writes a name into the still pictures. Text only, never markup.
 * @param {ParentNode} root
 * @param {string} text
 */
export function layWords(root, text) {
  for (const group of root.querySelectorAll('[data-words]')) {
    const [x, y, size, room] = (group.getAttribute('data-words') || '').split(' ').map(Number);
    const lines = setLines(text);
    const em = fitLines(lines, size, room);
    group.replaceChildren(
      ...lines.map((line, i) => {
        const node = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        node.setAttribute('x', String(x));
        node.setAttribute('y', (y + em * baseline(i, lines.length)).toFixed(1));
        node.setAttribute('font-size', em.toFixed(1));
        node.textContent = line;
        return node;
      }),
    );
  }
}
