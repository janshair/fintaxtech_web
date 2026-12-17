// The thin HTML editing timeline under the block: clips, cuts, the caption
// track, a waveform for the music mood and a playhead that follows the clip
// on the video face. Real HTML, so it reads without WebGL.
import { palettes, type Brand } from './brand';
import type { Edit } from './reel';

const tc = (s: number) =>
  `00:${String(Math.floor(s)).padStart(2, '0')}:${String(Math.floor((s % 1) * 25)).padStart(2, '0')}`;

export function createTimeline(root: HTMLElement) {
  let edit: Edit | undefined;
  let clipEls: HTMLElement[] = [];
  let head: HTMLElement | undefined;
  let time: HTMLElement | undefined;
  let active = -1;

  function render(next: Edit, b: Brand) {
    edit = next;
    const p = palettes[b.palette];
    const colours: Record<string, string> = {
      hook: p.main.hex,
      sting: p.ink.hex,
      end: p.ink.hex,
      offer: p.second.hex,
      title: p.ink.hex,
      date: p.pop.hex,
    };
    const pct = (s: number) => ((s / next.duration) * 100).toFixed(3) + '%';
    const cuts = next.clips.length - 1;
    root.innerHTML = `
      <div class="tl-head"><span>${next.dissolve ? 'Dissolves' : 'Hard cuts'} · ${cuts} cut${cuts === 1 ? '' : 's'} · ${Math.round(60 / next.beat)} bpm</span><b data-tc>${tc(0)}</b></div>
      <div class="tl-track">
        <div class="tl-row" aria-hidden="true">${next.clips
          .map(
            (c) =>
              `<span class="tl-clip" style="width:${pct(c.end - c.start)};--c:${colours[c.kind] ?? p.main.hex}">${c.label}</span>`,
          )
          .join('')}</div>
        <div class="tl-row cap" aria-hidden="true">${
          b.video.captions
            ? next.cues
                .map(
                  (q) =>
                    `<span class="tl-cue" style="left:${pct(q.start)};width:${pct(q.end - q.start)}"></span>`,
                )
                .join('')
            : ''
        }</div>
        <div class="tl-wave" aria-hidden="true">${next.wave.map((v) => `<i style="height:${Math.round(8 + v * 88)}%"></i>`).join('')}</div>
        <span class="playhead" data-head></span>
      </div>
      <div class="tl-ruler" aria-hidden="true">${Array.from({ length: Math.floor(next.duration) + 1 }, (_, s) => `<span style="left:${pct(s)}">${s}s</span>`).join('')}</div>`;
    clipEls = [...root.querySelectorAll<HTMLElement>('.tl-clip')];
    head = root.querySelector<HTMLElement>('[data-head]')!;
    time = root.querySelector<HTMLElement>('[data-tc]')!;
    active = -1;
  }

  function seek(t: number) {
    if (!edit || !head) return;
    t = ((t % edit.duration) + edit.duration) % edit.duration;
    head.style.left = ((t / edit.duration) * 100).toFixed(3) + '%';
    time!.textContent = tc(t);
    const i = edit.clips.findIndex((c) => t >= c.start && t < c.end);
    if (i !== active) {
      clipEls[active]?.classList.remove('on');
      clipEls[i]?.classList.add('on');
      active = i;
    }
  }
  return { render, seek };
}
