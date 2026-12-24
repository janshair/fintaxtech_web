// The circuit map: a line drawing of a home, cut open like a doll's house.
// Every part belongs to one circuit (data-circuit), so CSS can light it or put
// it out from the same state the breakers use. Plain SVG, so it works anywhere.
import type { CircuitId } from './circuits';

const room = (x: number, y: number, w: number, h: number, glow = 'bulb', cx = 0.5, cy = 0.2) =>
  `<rect class="unlit" x="${x}" y="${y}" width="${w}" height="${h}"/>` +
  `<rect class="glow" x="${x}" y="${y}" width="${w}" height="${h}" data-glow="${glow}" style="--cx:${cx};--cy:${cy}"/>`;
const pendant = (x: number, y: number, drop: number) =>
  `<circle class="halo" cx="${x}" cy="${y + drop + 13}" r="34"/>` +
  `<path d="M${x} ${y}v${drop}"/><path class="paper" d="M${x - 15} ${y + drop + 12}q2-13 15-13t15 13z"/><path class="hot" d="M${x - 6} ${y + drop + 12}a6 6 0 0 0 12 0z"/>`;
const socket = (x: number, y: number) =>
  `<g transform="translate(${x} ${y})"><circle class="halo" r="17"/><rect class="paper" x="-12" y="-8" width="24" height="16" rx="2.5"/><path class="hot-line" d="M-6-4v3M-8.5 3h1M-4.5 3h1M6-4v3M3.5 3h1M7.5 3h1"/></g>`;
const wire = (d: string) => `<path class="wire" d="${d}"/>`;
const tag = (x: number, y: number) =>
  `<g class="tag" transform="translate(${x} ${y}) rotate(-5)"><rect x="-23" y="-13" width="46" height="25" rx="3"/><text y="6">off</text></g>`;
const circuit = (id: CircuitId, lit: string) => `<g data-circuit="${id}">${lit}</g>`;

// Things that appear as the visitor answers: extra sockets, a second light, a
// charger, a shed. Each waits for a class on the drawing (styles.css).
const extra = (room: string, id: CircuitId, art: string) =>
  `<g class="extra" data-extra="${room}" data-circuit="${id}">${art}</g>`;
const hit = (room: string, x: number, y: number, w: number, h: number) =>
  `<rect class="hit" data-room="${room}" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/>`;
const tick = (id: CircuitId, x: number, y: number) =>
  `<g class="tested" data-tested="${id}" transform="translate(${x} ${y})"><circle r="15"/><path d="M-7 1l5 6L8-6"/></g>`;
const sign = (y: number, words: string, name: string) =>
  `<g class="sign ${name}"><path d="M470 ${y}h62M484 ${y}v11M520 ${y}v11"/><rect class="paper" x="472" y="${y + 11}" width="60" height="28" rx="3"/><text x="502" y="${y + 31}">${words}</text></g>`;

// Rooms: walls at x 80, 262, 322 and 470; floors at y 172, 336 and 506.
// `key` keeps gradient ids apart when a page draws the home more than once.
export const homeMap = (label: string, key: string) => `
<svg class="home" viewBox="-96 34 776 508" role="img" aria-label="${label}" style="--halo:url(#${key}-halo);--bulb:url(#${key}-bulb);--counter:url(#${key}-counter)">
  <g class="sun"><circle cx="560" cy="92" r="17"/><path d="M560 62v-9M560 131v-9M530 92h-9M599 92h-9M539 71l-6-6M587 119l-6-6M539 113l-6 6M587 65l-6 6"/></g>
  <defs>
    <radialGradient id="${key}-bulb" cx=".5" cy=".28" r=".85"><stop stop-color="#ffdf9e"/><stop offset=".55" stop-color="#ffe9bf"/><stop offset="1" stop-color="#fff3dc"/></radialGradient>
    <radialGradient id="${key}-counter" cx=".5" cy=".5" r=".8"><stop stop-color="#ffd68a"/><stop offset=".6" stop-color="#ffe6b8"/><stop offset="1" stop-color="#fff2d9"/></radialGradient>
    <radialGradient id="${key}-halo"><stop stop-color="#ffc35c" stop-opacity=".95"/><stop offset=".45" stop-color="#ffcf7f" stop-opacity=".45"/><stop offset="1" stop-color="#ffd996" stop-opacity="0"/></radialGradient>
  </defs>
  ${circuit('lights-up', room(80, 172, 182, 158) + room(262, 172, 60, 158) + room(322, 172, 148, 158) + wire('M292 420V330M292 330V178M171 178h225M171 178v8M396 178v8'))}
  ${circuit('lights-down', room(80, 336, 182, 170) + room(262, 336, 60, 170) + wire('M286 420V342h-115v8M286 342h6v8'))}
  ${circuit('kitchen', room(322, 336, 148, 170, 'counter') + wire('M304 436h20v-48h62M386 388v10'))}

  <g class="shell">
    <path class="paper" d="M52 180 276 56l224 124z"/>
    <path d="M80 164v342M470 164v342M80 172h390M80 330h390M80 336h390M262 172v158M322 172v158M262 336v170M322 336v170"/>
    <path class="heavy" d="M40 186 276 54l236 132M-90 506h762"/>
    <path class="paper" d="M372 107V66h32v59"/><path d="M367 66h42"/>
    <path class="thin" d="M124 172l0-22M200 172v-64M352 172v-64M428 172v-22M124 150h304"/>
  </g>

  <!-- Bedroom, landing, bathroom -->
  <g class="shell">
    <path class="paper" d="M96 330v-34q0-6 6-6h84q12 0 12 14v26z"/><path d="M96 330v-58h7v18M103 290q2-14 18-13 14 1 14 13M96 316h102"/>
    <path class="paper" d="M212 330v-30h32v30M212 314h32"/>
    <path class="thin" d="M110 206h44v34h-44zM132 206v34M110 223h44"/>
    <path class="thin" d="M262 352h9v19h9v19h9v19h9v19h9v19h9v19h6v19"/>
    <path class="paper" d="M334 330v-60h50v60M334 262h50v8h-50z"/>
    <path class="paper" d="M404 330v-22h20v22M400 308h28v-7h-28zM428 301v-24h12v24"/>
    <path class="thin" d="M334 288h50M430 206h24v36h-24z"/>
  </g>
  <!-- Living room, hall, kitchen -->
  <g class="shell">
    <path class="paper" d="M98 498v-40q0-9 9-9h5q9 0 9 9v12h52v-12q0-9 9-9h5q9 0 9 9v40z"/><path d="M121 470v-17q0-9 9-9h34q9 0 9 9v17M104 498v8M190 498v8"/>
    <path class="thin" d="M100 372h46v32h-46zM106 398l12-13 9 8 6-5 8 10"/>
    <path class="paper" d="M332 506v-52h94v52M328 447h102v7H328z"/><path d="M363 454v52M394 454v52M356 480h3M369 480h3M401 480h3"/>
    <path class="paper" d="M332 352h72v34h-72zM368 352v34"/>
    <path class="paper" d="M436 506V398h28v108zM436 440h28M441 424v10M441 446v14"/>
  </g>

  ${circuit('lights-up', pendant(171, 172, 14) + pendant(292, 172, 14) + pendant(396, 172, 8) + tag(171, 250) + tag(292, 250))}
  ${circuit('lights-down', pendant(171, 336, 14) + pendant(292, 336, 10) + tag(171, 420))}
  ${circuit(
    'sockets-up',
    wire('M298 420V326H253v-4') +
      socket(254, 312).replace('translate(254 312)', 'translate(253 316) scale(.62)') +
      `<circle class="halo" cx="228" cy="284" r="34"/><path d="M228 300v-9"/><path class="paper" d="M215 291l6-17h14l6 17z"/><path class="hot-line" d="M219 291h18"/>` +
      tag(206, 288),
  )}
  ${circuit(
    'sockets-down',
    wire('M286 440v62H212M212 502v-4') +
      socket(212, 488).replace('translate(212 488)', 'translate(212 488) scale(.62)') +
      `<circle class="halo" cx="236" cy="410" r="40"/><path d="M236 506v-86M226 506h20"/><path class="paper" d="M219 420l8-22h18l8 22z"/><path class="hot-line" d="M223 420h26"/>` +
      tag(234, 452),
  )}
  ${circuit(
    'kitchen',
    `<path class="hot-line" d="M336 389h64"/>` +
      `<g transform="translate(350 447)"><circle class="halo" cy="-14" r="28"/><path class="paper" d="M-12 0l3-24q1-5 6-5h7q5 0 6 5l3 24z"/><path d="M-8-20l-8-3M9-22q11 0 8 16M0-29v-4M-3-33h6"/></g><path class="steam" d="M332 418q-5-6 0-11t0-11M323 415q-4-5 0-9"/>` +
      `<g transform="translate(382 447)"><path class="paper" d="M-12 0v-15q0-4 4-4H9q4 0 4 4V0z"/><path d="M-7-19v-7h14v7M13-10h4"/></g>` +
      `<circle class="hot" cx="455" cy="410" r="2.6"/>` +
      tag(412, 420),
  )}
  ${circuit(
    'cooker',
    wire('M298 444v58h112v-4') +
      `<circle class="halo" cx="410" cy="482" r="34"/><rect class="paper" x="394" y="454" width="32" height="52"/><rect class="hot-fill" x="398.5" y="470" width="23" height="21" rx="2"/><path d="M398 463h2M405 463h2M412 463h2M419 463h2M400 467h20M396 446h10M412 446h10"/>` +
      tag(410, 484),
  )}
  ${circuit(
    'shower',
    wire('M304 420V190h36v18') +
      `<circle class="halo" cx="352" cy="238" r="36"/><rect class="paper" x="334" y="206" width="13" height="22" rx="2"/><circle class="hot" cx="340.5" cy="213" r="2.5"/><path d="M347 214q14-6 20 6l-9 5zM340 228q-2 16 12 14"/><path class="steam" d="M360 230l-3 12M366 229v12M371 226l4 12M359 248l-2 9M367 247v10M377 244l3 9"/>` +
      tag(352, 246),
  )}
  ${circuit(
    'outside',
    wire('M286 430H62v-58') +
      `<path class="string" d="M76 214Q30 262-6 262T-74 232"/><path class="shell-line" d="M-74 506V226M-80 226h12"/>` +
      [
        [52, 240],
        [24, 256],
        [-6, 262],
        [-34, 256],
        [-58, 242],
      ]
        .map(
          ([x, y]) =>
            `<circle class="halo" cx="${x}" cy="${y + 11}" r="22"/><path d="M${x} ${y}v4"/><path class="hot" d="M${x} ${y + 4}q6 5 5 9a5 5 0 0 1-10 0q-1-4 5-9z"/>`,
        )
        .join('') +
      `<circle class="halo" cx="58" cy="384" r="38"/><path d="M80 372H62"/><path class="paper" d="M50 380h16l4 6-3 18H49l-3-18zM58 380v-6"/><path class="hot" d="M54 390h8v9h-8z"/>` +
      tag(4, 330),
  )}
  <g class="shell"><path class="paper" d="M-52 506v-20h92v20M-60 486H48v-7H-60z"/><path class="thin" d="M-46 506v-20M34 506v-20M-36 479q2-22 14-24M-22 479q-2-16 8-20M-29 479q0-12-6-16"/></g>
  ${circuit(
    'ev',
    wire('M298 428h178v-10') +
      `<circle class="halo" cx="486" cy="404" r="38"/><rect class="paper" x="472" y="386" width="24" height="36" rx="5"/><circle class="hot" cx="484" cy="398" r="4"/><path class="lead" d="M484 422q0 44 20 46t16-20"/>` +
      `<g class="shell-line"><path class="paper" d="M508 484v-24q0-8 9-10l22-5 22-24q4-4 11-4h34q7 0 12 6l16 22 14 5q9 3 9 12v22z"/><path d="M548 445h82M592 417v28M556 445l16-20q2-3 7-3h8M598 422h9q4 0 7 4l12 19"/><circle class="paper" cx="541" cy="484" r="17"/><circle cx="541" cy="484" r="7"/><circle class="paper" cx="625" cy="484" r="17"/><circle cx="625" cy="484" r="7"/><path class="thin" d="M514 463h8M649 464h7"/></g>` +
      tag(500, 372),
  )}
  <!-- Added as the visitor answers -->
  ${sign(212, 'To let', 'let')}${sign(282, 'Open', 'shop')}
  <g class="shop"><path class="paper" d="M470 336h50l14 16H470z"/><path d="M484 336l4 16M498 336l8 16M512 336l12 16M470 352q8 9 16 0 8 9 16 0 8 9 16 0 8 9 16 0"/></g>
  ${extra('living', 'sockets-down', socket(112, 432) + socket(152, 432))}
  ${extra('kitchen', 'kitchen', socket(420, 372) + socket(454, 372))}
  ${extra('hall', 'sockets-down', socket(274, 488))}${extra('hall', 'sockets-up', socket(276, 232))}
  ${extra('bedroom', 'sockets-up', socket(222, 232) + socket(110, 262))}
  ${extra('bathroom', 'lights-up', `<circle class="halo" cx="359" cy="196" r="20"/><rect class="hot" x="342" y="190" width="34" height="7" rx="3"/>`)}
  ${extra('loft', 'lights-up', pendant(276, 84, 12) + socket(232, 140))}
  <g class="shed" data-circuit="outside"><path d="M66 440V520H524v-14" class="wire"/><path class="paper" d="M536 506v-84h116v84zM526 424l68-34 68 34z"/><rect class="unlit" x="552" y="440" width="38" height="28"/><circle class="halo" cx="571" cy="454" r="42"/><rect class="hot" x="552" y="440" width="38" height="28"/><path d="M571 440v28M552 454h38M606 506v-62h30v62M630 474v4"/></g>
  <g class="garden-socket" data-circuit="outside">${socket(56, 446)}</g>
  <g class="garage"><path d="M498 506V416l90-34 88 34v90M498 416h178"/><path class="thin" d="M508 416v14h158v-14M508 430v8M666 430v8"/></g>
  <g class="street"><path class="heavy" d="M480 514h200"/><path class="paper" d="M668 506V372q0-12-12-12h-14"/><path class="paper" d="M650 360h-20l-4 9h28z"/><path d="M500 526h28M556 526h28M612 526h28"/></g>
  <g class="next-door"><rect x="82" y="174" width="386" height="154"/><text x="275" y="262">someone else’s flat</text></g>
  <g class="hits">${hit('loft', 170, 96, 212, 74)}${hit('bedroom', 82, 174, 178, 154)}${hit('hall', 264, 174, 56, 330)}${hit('bathroom', 324, 174, 144, 154)}${hit('living', 82, 338, 178, 166)}${hit('kitchen', 324, 338, 144, 166)}</g>
  <!-- The board itself, under the stairs -->
  ${tick('lights-up', 132, 214)}${tick('lights-down', 132, 372)}${tick('sockets-up', 236, 250)}${tick('sockets-down', 206, 440)}${tick('kitchen', 352, 412)}${tick('cooker', 412, 486)}${tick('shower', 396, 236)}${tick('outside', -6, 300)}${tick('ev', 560, 420)}
  <g class="board"><rect x="277" y="418" width="34" height="26" rx="3"/><path d="M282 428h4M288 428h4M294 428h4M300 428h5"/></g>
</svg>`;
