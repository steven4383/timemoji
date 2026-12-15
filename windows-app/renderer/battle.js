// Mini battles: now and then two tiny cartoon fighters (Loki, Doom or Thor) take over the
// emoji spot and duel on top of the clock card. Each fighter is a small SVG rig with a
// moving head, arms, legs and cape, animated with the Web Animations API. The arena never
// catches the mouse, so whatever is underneath stays clickable.
// Used by the Windows app (windows-app/renderer/battle.js) and the Chrome extension
// (battle.js in the repo root); keep the two files identical.
(() => {
  if (window.TimemojiBattle) return;

  const FIGHTER_W = 34;
  const FIGHTER_H = 51;
  const ARENA_H = 68;
  // Gap between the fighters' feet and the arena's bottom edge.
  const FEET = 4;
  const MAX_HP = 60;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STOP = Symbol('battle stopped');

  const pick = list => list[Math.floor(Math.random() * list.length)];
  const chance = p => Math.random() < p;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const rand = (min, max) => min + Math.random() * (max - min);

  function el(tag, className, parent) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (parent) parent.append(node);
    return node;
  }

  // A body part that turns around (x, y). CSS rotations on .tb-rig pivot at its local origin,
  // so the part is drawn shifted back by the pivot inside a group moved onto the pivot.
  const rig = (cls, x, y, body) =>
    `<g transform="translate(${x} ${y})"><g class="tb-rig ${cls}"><g transform="translate(${-x} ${-y})">${body}</g></g></g>`;

  // Shared gradients. Kept in a zero-size (not display:none) svg so the url(#…) fills resolve.
  const DEFS = `<svg class="tb-defs" width="0" height="0" aria-hidden="true"><defs>
    <linearGradient id="tb-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#e0b040"/><stop offset="1" stop-color="#8f6514"/></linearGradient>
    <linearGradient id="tb-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f7f8"/><stop offset=".5" stop-color="#9aa3a8"/><stop offset="1" stop-color="#4b5257"/></linearGradient>
    <linearGradient id="tb-cape" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f7a3e"/><stop offset="1" stop-color="#143d1e"/></linearGradient>
    <linearGradient id="tb-hood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d6b3b"/><stop offset="1" stop-color="#173d22"/></linearGradient>
    <linearGradient id="tb-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8393c"/><stop offset="1" stop-color="#76121a"/></linearGradient>
    <linearGradient id="tb-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7dc8a"/><stop offset="1" stop-color="#c8963a"/></linearGradient>
  </defs></svg>`;

  // ---------- the fighters, all drawn facing right ----------
  // The trickster: green cape, long horned golden helmet, dagger in hand.
  const LOKI_SVG = `<svg class="tb-svg" viewBox="0 -12 48 72">
    ${rig('tb-cape', 22, 26, `<path d="M13 26 Q5 42 6 59 L36 59 Q37 42 31 26 Z" fill="url(#tb-cape)"/><path d="M13 26 Q9 40 10 58 L14 58 Q13 42 16 28 Z" fill="#0f2f17" opacity=".55"/>`)}
    ${rig('tb-arm-b', 14.5, 31, `<rect x="12" y="31" width="5" height="11" rx="2.5" fill="#24502d"/><rect x="12" y="38" width="5" height="4" rx="1" fill="url(#tb-gold)"/><circle cx="14.5" cy="43" r="2" fill="#e5bf9d"/>`)}
    ${rig('tb-leg-b', 26.25, 44, `<rect x="23.5" y="44" width="5.5" height="10" rx="2" fill="#2f4529"/><path d="M23 52 h7 q2 3 1.5 6 h-8.5z" fill="#101010"/>`)}
    ${rig('tb-leg-f', 18.75, 44, `<rect x="16" y="44" width="5.5" height="10" rx="2" fill="#3a5233"/><path d="M15.5 52 h7 q2 3 1.5 6 h-8.5z" fill="#1a1a1a"/>`)}
    <rect x="14.5" y="29" width="17" height="17" rx="4" fill="#2c6838"/>
    <path d="M15 30 L23 39 L31 30 L28 29 L23 34.5 L18 29 Z" fill="url(#tb-gold)"/>
    <circle cx="19" cy="40" r="1.8" fill="url(#tb-gold)"/>
    <circle cx="27" cy="40" r="1.8" fill="url(#tb-gold)"/>
    <rect x="14.5" y="43" width="17" height="2.4" fill="#3c2a1a"/>
    <path d="M12 30 q4 -3.5 8.5 -.5 v3 h-8.5z" fill="url(#tb-gold)"/>
    <path d="M25.5 29.5 q4.5 -3 8.5 .5 v3 h-8.5z" fill="url(#tb-gold)"/>
    ${rig('tb-head', 23.5, 30, `
      <path d="M12.5 18 Q11 29 15 31 L31 31 Q35 29 33.5 18 Z" fill="#161616"/>
      <ellipse cx="23.5" cy="20" rx="10" ry="10.5" fill="#f2cfae"/>
      <path d="M17 9 C12 3 9 -3 11 -11 C14 -4 19 1 21.5 8 Z" fill="url(#tb-gold)"/>
      <path d="M30 9 C35 3 38 -3 36 -11 C33 -4 28 1 25.5 8 Z" fill="url(#tb-gold)"/>
      <path d="M12.5 19 Q12 7 23.5 7 Q35 7 34.5 19 L31.5 17.5 Q30.5 12.5 23.5 12.5 Q16.5 12.5 15.5 17.5 Z" fill="url(#tb-gold)"/>
      <path d="M21.5 12 L23.5 17 L25.5 12 Z" fill="url(#tb-gold)"/>
      <path d="M12.5 18 L15.5 17.5 L16.5 27 L13.5 25 Z" fill="url(#tb-gold)"/>
      <path d="M34.5 18 L31.5 17.5 L30.5 27 L33.5 25 Z" fill="url(#tb-gold)"/>
      <path d="M21 17.6 l3.6 1.2 M27 18.8 l3.4 -1.2" stroke="#2a1a10" stroke-width="1" stroke-linecap="round"/>
      <ellipse cx="23.5" cy="20.6" rx="1.2" ry="1.5" fill="#1d3520"/>
      <ellipse cx="28.8" cy="20.6" rx="1.2" ry="1.5" fill="#1d3520"/>
      <path d="M24 25.2 q3 1.6 5.6 -.8" stroke="#8a4130" stroke-width="1.1" fill="none" stroke-linecap="round"/>`)}
    ${rig('tb-arm', 31.5, 31, `
      <rect x="29" y="31" width="5" height="11" rx="2.5" fill="#2c5f36"/>
      <rect x="29" y="38" width="5" height="4" rx="1" fill="url(#tb-gold)"/>
      <circle cx="31.5" cy="43" r="2.2" fill="#f2cfae"/>
      <path class="tb-weapon" d="M32 42 L41 36.5 L42 38 L33.5 44 Z" fill="#e8eef3" stroke="#7c8790" stroke-width=".5"/>`)}
  </svg>`;

  // The armoured monarch: steel mask, green hood and cloak, steel gauntlets and boots.
  const DOOM_SVG = `<svg class="tb-svg" viewBox="0 -12 48 72">
    ${rig('tb-cape', 22.5, 22, `<path d="M11 22 Q3 42 5 59 L39 59 Q41 42 34 22 Z" fill="url(#tb-hood)"/>`)}
    ${rig('tb-arm-b', 13.75, 30, `<rect x="11" y="30" width="5.5" height="12" rx="2.5" fill="#1f1f22"/><rect x="10.5" y="37" width="6.5" height="6" rx="1.5" fill="url(#tb-steel)"/>`)}
    ${rig('tb-leg-b', 27, 45, `<rect x="24" y="45" width="6" height="8" rx="2" fill="#141a16"/><path d="M23.5 49 h7 v6 q2 1 2 3 h-9z" fill="#7d868b"/>`)}
    ${rig('tb-leg-f', 18.5, 45, `<rect x="15.5" y="45" width="6" height="8" rx="2" fill="#1b231e"/><path d="M15 49 h7 v6 q2 1 2 3 h-9z" fill="url(#tb-steel)"/>`)}
    <path d="M14 28 h18 v18 l-3 4 h-12 l-3 -4z" fill="#2a6638"/>
    <path d="M16 31 h14 M16 34.5 h14 M16 38 h14 M19.5 29 v11 M23 29 v11 M26.5 29 v11" stroke="#1c4826" stroke-width=".8"/>
    <rect x="14" y="41" width="18" height="3" fill="#18181a"/>
    <rect x="21" y="40.5" width="4" height="4" rx=".8" fill="none" stroke="#c9d0d4" stroke-width="1"/>
    <path d="M10 30 q4 -5 9 -1 l-1 3.5 h-8z" fill="url(#tb-steel)"/>
    <path d="M27 29 q5 -4 9 1 v2.5 h-8z" fill="url(#tb-steel)"/>
    <path d="M17 31 q6 3 12 0" stroke="#b8c0c5" stroke-width=".8" fill="none" stroke-dasharray="1 .8"/>
    <circle cx="17" cy="31" r="2" fill="url(#tb-steel)"/>
    <circle cx="29" cy="31" r="2" fill="url(#tb-steel)"/>
    ${rig('tb-head', 23, 30, `
      <path d="M9.5 23 Q8 3 23 2 Q38 3 36.5 23 Q34 31 23 31 Q12 31 9.5 23 Z" fill="url(#tb-hood)"/>
      <path d="M15 12 Q15 7 24 7 Q32.5 7 32.5 12 L32.5 22.5 Q32 28.5 24 29 Q15.5 28.5 15 22.5 Z" fill="url(#tb-steel)"/>
      <path d="M16 15 h16" stroke="#6d767b" stroke-width=".7"/>
      <path class="tb-eyes" d="M18.5 16.2 h4.5 l-.6 1.8 h-3.5z M25.5 16.2 h4.5 l-.4 1.8 h-3.6z" fill="#121314"/>
      <path d="M24 18 v4" stroke="#6d767b" stroke-width=".7"/>
      <rect x="20" y="23.5" width="8" height="2.4" rx="1" fill="#2a2d30"/>
      <path d="M22 23.5 v2.4 M24 23.5 v2.4 M26 23.5 v2.4" stroke="#8a9297" stroke-width=".5"/>
      <path d="M10.5 25 Q14 31 23 31.5 Q32 31 35.5 25 L36 28 Q30 34 23 34 Q16 34 10 28 Z" fill="#20532d"/>`)}
    ${rig('tb-arm', 32.25, 30, `
      <rect x="29.5" y="30" width="5.5" height="12" rx="2.5" fill="#1f1f22"/>
      <rect x="29" y="37" width="6.5" height="6" rx="1.5" fill="url(#tb-steel)"/>
      <circle class="tb-fist" cx="32.2" cy="44.5" r="2.6" fill="#1a1a1c"/>`)}
  </svg>`;

  // The thunderer: red cape, dark armour with silver discs, long blond hair, hammer in hand.
  const THOR_SVG = `<svg class="tb-svg" viewBox="0 -12 48 72">
    ${rig('tb-cape', 22, 27, `<path d="M12 26 Q4 42 6 59 L36 59 Q38 42 32 26 Z" fill="url(#tb-red)"/><path d="M12 26 Q8 40 9 58 L13 58 Q12 42 15 28 Z" fill="#4d0a10" opacity=".5"/>`)}
    ${rig('tb-arm-b', 14.5, 30, `<rect x="12" y="30" width="5" height="11" rx="2.5" fill="#262c38"/><rect x="11.6" y="37" width="5.8" height="4.5" rx="1" fill="url(#tb-steel)"/><circle cx="14.5" cy="43" r="2.1" fill="#eabf9a"/>`)}
    ${rig('tb-leg-b', 26.25, 44, `<rect x="23.5" y="44" width="5.5" height="10" rx="2" fill="#1b1f29"/><path d="M23 51 h7 q2 3.5 1.5 7 h-8.5z" fill="#3a3f48"/><rect x="23" y="50.5" width="7" height="1.4" fill="#9aa3a8"/>`)}
    ${rig('tb-leg-f', 18.75, 44, `<rect x="16" y="44" width="5.5" height="10" rx="2" fill="#222733"/><path d="M15.5 51 h7 q2 3.5 1.5 7 h-8.5z" fill="#464c57"/><rect x="15.5" y="50.5" width="7" height="1.4" fill="url(#tb-steel)"/>`)}
    <rect x="14" y="28.5" width="18" height="17" rx="4" fill="#2b3242"/>
    <path d="M23 29 v13" stroke="#1d2230" stroke-width="1.2"/>
    <circle cx="19" cy="32.5" r="1.8" fill="url(#tb-steel)"/><circle cx="27" cy="32.5" r="1.8" fill="url(#tb-steel)"/>
    <circle cx="19" cy="37" r="1.8" fill="url(#tb-steel)"/><circle cx="27" cy="37" r="1.8" fill="url(#tb-steel)"/>
    <rect x="14" y="42.5" width="18" height="2.6" fill="#161a23"/>
    <rect x="21.2" y="42.2" width="3.6" height="3.2" rx=".6" fill="url(#tb-steel)"/>
    <circle cx="14.5" cy="29.5" r="2.2" fill="url(#tb-steel)"/><circle cx="31.5" cy="29.5" r="2.2" fill="url(#tb-steel)"/>
    ${rig('tb-head', 23.5, 30, `
      <path d="M12.5 16 Q11 30 15 32 L31 32 Q35 30 34 16 Z" fill="url(#tb-hair)"/>
      <ellipse cx="23.5" cy="20" rx="9.5" ry="10" fill="#f1c9a5"/>
      <path d="M13 18 Q12 8 23.5 8 Q35 8 34 18 Q31 12 23 12.5 Q16 12.5 13 18 Z" fill="url(#tb-hair)"/>
      <path d="M13 17 Q12 25 14.5 29 L16.5 28 Q15 23 15.5 17 Z" fill="url(#tb-hair)"/>
      <path d="M16 23 Q17 30.5 23.5 31 Q30 30.5 31.5 23 Q29 27.2 23.5 27.6 Q18 27.2 16 23 Z" fill="#c4913a"/>
      <path d="M21.6 17.8 l3.2 .5 M27 18.3 l3 -.6" stroke="#a8772a" stroke-width="1" stroke-linecap="round"/>
      <ellipse cx="24.3" cy="20.6" rx="1.1" ry="1.4" fill="#2b6cd6"/>
      <ellipse cx="29" cy="20.6" rx="1.1" ry="1.4" fill="#2b6cd6"/>
      <path d="M25 25.2 q2.5 1 4.5 -.3" stroke="#7a3b2a" stroke-width="1" fill="none" stroke-linecap="round"/>`)}
    ${rig('tb-arm', 31.5, 30, `
      <rect x="29" y="30" width="5" height="11" rx="2.5" fill="#2b3242"/>
      <rect x="28.6" y="37" width="5.8" height="4.5" rx="1" fill="url(#tb-steel)"/>
      <g class="tb-weapon">
        <rect x="30.7" y="42" width="1.8" height="8" rx=".6" fill="#6b4a2b"/>
        <path d="M30.7 44 h1.8 M30.7 46 h1.8" stroke="#4a301a" stroke-width=".5"/>
        <rect x="27" y="49" width="9.2" height="5.6" rx="1" fill="url(#tb-steel)"/>
        <path d="M27 51.8 h9.2" stroke="#5d666c" stroke-width=".6"/>
      </g>
      <circle cx="31.6" cy="43" r="2.2" fill="#f1c9a5"/>`)}
  </svg>`;

  const HAMMER = `<svg viewBox="0 0 14 14" width="13" height="13"><rect x="6.2" y="5" width="1.6" height="9" rx=".6" fill="#6b4a2b"/><rect x="1.5" y=".5" width="11" height="6" rx="1" fill="url(#tb-steel)"/><path d="M1.5 3.5h11" stroke="#5d666c" stroke-width=".6"/></svg>`;

  // ---------- pixel sprites ----------
  // Each fighter is also a 30x33 pixel sprite built from parts (cape, legs, arms, torso,
  // head, weapon) so poses and walk cycles are just different part placements.
  // Letters are palette keys; '.' is transparent.
  const PX = {
    w: 30, h: 33, scale: 1.5, center: 11.5,
    base: { K: '#14101a', M: '#c9d2d8', m: '#6d767b', W: '#ffffff', S: '#f2c9a0', s: '#c98f6a', y: '#e0b040', Y: '#9a6a12', w: '#fff0a0', O: '#6b4a2b', o: '#4a301a', Z: '#8dffb0' },
    // The 8-bit look drops the shade colours.
    flat: { s: 'S', m: 'M', Y: 'y', w: 'y', o: 'O', u: 'U', p: 'P', b: 'B', c: 'C', G: 'g', a: 'A', d: 'D', f: 'F', n: 'N', L: 'g' },
    leg: ['KPPPK.', 'KPPpK.', 'KPPpK.', 'KPPpK.', 'KBBBK.', 'KBbBK.', 'KBBBBK', 'KBBBBK', '.KKKK.'],
    arms: {
      down: ['KUUK', 'KUuK', 'KUuK', 'KVVK', 'KVVK', 'KSSK', 'KSsK', '.KK.'],
      forward: ['.KKKKKKK.', 'KUUUVVSSK', 'KUuuVVSsK', '.KKKKKKK.'],
      up: ['.KK.', 'KSSK', 'KSsK', 'KVVK', 'KVVK', 'KUuK', 'KUuK', 'KUUK', 'KUUK']
    },
    armAt: { down: [16, 16], forward: [16, 17], up: [16, 8], back: [13, 15] },
    hands: { down: [17, 22], forward: [23, 18], up: [17, 9], back: [14, 21] }
  };

  function hammerPixels(pose) {
    const out = [];
    const block = (x0, y0, x1, y1) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const edge = x === x0 || x === x1 || y === y0 || y === y1;
        out.push([x, y, edge ? 'K' : x === x0 + 1 && y === y0 + 1 ? 'W' : y === y1 - 1 ? 'm' : 'M']);
      }
    };
    if (pose === 'forward') { out.push([1, 0, 'O'], [2, 0, 'O'], [3, 0, 'o']); block(4, -3, 8, 3); }
    else if (pose === 'up') { out.push([0, -1, 'O'], [0, -2, 'O'], [0, -3, 'o']); block(-3, -9, 3, -4); }
    else if (pose === 'back') { out.push([-1, 1, 'O'], [-2, 2, 'O'], [-3, 3, 'o']); block(-8, 3, -3, 6); }
    else { out.push([0, 1, 'O'], [0, 2, 'O'], [0, 3, 'o']); block(-3, 4, 3, 8); }
    return out;
  }

  function daggerPixels(pose) {
    if (pose === 'forward') return [[1, -1, 'y'], [1, 0, 'y'], [1, 1, 'y'], [2, 0, 'M'], [3, 0, 'M'], [4, 0, 'M'], [5, 0, 'W']];
    if (pose === 'up') return [[-1, -1, 'y'], [0, -1, 'y'], [1, -1, 'y'], [0, -2, 'M'], [0, -3, 'M'], [0, -4, 'M'], [0, -5, 'W']];
    if (pose === 'back') return [[-1, 0, 'y'], [-2, 1, 'M'], [-3, 2, 'M'], [-4, 3, 'W']];
    return [[1, 0, 'y'], [2, -1, 'M'], [3, -2, 'M'], [4, -3, 'W']];
  }

  const PIXEL_CHARS = {
    loki: {
      pal: { E: '#1d3520', g: '#2f8a3e', G: '#1f5a2c', L: '#5fbf4f', H: '#161616', C: '#2f7a3e', c: '#143d1e', P: '#3a5233', p: '#2a3d25', B: '#1d1d1d', b: '#3a3a3a', U: '#2c6838', u: '#1f4f29', V: '#e0b040' },
      headAt: [4, 0],
      head: [
        '.KK..........KK.', '.KyK........KyK.', '.KyyK......KyyK.', '..KyyK....KyyK..', '...KywK..KwyK...',
        '...KKKKKKKKKK...', '..KwyyyyyyyyyK..', '.KyyyyyyyyyyyyK.', '.KYyyyyyyyyyyYK.', '.KyKSSSSSSSSKyK.',
        '.KyKSSSESSESKyK.', '.KyKSSSSSSSSKyK.', '.KyKSSSSSKKSKyK.', '.KYKsSSSSSSsKYK.', '.KHHKssssssKHHK.',
        '.KHHHKKKKKKHHHK.', '..KKK......KKK..'
      ],
      torso: ['.KKKKKKKKKK.', 'KyyyKggKyyyK', 'KggyyggyyggK', 'KgggyyyygggK', 'KGgggyygggGK', 'KGgyKggKygGK', 'KGgggggggGGK', 'KOOOOyOOOOOK', 'KGggggggggGK', '.KKKKKKKKKK.'],
      weapon: daggerPixels
    },
    doom: {
      pal: { F: '#2d6b3b', f: '#173d22', D: '#2a6638', d: '#1c4826', C: '#245a32', c: '#143520', P: '#1b231e', p: '#121813', B: '#c9d2d8', b: '#8a9297', U: '#1f1f22', u: '#141416', V: '#c9d2d8' },
      headAt: [4, 1],
      head: [
        '.....KKKKKK.....', '...KKFFFFFFKK...', '..KFFFFFFFFFFK..', '.KFFFKKKKKKFFFK.', '.KFFKMMMMMMKFFK.',
        'KFFKMWMMMMMMKFFK', 'KFFKMKKMMKKMKFFK', 'KFFKMMMmMMMMKFFK', 'KFFKMMMmMMMMKFFK', 'KFFKmMKKKKMmKFFK',
        'KFFKMmKmKmMMKFFK', '.KFFKMMMMMMKFFK.', '.KFFFKKKKKKFFFK.', '..KdFFFFFFFFdK..', '...KKKKKKKKKK...'
      ],
      torso: ['KmMMKDDKMMmK', 'KMMMKDDKMMMK', 'KDdDdDDdDdDK', 'KDMDDDDDDMDK', 'KDdDdDDdDdDK', 'KDDDDDDDDDDK', 'KKKKKMMKKKKK', 'KDdDDDDDDdDK', 'KDDdDDDDdDDK', '.KKKKKKKKKK.'],
      weapon: null
    },
    thor: {
      pal: { A: '#f3d27a', a: '#c8963a', E: '#2b6cd6', N: '#2b3242', n: '#1d2230', C: '#c62828', c: '#7a1218', P: '#222733', p: '#171a22', B: '#464c57', b: '#9aa3a8', U: '#2b3242', u: '#1d2230', V: '#c9d2d8' },
      headAt: [4, 1],
      head: [
        '.....KKKKKK.....', '...KKAAAAAAKK...', '..KAAAAAAAAAAK..', '.KAAAAAAAAAAAAK.', '.KAAKSSSSSSSKAK.',
        'KAAKSSSSSSSSSKAK', 'KAAKSSSESSSESKAK', 'KAAKSSSSSSSSSKAK', 'KAAKsSSSSSSSsKAK', 'KAAKaSSSKKSSaKAK',
        'KAAKaaSSSSSaaKAK', 'KAAAKaaaaaaaKAAK', '.KAAAKKKKKKKAAK.', '.KAAK.......KAK.', '..KK.........KK.'
      ],
      torso: ['KMMKNNNNKMMK', 'KMMKNNNNKMMK', 'KNNMNNNNMNNK', 'KNMWMNNMWMNK', 'KNNMNNNNMNNK', 'KNMWMNNMWMNK', 'KnnnnnnnnnnK', 'KKKKKMMKKKKK', 'KnNNNNNNNNnK', '.KKKKKKKKKK.'],
      weapon: hammerPixels
    }
  };

  function darken(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const c = shift => Math.round(((n >> shift) & 255) * amount);
    return `rgb(${c(16)},${c(8)},${c(0)})`;
  }

  /**
   * Draws one frame of a pixel fighter onto a 30x33 canvas context.
   * state: pose ('down' | 'forward' | 'up' | 'back'), legs (0 stand, 1 and 2 walk steps),
   * breath and sway (idle bob), weapon (false while Thor's hammer is in flight).
   */
  function drawPixel(ctx, id, state = {}, flat = false) {
    const char = PIXEL_CHARS[id];
    const pal = { ...PX.base, ...char.pal };
    const colour = key => pal[flat ? (PX.flat[key] || key) : key];
    ctx.clearRect(0, 0, PX.w, PX.h);
    const put = (x, y, key, dim) => {
      if (key === '.') return;
      const col = colour(key);
      if (!col) return;
      ctx.fillStyle = dim ? darken(col, .72) : col;
      ctx.fillRect(x, y, 1, 1);
    };
    const grid = (rows, x, y, dim) => rows.forEach((row, j) => [...row].forEach((key, i) => put(x + i, y + j, key, dim)));
    const pose = state.pose || 'down';
    const bob = state.breath ? 1 : 0;
    // Cape: widens towards the ground and trails behind.
    for (let j = 0; j < 18; j++) {
      const left = Math.round(5 - 4 * (j / 17)) - (state.sway && j > 10 ? 1 : 0);
      for (let x = left; x <= 16; x++) put(x, 15 + j, x === left || j === 17 ? 'K' : x < left + 3 ? 'c' : 'C');
    }
    const [fdx, fdy, bdx, bdy] = [[0, 0, 0, 0], [2, 0, -1, -1], [-1, -1, 1, 0]][state.legs || 0];
    grid(PX.leg, 11 + bdx, 24 + bdy, true);
    grid(PX.arms.down, 3, 16, true);
    grid(PX.leg, 6 + fdx, 24 + fdy);
    grid(char.torso, 6, 15);
    grid(char.head, char.headAt[0], char.headAt[1] + bob);
    const [ax, ay] = PX.armAt[pose];
    grid(PX.arms[pose === 'back' ? 'down' : pose], ax, ay);
    if (char.weapon && state.weapon !== false) {
      const [hx, hy] = PX.hands[pose];
      char.weapon(pose).forEach(([dx, dy, key]) => put(hx + dx, hy + dy, key));
    }
  }

  // ---------- pixel arenas ----------
  // Low-resolution backdrops (half the arena size, scaled up crisp) that follow the time of day.
  const SCENES = {
    dawn: { label: 'ASGARD · DAWN', sky: ['#2d2a6b', '#6b3f8a', '#c4577a', '#f08a5d', '#ffc36b', '#ffe3a3'], ground: ['#ff6a6a', '#ffd36a', '#6ab8ff', '#2a1f3a'] },
    day: { label: 'ASGARD', sky: ['#3b8fe0', '#5aa8f0', '#7cc2f7', '#a6dafc', '#cdeefe'], ground: ['#e0b85a', '#b88a3a', '#7a5a22'] },
    dusk: { label: 'SAKAAR · SUNSET', sky: ['#1f1440', '#3d1f66', '#7a2f7a', '#c74a6a', '#ff8a4a'], ground: ['#5a3a5a', '#3a2a40', '#221828'] },
    night: { label: 'LATVERIA · NIGHT', sky: ['#060a1a', '#0b1430', '#13204a', '#1c2c5c'], ground: ['#2a3350', '#161c2e', '#0c101c'] }
  };

  function sceneFor(date = new Date()) {
    const hour = date.getHours();
    if (hour >= 5 && hour < 10) return 'dawn';
    if (hour >= 10 && hour < 17) return 'day';
    if (hour >= 17 && hour < 20) return 'dusk';
    return 'night';
  }

  function seeded(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function drawArena(canvas, scene, w, h) {
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const S = SCENES[scene];
    const random = seeded(w * 31 + scene.length);
    const px = (x, y, col, ww = 1, hh = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), ww, hh); };
    const groundTop = h - S.ground.length;
    // Sky bands with a dithered seam between each pair.
    const band = groundTop / S.sky.length;
    S.sky.forEach((col, i) => {
      px(0, Math.floor(i * band), col, w, Math.ceil(band) + 1);
      if (i) for (let x = (i % 2); x < w; x += 2) px(x, Math.floor(i * band) - 1, col);
    });
    if (scene === 'night') {
      for (let i = 0; i < w / 3; i++) px(random() * w, random() * groundTop * .6, random() < .3 ? '#ffe9a8' : '#ffffff');
      const mx = Math.round(w * .8);
      for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 10) px(mx + x, 7 + y, x * x + y * y > 5 && x < 0 ? '#c9c4a8' : '#f4f1d8');
      // Mountains, then the castle with lit windows.
      for (let x = 0; x < w; x++) {
        const top = groundTop - 6 - Math.abs(Math.sin(x / 9)) * 6 - random() * 1.5;
        px(x, top, '#0d1426', 1, groundTop - top);
      }
      const cx = Math.round(w * .3);
      px(cx, groundTop - 14, '#070b16', 18, 14);
      [[cx - 2, 20, 4], [cx + 7, 24, 4], [cx + 16, 18, 4]].forEach(([x, tall, wide]) => {
        px(x, groundTop - tall, '#070b16', wide, tall);
        px(x - 1, groundTop - tall - 2, '#070b16', wide + 2, 2);
        for (let b = 0; b < wide + 2; b += 2) px(x - 1 + b, groundTop - tall - 3, '#070b16');
        px(x + 1, groundTop - tall + 4, '#ffd36e');
      });
      for (let b = 0; b < 18; b += 2) px(cx + b, groundTop - 15, '#070b16');
      [[cx + 4, 8], [cx + 11, 10], [cx + 13, 6]].forEach(([x, y]) => px(x, groundTop - y, '#ffd36e'));
    } else if (scene === 'dusk') {
      px(w * .62 - 4, groundTop - 14, '#ffb36b', 8, 3);
      px(w * .62 - 3, groundTop - 16, '#ffd08a', 6, 2);
      for (let x = 0; x < w; x++) {
        const top = groundTop - 4 - Math.abs(Math.sin(x / 5) * Math.cos(x / 13)) * 11 - random() * 2;
        px(x, top, '#2a1838', 1, groundTop - top);
        if (random() < .06) px(x, top + 2, '#ff8a4a');
      }
    } else {
      if (scene === 'dawn') {
        for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17) px(w * .18 + x, groundTop - 9 + y, x * x + y * y > 10 ? '#ffd36e' : '#fff1b8');
      } else {
        [[.15, 6], [.55, 4], [.85, 8]].forEach(([fx, y]) => {
          const x = w * fx;
          px(x, y, '#ffffff', 9, 2);
          px(x + 2, y - 1, '#ffffff', 5, 1);
          px(x + 1, y + 2, '#e3f3ff', 7, 1);
        });
      }
      // Golden spires of the city.
      const gold = scene === 'dawn' ? ['#7a4f1a', '#ffcf5a'] : ['#b8862b', '#ffe08a'];
      for (let x = 2; x < w - 2; x += 3 + Math.floor(random() * 4)) {
        const tall = 6 + Math.floor(random() * 14);
        const wide = 2 + Math.floor(random() * 2);
        px(x, groundTop - tall, gold[0], wide, tall);
        px(x + wide - 1, groundTop - tall, gold[1], 1, tall);
        px(x + Math.floor(wide / 2), groundTop - tall - 3, gold[1], 1, 3);
      }
    }
    S.ground.forEach((col, i) => px(0, groundTop + i, col, w, 1));
  }

  function weatherFor(date = new Date()) {
    const winter = [11, 0, 1].includes(date.getMonth());
    const roll = Math.random();
    if (roll < (winter ? .35 : .05)) return 'snow';
    if (roll < (winter ? .5 : .3)) return 'rain';
    return 'clear';
  }

  // ---------- moves ----------
  // Moves anyone can use: things lying around become weapons.
  const grabThrow = (k, me, foe) => k.grabThrow(me, foe);
  const emojiVolley = (k, me, foe) => k.emojiVolley(me, foe);
  // Every move is async (k, me, foe): k is the kit of helpers made for each battle.

  async function lokiDaggers(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    const count = chance(.55) ? 2 : 1;
    for (let i = 0; i < count && foe.hp > 0; i++) {
      k.throwArm(me, 420);
      await k.wait(190);
      const from = k.hand(me);
      const to = k.center(foe);
      if (o?.kind === 'dodge') k.evade(foe, o, me);
      await k.fly('tb-dagger', from, o?.kind === 'dodge' ? k.past(from, to) : to, 240, { spin: 720 * me.face, fade: o?.kind === 'dodge' });
      const result = await k.land(me, foe, o, 7, { push: 6 });
      if (result === 'dodge' || result === 'parry') break;
    }
  }

  async function lokiCombo(k, me, foe) {
    const o = k.decide(foe, 'melee');
    await k.dashTo(me, foe);
    if (o?.kind === 'dodge') {
      k.evade(foe, o, me);
      k.swing(me, 300);
      await k.wait(300);
      await k.land(me, foe, o, 0);
      k.say(me, 'Hold still!', 900);
      return;
    }
    const damage = [4, 4, 8];
    for (let i = 0; i < 3 && foe.hp > 0; i++) {
      k.swing(me, 260);
      k.lunge(me, 5);
      await k.wait(140);
      if (await k.land(me, foe, o, damage[i], { push: i === 2 ? 14 : 3 }) === 'parry') break;
      if (i < 2) {
        k.setX(me, foe.x - me.face * 22, 120);
        await k.wait(120);
      }
    }
  }

  // Vanish, reappear behind the foe, strike, vanish back home.
  async function lokiBackstab(k, me, foe) {
    const behind = foe.x + Math.sign(foe.x - me.x) * 24;
    if (behind < 0 || behind > k.width - 34) return lokiMagic(k, me, foe);
    k.poof(k.center(me));
    me.root.style.opacity = '0';
    await k.wait(260);
    k.setX(me, behind);
    k.setFace(me, Math.sign(foe.x - behind));
    k.poof(k.center(me));
    me.root.style.opacity = '1';
    k.say(me, 'Surprise!', 800);
    await k.wait(300);
    k.lunge(me, 7);
    k.swing(me, 300);
    await k.wait(160);
    await k.hit(me, foe, 11, { push: 12 });
    await k.wait(200);
    k.poof(k.center(me));
    me.root.style.opacity = '0';
    await k.wait(220);
    k.setX(me, k.home(me));
    k.setFace(me);
    k.poof(k.center(me));
    me.root.style.opacity = '1';
    await k.wait(250);
  }

  async function lokiMagic(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    k.glow(me, 'tb-glow', 900);
    k.point(me, 800);
    await k.wait(300);
    const from = k.hand(me);
    const to = k.center(foe);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    await k.fly('tb-magic', from, o?.kind === 'dodge' ? k.past(from, to) : to, 340, { spin: 360, fade: o?.kind === 'dodge' });
    await k.land(me, foe, o, 10, { push: 9 });
  }

  // Special: three Lokis surround the foe and strike at once.
  async function lokiArmy(k, me, foe) {
    k.say(me, 'Which one is real?', 1300);
    k.glow(me, 'tb-glow', 700);
    await k.wait(500);
    k.poof(k.center(me));
    me.root.style.opacity = '0';
    const spots = [foe.x - 22, foe.x + 22, foe.x - 44].map(x => clamp(x, 0, k.width - 34));
    const clones = spots.map(x => {
      const clone = k.cloneFighter(me);
      clone.classList.add('tb-clone');
      clone.style.left = x + 'px';
      clone.style.opacity = '1';
      clone.querySelector('.tb-idle').classList.toggle('tb-flip', x > foe.x);
      k.arena.append(clone);
      k.poof({ x: x + 17, y: k.ground - 24 });
      return clone;
    });
    await k.wait(380);
    clones.forEach(clone => k.anim(clone.querySelector('.tb-act'), [
      { transform: 'none' }, { transform: `translateX(${(parseFloat(clone.style.left) < foe.x ? 1 : -1) * 8}px)` }, { transform: 'none' }
    ], 260));
    await k.wait(130);
    k.pow({ x: foe.x + 6, y: k.ground - 30 });
    k.pow({ x: foe.x + 28, y: k.ground - 20 });
    await k.hit(me, foe, 20, { heavy: true, push: 12 });
    clones.forEach(clone => {
      k.poof({ x: parseFloat(clone.style.left) + 17, y: k.ground - 24 });
      clone.remove();
    });
    k.setX(me, k.home(me));
    k.poof(k.center(me));
    me.root.style.opacity = '1';
    await k.wait(300);
  }

  async function lokiVictory(k, me) {
    k.anim(me.act, [{ transform: 'none' }, { transform: `rotate(${me.face * 28}deg)`, offset: .4 }, { transform: `rotate(${me.face * 28}deg)`, offset: .7 }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
    k.armPose(me, [0, -40, 30, 0], 1100);
    k.say(me, pick(me.lines.win), 1600);
    await k.wait(1200);
    k.say(me, 'Ha ha ha!', 900);
  }

  async function doomBeam(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    k.glow(me, 'tb-charged', 1100);
    k.point(me, 1000);
    await k.wait(380);
    const from = k.hand(me);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    await k.wait(120);
    const to = o?.kind === 'dodge' ? (me.face > 0 ? k.width + 10 : -10) : k.center(foe).x;
    k.beam(from, to);
    await k.wait(130);
    await k.land(me, foe, o, 10, { push: 9 });
  }

  async function doomOrb(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    k.glow(me, 'tb-charged', 1200);
    k.point(me, 1150);
    await k.wait(260);
    const from = k.hand(me);
    k.burstAt('tb-orb', from, [{ transform: 'scale(.2)' }, { transform: 'scale(1.1)' }], 340);
    await k.wait(340);
    const to = k.center(foe);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    await k.fly('tb-orb', from, o?.kind === 'dodge' ? k.past(from, to) : to, 360, { fade: o?.kind === 'dodge' });
    await k.land(me, foe, o, 13, { heavy: true, push: 16 });
  }

  async function doomPunches(k, me, foe) {
    const o = k.decide(foe, 'melee');
    await k.dashTo(me, foe);
    k.armPose(me, [0, -95, -20, 0], 240);
    k.lunge(me, 5);
    await k.wait(110);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    const first = await k.land(me, foe, o, 5, { push: 4 });
    if (first === 'dodge' || first === 'parry' || foe.hp <= 0) return;
    k.setX(me, foe.x - me.face * 22, 120);
    await k.wait(150);
    // A crouch, then an uppercut that launches.
    k.anim(me.act, [{ transform: 'none' }, { transform: 'translateY(2px) scaleY(.93)' }, { transform: `translateY(-3px) rotate(${-me.face * 6}deg)` }, { transform: 'none' }], 420);
    k.armPose(me, [0, 40, -165, -120, 0], 460, [0, .3, .55, .75, 1]);
    await k.wait(240);
    await k.land(me, foe, o, 9, { heavy: true, push: 16 });
  }

  // Special: Doom rises and calls down a storm of green lightning.
  async function doomStorm(k, me, foe) {
    k.say(me, 'Behold, DOOM!', 1300);
    k.glow(me, 'tb-charged', 2200);
    k.anim(me.act, [{ transform: 'none' }, { transform: 'translateY(-12px)', offset: .2 }, { transform: 'translateY(-12px)', offset: .85 }, { transform: 'none' }], 2200);
    k.armPose(me, [0, -165, -165, 0], 2200, [0, .2, .85, 1]);
    await k.wait(600);
    const o = k.decide(foe, 'sky');
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    for (let i = 0; i < 5; i++) {
      const x = k.center(foe).x + rand(-14, 14);
      k.bolt({ x: x + rand(-10, 10), y: -30 }, { x, y: i === 4 ? k.center(foe).y : k.ground - 2 }, { color: '#7dff9a', width: i === 4 ? 2.6 : 1.6 });
      k.sparks({ x, y: k.ground - 2 }, '#8dffb0', 4);
      await k.wait(110);
    }
    k.whiteout('rgba(140,255,170,.55)');
    await k.land(me, foe, o, 20, { heavy: true, push: 14 });
  }

  async function doomVictory(k, me) {
    k.glow(me, 'tb-charged', 1800);
    k.anim(me.act, [{ transform: 'none' }, { transform: 'translateY(-8px)', offset: .3 }, { transform: 'translateY(-8px)', offset: .8 }, { transform: 'none' }], 1800);
    k.armPose(me, [0, -150, -150, 0], 1800, [0, .25, .8, 1]);
    k.say(me, pick(me.lines.win), 1700);
    await k.wait(1600);
  }

  async function thorThrow(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    k.throwArm(me, 460);
    await k.wait(220);
    k.showWeapon(me, false);
    const from = k.hand(me);
    const to = k.center(foe);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    const end = o?.kind === 'dodge' ? k.past(from, to) : to;
    await k.fly('tb-hammer', from, end, 260, { spin: 900 * me.face, html: k.weaponArt(me) || HAMMER });
    await k.land(me, foe, o, 11, { push: 12 });
    // Mjolnir always comes back.
    await k.fly('tb-hammer', end, k.hand(me), 300, { spin: -900 * me.face, html: k.weaponArt(me) || HAMMER });
    k.showWeapon(me, true);
    k.armPose(me, [0, 18, 0], 200);
    k.sparks(k.hand(me), '#bfe6ff', 4);
  }

  async function thorLightning(k, me, foe) {
    k.raise(me, 1300);
    k.glow(me, 'tb-storm', 1300);
    await k.wait(360);
    const tip = k.sky(me);
    k.bolt({ x: tip.x + rand(-8, 8), y: -30 }, tip, { width: 2 });
    k.sparks(tip, '#bfe6ff', 5);
    await k.wait(160);
    const o = k.decide(foe, 'sky');
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    await k.wait(140);
    const target = k.center(foe);
    k.bolt(tip, o?.kind === 'dodge' ? { x: target.x, y: k.ground } : target, { width: 2.4, jag: 4 });
    k.bolt({ x: target.x + rand(-6, 6), y: -30 }, { x: target.x, y: k.ground - 2 }, { width: 1.4 });
    await k.land(me, foe, o, 13, { push: 10 });
  }

  async function thorSlam(k, me, foe) {
    const o = k.decide(foe, 'ground');
    k.anim(me.act, [{ transform: 'none' }, { transform: 'translateY(2px) scaleY(.92)', offset: .15 }, { transform: 'translateY(-20px)', offset: .55 }, { transform: 'translateY(0) scaleY(.94)', offset: .85 }, { transform: 'none' }], { duration: 700, easing: 'ease-in-out' });
    k.armPose(me, [0, 0, -170, 25, 0], 700, [0, .15, .55, .82, 1]);
    await k.wait(590);
    const impact = { x: k.hand(me).x + me.face * 6, y: k.ground };
    k.dust(impact.x);
    k.shake(3);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    // A shockwave rolls along the ground towards the foe.
    const reach = k.center(foe).x + me.face * 10;
    await k.fly('tb-wave', { x: impact.x, y: k.ground - 3 }, { x: reach, y: k.ground - 3 }, 260);
    await k.land(me, foe, o, 12, { heavy: true, push: 14, at: { x: k.center(foe).x, y: k.ground - 8 } });
  }

  async function thorCombo(k, me, foe) {
    const o = k.decide(foe, 'melee');
    await k.dashTo(me, foe);
    k.swing(me, 300);
    k.lunge(me, 5);
    await k.wait(150);
    if (o?.kind === 'dodge') k.evade(foe, o, me);
    const first = await k.land(me, foe, o, 6, { push: 4 });
    if (first === 'dodge' || first === 'parry' || foe.hp <= 0) return;
    k.setX(me, foe.x - me.face * 22, 120);
    await k.wait(140);
    // Big upward swing of the hammer.
    k.anim(me.act, [{ transform: 'none' }, { transform: `rotate(${me.face * 8}deg)` }, { transform: `rotate(${-me.face * 6}deg)` }, { transform: 'none' }], 460);
    k.armPose(me, [0, 70, -165, -100, 0], 480, [0, .3, .58, .8, 1]);
    await k.wait(270);
    await k.land(me, foe, o, 10, { heavy: true, push: 18 });
  }

  // Special: Thor rises, pulls the storm into the hammer and unleashes it.
  async function thorGodOfThunder(k, me, foe) {
    k.say(me, 'FOR ASGARD!', 1400);
    k.glow(me, 'tb-storm', 2400);
    k.anim(me.act, [{ transform: 'none' }, { transform: 'translateY(-12px)', offset: .25 }, { transform: 'translateY(-12px)', offset: .85 }, { transform: 'none' }], 2400);
    k.raise(me, 2400);
    await k.wait(620);
    for (let i = 0; i < 4; i++) {
      const tip = k.sky(me);
      k.bolt({ x: tip.x + rand(-30, 30), y: -30 }, tip, { width: 1.6 });
      k.sparks(tip, '#bfe6ff', 3);
      await k.wait(120);
    }
    k.whiteout('rgba(220,240,255,.8)');
    k.bolt(k.sky(me), k.center(foe), { width: 3.6, jag: 5, ms: 420 });
    k.bolt(k.sky(me), k.center(foe), { width: 1.8, jag: 8, ms: 420 });
    await k.hit(me, foe, 22, { heavy: true, push: 18 });
  }

  async function thorVictory(k, me) {
    k.raise(me, 1800);
    k.glow(me, 'tb-storm', 1800);
    k.say(me, pick(me.lines.win), 1700);
    await k.wait(500);
    for (let i = 0; i < 2; i++) {
      const tip = k.sky(me);
      k.bolt({ x: tip.x + rand(-12, 12), y: -30 }, tip, { width: 1.8 });
      await k.wait(320);
    }
    await k.wait(600);
  }

  // defense: incoming kind -> [reaction, chance]. Dodges play before the blow lands,
  // blocks as it lands.
  // ---------- moves anyone can use ----------
  async function flyingKick(k, me, foe) {
    const o = k.decide(foe, 'melee');
    k.say(me, pick(['Hyah!', 'Incoming!', 'Heads up!']), 700);
    const jump = k.jumpTo(me, foe.x - me.face * 20, 24, 460, 'kick');
    await k.wait(300);
    if (o.kind === 'dodge') k.evade(foe, o, me);
    await jump;
    await k.land(me, foe, o, 8, { push: 13 });
  }

  async function rollUppercut(k, me, foe) {
    const o = k.decide(foe, 'melee');
    await k.rollTo(me, foe.x - me.face * 20, 380);
    k.setPose(me, 'crouch');
    await k.wait(70);
    k.raise(me, 500);
    k.anim(me.act, [{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)' }, { transform: 'translateY(0)' }], 360);
    if (o.kind === 'dodge') k.evade(foe, o, me);
    await k.wait(90);
    await k.land(me, foe, o, 8, { heavy: true, push: 12 });
  }

  async function leapSlam(k, me, foe) {
    const o = k.decide(foe, 'ground');
    k.say(me, pick(['From above!', 'Look up!']), 700);
    const jump = k.jumpTo(me, foe.x - me.face * 10, 46, 620, 'tuck');
    await k.wait(420);
    k.setPose(me, 'up');
    if (o.kind === 'dodge') k.evade(foe, o, me);
    await jump;
    k.ring({ x: k.center(me).x, y: k.ground - 2 }, '#e8d2a0', 30);
    k.dust(k.center(me).x - 8);
    k.dust(k.center(me).x + 8);
    await k.land(me, foe, o, 10, { heavy: true, push: 14 });
  }

  // ---------- Spider-Man ----------
  async function spideyWebShot(k, me, foe) {
    const o = k.decide(foe, 'ranged');
    for (let i = 0; i < 2; i++) {
      k.point(me, 300);
      await k.wait(120);
      const from = k.hand(me);
      const to = k.center(foe);
      const miss = i === 1 && o.kind === 'dodge';
      if (miss) k.evade(foe, o, me);
      await k.fly('tb-web', from, miss ? k.past(from, to) : to, 220, { spin: 200, html: WEB_BALL });
      if (i === 0) {
        k.webbed(foe, 1000);
        k.hurt(foe, 2);
      }
    }
    await k.land(me, foe, o, 6, { push: 6 });
  }

  async function spideyYank(k, me, foe) {
    const o = k.decide(foe, 'melee');
    k.point(me, 700);
    const stop = k.tether(() => k.bodyAt(me, .45), () => k.bodyAt(foe, .45), 900);
    await k.wait(220);
    k.say(me, 'Get over here!', 700);
    k.setX(foe, me.x + me.face * 26, 260, 'ease-in');
    await k.wait(260);
    stop();
    k.setPose(me, 'kick', 420);
    k.lunge(me, 6);
    if (o.kind === 'dodge') k.evade(foe, o, me);
    await k.wait(60);
    await k.land(me, foe, o, 9, { push: 16, heavy: chance(.4) });
  }

  async function spideySwing(k, me, foe) {
    const o = k.decide(foe, 'melee');
    k.say(me, 'Thwip!', 700);
    const anchor = { x: (k.center(me).x + k.center(foe).x) / 2, y: -46 };
    k.setPose(me, 'crouch');
    await k.wait(90);
    k.setPose(me, 'up');
    const stop = k.tether(() => anchor, () => k.bodyAt(me, .3), 1200);
    me.root.classList.add('tb-flying');
    k.setX(me, foe.x - me.face * 18, 760, 'ease-in-out');
    k.anim(me.act, [
      { transform: 'translateY(0)' }, { transform: 'translateY(-28px)', offset: .2 }, { transform: 'translateY(-4px)', offset: .6 },
      { transform: 'translateY(-14px)', offset: .85 }, { transform: 'translateY(0)' }
    ], { duration: 760, easing: 'ease-in-out' });
    await k.wait(500);
    k.setPose(me, 'kick');
    if (o.kind === 'dodge') k.evade(foe, o, me);
    await k.wait(260);
    me.root.classList.remove('tb-flying');
    stop();
    await k.land(me, foe, o, 9, { push: 14 });
    k.setPose(me, 'down');
  }

  // Special: a storm of webs, then a yank into a flying kick.
  async function spideyWebStorm(k, me, foe) {
    k.say(me, 'Web storm!', 1100);
    for (let i = 0; i < 4 && foe.hp > 0; i++) {
      k.point(me, 200);
      await k.wait(90);
      const to = { x: k.center(foe).x + rand(-6, 6), y: k.center(foe).y + rand(-8, 6) };
      await k.fly('tb-web', k.hand(me), to, 180, { spin: 300, html: WEB_BALL });
      k.hurt(foe, 2);
      k.sparks(to, '#ffffff', 4);
    }
    k.webbed(foe, 2200);
    const stop = k.tether(() => k.bodyAt(me, .45), () => k.bodyAt(foe, .45), 700);
    await k.wait(200);
    k.setX(foe, me.x + me.face * 26, 240, 'ease-in');
    await k.wait(240);
    stop();
    k.setPose(me, 'kick', 500);
    k.lunge(me, 8);
    await k.hit(me, foe, 12, { heavy: true, push: 18 });
  }

  async function spideyVictory(k, me) {
    const flip = k.jumpTo(me, me.x, 30, 620, 'tuck');
    k.anim(me.act, [{ rotate: '0deg' }, { rotate: `${-me.face * 360}deg` }], { duration: 560, easing: 'ease-in-out' });
    await flip;
    k.setPose(me, 'up');
    k.say(me, pick(me.lines.win), 1700);
    await k.wait(1500);
    k.setPose(me, 'down');
  }

  const WEB_BALL = '<svg viewBox="0 0 12 12" width="11" height="11"><circle cx="6" cy="6" r="5" fill="rgba(255,255,255,.9)" stroke="#cfd8dc" stroke-width=".6"/><path d="M6 1v10M1 6h10M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="#9aa7ad" stroke-width=".5"/></svg>';

  const CHARACTERS = {
    loki: {
      name: 'LOKI', color: '#ffd65a', svg: LOKI_SVG,
      defense: { ranged: ['illusion', .3], melee: ['backstep', .22], ground: ['jump', .35], sky: ['illusion', .22] },
      moves: [lokiDaggers, lokiCombo, lokiBackstab, lokiMagic, grabThrow, emojiVolley, flyingKick, rollUppercut, leapSlam],
      special: lokiArmy,
      victory: lokiVictory,
      lines: {
        taunt: { thor: 'Hello, brother.', doom: 'Hello, tin man.', spiderman: 'A spider? How quaint.' },
        revenge: 'You got lucky last time.',
        intro: ['Kneel!', 'This will be fun.'],
        hit: ['Ha!', 'Too slow!'],
        dodge: ['Fooled you!', 'Over here!', 'Missed me?'],
        block: ['Ow.'],
        win: ['Glorious!', 'Kneel!', 'Too easy.'],
        lose: ['Not again…', 'Ow.']
      }
    },
    doom: {
      name: 'DOOM', color: '#cfd8dc', svg: DOOM_SVG,
      defense: { ranged: ['shield', .3], melee: ['guard', .3], ground: ['hover', .3], sky: ['shield', .25] },
      moves: [doomBeam, doomOrb, doomPunches, grabThrow, emojiVolley, flyingKick, rollUppercut, leapSlam],
      special: doomStorm,
      victory: doomVictory,
      lines: {
        taunt: { loki: 'Begone, trickster.', thor: 'Your thunder bores me.', spiderman: 'An insect. Doom is unimpressed.' },
        revenge: 'Doom does not forget.',
        intro: ['DOOM!', 'Insolent pest.'],
        hit: ['Feel DOOM!', 'Insolent!'],
        dodge: ['Too slow.'],
        block: ['Futile.', 'Pathetic.'],
        win: ['DOOM prevails.', 'Kneel before Doom!'],
        lose: ['Impossible…', 'Doom… yields?!']
      }
    },
    thor: {
      name: 'THOR', color: '#ff7b6b', svg: THOR_SVG,
      defense: { ranged: ['swat', .25], melee: ['guard', .3], ground: ['jump', .35], sky: ['absorb', .4] },
      moves: [thorThrow, thorLightning, thorSlam, thorCombo, grabThrow, emojiVolley, flyingKick, rollUppercut, leapSlam],
      special: thorGodOfThunder,
      victory: thorVictory,
      lines: {
        taunt: { loki: 'Brother, stop this!', doom: 'Stand down, metal man.', spiderman: 'Step aside, little spider!' },
        revenge: 'A rematch, then!',
        intro: ['For Asgard!', 'Bring it!'],
        hit: ['Ha!', 'Another!'],
        dodge: ['Nice try!'],
        block: ['Is that all?'],
        win: ['I am still worthy!', 'Too easy.', 'Another!'],
        lose: ['Ugh… my hammer…']
      }
    },
    spiderman: {
      name: 'SPIDEY', color: '#ff5a5a', svg: null,
      defense: { ranged: ['backstep', .3], melee: ['jump', .3], ground: ['jump', .4], sky: ['backstep', .3] },
      moves: [spideyWebShot, spideyYank, spideySwing, flyingKick, rollUppercut, leapSlam, grabThrow, emojiVolley],
      special: spideyWebStorm,
      victory: spideyVictory,
      lines: {
        taunt: { loki: 'Nice helmet. Compensating?', doom: 'Hey Doom, how’s the face?', thor: 'Love the cape, Goldilocks!' },
        revenge: 'Round two. I’ve had coffee.',
        intro: ['Thwip!', 'Friendly neighborhood Spider-Man!'],
        hit: ['Thwip!', 'Spider-sense says: duck!', 'Ha!'],
        dodge: ['Spider-sense!', 'Missed me!', 'Too slow!'],
        block: ['Ow, ow, ow!'],
        win: ['Another one for the books!', 'Thwip! Done.'],
        lose: ['Ow… my spider-sense…', 'Not my day.']
      }
    }
  };
  // ---------- sprite rigs ----------
  // Your sprite images (sprites/<id>.png, 64x64) are cut into a body and four limbs, and the
  // limbs swing around their shoulder and hip joints, so one still becomes a moving fighter.
  // For each: which way it faces (1 right, -1 left), the row its feet stand on, the hip row
  // the body leans from, and for each limb its box [x, y, w, h] and joint [x, y]. "front" is
  // the limb nearer the way the sprite faces. weapon: the part of the front arm hidden while
  // the weapon is thrown.
  const SPRITE_INFO = {
    doom: {
      facing: -1, foot: 62, hip: 46,
      armF: { box: [13, 22, 11, 16], joint: [21, 24] }, armB: { box: [39, 22, 11, 16], joint: [41, 24] },
      legF: { box: [18, 46, 13, 17], joint: [25, 46] }, legB: { box: [31, 46, 15, 17], joint: [37, 46] },
      cape: { box: [46, 34, 8, 25], joint: [47, 35] }
    },
    loki: {
      facing: -1, foot: 58, hip: 48,
      armF: { box: [21, 30, 7, 14], joint: [26, 31] }, armB: { box: [37, 30, 5, 13], joint: [38, 31] },
      legF: { box: [22, 48, 10, 11], joint: [28, 48] }, legB: { box: [33, 48, 8, 12], joint: [36, 48] },
      cape: { box: [42, 36, 9, 15], joint: [42, 37] }
    },
    thor: {
      facing: -1, foot: 60, hip: 47,
      armF: { box: [3, 24, 19, 32], joint: [19, 26], weapon: [3, 40, 12, 16] }, armB: { box: [40, 28, 9, 22], joint: [43, 29] },
      legF: { box: [18, 47, 12, 11], joint: [25, 47] }, legB: { box: [32, 47, 12, 14], joint: [37, 47] },
      cape: { box: [49, 22, 13, 29], joint: [50, 23] }
    },
    spiderman: {
      facing: 1, foot: 52, hip: 44, scale: 1.3,
      armF: { box: [39, 35, 8, 10], joint: [40, 36] }, armB: { box: [16, 35, 9, 11], joint: [23, 36] },
      legF: { box: [35, 43, 11, 10], joint: [39, 44] }, legB: { box: [19, 43, 11, 10], joint: [25, 44] }
    }
  };
  const SPRITE_SIZE = 56;
  // Room around the 64x64 image for swung limbs.
  const SPRITE_PAD = 18;
  // Frames are drawn at 4x so rotated limbs keep solid pixels instead of breaking apart.
  const SPRITE_RES = 4;

  // Body pose: lean (+ forward), shift forward, drop, and arm angles in degrees (+ swings forward).
  // legF and legB swing the legs (+ forward); kick, tuck (jumps and rolls) and crouch use them.
  const SPRITE_POSES = {
    down: { lean: 0, shift: 0, drop: 0, armF: 0, armB: 0 },
    forward: { lean: .12, shift: 3, drop: 1, armF: 85, armB: -30 },
    up: { lean: -.05, shift: 0, drop: -1, armF: 165, armB: 25 },
    back: { lean: -.14, shift: -2, drop: 1, armF: -50, armB: -35 },
    kick: { lean: -.1, shift: -1, drop: 0, armF: -35, armB: -25, legF: 88, legB: -18 },
    tuck: { lean: .16, shift: 1, drop: 4, armF: 55, armB: 45, legF: 72, legB: 58 },
    crouch: { lean: .1, shift: 1, drop: 3, armF: 20, armB: -12, legF: 26, legB: -22 }
  };
  // The built-in pixel sprites only have four arm frames.
  const PIXEL_POSE = { kick: 'forward', tuck: 'up', crouch: 'down' };

  // Splits an image into canvases: the body (limbs cut out) and one per limb.
  function buildRig(image, info) {
    const layer = () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      return canvas;
    };
    const body = layer();
    const bctx = body.getContext('2d');
    bctx.drawImage(image, 0, 0, 64, 64);
    const rig = { info, body };
    const parts = ['armF', 'armB', 'legF', 'legB', ...(info.cape ? ['cape'] : [])];
    parts.forEach(key => {
      const [x, y, w, h] = info[key].box;
      const part = layer();
      part.getContext('2d').drawImage(image, x, y, w, h, x, y, w, h);
      rig[key] = part;
      // Legs keep their top rows on the body too, so a bob never opens a gap at the hip.
      const keep = key.startsWith('leg') ? 2 : 0;
      bctx.clearRect(x, y + keep, w, h - keep);
    });
    // Fill the seams the limbs leave with a shaded copy of the costume, so the dress, cape and
    // armour carry on underneath a swinging limb instead of showing a hole.
    parts.forEach(key => {
      const [x, y, w, h] = info[key].box;
      const seams = [[x, y, w, Math.min(5, h)]];
      if (!key.startsWith('leg')) {
        // The strip along the side nearer the middle of the body.
        const inner = x + w / 2 < 32 ? x + w - 4 : x;
        seams.push([inner, y, 4, h]);
      } else {
        seams[0][3] = Math.min(6, h);
      }
      seams.forEach(([sx, sy, sw, sh]) => {
        bctx.save();
        bctx.globalCompositeOperation = 'destination-over';
        bctx.beginPath();
        bctx.rect(sx, sy, sw, sh);
        bctx.clip();
        const shade = layer();
        const sctx = shade.getContext('2d');
        sctx.drawImage(image, 0, 0, 64, 64);
        sctx.globalCompositeOperation = 'source-atop';
        sctx.fillStyle = 'rgba(10, 8, 20, .45)';
        sctx.fillRect(0, 0, 64, 64);
        bctx.drawImage(shade, 0, 0);
        bctx.restore();
      });
    });
    if (info.armF.weapon) {
      const bare = layer();
      const ctx = bare.getContext('2d');
      ctx.drawImage(rig.armF, 0, 0);
      ctx.clearRect(...info.armF.weapon);
      rig.armFBare = bare;
    }
    return rig;
  }

  /**
   * One frame of a rigged sprite. state: pose ('down' | 'forward' | 'up' | 'back'),
   * legs (0 standing, 1 and 2 the two strides), breath, weapon (false while thrown).
   * Draws in the sprite's own facing; CSS mirrors it.
   */
  function drawSprite(ctx, rig, state = {}) {
    const { info } = rig;
    const facing = info.facing;
    const pad = SPRITE_PAD;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.setTransform(SPRITE_RES, 0, 0, SPRITE_RES, pad * SPRITE_RES, pad * SPRITE_RES);
    const pose = SPRITE_POSES[state.pose] || SPRITE_POSES.down;
    const legs = state.legs || 0;
    const stride = legs === 1 ? 26 : legs === 2 ? -26 : 0;
    // Spread legs stand a little lower.
    const sink = legs ? 1 : 0;
    const breath = state.breath ? 1 : 0;
    const limb = (canvas, { joint }, degrees, dy = 0) => {
      ctx.save();
      ctx.translate(joint[0], joint[1] + dy);
      ctx.rotate((-facing * degrees * Math.PI) / 180);
      ctx.drawImage(canvas, -joint[0], -joint[1]);
      ctx.restore();
    };
    // The upper body leans from the hip and carries the arms (and cape) with it.
    const upper = () => {
      ctx.translate(32, info.hip);
      ctx.transform(1, 0, -pose.lean * facing, 1, 0, 0);
      ctx.translate(-32 + pose.shift * facing, -info.hip + pose.drop + breath + sink);
    };
    if (rig.cape) {
      // Capes sway at rest, stream out when running and flap in flight.
      const flow = state.fly ? (state.breath ? 30 : 44) : legs ? (legs === 1 ? 20 : 30) : (state.breath ? 7 : 2);
      const extra = { tuck: 20, kick: 12, forward: 6, back: -4 }[state.pose] || 0;
      ctx.save();
      upper();
      limb(rig.cape, info.cape, -(flow + extra));
      ctx.restore();
    }
    limb(rig.legB, info.legB, -stride + (pose.legB || 0), sink);
    limb(rig.legF, info.legF, stride + (pose.legF || 0), sink);
    ctx.save();
    upper();
    const swing = stride * .7;
    limb(rig.armB, info.armB, pose.armB + swing + breath * 3);
    ctx.drawImage(rig.body, 0, 0);
    limb(state.weapon === false && rig.armFBare ? rig.armFBare : rig.armF, info.armF, pose.armF - swing - breath * 3);
    ctx.restore();
  }

  const DODGES = new Set(['illusion', 'backstep', 'jump', 'hover']);
  const POWS = ['POW!', 'BAM!', 'ZAP!', 'WHAM!', 'KRAK!', 'THWACK!'];

  const CSS = `
    .cf-card.tb-card .e { transition: transform .25s ease-out, scale .2s ease, rotate .2s ease, opacity .3s ease; }
    .tb-card.tb-battling .emoji-cluster .e { opacity: 0; }
    .tb-arena { position: fixed; z-index: 2147483000; height: ${ARENA_H}px; pointer-events: none; font: 700 8px/1 RetroClockInter, Inter, 'Segoe UI', sans-serif; }
    .tb-arena > * { position: absolute; left: 0; top: 0; }
    .tb-defs { width: 0; height: 0; overflow: hidden; }
    .tb-fx { z-index: 2; overflow: visible; }
    .tb-fighter { z-index: 1; top: auto; bottom: ${FEET}px; width: ${FIGHTER_W}px; height: ${FIGHTER_H}px; }
    .tb-flying::before { display: none; }
    .tb-web { z-index: 3; margin: -5.5px 0 0 -5.5px; }
    .tb-web svg { display: block; }
    .tb-webbed { position: absolute; left: 3px; right: 3px; top: 10px; bottom: 4px; z-index: 2; pointer-events: none; border-radius: 40%; background:
      repeating-conic-gradient(from 0deg, rgba(255,255,255,.85) 0 2deg, transparent 2deg 30deg),
      repeating-radial-gradient(circle, transparent 0 4px, rgba(255,255,255,.75) 4px 5px); opacity: .9; }
    .tb-rage { position: relative; width: 30px; height: 2px; margin: 0 1px; overflow: hidden; border-radius: 1px; background: rgba(0,0,0,.55); }
    .tb-rage span { position: absolute; top: 0; bottom: 0; left: 0; width: 0; background: linear-gradient(90deg, #ff9a3c, #ff3b3b); transition: width .25s; }
    .tb-hp-r .tb-rage span { left: auto; right: 0; }
    .tb-raging .tb-svg { animation: tb-rage-glow .5s ease-in-out infinite alternate; }
    @keyframes tb-rage-glow { from { filter: drop-shadow(0 0 2px #ff3b3b); } to { filter: drop-shadow(0 0 5px #ff3b3b) drop-shadow(0 0 9px rgba(255,120,40,.7)); } }
    .tb-rage-tag { position: absolute; left: 17px; top: -13px; translate: -50% 0; color: #ff5a3b; font: 900 6px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .08em; text-shadow: 0 0 3px #000, 0 0 6px #ff3b3b; pointer-events: none; animation: tb-alert .3s ease-in-out infinite alternate; }
    .tb-dim { position: fixed; inset: 0; z-index: 2147482999; pointer-events: none; background: radial-gradient(ellipse at center, rgba(40,0,0,.25), rgba(0,0,0,.6)); }
    .tb-rage-banner { z-index: 5; translate: -50% -50%; color: #ff4a3b; font: 900 22px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .08em; white-space: nowrap; -webkit-text-stroke: 1px #2a0000; text-shadow: 0 2px 0 #2a0000, 0 0 14px rgba(255,60,40,.9); }
    .tb-crack { z-index: 0; overflow: visible; transform-origin: 50% 0; pointer-events: none; filter: drop-shadow(0 0 1px rgba(0,0,0,.35)); }
    .tb-emoji { z-index: 3; margin: -8px 0 0 -8px; filter: drop-shadow(0 1px 1px rgba(0,0,0,.5)); }
    .tb-trail { z-index: 0; pointer-events: none; filter: brightness(1.7) saturate(.3); }
    .tb-ring { z-index: 3; width: 10px; height: 10px; margin: -5px 0 0 -5px; border: 2px solid #fff; border-radius: 50%; box-shadow: 0 0 6px rgba(255,255,255,.8); }
    .tb-fighter::before { content: ''; position: absolute; left: 5px; right: 5px; bottom: -2px; height: 4px; border-radius: 50%; background: rgba(0,0,0,.4); filter: blur(1px); }
    .tb-act, .tb-idle { width: 100%; height: 100%; transform-origin: 50% 100%; }
    .tb-idle { animation: tb-breathe 1.1s ease-in-out infinite; }
    .tb-fighter + .tb-fighter .tb-idle { animation-delay: -.55s; }
    @keyframes tb-breathe { 50% { transform: translateY(-1px) scaleY(.985); } }
    .tb-walk .tb-idle { animation: tb-step .26s ease-in-out infinite; }
    @keyframes tb-step { 50% { transform: translateY(-1.5px); } }
    .tb-svg { display: block; width: ${FIGHTER_W}px; height: ${FIGHTER_H}px; overflow: visible; filter: drop-shadow(0 1px 1.5px rgba(0,0,0,.55)); }
    .tb-flip > .tb-svg { transform: scaleX(-1); }
    .tb-rig { transform-box: view-box; transform-origin: 0 0; }
    .tb-cape { animation: tb-sway 1.8s ease-in-out infinite alternate; }
    @keyframes tb-sway { from { transform: rotate(0deg); } to { transform: rotate(5deg); } }
    .tb-illusion { opacity: .55 !important; filter: hue-rotate(40deg) brightness(1.3); }
    .tb-clone { z-index: 1; opacity: .85; filter: hue-rotate(25deg) brightness(1.15); }
    .tb-glow .tb-svg { filter: drop-shadow(0 0 3px #5dff7a) drop-shadow(0 1px 1.5px rgba(0,0,0,.55)); }
    .tb-charged .tb-eyes, .tb-charged .tb-fist { fill: #8dffb0; }
    .tb-charged .tb-svg { filter: drop-shadow(0 0 2.5px rgba(120,255,170,.9)) drop-shadow(0 1px 1.5px rgba(0,0,0,.55)); }
    .tb-storm .tb-svg { filter: drop-shadow(0 0 3px rgba(150,210,255,.95)) drop-shadow(0 1px 1.5px rgba(0,0,0,.55)); }

    .tb-hp { z-index: 3; opacity: 0; transition: opacity .35s ease; display: flex; align-items: center; gap: 3px; color: #fff; font-size: 7px; letter-spacing: .06em; text-shadow: 0 1px 2px #000; }
    .tb-hp.tb-show { opacity: 1; transition-duration: .1s; }
    .tb-hp-l { left: 2px; }
    .tb-hp-r { left: auto; right: 2px; flex-direction: row-reverse; }
    .tb-track { position: relative; width: 46px; height: 5px; overflow: hidden; border-radius: 2px; background: rgba(0,0,0,.55); box-shadow: 0 0 0 .5px rgba(255,255,255,.35); }
    .tb-track span { position: absolute; top: 0; bottom: 0; left: 0; width: 100%; }
    .tb-hp-r .tb-track span { left: auto; right: 0; }
    .tb-ghost { background: #ff5252; transition: width .6s ease .25s; }
    .tb-fill { background: linear-gradient(#7dff9a, #2fbf55); transition: width .15s ease-out, background .3s; }
    .tb-fill.tb-low { background: linear-gradient(#ffd36e, #f08a24); }
    .tb-fill.tb-crit { background: linear-gradient(#ff8a8a, #e53935); }
    .tb-dmg { z-index: 4; color: #fff; font: 900 9px/1 Impact, 'Arial Black', sans-serif; -webkit-text-stroke: .6px #300; text-shadow: 0 1px 0 #300; white-space: nowrap; }
    .tb-dmg.tb-heal { color: #8dffb0; -webkit-text-stroke-color: #032; }
    .tb-title { z-index: 4; left: 50%; top: 14px; translate: -50% 0; padding: 4px 8px; border-radius: 6px; background: rgba(8,8,18,.55); color: #fff; font: 900 12px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .08em; white-space: nowrap; -webkit-text-stroke: .8px #111; text-shadow: 0 2px 0 #111, 0 0 8px rgba(255,255,255,.5); }
    .tb-title i { font-style: normal; color: #ffd23f; padding: 0 4px; font-size: 9px; }

    .tb-bubble { z-index: 3; padding: 3px 5px; border-radius: 6px; font-size: 8px; white-space: nowrap; box-shadow: 0 2px 6px rgba(0,0,0,.35); animation: tb-pop .2s ease-out; transition: opacity .25s; }
    .tb-bubble::after { content: ''; position: absolute; left: var(--tail, 50%); bottom: -3px; width: 6px; height: 6px; margin-left: -3px; background: inherit; transform: rotate(45deg); }
    .tb-bubble.tb-out { opacity: 0; }
    .tb-bubble-loki { background: #fff7d6; color: #1d3a1f; }
    .tb-bubble-doom { background: #1d2b22; color: #cfe8d6; }
    .tb-bubble-thor { background: #fff; color: #8a1a1f; }
    @keyframes tb-pop { from { opacity: 0; transform: translateY(4px) scale(.8); } }

    .tb-dagger { z-index: 2; width: 12px; height: 3px; margin: -1.5px 0 0 -6px; background: linear-gradient(90deg, #c99a2e 0 35%, #f1f5f8 35%); clip-path: polygon(0 0, 78% 0, 100% 50%, 78% 100%, 0 100%); }
    .tb-magic { z-index: 2; width: 10px; height: 10px; margin: -5px 0 0 -5px; border-radius: 50%; background: radial-gradient(circle, #f2fff0 0 20%, #5df07a 45%, rgba(40,200,80,0) 72%); box-shadow: 0 0 8px #47e06a; }
    .tb-orb { z-index: 2; width: 14px; height: 14px; margin: -7px 0 0 -7px; border-radius: 50%; background: radial-gradient(circle, #fff 0 18%, #9dffbf 40%, #20b45a 65%, rgba(20,180,90,0) 72%); box-shadow: 0 0 10px 2px rgba(80,255,150,.7); }
    .tb-hammer { z-index: 2; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; filter: drop-shadow(0 0 2px rgba(170,220,255,.9)); }
    .tb-hammer svg { display: block; }
    .tb-wave { z-index: 2; width: 18px; height: 7px; margin: -3.5px 0 0 -9px; border-radius: 50%; border-top: 2px solid rgba(255,240,200,.95); background: radial-gradient(ellipse at 50% 100%, rgba(255,220,150,.6), transparent 70%); }
    .tb-beam { z-index: 2; height: 4px; margin-top: -2px; border-radius: 2px; background: linear-gradient(90deg, #fff, #b9ffd2 30%, #b9ffd2 70%, #fff); box-shadow: 0 0 6px 2px rgba(80,255,150,.75); }
    .tb-shield { z-index: 2; width: 44px; height: 56px; margin: -28px 0 0 -22px; border: 1.5px solid rgba(140,220,255,.9); border-radius: 50%; background: radial-gradient(ellipse, rgba(140,220,255,.05) 55%, rgba(140,220,255,.35)); box-shadow: 0 0 8px rgba(140,220,255,.6); }
    .tb-poof { z-index: 2; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; background: radial-gradient(circle, rgba(170,255,180,.9), rgba(60,200,90,.45) 45%, transparent 70%); }
    .tb-spark { z-index: 2; width: 3px; height: 3px; margin: -1.5px 0 0 -1.5px; border-radius: 50%; box-shadow: 0 0 3px currentColor; background: currentColor; }
    .tb-dust { z-index: 0; top: auto; bottom: ${FEET - 3}px; width: 12px; height: 6px; margin-left: -6px; border-radius: 50%; background: rgba(200,190,170,.65); filter: blur(.6px); }
    .tb-whiteout { z-index: 3; left: -40px !important; top: -40px !important; right: -40px; bottom: -20px; border-radius: 30px; }
    .tb-pow { z-index: 3; display: grid; place-items: center; width: 32px; height: 24px; margin: -12px 0 0 -16px; background: #ffd23f; color: #d62828; font: 900 7px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .02em; clip-path: polygon(50% 0, 61% 26%, 92% 10%, 76% 40%, 100% 52%, 74% 62%, 88% 96%, 58% 76%, 44% 100%, 38% 74%, 8% 90%, 24% 60%, 0 44%, 26% 36%, 14% 6%, 40% 24%); }
    .tb-stars { z-index: 3; margin-left: -12px; color: #ffe066; font-size: 7px; text-shadow: 0 0 3px rgba(0,0,0,.8); animation: tb-spin 1s linear infinite; }
    @keyframes tb-spin { to { rotate: 360deg; } }
    .tb-idle { position: relative; }
    .tb-px .tb-idle { animation: none; }
    .tb-svg.tb-sprite { position: absolute; image-rendering: pixelated; transform-origin: 50% 100%; }
    .tb-px.tb-walk .tb-idle { animation: tb-step .26s ease-in-out infinite; }
    .tb-svg.tb-pixel { position: absolute; left: 0; bottom: 0; width: ${PX.w * PX.scale}px; height: ${PX.h * PX.scale}px; image-rendering: pixelated; transform-origin: ${PX.center * PX.scale}px 50%; }
    .tb-stage { z-index: 0; width: 100%; height: 100%; overflow: hidden; pointer-events: none; }
    .tb-stage canvas { display: block; width: 100%; height: 100%; image-rendering: pixelated; }
    .tb-drop { position: absolute; left: 0; top: 0; width: 1px; height: 4px; background: rgba(180,210,255,.75); }
    .tb-flake { position: absolute; left: 0; top: 0; width: 2px; height: 2px; background: #fff; }
    .tb-fighter { pointer-events: auto; cursor: pointer; }
    .tb-you { position: absolute; left: 17px; top: -6px; translate: -50% 0; color: #ffd23f; font: 900 6px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .05em; text-shadow: 0 1px 1px #000; pointer-events: none; }
    .tb-alert { z-index: 5; display: grid; place-items: center; width: 13px; height: 13px; margin: -6.5px 0 0 -6.5px; border-radius: 50%; background: #ffd23f; color: #c62828; font: 900 9px/1 Impact, 'Arial Black', sans-serif; box-shadow: 0 0 0 1.5px #c62828, 0 0 8px #ffd23f; pointer-events: auto; cursor: pointer; animation: tb-alert .28s ease-in-out infinite alternate; }
    @keyframes tb-alert { to { scale: 1.25; } }
    .tb-heart { z-index: 4; color: #ff6b9a; font: 900 9px/1 sans-serif; text-shadow: 0 1px 1px #000; }
    .tb-panel { z-index: 6; left: 0; top: 0; width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; border-radius: 8px; background: rgba(8,8,18,.74); color: #fff; pointer-events: auto; }
    .tb-panel p { margin: 0; font: 900 8px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .1em; }
    .tb-picks { display: flex; gap: 5px; }
    .tb-arena button { all: unset; box-sizing: border-box; cursor: pointer; pointer-events: auto; }
    .tb-picks button { display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 2px 4px 3px; border-radius: 5px; background: rgba(255,255,255,.1); font: 800 7px/1 RetroClockInter, Inter, 'Segoe UI', sans-serif; letter-spacing: .05em; }
    .tb-picks button:hover, .tb-picks button:focus-visible { background: rgba(255,255,255,.26); }
    .tb-picks canvas { width: 30px; height: 27px; image-rendering: pixelated; }
    .tb-skip { color: #bbb; font: 600 7px/1 RetroClockInter, Inter, 'Segoe UI', sans-serif; }
    .tb-skip:hover { color: #fff; }
    .tb-bet { z-index: 5; left: 50%; top: auto; bottom: 1px; translate: -50% 0; display: flex; align-items: center; gap: 3px; padding: 2px 3px 2px 6px; border-radius: 999px; background: rgba(8,8,18,.85); color: #fff; font: 800 7px/1 RetroClockInter, Inter, 'Segoe UI', sans-serif; white-space: nowrap; pointer-events: auto; }
    .tb-bet button { padding: 2px 6px; border-radius: 999px; background: rgba(255,255,255,.14); }
    .tb-bet button:hover, .tb-bet button:focus-visible { background: rgba(255,255,255,.3); }
    .tb-result { z-index: 5; left: 50%; top: auto; bottom: 1px; translate: -50% 0; padding: 2px 7px; border-radius: 999px; background: rgba(8,8,18,.88); color: #fff; font: 800 7px/1.2 RetroClockInter, Inter, 'Segoe UI', sans-serif; white-space: nowrap; animation: tb-pop .25s ease-out; }
    .tb-title small { display: block; margin-bottom: 3px; color: #ffd23f; font-size: 7px; letter-spacing: .12em; text-align: center; }
    .tb-title em { display: block; margin-top: 3px; color: #cfe3ff; font-size: 6px; font-style: normal; letter-spacing: .14em; text-align: center; }
    .tb-banner { z-index: 4; left: 50%; top: 22px; translate: -50% 0; color: #ffd84a; font: 900 14px/1 Impact, 'Arial Black', sans-serif; letter-spacing: .06em; white-space: nowrap; -webkit-text-stroke: 1px #3a2500; text-shadow: 0 2px 0 #3a2500, 0 0 10px rgba(255,200,60,.7); animation: tb-banner .5s cubic-bezier(.3,1.6,.5,1); }
    @keyframes tb-banner { from { opacity: 0; scale: .3; } }
  `;

  // ---------- records and story ----------
  // Saved between sessions: wins per fighter, rivalry scores, your picks and bets, story progress.
  function blankStats() {
    return { fighters: {}, rivals: {}, bets: { w: 0, l: 0, streak: 0, best: 0 }, story: { chapter: 0, date: '', last: null } };
  }

  function normalizeStats(value) {
    const blank = blankStats();
    const obj = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    if (!value || typeof value !== 'object') return blank;
    return {
      fighters: obj(value.fighters),
      rivals: obj(value.rivals),
      bets: { ...blank.bets, ...obj(value.bets) },
      story: { ...blank.story, ...obj(value.story) }
    };
  }

  const pad2 = n => String(n).padStart(2, '0');
  const today = (date = new Date()) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  const rivalKey = (a, b) => [a, b].sort().join('|');
  const nameOf = id => CHARACTERS[id].name;

  // The chapter waiting today, or null once today's chapter has been fought.
  function nextChapter(stats, date = today()) {
    const story = stats.story;
    if (story.date === date) return null;
    const chapter = (story.chapter || 0) + 1;
    const last = story.last && CHARACTERS[story.last.winner] && CHARACTERS[story.last.loser] ? story.last : null;
    if (chapter === 1 || !last) return { chapter, title: 'BROTHERS', pair: ['loki', 'thor'], revenge: null };
    if (chapter % 3 === 0) {
      const outsider = Object.keys(CHARACTERS).find(id => id !== last.winner && id !== last.loser);
      if (outsider) return { chapter, title: `${nameOf(outsider)} WANTS IN`, pair: [outsider, last.winner], revenge: null };
    }
    return { chapter, title: `${nameOf(last.loser)} WANTS REVENGE`, pair: [last.loser, last.winner], revenge: last.loser };
  }

  function rivalry(stats, a, b) {
    const score = stats.rivals[rivalKey(a, b)] || {};
    return [score[a] || 0, score[b] || 0];
  }

  /** Short summary lines of a saved record, for settings panels and the popup. */
  function describe(value) {
    const stats = normalizeStats(value);
    const lines = [];
    const { w, l, streak, best } = stats.bets;
    lines.push(w + l ? `Your calls: ${w}W ${l}L · streak ${streak}${streak >= 3 ? '🔥' : ''} (best ${best})` : 'Your calls: pick or back a fighter to start a streak');
    const fighters = Object.keys(CHARACTERS).map(id => {
      const r = stats.fighters[id] || {};
      return `${nameOf(id)} ${r.w || 0}–${r.l || 0}`;
    });
    lines.push(`Wins–losses: ${fighters.join(' · ')}`);
    const story = stats.story;
    if (story.chapter && story.last && CHARACTERS[story.last.winner]) {
      lines.push(`Story: chapter ${story.chapter}, ${nameOf(story.last.winner)} beat ${nameOf(story.last.loser)}. ${story.date === today() ? 'Next chapter tomorrow.' : 'A new chapter is waiting.'}`);
    } else {
      lines.push('Story: the first fight of each day plays the next chapter.');
    }
    return lines;
  }

  /**
   * options: card (the clock element), isEmojiSize() (true while the clock shows emoji),
   * styleParent and layerParent (where the <style> and the arena go; a shadow root works,
   * the arena's gradients resolve inside it), onEnd() (called once a battle is over or stopped),
   * store ({ load(), save(stats) }, either may return a promise), onStats(stats) (after each
   * change to the record), getStyle() ('pixel', 'retro' or 'cartoon'), spriteUrl(id) (sprite
   * images), throwables() (extra page elements fighters may pick up and throw).
   * start() takes a pair of fighter ids such as ['thor', 'loki'], or { pair, manual }:
   * a manual start offers the fighter picker; the first fight of a day plays the story.
   */
  function create({ card, isEmojiSize, styleParent = document.head, layerParent = document.body, onEnd, store, onStats, getStyle, spriteUrl, throwables }) {
    let current = null;
    let stats = blankStats();
    // Optional hand-drawn sprite images (one still per fighter). Missing files fall back to the built-in sprites.
    const sprites = {};
    if (spriteUrl) {
      Object.keys(CHARACTERS).forEach(id => {
        const image = new Image();
        image.onload = () => { sprites[id] = image; };
        image.src = spriteUrl(id);
      });
    }
    const style = el('style');
    style.textContent = CSS;
    styleParent.append(style);
    card.classList.add('tb-card');

    async function refresh() {
      if (!store?.load) return stats;
      try {
        stats = normalizeStats(await store.load());
      } catch (error) {
        console.error(error);
      }
      return stats;
    }
    refresh().then(value => onStats?.(value));

    async function record(change) {
      await refresh();
      change(stats);
      onStats?.(stats);
      try {
        await store?.save?.(stats);
      } catch (error) {
        console.error(error);
      }
    }

    function start(arg) {
      if (current) return false;
      const options = Array.isArray(arg) ? { pair: arg } : (arg || {});
      const battle = { alive: true, done: false, timers: new Set(), intervals: new Set(), cleanup: [] };
      current = battle;
      fight(battle, options)
        .catch(error => { if (error !== STOP) console.error(error); })
        .finally(() => finish(battle));
      return true;
    }

    function stop() {
      if (current) finish(current);
    }

    function finish(battle) {
      if (battle.done) return;
      battle.done = true;
      battle.alive = false;
      cancelAnimationFrame(battle.frame);
      battle.timers.forEach(clearTimeout);
      battle.intervals.forEach(clearInterval);
      battle.cleanup.forEach(fn => fn());
      card.classList.remove('tb-battling');
      const arena = battle.arena;
      if (arena) {
        arena.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
        setTimeout(() => arena.remove(), 380);
      }
      if (current === battle) current = null;
      onEnd?.();
    }

    async function fight(battle, { pair, manual = false } = {}) {
      const arena = el('div', 'tb-arena', layerParent);
      arena.innerHTML = DEFS;
      battle.arena = arena;
      const width = isEmojiSize() ? 180 : clamp(card.offsetWidth + 20, 200, 290);
      const ground = ARENA_H - FEET;
      arena.style.width = width + 'px';
      const look = getStyle?.() || 'pixel';
      const pixel = look !== 'cartoon';
      const hasArt = id => Boolean(CHARACTERS[id].svg || PIXEL_CHARS[id]);
      // Your sprites take the stage in the pixel style; fighters with no other art always use theirs.
      const imageFor = id => (SPRITE_INFO[id] && sprites[id] && (look === 'pixel' || !hasArt(id)) ? sprites[id] : null);

      // Timers that die with the battle.
      const later = (fn, ms) => {
        const id = setTimeout(() => { battle.timers.delete(id); if (battle.alive) fn(); }, ms);
        battle.timers.add(id);
        return id;
      };
      const every = (fn, ms) => {
        const id = setInterval(() => { if (battle.alive) fn(); }, ms);
        battle.intervals.add(id);
        return id;
      };

      const fx = document.createElementNS(SVG_NS, 'svg');
      fx.setAttribute('class', 'tb-fx');
      fx.setAttribute('width', width);
      fx.setAttribute('height', ARENA_H);
      arena.append(fx);

      // Stand on top of the card; if the card hugs the top of the screen, hang below it.
      function place() {
        const rect = card.getBoundingClientRect();
        const emoji = isEmojiSize();
        const faceTop = emoji ? rect.top + 37 : rect.top;
        const centerX = emoji ? rect.left + 68.5 : rect.left + rect.width / 2;
        let top = faceTop - ARENA_H + FEET + 1;
        const above = top >= -6;
        battle.above = above;
        if (!above) top = rect.bottom + 2;
        arena.style.left = clamp(centerX - width / 2, 4, innerWidth - width - 4) + 'px';
        arena.style.top = Math.max(0, top) + 'px';
        card.classList.toggle('tb-battling', emoji && above);
        battle.frame = requestAnimationFrame(place);
      }
      place();

      const wait = ms => new Promise((resolve, reject) => {
        setTimeout(() => (battle.alive ? resolve() : reject(STOP)), ms);
      });
      const anim = (node, keyframes, options) => (node ? node.animate(keyframes, typeof options === 'number' ? { duration: options } : options) : null);

      // ---------- fighters ----------
      function fighter(id, side) {
        const def = CHARACTERS[id];
        const root = el('div', `tb-fighter tb-${id}${pixel ? ' tb-px' : ''}`, arena);
        const act = el('div', 'tb-act', root);
        const idle = el('div', 'tb-idle', act);
        const hp = el('div', `tb-hp tb-hp-${side < 0 ? 'l' : 'r'}`, arena);
        const label = el('b', '', hp);
        label.textContent = def.name;
        label.style.color = def.color;
        const track = el('i', 'tb-track', hp);
        const ghost = el('span', 'tb-ghost', track);
        const fill = el('span', 'tb-fill', track);
        const rageBar = el('i', 'tb-rage', hp);
        const rageFill = el('span', '', rageBar);
        const f = {
          id, def, side, root, act, idle, hp: MAX_HP, lines: def.lines, parts: {}, weapon: null,
          bar: { box: hp, fill, ghost, rage: rageFill }, rage: 0, x: 0, face: -side, bubble: null, usedSpecial: false, fury: 0, boost: 0
        };
        const image = imageFor(id);
        if (image) {
          // Your sprite image, rigged so arms and legs swing.
          const canvas = el('canvas', 'tb-svg tb-sprite', idle);
          const span = 64 + SPRITE_PAD * 2;
          canvas.width = canvas.height = span * SPRITE_RES;
          const info = SPRITE_INFO[id];
          const scale = SPRITE_SIZE * (info.scale || 1) / 64;
          canvas.style.width = canvas.style.height = span * scale + 'px';
          canvas.style.left = (FIGHTER_W - span * scale) / 2 + 'px';
          canvas.style.bottom = -(64 + SPRITE_PAD - info.foot) * scale + 'px';
          f.sprite = buildRig(image, info);
          f.sprite.src = image.src;
          f.natural = info.facing;
        }
        if (image || pixel) {
          const canvas = image ? idle.firstElementChild : el('canvas', 'tb-svg tb-pixel', idle);
          if (!image) {
            canvas.width = PX.w;
            canvas.height = PX.h;
          }
          f.ctx = canvas.getContext('2d');
          f.pix = { pose: 'down', legs: 0, breath: false, sway: false, weapon: true };
          f.poseToken = 0;
          redraw(f);
          // Breathing: the head bobs a pixel while standing still.
          every(() => {
            if (f.walkTimer || f.hp <= 0) return;
            f.pix.breath = !f.pix.breath;
            f.pix.sway = f.pix.breath;
            redraw(f);
          }, side < 0 ? 520 : 560);
        } else {
          idle.innerHTML = def.svg;
          const q = selector => idle.querySelector(selector);
          f.parts = { cape: q('.tb-cape'), armB: q('.tb-arm-b'), legB: q('.tb-leg-b'), legF: q('.tb-leg-f'), head: q('.tb-head'), arm: q('.tb-arm') };
          f.weapon = q('.tb-weapon');
        }
        f.svg = idle.firstElementChild;
        root.addEventListener('pointerdown', event => {
          event.stopPropagation();
          event.preventDefault();
          cheer(f);
        });
        return f;
      }

      function redraw(f) {
        if (!f.ctx) return;
        if (f.sprite) {
          drawSprite(f.ctx, f.sprite, f.pix);
        } else {
          drawPixel(f.ctx, f.id, { ...f.pix, pose: PIXEL_POSE[f.pix.pose] || f.pix.pose }, look === 'retro');
        }
      }

      function setPose(f, pose, ms) {
        if (!f.pix) return;
        const token = ++f.poseToken;
        f.pix.pose = pose;
        redraw(f);
        if (ms) later(() => { if (f.poseToken === token) setPose(f, 'down'); }, ms);
      }

      function showWeapon(f, on) {
        if (f.pix) {
          f.pix.weapon = on;
          redraw(f);
        } else if (f.weapon) {
          f.weapon.style.visibility = on ? '' : 'hidden';
        }
      }

      // A copy of a fighter's body (for clones and illusions), pixels included.
      function cloneFighter(f) {
        const copy = f.root.cloneNode(true);
        copy.querySelectorAll('.tb-you').forEach(node => node.remove());
        const from = f.root.querySelectorAll('canvas');
        copy.querySelectorAll('canvas').forEach((canvas, i) => canvas.getContext('2d').drawImage(from[i], 0, 0));
        return copy;
      }

      // The fighter's own weapon, cut from their sprite, for throws.
      function weaponArt(f) {
        const box = f.sprite?.info.armF.weapon;
        if (!box) return '';
        const [x, y, w, h] = box;
        const scale = SPRITE_SIZE / 64;
        return `<i style="display:block;width:${w * scale}px;height:${h * scale}px;margin:${(13 - h * scale) / 2}px 0 0 ${(13 - w * scale) / 2}px;background:url('${f.sprite.src}') ${-x * scale}px ${-y * scale}px / ${64 * scale}px ${64 * scale}px no-repeat;image-rendering:pixelated"></i>`;
      }

      // ---------- who fights ----------
      const ids = Object.keys(CHARACTERS).filter(id => hasArt(id) || imageFor(id));
      const validPair = list => Array.isArray(list) && list.length === 2 && list.every(id => ids.includes(id)) && list[0] !== list[1];
      const randomPair = () => [...ids].sort(() => Math.random() - .5).slice(0, 2);
      await refresh();
      const story = validPair(pair) ? null : nextChapter(stats);
      let mine = null;
      let chosen = validPair(pair) ? pair : story && validPair(story.pair) ? [...story.pair] : null;

      anim(arena, [{ opacity: 0 }, { opacity: 1 }], 350);
      if (!chosen && manual) {
        mine = await pickFighter();
        chosen = mine ? [mine, pick(ids.filter(id => id !== mine))] : randomPair();
      }
      if (!chosen) chosen = randomPair();
      const [leftId, rightId] = chosen;
      const left = fighter(leftId, -1);
      const right = fighter(rightId, 1);
      left.foe = right;
      right.foe = left;
      const byId = id => (left.id === id ? left : right.id === id ? right : null);
      if (mine) markYou(byId(mine), 'YOU');
      if (story?.revenge) byId(story.revenge).fury = 2;

      function pickFighter() {
        return new Promise(resolve => {
          const panel = el('div', 'tb-panel', arena);
          el('p', '', panel).textContent = 'PICK YOUR FIGHTER';
          const picks = el('div', 'tb-picks', panel);
          const done = id => {
            if (!panel.isConnected) return;
            panel.remove();
            resolve(id);
          };
          ids.forEach(id => {
            const button = el('button', '', picks);
            button.type = 'button';
            const face = el('canvas', '', button);
            face.width = 20;
            face.height = 18;
            const full = document.createElement('canvas');
            full.width = PX.w;
            full.height = PX.h;
            const image = imageFor(id);
            if (image) {
              // The top of the sprite: head and shoulders.
              const w = image.naturalWidth;
              const h = image.naturalHeight;
              const ctx = face.getContext('2d');
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(image, w * .18, h * .02, w * .64, h * .58, 0, 0, 20, 18);
            } else {
              drawPixel(full.getContext('2d'), id, {}, look === 'retro');
              face.getContext('2d').drawImage(full, 2, 0, 20, 18, 0, 0, 20, 18);
            }
            const name = el('span', '', button);
            name.textContent = nameOf(id);
            name.style.color = CHARACTERS[id].color;
            button.addEventListener('click', () => done(id));
          });
          const skip = el('button', 'tb-skip', panel);
          skip.type = 'button';
          skip.textContent = 'Just watch';
          skip.addEventListener('click', () => done(null));
          later(() => done(null), 10000);
          battle.cleanup.push(() => done(null));
        });
      }

      function markYou(f, text) {
        f.root.querySelector('.tb-you')?.remove();
        el('b', 'tb-you', f.root).textContent = text;
      }

      // Anyone can back a fighter while they walk in.
      function offerBet() {
        const bar = el('div', 'tb-bet', arena);
        el('span', '', bar).textContent = 'Back:';
        [left, right].forEach(f => {
          const button = el('button', '', bar);
          button.type = 'button';
          button.textContent = f.def.name;
          button.style.color = f.def.color;
          button.addEventListener('click', () => {
            mine = f.id;
            markYou(f, 'BET');
            bar.remove();
          });
        });
        later(() => bar.remove(), 4500);
      }

      // ---------- cheering and counters ----------
      let alert = null;

      function cheer(f) {
        if (f.hp <= 0 || left.hp <= 0 || right.hp <= 0) return;
        if (alert && f.id === mine) {
          counter();
          return;
        }
        const now = performance.now();
        if (now - (f.cheered || 0) < 500) return;
        f.cheered = now;
        f.boost = Math.min(6, f.boost + 2);
        const at = headTop(f);
        burstAt('tb-heart', { x: at.x - 4 + rand(-4, 4), y: at.y - 4 }, [
          { transform: 'translateY(0) scale(.5)', opacity: 1 },
          { transform: 'translateY(-14px) scale(1.2)', opacity: 0 }
        ], 700, '♥');
      }

      function openAlert(o, def) {
        closeAlert();
        const node = el('button', 'tb-alert', arena);
        node.type = 'button';
        node.textContent = '!';
        node.title = 'Counter! (click or press Space)';
        const at = headTop(def);
        node.style.left = at.x + 'px';
        node.style.top = Math.max(7, at.y - 6) + 'px';
        node.addEventListener('pointerdown', event => {
          event.stopPropagation();
          event.preventDefault();
          counter();
        });
        alert = { o, node };
      }

      function closeAlert() {
        alert?.node.remove();
        alert = null;
      }

      function counter() {
        if (!alert) return;
        alert.o.countered = true;
        sparks({ x: parseFloat(alert.node.style.left), y: parseFloat(alert.node.style.top) }, '#ffd23f', 5);
        closeAlert();
      }

      function onKey(event) {
        if (!alert || (event.key !== ' ' && event.key !== 'Enter')) return;
        const target = event.composedPath?.()[0] || event.target;
        if (target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '')) return;
        event.preventDefault();
        counter();
      }
      document.addEventListener('keydown', onKey, true);
      battle.cleanup.push(() => document.removeEventListener('keydown', onKey, true));

      const home = f => (f.side < 0 ? width / 2 - FIGHTER_W - 16 : width / 2 + 16);
      const center = f => ({ x: f.x + FIGHTER_W / 2, y: ground - 24 });
      const hand = f => ({ x: f.x + (f.face > 0 ? 31 : 3), y: ground - 19 });
      const sky = f => ({ x: f.x + FIGHTER_W / 2 + f.face * 3, y: ground - 46 });
      const headTop = f => ({ x: f.x + FIGHTER_W / 2, y: ground - FIGHTER_H + 4 });
      const past = (from, to) => ({ x: to.x + Math.sign(to.x - from.x) * 50, y: to.y + 3 });

      function setX(f, x, ms = 0, easing = 'ease-in-out') {
        x = clamp(x, -2, width - FIGHTER_W + 2);
        const from = f.x;
        f.root.style.left = x + 'px';
        f.x = x;
        f.move?.cancel();
        f.move = ms ? anim(f.root, [{ left: from + 'px' }, { left: x + 'px' }], { duration: ms, easing }) : null;
      }

      function setFace(f, face = -f.side) {
        f.face = face || -f.side;
        f.idle.classList.toggle('tb-flip', f.face * (f.natural || 1) < 0);
      }

      // ---------- body language ----------
      function armPose(f, angles, ms, offsets, easing = 'ease-out') {
        if (f.pix) {
          // Sprites swap between a few arm frames instead of rotating.
          const poseOf = deg => (deg <= -140 ? 'up' : deg <= -40 ? 'forward' : deg >= 30 ? 'back' : 'down');
          const token = ++f.poseToken;
          angles.forEach((deg, i) => {
            const at = (offsets ? offsets[i] : i / Math.max(1, angles.length - 1)) * ms;
            const apply = () => {
              if (f.poseToken !== token || f.hp <= 0) return;
              f.pix.pose = poseOf(deg);
              redraw(f);
            };
            if (at <= 0) apply();
            else later(apply, at);
          });
          return null;
        }
        return anim(f.parts.arm, angles.map((deg, i) => ({ transform: `rotate(${deg}deg)`, ...(offsets ? { offset: offsets[i] } : {}) })), { duration: ms, easing });
      }
      const point = (f, ms = 600) => armPose(f, [0, -82, -82, 0], ms, [0, .25, .8, 1]);
      const raise = (f, ms = 900) => armPose(f, [0, -170, -170, 0], ms, [0, .25, .85, 1]);
      const swing = (f, ms = 380) => armPose(f, [0, 55, -115, -60, 0], ms, [0, .3, .55, .8, 1], 'cubic-bezier(.3,0,.2,1)');
      const throwArm = (f, ms = 450) => armPose(f, [0, 75, -95, -40, 0], ms, [0, .4, .6, .8, 1]);
      const lunge = (f, px = 6) => anim(f.act, [{ transform: 'none' }, { transform: `translateX(${f.face * px}px) rotate(${f.face * 4}deg)` }, { transform: 'none' }], { duration: 280, easing: 'ease-out' });

      function glow(f, className, ms) {
        f.root.classList.add(className);
        setTimeout(() => f.root.classList.remove(className), ms);
      }

      function walkCycle(f, stepMs) {
        stopWalk(f);
        if (f.pix) {
          f.pix.legs = 1;
          f.pix.breath = false;
          redraw(f);
          f.walkTimer = every(() => {
            f.pix.legs = f.pix.legs === 1 ? 2 : 1;
            f.pix.sway = !f.pix.sway;
            redraw(f);
          }, stepMs);
          f.root.classList.add('tb-walk');
          return;
        }
        const options = { duration: stepMs, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' };
        f.walking = [
          anim(f.parts.legF, [{ transform: 'rotate(26deg)' }, { transform: 'rotate(-26deg)' }], options),
          anim(f.parts.legB, [{ transform: 'rotate(-26deg)' }, { transform: 'rotate(26deg)' }], options),
          anim(f.parts.armB, [{ transform: 'rotate(-20deg)' }, { transform: 'rotate(20deg)' }], options),
          anim(f.parts.cape, [{ transform: 'rotate(6deg)' }, { transform: 'rotate(14deg)' }], options)
        ].filter(Boolean);
        f.root.classList.add('tb-walk');
      }

      function stopWalk(f) {
        f.walking?.forEach(animation => animation.cancel());
        f.walking = null;
        if (f.walkTimer) {
          clearInterval(f.walkTimer);
          battle.intervals.delete(f.walkTimer);
          f.walkTimer = null;
          f.pix.legs = 0;
          redraw(f);
        }
        f.root.classList.remove('tb-walk');
      }

      async function moveTo(f, x, ms, run = false) {
        walkCycle(f, run ? 120 : 240);
        const lean = run ? anim(f.act, [{ transform: 'none' }, { transform: `rotate(${f.face * 10}deg)`, offset: .2 }, { transform: `rotate(${f.face * 10}deg)`, offset: .85 }, { transform: 'none' }], ms) : null;
        setX(f, x, ms, run ? 'ease-in' : 'ease-in-out');
        try {
          await wait(ms);
        } finally {
          stopWalk(f);
          lean?.cancel();
        }
        if (run) dust(center(f).x - f.face * 8);
      }

      async function dashTo(f, foe) {
        const x = foe.x - f.face * 22;
        await moveTo(f, x, clamp(Math.abs(x - f.x) * 6, 160, 380), true);
      }

      async function goHome(f) {
        setFace(f);
        const x = home(f);
        if (Math.abs(x - f.x) < 2) return;
        await moveTo(f, x, clamp(Math.abs(x - f.x) * 8, 200, 520));
      }

      // ---------- effects ----------
      function say(f, text, ms = 1200) {
        f.bubble?.remove();
        const bubble = el('div', `tb-bubble tb-bubble-${f.id}`, arena);
        bubble.textContent = text;
        const cx = center(f).x;
        const left = clamp(cx - bubble.offsetWidth / 2, -8, width - bubble.offsetWidth + 8);
        bubble.style.left = left + 'px';
        bubble.style.top = ground - FIGHTER_H - bubble.offsetHeight - 2 + 'px';
        bubble.style.setProperty('--tail', clamp(cx - left, 6, bubble.offsetWidth - 6) + 'px');
        f.bubble = bubble;
        setTimeout(() => {
          bubble.classList.add('tb-out');
          setTimeout(() => bubble.remove(), 250);
        }, ms);
      }

      function burstAt(className, at, keyframes, ms, text) {
        const node = el('div', className, arena);
        if (text) node.textContent = text;
        node.style.left = at.x + 'px';
        node.style.top = at.y + 'px';
        anim(node, keyframes, { duration: ms, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => node.remove(), ms + 20);
        return node;
      }

      function pow(at) {
        burstAt('tb-pow', { x: at.x, y: at.y - 4 }, [
          { transform: `scale(.3) rotate(${rand(-15, 15)}deg)`, opacity: 1 },
          { transform: 'scale(1.15) rotate(0deg)', opacity: 1, offset: .35 },
          { transform: 'scale(1)', opacity: 1, offset: .75 },
          { transform: 'scale(1.1)', opacity: 0 }
        ], 620, pick(POWS));
      }

      const poof = at => burstAt('tb-poof', at, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.6)', opacity: 0 }], 450);

      function sparks(at, color = '#fff3b0', count = 6) {
        for (let i = 0; i < count; i++) {
          const angle = rand(0, Math.PI * 2);
          const distance = rand(6, 16);
          const spark = el('div', 'tb-spark', arena);
          spark.style.color = color;
          anim(spark, [
            { transform: `translate(${at.x}px, ${at.y}px) scale(1)`, opacity: 1 },
            { transform: `translate(${at.x + Math.cos(angle) * distance}px, ${at.y + Math.sin(angle) * distance}px) scale(.3)`, opacity: 0 }
          ], { duration: rand(260, 420), easing: 'ease-out', fill: 'forwards' });
          setTimeout(() => spark.remove(), 440);
        }
      }

      function dust(x) {
        [-1, 1].forEach(direction => {
          const puff = el('div', 'tb-dust', arena);
          puff.style.left = x + 'px';
          anim(puff, [{ transform: 'translateX(0) scale(.5)', opacity: .9 }, { transform: `translateX(${direction * 9}px) scale(1.4)`, opacity: 0 }], { duration: 420, easing: 'ease-out', fill: 'forwards' });
          setTimeout(() => puff.remove(), 440);
        });
      }

      function shake(px = 2) {
        anim(arena, [
          { transform: 'none' }, { transform: `translate(${px}px, ${-px / 2}px)` }, { transform: `translate(${-px}px, ${px / 2}px)` },
          { transform: `translate(${px / 2}px, 0)` }, { transform: 'none' }
        ], 220);
      }

      function whiteout(color) {
        const flash = el('div', 'tb-whiteout', arena);
        flash.style.background = `radial-gradient(ellipse, ${color}, transparent 75%)`;
        anim(flash, [{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out', fill: 'forwards' });
        setTimeout(() => flash.remove(), 540);
      }

      // A jagged lightning bolt: a glow stroke under a white core, flickering out.
      function bolt(from, to, { color = '#9fd8ff', width: strokeWidth = 2.2, ms = 320, jag = 5 } = {}) {
        flickerClock();
        const steps = Math.max(4, Math.round(Math.hypot(to.x - from.x, to.y - from.y) / 7));
        const points = [];
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const wobble = i && i < steps ? jag : 0;
          points.push(`${(from.x + (to.x - from.x) * t + rand(-wobble, wobble)).toFixed(1)},${(from.y + (to.y - from.y) * t + rand(-wobble, wobble) * .4).toFixed(1)}`);
        }
        const group = document.createElementNS(SVG_NS, 'g');
        [[color, strokeWidth * 2.6, .45], ['#fff', strokeWidth, 1]].forEach(([stroke, size, opacity]) => {
          const line = document.createElementNS(SVG_NS, 'polyline');
          line.setAttribute('points', points.join(' '));
          line.setAttribute('fill', 'none');
          line.setAttribute('stroke', stroke);
          line.setAttribute('stroke-width', size);
          line.setAttribute('stroke-linejoin', 'round');
          line.setAttribute('stroke-linecap', 'round');
          line.setAttribute('opacity', opacity);
          group.append(line);
        });
        group.style.filter = `drop-shadow(0 0 3px ${color})`;
        fx.append(group);
        anim(group, [{ opacity: 1 }, { opacity: .25, offset: .3 }, { opacity: 1, offset: .5 }, { opacity: 0 }], { duration: ms, fill: 'forwards' });
        setTimeout(() => group.remove(), ms + 20);
      }

      function beam(from, toX) {
        const node = el('div', 'tb-beam', arena);
        node.style.left = Math.min(from.x, toX) + 'px';
        node.style.top = from.y + 'px';
        node.style.width = Math.max(4, Math.abs(from.x - toX)) + 'px';
        node.style.transformOrigin = toX < from.x ? 'right center' : 'left center';
        anim(node, [
          { transform: 'scaleX(0)', opacity: 1 },
          { transform: 'scaleX(1)', opacity: 1, offset: .3 },
          { transform: 'scaleX(1)', opacity: 1, offset: .7 },
          { transform: 'scaleX(1) scaleY(.2)', opacity: 0 }
        ], { duration: 460, fill: 'forwards' });
        setTimeout(() => node.remove(), 480);
      }

      async function fly(className, from, to, ms, { spin = 0, fade = false, html = '' } = {}) {
        const node = el('div', className, arena);
        if (html) node.innerHTML = html;
        anim(node, [
          { transform: `translate(${from.x}px, ${from.y}px) rotate(0deg)`, opacity: 1 },
          { transform: `translate(${to.x}px, ${to.y}px) rotate(${spin}deg)`, opacity: fade ? 0 : 1 }
        ], { duration: ms, easing: 'linear', fill: 'forwards' });
        try {
          await wait(ms);
        } finally {
          node.remove();
        }
      }

      // ---------- damage ----------
      // Health bars stay hidden; a fighter's bar shows only while their health drops (or rises).
      function renderHp(f, quiet = false) {
        const percent = (f.hp / MAX_HP) * 100;
        if (!quiet) {
          f.bar.box.classList.add('tb-show');
          clearTimeout(f.bar.hide);
          f.bar.hide = later(() => f.bar.box.classList.remove('tb-show'), f.hp <= 0 ? 2600 : 1500);
        }
        f.bar.fill.style.width = percent + '%';
        f.bar.ghost.style.width = percent + '%';
        f.bar.fill.classList.toggle('tb-low', percent <= 50 && percent > 25);
        f.bar.fill.classList.toggle('tb-crit', percent <= 25);
      }

      function number(f, text, heal) {
        const at = headTop(f);
        const node = burstAt(`tb-dmg${heal ? ' tb-heal' : ''}`, { x: at.x + rand(-6, 2), y: at.y }, [
          { transform: 'translateY(0) scale(.6)', opacity: 1 },
          { transform: 'translateY(-6px) scale(1.15)', opacity: 1, offset: .25 },
          { transform: 'translateY(-16px) scale(1)', opacity: 0 }
        ], 750, text);
        node.style.marginLeft = '-6px';
      }

      function hurt(f, amount) {
        f.hp = Math.max(0, f.hp - amount);
        renderHp(f);
        number(f, `-${amount}`);
        addRage(f, amount * 2.4);
      }

      // ---------- rage ----------
      function addRage(f, amount) {
        if (f.usedRage || f.hp <= 0) return;
        const before = f.rage;
        f.rage = Math.min(100, f.rage + amount);
        f.bar.rage.style.width = f.rage + '%';
        if (before < 100 && f.rage >= 100) {
          f.root.classList.add('tb-raging');
          el('b', 'tb-rage-tag', f.root).textContent = 'RAGE';
          say(f, pick(['RAAAGH!', 'Enough!', 'Now I’m angry!']), 900);
        }
      }

      function endRage(f) {
        f.usedRage = true;
        f.rage = 0;
        f.bar.rage.style.width = '0%';
        f.root.classList.remove('tb-raging');
        f.root.querySelector('.tb-rage-tag')?.remove();
      }

      function heal(f, amount) {
        f.hp = Math.min(MAX_HP, f.hp + amount);
        renderHp(f);
        number(f, `+${amount}`, true);
      }

      // Knocked away from the attacker; heavy blows launch, floor and (unless KO) get back up.
      async function knock(f, from, distance, heavy) {
        const away = Math.sign(f.x - from.x) || -f.face;
        setX(f, f.x + away * distance, heavy ? 420 : 220, 'cubic-bezier(.2,.8,.3,1)');
        anim(f.parts.head, [{ transform: 'none' }, { transform: `rotate(${away * f.face * 18}deg)` }, { transform: 'none' }], 300);
        if (!heavy) {
          anim(f.act, [{ transform: 'none' }, { transform: `rotate(${away * 12}deg)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
          await wait(230);
          return;
        }
        const tilt = away * 84;
        f.down?.cancel();
        f.down = anim(f.act, [
          { transform: 'none' },
          { transform: `translateY(-16px) rotate(${tilt * .45}deg)`, offset: .35 },
          { transform: `translateY(0) rotate(${tilt}deg)`, offset: .78 },
          { transform: `translateY(-3px) rotate(${tilt}deg)`, offset: .88 },
          { transform: `rotate(${tilt}deg)` }
        ], { duration: 560, easing: 'ease-in', fill: 'forwards' });
        await wait(440);
        dust(center(f).x + away * 10);
        shake(2);
        await wait(140);
        if (f.hp <= 0) return;
        await wait(260);
        f.down.cancel();
        f.down = null;
        anim(f.act, [{ transform: `rotate(${tilt}deg)` }, { transform: `rotate(${-tilt * .08}deg)`, offset: .7 }, { transform: 'none' }], { duration: 360, easing: 'ease-out' });
        await wait(360);
      }

      async function hit(att, def, amount, { heavy = false, push, at } = {}) {
        // Revenge fury and the crowd's cheers add to the blow.
        hurt(def, amount + att.fury + att.boost);
        att.boost = 0;
        if (def.hp <= 0) heavy = true;
        if (def.hp > 0) setPose(def, 'back', heavy ? 700 : 320);
        if (def.sprite) anim(def.svg, [{ rotate: '0deg' }, { rotate: `${-def.face * 9}deg` }, { rotate: '0deg' }], { duration: heavy ? 420 : 260, easing: 'ease-out' });
        const spot = at || { x: center(def).x - Math.sign(def.x - att.x) * 6, y: ground - 26 };
        anim(def.svg, [{ filter: 'brightness(1)' }, { filter: 'brightness(2.8) saturate(.2)' }, { filter: 'brightness(1)' }], 260);
        pow(spot);
        sparks(spot, heavy ? '#ffd23f' : '#fff3b0', heavy ? 10 : 6);
        if (heavy && !def.sky) crackClock(center(def).x);
        // A short freeze sells the impact.
        await wait(heavy ? 110 : 50);
        shake(heavy ? 3 : 1.2);
        await knock(def, att, push ?? (heavy ? 18 : 7), heavy);
      }

      // Rolls the defender's reaction to an incoming attack ({ kind: null } if it lands clean).
      // When the defender is your fighter, a "!" opens a window to counter.
      function decide(def, kind) {
        const rule = def.def.defense[kind];
        const o = rule && chance(rule[1]) ? { style: rule[0], kind: DODGES.has(rule[0]) ? 'dodge' : 'block' } : { kind: null };
        if (def.id === mine && def.hp > 0 && o.kind !== 'dodge') openAlert(o, def);
        return o;
      }

      async function parry(att, def) {
        const toward = Math.sign(att.x - def.x) || def.face;
        const contact = { x: center(def).x + toward * 10, y: ground - 26 };
        armPose(def, [0, 50, -110, 0], 360, [0, .3, .55, 1]);
        sparks(contact, '#ffd23f', 10);
        burstAt('tb-pow', { x: contact.x, y: contact.y - 4 }, [
          { transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1, offset: .35 }, { transform: 'scale(1.1)', opacity: 0 }
        ], 620, 'PARRY!');
        await wait(200);
        if (Math.abs(att.x - def.x) > 40) {
          // Out of reach: the counter flies back as a spark shot.
          await fly('tb-magic', hand(def), center(att), 220, { spin: 360 });
        } else {
          lunge(def, 6);
        }
        await hit(def, att, 7, { push: 8 });
        if (att.hp > 0) say(def, 'Too slow!', 900);
      }

      // Plays a dodge just before the blow arrives.
      function evade(def, o, att) {
        o.ready = (async () => {
          const away = Math.sign(def.x - att.x) || -def.face;
          if (o.style === 'illusion') {
            const ghost = cloneFighter(def);
            ghost.classList.add('tb-illusion');
            arena.append(ghost);
            def.root.style.opacity = '0';
            setX(def, def.x + away * 14);
            o.cleanup = async () => {
              anim(ghost, [{ opacity: .55, transform: 'none' }, { opacity: 0, transform: 'scale(1.3, .2)' }], { duration: 300, fill: 'forwards' });
              setTimeout(() => ghost.remove(), 320);
              await wait(150);
              poof(center(def));
              def.root.style.opacity = '1';
            };
          } else if (o.style === 'backstep') {
            setX(def, def.x + away * 16, 220, 'ease-out');
            anim(def.act, [{ transform: 'none' }, { transform: `translateY(-6px) rotate(${-away * 6}deg)` }, { transform: 'none' }], 240);
          } else if (o.style === 'jump') {
            dust(center(def).x);
            anim(def.act, [{ transform: 'none' }, { transform: 'translateY(2px) scaleY(.92)', offset: .1 }, { transform: 'translateY(-22px)', offset: .45 }, { transform: 'translateY(-22px)', offset: .6 }, { transform: 'none' }], { duration: 640, easing: 'ease-in-out' });
            anim(def.parts.legF, [{ transform: 'none' }, { transform: 'rotate(-35deg)' }, { transform: 'none' }], 640);
            anim(def.parts.legB, [{ transform: 'none' }, { transform: 'rotate(25deg)' }, { transform: 'none' }], 640);
          } else if (o.style === 'hover') {
            glow(def, 'tb-charged', 700);
            anim(def.act, [{ transform: 'none' }, { transform: 'translateY(-18px)', offset: .35 }, { transform: 'translateY(-18px)', offset: .7 }, { transform: 'none' }], { duration: 720, easing: 'ease-in-out' });
          }
        })();
      }

      async function block(def, style, att) {
        const toward = Math.sign(att.x - def.x) || def.face;
        const contact = { x: center(def).x + toward * 10, y: ground - 26 };
        if (style === 'shield') {
          burstAt('tb-shield', center(def), [
            { transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: .2 },
            { transform: 'scale(1)', opacity: 1, offset: .75 }, { transform: 'scale(1.15)', opacity: 0 }
          ], 700);
          sparks(contact, '#9fe0ff', 6);
        } else if (style === 'guard') {
          armPose(def, [0, -65, -65, 0], 420, [0, .2, .8, 1]);
          anim(def.act, [{ transform: 'none' }, { transform: `translateX(${-toward * 3}px) scaleY(.94)` }, { transform: 'none' }], 320);
          setX(def, def.x - toward * 4, 150);
          sparks(contact, '#fff', 7);
        } else if (style === 'swat') {
          armPose(def, [0, 45, -120, 0], 380, [0, .3, .55, 1]);
          sparks(contact, '#ffe27a', 9);
          pow(contact);
        } else if (style === 'absorb') {
          glow(def, 'tb-storm', 900);
          heal(def, 6);
          say(def, 'Thanks for the charge!', 1100);
        }
        await wait(230);
      }

      // Resolves a blow against the defender's reaction: 'dodge', 'block' or 'hit'.
      async function land(att, def, o, amount, options) {
        if (alert?.o === o) closeAlert();
        if (o?.countered && o.kind !== 'dodge') {
          await parry(att, def);
          return 'parry';
        }
        if (o?.kind === 'dodge') {
          await o.ready;
          await o.cleanup?.();
          if (chance(.55)) say(def, pick(def.lines.dodge), 900);
          return 'dodge';
        }
        if (o?.kind === 'block') {
          await block(def, o.style, att);
          const chip = o.style === 'guard' ? Math.max(1, Math.round(amount * .3)) : 0;
          if (chip) hurt(def, chip);
          if (def.hp <= 0) await knock(def, att, 18, true);
          else if (o.style !== 'absorb' && chance(.45)) say(def, pick(def.lines.block), 900);
          return 'block';
        }
        await hit(att, def, amount, options);
        if (def.hp > 0 && chance(.3)) say(att, pick(att.lines.hit), 900);
        return 'hit';
      }

      const k = {
        width, ground, arena, wait, anim, setX, setFace, home: f => home(f), center, hand, sky, past,
        moveTo, dashTo, goHome, armPose, point, raise, swing, throwArm, lunge, glow,
        say, burstAt, pow, poof, sparks, dust, shake, whiteout, bolt, beam, fly,
        decide, evade, land, hit, hurt, heal, showWeapon, cloneFighter, weaponArt, grabThrow, emojiVolley,
        setPose, jumpTo, rollTo, bodyAt, tether, webbed, ring
      };

      // ---------- sky battle ----------
      // A huge blow smashes the foe off the clock to the edge of the screen; both fly to the
      // middle of the screen, trade blows in the air, then crash back down to the clock.
      const SKY_LINES = { loki: 'Off you go!', doom: 'Begone!', thor: 'Fly, little one!' };

      // Screen point of a fighter's middle, and the move that puts it somewhere else.
      function onScreen(f) {
        const rect = arena.getBoundingClientRect();
        return { x: rect.left + f.x + FIGHTER_W / 2 + (f.sky?.x || 0), y: rect.top + ground - FIGHTER_H / 2 + (f.sky?.y || 0) };
      }

      function travel(f, sx, sy, ms, easing = 'ease-in-out') {
        const rect = arena.getBoundingClientRect();
        const x = sx - (rect.left + f.x + FIGHTER_W / 2);
        const y = sy - (rect.top + ground - FIGHTER_H / 2);
        return travelBy(f, x, y, ms, easing);
      }

      function travelBy(f, x, y, ms, easing = 'ease-in-out') {
        const from = f.sky || { x: 0, y: 0 };
        f.skyAnim?.cancel();
        f.skyAnim = anim(f.root, [{ translate: `${from.x}px ${from.y}px` }, { translate: `${x}px ${y}px` }], { duration: ms, easing, fill: 'forwards' });
        f.sky = { x, y };
        return wait(ms);
      }

      function landHome(f) {
        f.skyAnim?.cancel();
        f.skyAnim = null;
        f.sky = null;
        f.root.classList.remove('tb-flying');
      }

      // Fading copies left behind a fast-moving fighter.
      function trail(f, ms) {
        const id = every(() => {
          const ghost = cloneFighter(f);
          ghost.classList.add('tb-trail');
          ghost.style.translate = getComputedStyle(f.root).translate;
          arena.append(ghost);
          anim(ghost, [{ opacity: .5 }, { opacity: 0 }], { duration: 280, fill: 'forwards' });
          later(() => ghost.remove(), 300);
        }, 55);
        later(() => { clearInterval(id); battle.intervals.delete(id); }, ms);
      }

      // Arena-relative point from a screen point, for effects.
      function local(point) {
        const rect = arena.getBoundingClientRect();
        return { x: point.x - rect.left, y: point.y - rect.top };
      }

      function ring(at, color = '#fff', size = 34) {
        burstAt('tb-ring', at, [
          { transform: 'scale(.2)', opacity: 1, borderColor: color },
          { transform: `scale(${size / 10})`, opacity: 0, borderColor: color }
        ], 420);
      }

      // Damage in the air never finishes a fighter: the knockout comes back on the clock.
      function skyHurt(f, amount) {
        hurt(f, Math.min(amount, f.hp - 1));
        anim(f.svg, [{ filter: 'brightness(1)' }, { filter: 'brightness(2.8) saturate(.2)' }, { filter: 'brightness(1)' }], 240);
      }

      function airborne(f, on) {
        f.root.classList.toggle('tb-flying', on);
        if (f.pix) f.pix.fly = on;
        setPose(f, on ? 'forward' : 'down');
        if (!f.pix) armPose(f, on ? [0, -82, -82] : [0], on ? 300 : 1, on ? [0, .3, 1] : undefined);
      }

      async function skyBattle(att, def) {
        const vw = innerWidth;
        const vh = innerHeight;
        // The wind-up and the big hit.
        await dashTo(att, def);
        say(att, SKY_LINES[att.id] || 'Get out!', 900);
        armPose(att, [0, 70, -130, -60, 0], 460, [0, .35, .6, .8, 1]);
        glow(att, 'tb-charged', 600);
        await wait(260);
        const dir = Math.sign(def.x - att.x) || -def.face;
        const hitAt = center(def);
        skyHurt(def, 8 + att.fury + att.boost);
        att.boost = 0;
        pow(hitAt);
        sparks(hitAt, '#ffd23f', 14);
        ring(hitAt, '#ffd23f');
        whiteout('rgba(255,240,180,.8)');
        shake(4);
        await wait(90);
        // Launched to the edge of the screen, spinning.
        const edge = { x: dir > 0 ? vw - 36 : 36, y: clamp(vh * .3, 50, vh - 90) };
        def.root.classList.add('tb-flying');
        setPose(def, 'back');
        const spin = anim(def.act, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${dir * 900}deg)` }], { duration: 560, easing: 'ease-out' });
        trail(def, 560);
        await travel(def, edge.x, edge.y, 560, 'cubic-bezier(.12,.75,.3,1)');
        spin?.cancel();
        // Slams into the screen edge and bounces off it.
        const wall = local({ x: edge.x + dir * 14, y: edge.y });
        pow(wall);
        sparks(wall, '#fff', 12);
        ring(wall, '#ffffff', 26);
        shake(5);
        const bounce = { x: edge.x - dir * rand(80, 110), y: Math.max(40, edge.y - rand(18, 30)) };
        const juggling = chance(.55);
        setPose(def, 'back');
        const tumble = anim(def.act, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${-dir * 360}deg)` }], { duration: 380, easing: 'ease-out' });
        trail(def, 380);
        if (juggling) {
          // The attacker rockets in and catches them before they fall.
          airborne(att, true);
          setFace(att, dir);
          glow(att, 'tb-charged', 1800);
          trail(att, 420);
          say(att, pick(['Not so fast!', 'Got you!', 'Up you go!']), 800);
          await Promise.all([
            travel(def, bounce.x, bounce.y, 380, 'cubic-bezier(.2,.7,.4,1)'),
            travel(att, bounce.x - dir * 24, bounce.y + 8, 400, 'cubic-bezier(.3,0,.2,1)')
          ]);
          tumble?.cancel();
          await juggle(att, def, dir, bounce);
          await crashDown(att, def);
        } else {
          await travel(def, bounce.x, bounce.y, 380, 'cubic-bezier(.2,.7,.4,1)');
          tumble?.cancel();
          setFace(def, -dir);
          await wait(250);
          await clash(att, def, dir);
          const winner = att.hp >= def.hp ? att : def;
          await crashDown(winner, winner.foe);
        }
      }

      // An air combo: each hit pops the foe higher and the attacker follows.
      async function juggle(att, def, dir, from) {
        let at = { ...from };
        for (let i = 0; i < 3; i++) {
          armPose(att, i === 1 ? [0, -170, -110, 0] : [0, 60, -110, 0], 280, [0, .3, .6, 1]);
          lunge(att, 5);
          await wait(90);
          const spot = local(at);
          pow(spot);
          sparks(spot, '#ffd23f', 9);
          ring(spot, i === 2 ? '#ffd23f' : '#fff3b0', i === 2 ? 34 : 24);
          shake(i === 2 ? 3 : 2);
          skyHurt(def, rand(3, 5) | 0);
          setPose(def, 'back', 320);
          at = { x: at.x + dir * rand(4, 14), y: Math.max(36, at.y - rand(20, 30)) };
          anim(def.act, [{ transform: 'rotate(0deg)' }, { transform: `rotate(${dir * rand(140, 220)}deg)`, offset: .5 }, { transform: 'rotate(0deg)' }], 320);
          trail(def, 280);
          trail(att, 300);
          await Promise.all([
            travel(def, at.x, at.y, 260, 'ease-out'),
            travel(att, at.x - dir * 22, at.y + 10, 300, 'ease-in-out')
          ]);
        }
      }

      // Both fly to the middle of the screen and trade blows.
      async function clash(att, def, dir) {
        const mid = { x: innerWidth / 2, y: clamp(innerHeight * .42, 70, innerHeight - 90) };
        const attSide = -dir;
        say(def, 'Come here!', 800);
        airborne(att, true);
        airborne(def, true);
        setFace(att, dir);
        setFace(def, -dir);
        glow(att, 'tb-charged', 1300);
        glow(def, 'tb-storm', 1300);
        trail(att, 900);
        trail(def, 900);
        await Promise.all([
          travel(att, mid.x + attSide * 26, mid.y, 900, 'cubic-bezier(.4,0,.2,1)'),
          travel(def, mid.x - attSide * 26, mid.y, 900, 'cubic-bezier(.4,0,.2,1)')
        ]);
        for (let i = 0; i < 3; i++) {
          const meet = { x: mid.x + rand(-6, 6), y: mid.y + rand(-14, 10) };
          const pull = rand(30, 44);
          await Promise.all([
            travel(att, meet.x + attSide * pull, meet.y + rand(-8, 8), 260, 'ease-out'),
            travel(def, meet.x - attSide * pull, meet.y + rand(-8, 8), 260, 'ease-out')
          ]);
          armPose(att, [0, 60, -110, 0], 300, [0, .4, .7, 1]);
          armPose(def, [0, 60, -110, 0], 300, [0, .4, .7, 1]);
          await Promise.all([
            travel(att, meet.x + attSide * 9, meet.y, 150, 'ease-in'),
            travel(def, meet.x - attSide * 9, meet.y, 150, 'ease-in')
          ]);
          const at = local(meet);
          ring(at, i === 2 ? '#ffd23f' : '#bfe6ff', i === 2 ? 46 : 32);
          sparks(at, '#fff3b0', 12);
          pow(at);
          shake(i === 2 ? 4 : 2);
          skyHurt(chance(.5) ? att : def, rand(3, 6) | 0);
          await wait(110);
        }
      }

      // The finishing spike: the loser crashes down onto the clock, the winner dives after.
      async function crashDown(winner, loser) {
        const over = local(onScreen(loser));
        armPose(winner, [0, -170, -170, 40, 0], 520, [0, .3, .6, .75, 1]);
        await travelBy(winner, winner.sky.x, winner.sky.y - 18, 260, 'ease-out');
        await travel(winner, onScreen(loser).x - loser.face * 10, onScreen(loser).y - 16, 140, 'ease-in');
        pow(over);
        sparks(over, '#ffd23f', 12);
        ring(over, '#ffd23f', 40);
        shake(5);
        say(winner, pick(winner.lines.hit), 900);
        setPose(loser, 'back');
        trail(loser, 520);
        airborne(loser, false);
        loser.root.classList.add('tb-flying');
        later(() => {
          airborne(winner, false);
          winner.root.classList.add('tb-flying');
          trail(winner, 500);
          winner.back = travelBy(winner, 0, 0, 620, 'cubic-bezier(.4,0,.6,1)');
        }, 120);
        await travelBy(loser, 0, 0, 520, 'cubic-bezier(.5,0,.9,.6)');
        landHome(loser);
        dust(center(loser).x - 8);
        dust(center(loser).x + 8);
        ring({ x: center(loser).x, y: ground - 2 }, '#e8d2a0', 30);
        shake(6);
        const slam = hit(winner, loser, 8, { heavy: true, push: 0 });
        await wait(260);
        await winner.back;
        landHome(winner);
        dust(center(winner).x - 6);
        await slam;
        setFace(winner);
        setFace(loser);
      }

      // ---------- the clock takes damage ----------
      let cracks = 0;
      let lastFlicker = 0;

      // Adds a little motion on top of the card's own transform.
      function bumpCard(keyframes, ms, easing = 'ease-out') {
        const motion = card.animate(keyframes, { duration: ms, easing, composite: 'add' });
        battle.cleanup.push(() => motion.cancel());
        return motion;
      }

      function shakeCard(px = 3) {
        bumpCard([
          { transform: 'translate(0, 0)' }, { transform: `translate(${px}px, ${px / 2}px)` }, { transform: `translate(${-px}px, ${-px / 3}px)` },
          { transform: `translate(${px / 2}px, 0)` }, { transform: `translate(${-px / 3}px, 0)` }, { transform: 'translate(0, 0)' }
        ], 380);
      }

      // A crack spreading across the card where a heavy blow lands.
      function crackClock(x) {
        if (cracks >= 3) return;
        const rect = card.getBoundingClientRect();
        const area = arena.getBoundingClientRect();
        const faceTop = rect.top + (isEmojiSize() ? 37 : 0);
        const down = battle.above !== false;
        const edgeY = (down ? faceTop : rect.bottom) - area.top;
        const cx = clamp(x, rect.left - area.left + 12, rect.right - area.left - 12);
        cracks++;
        const W = 64;
        const H = 30;
        const svg = document.createElementNS(SVG_NS, 'svg');
        svg.setAttribute('class', 'tb-crack');
        svg.setAttribute('width', W);
        svg.setAttribute('height', H);
        svg.style.left = cx - W / 2 + 'px';
        svg.style.top = (down ? edgeY : edgeY - H) + 'px';
        if (!down) svg.style.transform = 'scaleY(-1)';
        const branch = (x0, y0, angle, length, depth) => {
          const points = [[x0, y0]];
          let [px, py] = [x0, y0];
          for (let i = 0; i < 4; i++) {
            px += Math.cos(angle) * length / 4 + rand(-2, 2);
            py += Math.sin(angle) * length / 4 + rand(-1, 1.5);
            points.push([px, py]);
            if (depth && chance(.35)) branch(px, py, angle + rand(-.9, .9), length * .45, depth - 1);
          }
          [['rgba(255,255,255,.75)', 1.6], ['rgba(20,20,28,.85)', .8]].forEach(([stroke, width]) => {
            const line = document.createElementNS(SVG_NS, 'polyline');
            line.setAttribute('points', points.map(p => p.map(n => n.toFixed(1)).join(',')).join(' '));
            line.setAttribute('fill', 'none');
            line.setAttribute('stroke', stroke);
            line.setAttribute('stroke-width', width);
            line.setAttribute('stroke-linejoin', 'round');
            svg.append(line);
          });
        };
        const count = 3 + (chance(.5) ? 1 : 0);
        for (let i = 0; i < count; i++) branch(W / 2, 0, rand(.25, Math.PI - .25), rand(14, 26), 1);
        arena.append(svg);
        anim(svg, [{ opacity: 0, transform: `${down ? '' : 'scaleY(-1) '}scale(.3)` }, { opacity: 1, transform: `${down ? '' : 'scaleY(-1) '}scale(1)` }], { duration: 120, easing: 'ease-out' });
        shakeCard(3);
        setTimeout(() => {
          anim(svg, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' });
          setTimeout(() => { svg.remove(); cracks--; }, 720);
        }, 2600);
      }

      // Lightning makes the digits stutter and glow.
      function flickerClock() {
        const now = performance.now();
        if (now - lastFlicker < 400) return;
        lastFlicker = now;
        card.querySelectorAll('.digital-face, .date, .date-flip').forEach(node => {
          const flicker = node.animate([
            { filter: 'none' },
            { filter: 'brightness(.25)', offset: .12 },
            { filter: 'brightness(2.2) drop-shadow(0 0 4px #9fd8ff)', offset: .25 },
            { filter: 'brightness(.4)', offset: .4 },
            { filter: 'brightness(1.8) drop-shadow(0 0 3px #9fd8ff)', offset: .55 },
            { filter: 'brightness(.6)', offset: .7 },
            { filter: 'none' }
          ], { duration: 620 });
          battle.cleanup.push(() => flicker.cancel());
        });
      }

      // A knockout knocks the whole clock crooked; it wobbles back into place.
      function knockClock(direction) {
        const tilt = direction * rand(5, 8);
        bumpCard([
          { transform: 'translateY(0) rotate(0deg)' },
          { transform: `translateY(3px) rotate(${tilt}deg)`, offset: .1 },
          { transform: `translateY(2px) rotate(${tilt * .9}deg)`, offset: .55 },
          { transform: `rotate(${-tilt * .3}deg)`, offset: .72 },
          { transform: `rotate(${tilt * .12}deg)`, offset: .86 },
          { transform: 'translateY(0) rotate(0deg)' }
        ], 2400, 'ease-in-out');
      }

      // ---------- grabbing things ----------
      const GRAB_LINES = { loki: 'Catch!', doom: 'Doom uses what is at hand!', thor: 'This will do!' };
      const EMOJI_FALLBACK = ['💣', '🍩', '⏰', '🔥', '⭐'];

      // Real elements that can be lifted: parts of the clock, plus whatever the host offers.
      function grabbable() {
        const fromCard = [...card.querySelectorAll('.digital-face, .date, .date-flip, .emoji-cluster .e')];
        let extra = [];
        try {
          extra = [...(throwables?.() || [])];
        } catch (error) {
          console.error(error);
        }
        return [...extra, ...fromCard].filter(node => {
          if (!node?.isConnected || node.closest?.('.tb-arena') || node.tbGrabbed) return false;
          const rect = node.getBoundingClientRect();
          if (rect.width < 8 || rect.height < 8 || rect.width > 340 || rect.height > 180) return false;
          if (rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) return false;
          const style = getComputedStyle(node);
          // Transforms do nothing on plain inline text.
          if (style.display === 'inline' && node.tagName !== 'IMG') return false;
          return style.visibility !== 'hidden' && Number(style.opacity) > .2;
        });
      }

      // Moves a real element by a transform added on top of its own, from one offset to another.
      function shove(node, from, to, ms, easing = 'ease-out') {
        node.tbMove?.cancel();
        const frame = p => `translate(${p.x}px, ${p.y}px) rotate(${p.r || 0}deg) scale(${p.s ?? 1})`;
        node.tbMove = node.animate([{ transform: frame(from) }, { transform: frame(to) }], { duration: ms, easing, fill: 'forwards', composite: 'add' });
        return wait(ms);
      }

      async function grabThrow(me, foe) {
        const pool = grabbable();
        if (!pool.length) return emojiVolley(me, foe);
        const here = onScreen(me);
        const distance = node => {
          const r = node.getBoundingClientRect();
          return Math.hypot(r.left + r.width / 2 - here.x, r.top + r.height / 2 - here.y);
        };
        pool.sort((a, b) => distance(a) - distance(b));
        const node = pick(pool.slice(0, 4));
        const rect = node.getBoundingClientRect();
        const size = Math.min(1, 46 / rect.width, 30 / rect.height);
        const start = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        const offset = point => ({ x: point.x - start.x, y: point.y - start.y });
        node.tbGrabbed = true;
        battle.cleanup.push(() => { node.tbMove?.cancel(); node.tbGrabbed = false; });
        // Reach out: it tears loose and floats over the fighter's head.
        say(me, GRAB_LINES[me.id] || 'Catch!', 900);
        point(me, 500);
        glow(me, me.id === 'thor' ? 'tb-storm' : 'tb-charged', 900);
        sparks(local(start), '#fff3b0', 8);
        await shove(node, { x: 0, y: 0 }, { x: rand(-3, 3), y: -4, r: rand(-8, 8) }, 160);
        // Held over the head, but never above the top of the screen.
        const overhead = offset({ x: here.x, y: Math.max(rect.height * size / 2 + 4, here.y - FIGHTER_H / 2 - rect.height * size / 2 - 2) });
        raise(me, 900);
        await shove(node, { x: rand(-3, 3), y: -4 }, { ...overhead, r: rand(-10, 10), s: size }, 480, 'cubic-bezier(.3,1.4,.5,1)');
        await wait(260);
        // Hurl it.
        const o = decide(foe, 'ranged');
        throwArm(me, 420);
        await wait(160);
        const target = onScreen(foe);
        const aim = o.kind === 'dodge' ? { x: target.x + Math.sign(target.x - here.x) * 60, y: target.y + 10 } : target;
        if (o.kind === 'dodge') evade(foe, o, me);
        const spinTo = Math.sign(target.x - here.x) * rand(380, 560);
        await shove(node, { ...overhead, s: size }, { ...offset(aim), r: spinTo, s: size }, 300, 'cubic-bezier(.4,0,.9,.7)');
        const result = await land(me, foe, o, 9, { push: 10 });
        // It clatters off and wobbles back home.
        const bounce = offset({ x: aim.x - Math.sign(target.x - here.x) * 20, y: aim.y - 26 });
        await shove(node, { ...offset(aim), r: spinTo, s: size }, { ...bounce, r: spinTo + 90, s: size }, 220, 'ease-out');
        await shove(node, { ...bounce, r: spinTo + 90, s: size }, { x: 0, y: 0, r: 0, s: 1 }, 640, 'cubic-bezier(.3,1.5,.5,1)');
        node.tbMove?.cancel();
        node.tbGrabbed = false;
        return result;
      }

      // Plucks emojis off the clock (or out of thin air) and fires a quick volley.
      async function emojiVolley(me, foe) {
        const sources = [...card.querySelectorAll('img.e')].map(img => img.currentSrc || img.src).filter(Boolean);
        const count = chance(.5) ? 3 : 2;
        const o = decide(foe, 'ranged');
        say(me, pick(['Have some emoji!', 'Incoming!', 'Smile!']), 900);
        const cardRect = card.getBoundingClientRect();
        for (let i = 0; i < count && foe.hp > 0 && me.hp > 0; i++) {
          const src = sources.length ? pick(sources) : '';
          const html = src
            ? `<img src="${src}" alt="" style="display:block;width:16px;height:16px">`
            : `<span style="display:block;font-size:14px;line-height:16px">${pick(EMOJI_FALLBACK)}</span>`;
          // From the clock face to the fighter's hand...
          const from = local({ x: rand(cardRect.left + 10, cardRect.right - 10), y: cardRect.top + rand(8, Math.min(30, cardRect.height)) });
          point(me, 300);
          await fly('tb-emoji', from, hand(me), 180, { html, spin: rand(-180, 180) });
          // ...and at the foe.
          throwArm(me, 300);
          await wait(110);
          const to = center(foe);
          const last = i === count - 1;
          if (last && o.kind === 'dodge') evade(foe, o, me);
          await fly('tb-emoji', hand(me), last && o.kind === 'dodge' ? past(hand(me), to) : to, 220, { html, spin: 540 * me.face });
          if (!last) {
            // The first ones always land, for a little damage.
            sparks(to, '#ffe27a', 5);
            hurt(foe, 3);
            anim(foe.svg, [{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], 200);
          } else {
            return land(me, foe, o, 6, { push: 8 });
          }
        }
        return 'hit';
      }

      // ---------- jumps, rolls and webs ----------
      // A hop through the air to x: crouch, take off in the given pose, land in a crouch.
      async function jumpTo(f, x, height = 26, ms = 520, pose = 'tuck') {
        setPose(f, 'crouch');
        await wait(90);
        dust(center(f).x);
        setPose(f, pose);
        f.root.classList.add('tb-flying');
        anim(f.act, [
          { transform: 'translateY(0)', easing: 'cubic-bezier(.2,.7,.4,1)' },
          { transform: `translateY(${-height}px)`, offset: .45, easing: 'cubic-bezier(.6,0,.8,.3)' },
          { transform: 'translateY(0)' }
        ], { duration: ms });
        setX(f, x, ms, 'linear');
        await wait(ms);
        f.root.classList.remove('tb-flying');
        setPose(f, 'crouch', 160);
        dust(center(f).x);
      }

      // A tucked roll along the ground to x.
      async function rollTo(f, x, ms = 420) {
        const dir = Math.sign(x - f.x) || f.face;
        setPose(f, 'tuck');
        f.act.style.transformOrigin = '50% 62%';
        anim(f.act, [{ transform: 'translateY(0) rotate(0deg)' }, { transform: `translateY(-4px) rotate(${dir * 360}deg)` }], { duration: ms, easing: 'ease-in-out' });
        trail(f, ms);
        setX(f, x, ms, 'ease-out');
        await wait(ms);
        f.act.style.transformOrigin = '';
        setPose(f, 'down');
        dust(center(f).x);
      }

      // Where a fighter's body is right now (after every transform), in arena coordinates.
      function bodyAt(f, along = .5) {
        const r = f.act.getBoundingClientRect();
        const a = arena.getBoundingClientRect();
        return { x: r.left - a.left + r.width / 2, y: r.top - a.top + r.height * along };
      }

      // A web line between two moving points; returns stop().
      function tether(fromFn, toFn, ms) {
        const line = document.createElementNS(SVG_NS, 'line');
        line.setAttribute('stroke', '#f4f7f8');
        line.setAttribute('stroke-width', '1.1');
        line.setAttribute('stroke-linecap', 'round');
        line.style.filter = 'drop-shadow(0 0 1px rgba(0,0,0,.6))';
        fx.append(line);
        let frame = 0;
        const tick = () => {
          const a = fromFn();
          const b = toFn();
          line.setAttribute('x1', a.x);
          line.setAttribute('y1', a.y);
          line.setAttribute('x2', b.x);
          line.setAttribute('y2', b.y);
          frame = requestAnimationFrame(tick);
        };
        tick();
        const stop = () => { cancelAnimationFrame(frame); line.remove(); };
        later(stop, ms);
        battle.cleanup.push(stop);
        return stop;
      }

      // Wrapped in webbing for a moment.
      function webbed(f, ms) {
        const net = el('i', 'tb-webbed', f.root);
        anim(net, [{ opacity: 0, transform: 'scale(1.4)' }, { opacity: .9, transform: 'scale(1)' }], { duration: 160, fill: 'forwards' });
        later(() => {
          anim(net, [{ opacity: .9 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
          later(() => net.remove(), 320);
        }, ms);
      }

      // ---------- rage finisher ----------
      // A full rage meter unleashes a brawl in the middle of the screen.
      const RAGE_LINES = { loki: 'You will ALL kneel!', doom: 'DOOM IS UNLEASHED!', thor: 'I AM THE GOD OF THUNDER!', spiderman: 'Okay. Now I’m mad.' };

      async function rageFinisher(att, def) {
        endRage(att);
        const dim = el('div', 'tb-dim', layerParent);
        anim(dim, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: 'forwards' });
        battle.cleanup.push(() => dim.remove());
        say(att, RAGE_LINES[att.id] || 'RAAAGH!', 1100);
        glow(att, 'tb-charged', 3600);
        shake(3);
        await wait(600);
        const mid = { x: innerWidth / 2, y: clamp(innerHeight * .45, 80, innerHeight - 90) };
        // One blow sends the foe flying to the middle of the screen.
        await dashTo(att, def);
        armPose(att, [0, 70, -130, -60, 0], 420, [0, .35, .6, .8, 1]);
        await wait(220);
        const first = center(def);
        pow(first);
        ring(first, att.def.color, 36);
        skyHurt(def, 5);
        const dir = Math.sign(def.x - att.x) || -def.face;
        airborne(att, true);
        airborne(def, true);
        setPose(def, 'back');
        trail(def, 520);
        trail(att, 560);
        await Promise.all([
          travel(def, mid.x, mid.y, 500, 'cubic-bezier(.2,.7,.3,1)'),
          travel(att, mid.x - dir * 30, mid.y + 6, 560, 'cubic-bezier(.3,0,.2,1)')
        ]);
        const banner = el('div', 'tb-rage-banner', arena);
        banner.textContent = 'RAGE!';
        const spot = local(mid);
        banner.style.left = spot.x + 'px';
        banner.style.top = spot.y - 44 + 'px';
        anim(banner, [{ opacity: 0, scale: '2.4' }, { opacity: 1, scale: '1' }], { duration: 260, easing: 'ease-out' });
        // A flurry from every side.
        for (let i = 0; i < 8; i++) {
          const angle = rand(0, Math.PI * 2);
          const from = { x: mid.x + Math.cos(angle) * 34, y: mid.y + Math.sin(angle) * 24 };
          await travel(att, from.x, from.y, 80, 'ease-out');
          setFace(att, from.x < mid.x ? 1 : -1);
          armPose(att, i % 3 === 2 ? [0, -170, -110, 0] : [0, 60, -110, 0], 200, [0, .3, .6, 1]);
          if (i % 4 === 3) setPose(att, 'kick', 180);
          trail(att, 120);
          await travel(att, mid.x - Math.cos(angle) * 8, mid.y - Math.sin(angle) * 6, 80, 'ease-in');
          const at = local({ x: mid.x + rand(-4, 4), y: mid.y + rand(-6, 4) });
          pow(at);
          sparks(at, att.def.color, 8);
          ring(at, i % 2 ? '#ffffff' : att.def.color, 24);
          shake(2);
          skyHurt(def, 2);
          travelBy(def, def.sky.x + rand(-6, 6), def.sky.y + rand(-5, 5), 80);
          await wait(40);
        }
        // The big finish, in each fighter's own style.
        await travel(att, mid.x - dir * 34, mid.y - 22, 220, 'ease-out');
        raise(att, 700);
        await wait(260);
        const center2 = local(mid);
        if (att.id === 'thor') {
          bolt({ x: center2.x + rand(-10, 10), y: center2.y - innerHeight }, center2, { width: 3.2, ms: 520 });
          bolt({ x: center2.x + rand(-30, 30), y: center2.y - innerHeight }, center2, { width: 2, ms: 480 });
        } else if (att.id === 'doom') {
          beam(local(onScreen(att)), center2.x);
        } else if (att.id === 'spiderman') {
          webbed(def, 1600);
          tether(() => bodyAt(att, .3), () => center2, 500);
        } else {
          [-1, 1].forEach(side => poof({ x: center2.x + side * 18, y: center2.y }));
        }
        whiteout(att.def.color);
        ring(center2, att.def.color, 90);
        ring(center2, '#ffffff', 60);
        sparks(center2, '#fff3b0', 20);
        shake(6);
        skyHurt(def, 8);
        await wait(300);
        banner.remove();
        anim(dim, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });
        later(() => dim.remove(), 420);
        await crashDown(att, def);
      }

      // ---------- the bout ----------
      [left, right].forEach(f => {
        setX(f, f.side < 0 ? -FIGHTER_W : width);
        setFace(f);
        renderHp(f, true);
      });
      if (!mine) offerBet();
      await wait(80);
      await Promise.all([moveTo(left, home(left), 900), moveTo(right, home(right), 900)]);
      await wait(350);
      const opener = f => (story?.revenge === f.id ? f.lines.revenge : f.lines.taunt[f.foe.id] || pick(f.lines.intro));
      say(left, opener(left), 1000);
      await wait(900);
      say(right, opener(right), 1000);
      await wait(1050);

      let turn = chance(.5) ? left : right;
      let skyDone = false;
      for (let round = 0; round < 16 && left.hp > 0 && right.hp > 0; round++) {
        const me = turn;
        const foe = turn.foe;
        if (me.rage >= 100 && !me.usedRage && foe.hp > 0) {
          await rageFinisher(me, foe);
        } else if (!skyDone && round >= 2 && me.hp > 14 && foe.hp > 14 && (chance(.4) || round >= 5)) {
          skyDone = true;
          await skyBattle(me, foe);
        } else if (!me.usedSpecial && me.hp <= MAX_HP * .4 && chance(.7)) {
          me.usedSpecial = true;
          await me.def.special(k, me, foe);
        } else {
          const options = me.def.moves.filter(move => move !== me.lastMove);
          me.lastMove = pick(options);
          await me.lastMove(k, me, foe);
        }
        if (foe.hp <= 0 || me.hp <= 0) break;
        await Promise.all([goHome(me), goHome(foe)]);
        await wait(220);
        turn = foe;
      }

      const winner = left.hp === right.hp ? pick([left, right]) : (left.hp > right.hp ? left : right);
      const loser = winner.foe;
      if (loser.hp > 0) {
        // Out of time: the weaker fighter gives out.
        loser.hp = 0;
        renderHp(loser);
        await knock(loser, winner, 4, true);
      }
      loser.idle.style.animation = 'none';
      knockClock(Math.sign(loser.x - winner.x) || 1);
      say(loser, pick(loser.lines.lose), 1100);
      const stars = el('div', 'tb-stars', arena);
      stars.textContent = '✦ ✧ ✦';
      stars.style.left = center(loser).x + Math.sign(loser.x - winner.x) * 14 + 'px';
      stars.style.top = ground - 14 + 'px';
      closeAlert();
      // Save the result before the victory lap, so stopping early still counts it.
      const date = today();
      let streak = 0;
      await record(s => {
        const add = (id, key) => { s.fighters[id] = { w: 0, l: 0, ...s.fighters[id] }; s.fighters[id][key]++; };
        add(winner.id, 'w');
        add(loser.id, 'l');
        const key = rivalKey(winner.id, loser.id);
        s.rivals[key] = { ...s.rivals[key], [winner.id]: (s.rivals[key]?.[winner.id] || 0) + 1 };
        if (mine) {
          const won = mine === winner.id;
          s.bets[won ? 'w' : 'l']++;
          s.bets.streak = won ? s.bets.streak + 1 : 0;
          s.bets.best = Math.max(s.bets.best, s.bets.streak);
          streak = s.bets.streak;
        }
        if (story) s.story = { chapter: story.chapter, date, last: { winner: winner.id, loser: loser.id } };
      });
      await wait(500);
      await goHome(winner);
      const banner = el('div', 'tb-banner', arena);
      banner.textContent = `${winner.def.name} WINS!`;
      banner.style.color = winner.def.color;
      const notes = [];
      if (mine) notes.push(mine === winner.id ? `You called it! Streak ${streak}${streak >= 3 ? '🔥' : ''}` : 'Your fighter lost. Streak reset.');
      if (story) notes.push(`Chapter ${story.chapter} done`);
      if (notes.length) el('div', 'tb-result', arena).textContent = notes.join(' · ');
      await winner.def.victory(k, winner);
      await wait(notes.length ? 1800 : 1200);
    }

    return {
      start,
      stop,
      get running() { return Boolean(current); }
    };
  }

  window.TimemojiBattle = {
    create,
    fighters: Object.keys(CHARACTERS),
    describe,
    pixel: { draw: drawPixel, size: { w: PX.w, h: PX.h }, scenes: Object.keys(SCENES), drawArena, sceneFor }
  };
})();
