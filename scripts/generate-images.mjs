/**
 * Rillow image system.
 *
 * Generates the whole visual library as deterministic SVG so the site never
 * depends on third-party photo hosts (no hotlinking, no broken images, no
 * licensing questions) and every listing looks like it belongs to one brand.
 *
 * Output: public/img/*.svg
 *   ext-1..16   building exteriors
 *   int-1..24   interiors
 *   plan-1..8   floor plans
 *   agent-1..12 specialist portraits
 *   og-cover    social share card
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = resolve(dirname(fileURLToPath(import.meta.url)), '../public/img');
mkdirSync(OUT, { recursive: true });

/* ---------------------------------------------------------- deterministic rng */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}
const pick = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

/* ------------------------------------------------------------------ palettes */
const SKIES = [
  ['#DCE9F7', '#F4F7FA'], ['#FBE7DA', '#FDF6F0'], ['#E2E6F1', '#F7F8FB'],
  ['#D9E8E4', '#F3F8F6'], ['#EAE3F2', '#F8F6FC'], ['#F6E6E8', '#FCF6F7'],
];
const FACADES = [
  { name: 'glass',   body: '#9FB2C4', dark: '#7C90A4', light: '#C4D3E0', glass: '#6E8EA8' },
  { name: 'brick',   body: '#B4715A', dark: '#8E5544', light: '#D0937C', glass: '#3F4A57' },
  { name: 'panel',   body: '#C9C3B8', dark: '#A79F92', light: '#E0DBD1', glass: '#5D6874' },
  { name: 'stucco',  body: '#E2D8C6', dark: '#BFB09A', light: '#F1EADC', glass: '#4E5A67' },
  { name: 'classic', body: '#D8C7AE', dark: '#B09A7C', light: '#EEE3D0', glass: '#46525F' },
  { name: 'modern',  body: '#8E9AA6', dark: '#6D7A88', light: '#B6C1CC', glass: '#3E5568' },
];
const INTERIORS = [
  { wall: '#F1EDE7', floor: '#C9A582', accent: '#E4002B', soft: '#DFD8CE', wood: '#A97F55' },
  { wall: '#EEF0F2', floor: '#B9A288', accent: '#1F6F8B', soft: '#DBE0E5', wood: '#8F7450' },
  { wall: '#F4F1EC', floor: '#D2B695', accent: '#6C8B5A', soft: '#E3DED5', wood: '#9E7C54' },
  { wall: '#EDEAF2', floor: '#C2A98C', accent: '#7A5AA0', soft: '#DDD8E6', wood: '#9A7A56' },
  { wall: '#F2EEEA', floor: '#BFA487', accent: '#C46A2E', soft: '#E2DCD3', wood: '#A3805A' },
  { wall: '#ECEFEE', floor: '#C7AC8D', accent: '#2E7D6B', soft: '#DCE3E1', wood: '#96774F' },
];

/* ------------------------------------------------------------------- helpers */
const W = 1200, H = 800;
const svg = (inner, w = W, h = H) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img">${inner}</svg>`;
const grad = (id, c1, c2, x1 = 0, y1 = 0, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
const grain = (id, o = 0.05) =>
  `<filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="${o}"/></feComponentTransfer></filter>`;

/* ------------------------------------------------------------------ EXTERIOR */
function exterior(seed) {
  const r = rng(seed * 7919 + 13);
  const sky = pick(r, SKIES);
  const f = FACADES[seed % FACADES.length];
  const floors = ri(r, 5, 14);
  const bays = ri(r, 4, 7);
  const horizon = 620;
  const bw = 760, bx = (W - bw) / 2 + ri(r, -40, 40);
  const bh = Math.min(520, 60 + floors * 34);
  const by = horizon - bh;

  let p = '';
  p += `<defs>${grad('sky', sky[0], sky[1])}${grad('body', f.light, f.body)}${grad('glass', f.glass, f.light, 0, 0, 1, 1)}${grad('ground', '#E7E4DE', '#D5D2CB')}${grain('gr', 0.055)}</defs>`;
  p += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  // sun glow
  p += `<circle cx="${ri(r, 180, 1020)}" cy="${ri(r, 90, 220)}" r="150" fill="#fff" opacity=".45"/>`;
  // distant skyline
  for (let i = 0; i < 9; i++) {
    const w = ri(r, 60, 140), x = i * 140 - 40, h = ri(r, 90, 260);
    p += `<rect x="${x}" y="${horizon - h}" width="${w}" height="${h}" fill="#0E1420" opacity=".07"/>`;
  }
  // ground
  p += `<rect x="0" y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#ground)"/>`;
  p += `<rect x="0" y="${horizon}" width="${W}" height="6" fill="#0E1420" opacity=".07"/>`;
  // building body
  p += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="url(#body)"/>`;
  p += `<rect x="${bx}" y="${by}" width="${bw * 0.18}" height="${bh}" fill="#fff" opacity=".14"/>`;
  p += `<rect x="${bx + bw * 0.82}" y="${by}" width="${bw * 0.18}" height="${bh}" fill="#0E1420" opacity=".08"/>`;
  // roof cap
  p += `<rect x="${bx - 12}" y="${by - 14}" width="${bw + 24}" height="16" rx="3" fill="${f.dark}"/>`;
  // windows grid
  const fh = (bh - 70) / floors, gw = (bw - 80) / bays;
  for (let fl = 0; fl < floors; fl++) {
    for (let b = 0; b < bays; b++) {
      const x = bx + 40 + b * gw + gw * 0.12;
      const y = by + 34 + fl * fh;
      const w = gw * 0.76, h = fh * 0.62;
      const lit = r() > 0.72;
      p += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${lit ? '#FFE9BC' : 'url(#glass)'}" opacity="${lit ? 0.9 : 1}"/>`;
      p += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(h * 0.34).toFixed(1)}" rx="2" fill="#fff" opacity=".16"/>`;
      if (r() > 0.78) p += `<rect x="${(x - 3).toFixed(1)}" y="${(y + h).toFixed(1)}" width="${(w + 6).toFixed(1)}" height="7" rx="2" fill="${f.dark}"/>`;
    }
  }
  // entrance
  const ex = bx + bw / 2 - 55;
  p += `<rect x="${ex}" y="${horizon - 78}" width="110" height="78" rx="3" fill="${f.dark}"/>`;
  p += `<rect x="${ex + 12}" y="${horizon - 66}" width="86" height="66" rx="2" fill="${f.glass}" opacity=".9"/>`;
  p += `<rect x="${ex - 16}" y="${horizon - 92}" width="142" height="12" rx="3" fill="${f.body}"/>`;
  // trees + path
  for (let i = 0; i < ri(r, 3, 6); i++) {
    const tx = ri(r, 60, 1140), ty = horizon + ri(r, 10, 90), s = 0.6 + r() * 0.7;
    p += `<g transform="translate(${tx} ${ty}) scale(${s.toFixed(2)})"><rect x="-4" y="-30" width="8" height="34" fill="#7B6A55"/><circle cx="0" cy="-46" r="30" fill="#6E8F63"/><circle cx="-18" cy="-34" r="20" fill="#7C9C6F"/><circle cx="18" cy="-36" r="22" fill="#618055"/></g>`;
  }
  p += `<ellipse cx="${bx + bw / 2}" cy="${horizon + 30}" rx="${bw / 2}" ry="18" fill="#0E1420" opacity=".07"/>`;
  p += `<rect width="${W}" height="${H}" filter="url(#gr)" opacity=".5"/>`;
  return svg(p);
}

/* ------------------------------------------------------- DETACHED HOUSE */
/** Houses and townhouses need their own exterior — an apartment block on a
 *  380 m² "дом" listing is the fastest way to lose a reader's trust. */
function houseExterior(seed) {
  const r = rng(seed * 3571 + 29);
  const sky = pick(r, SKIES);
  const f = FACADES[(seed + 1) % FACADES.length];
  const roofCol = pick(r, ['#7C4A3C', '#4E5C68', '#5C5148', '#6B4550', '#3F5147']);
  const horizon = 640;
  const townhouse = seed % 3 === 0;

  let p = `<defs>${grad('sky', sky[0], sky[1])}${grad('wall', f.light, f.body)}${grad('lawn', '#A8C08D', '#8FAA76')}${grain('gr', 0.05)}</defs>`;
  p += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  p += `<circle cx="${ri(r, 200, 1000)}" cy="${ri(r, 80, 180)}" r="130" fill="#fff" opacity=".5"/>`;
  // treeline
  for (let i = 0; i < 14; i++) {
    const x = i * 96 + ri(r, -20, 20);
    p += `<circle cx="${x}" cy="${horizon - ri(r, 30, 80)}" r="${ri(r, 40, 70)}" fill="#5E7A54" opacity=".35"/>`;
  }
  p += `<rect y="${horizon}" width="${W}" height="${H - horizon}" fill="url(#lawn)"/>`;

  const units = townhouse ? 3 : 1;
  const totalW = townhouse ? 900 : 620;
  const uw = totalW / units;
  const bx = (W - totalW) / 2;
  const bh = ri(r, 200, 280);
  const by = horizon - bh;

  for (let u = 0; u < units; u++) {
    const x = bx + u * uw;
    // roof
    p += `<path d="M${x - 14} ${by} L${x + uw / 2} ${by - 108} L${x + uw + 14} ${by} Z" fill="${roofCol}"/>`;
    p += `<path d="M${x - 14} ${by} L${x + uw / 2} ${by - 108} L${x + uw / 2} ${by} Z" fill="#fff" opacity=".08"/>`;
    // walls
    p += `<rect x="${x}" y="${by}" width="${uw}" height="${bh}" fill="url(#wall)"/>`;
    if (u > 0) p += `<rect x="${x}" y="${by}" width="3" height="${bh}" fill="#0E1420" opacity=".12"/>`;
    // windows
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 2; col++) {
        const wx = x + 34 + col * (uw - 128);
        const wy = by + 34 + row * (bh / 2);
        p += `<rect x="${wx}" y="${wy}" width="60" height="72" rx="3" fill="${r() > 0.6 ? '#FFE9BC' : f.glass}"/>`;
        p += `<rect x="${wx}" y="${wy}" width="60" height="72" rx="3" fill="none" stroke="#FBFAF8" stroke-width="7"/>`;
        p += `<rect x="${wx + 27}" y="${wy}" width="6" height="72" fill="#FBFAF8"/>`;
      }
    }
    // door + porch
    const dx = x + uw / 2 - 28;
    p += `<rect x="${dx}" y="${horizon - 96}" width="56" height="96" rx="3" fill="${roofCol}"/>`;
    p += `<circle cx="${dx + 44}" cy="${horizon - 48}" r="4" fill="#F0D190"/>`;
    p += `<rect x="${dx - 20}" y="${horizon - 112}" width="96" height="10" rx="3" fill="${f.dark}"/>`;
    p += `<rect x="${dx - 20}" y="${horizon}" width="96" height="10" rx="3" fill="#CFCAC1"/>`;
    // chimney
    if (!townhouse || u === 1) p += `<rect x="${x + uw - 92}" y="${by - 118}" width="34" height="58" fill="${roofCol}"/>`;
  }

  // path, hedge, car
  p += `<path d="M${W / 2 - 46} ${horizon} h92 l60 ${H - horizon} h-212 Z" fill="#D9D5CC"/>`;
  for (let i = 0; i < 7; i++) p += `<circle cx="${ri(r, 40, 1160)}" cy="${horizon + ri(r, 26, 130)}" r="${ri(r, 16, 30)}" fill="#7C9C6F"/>`;
  p += `<ellipse cx="${W / 2}" cy="${horizon + 10}" rx="${totalW / 2}" ry="16" fill="#0E1420" opacity=".08"/>`;
  p += `<rect width="${W}" height="${H}" filter="url(#gr)" opacity=".5"/>`;
  return svg(p);
}

/* ------------------------------------------------------------------ INTERIOR */
/** Floor line: everything in a room scene stands on GY. */
const GY = 560;
const shade = (x, w, y = GY) => `<ellipse cx="${x}" cy="${y + 4}" rx="${w / 2}" ry="12" fill="#0E1420" opacity=".16"/>`;
const plant = (x, c, s = 1) =>
  `<g transform="translate(${x} ${GY}) scale(${s})">${shade(0, 90, 0)}<path d="M-34 0 h68 l-9 92 h-50 Z" fill="${c.wood}"/><path d="M-34 0 h68 l-3 26 h-62 Z" fill="#0E1420" opacity=".12"/>` +
  `<path d="M0 0 C-10-60 -46-72 -58-104 C-24-96 -8-64 0-24 C8-64 24-96 58-104 C46-72 10-60 0 0 Z" fill="#5E8455"/>` +
  `<path d="M0-10 C-6-52 -30-70 -34-96 C-12-78 -4-52 0-30 C4-52 12-78 34-96 C30-70 6-52 0-10 Z" fill="#78A06B"/></g>`;
const art = (x, y, w, h, c) =>
  `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${c.wood}" stroke-width="6"/>` +
  `<rect x="${x + 14}" y="${y + 14}" width="${w - 28}" height="${h - 28}" fill="${c.accent}" opacity=".22"/>` +
  `<circle cx="${x + w * 0.36}" cy="${y + h * 0.42}" r="${h * 0.16}" fill="${c.accent}" opacity=".55"/>` +
  `<path d="M${x + 14} ${y + h - 14} L${x + w * 0.42} ${y + h * 0.5} L${x + w * 0.66} ${y + h - 14} Z" fill="${c.wood}" opacity=".5"/></g>`;

function livingRoom(r, c) {
  let s = '';
  s += `<ellipse cx="470" cy="${GY + 92}" rx="330" ry="72" fill="${c.soft}"/>`;
  s += `<ellipse cx="470" cy="${GY + 92}" rx="250" ry="52" fill="${c.accent}" opacity=".10"/>`;
  // sofa (back, arms, seat, cushions)
  s += shade(360, 460);
  s += `<rect x="130" y="${GY - 170}" width="460" height="126" rx="16" fill="${c.accent}"/>`;
  s += `<rect x="130" y="${GY - 170}" width="460" height="30" rx="14" fill="#fff" opacity=".16"/>`;
  s += `<rect x="130" y="${GY - 96}" width="60" height="92" rx="16" fill="${c.accent}"/>`;
  s += `<rect x="530" y="${GY - 96}" width="60" height="92" rx="16" fill="${c.accent}"/>`;
  s += `<rect x="186" y="${GY - 86}" width="348" height="62" rx="12" fill="#fff" opacity=".22"/>`;
  s += `<rect x="206" y="${GY - 150}" width="120" height="62" rx="12" fill="#fff" opacity=".34"/>`;
  s += `<rect x="392" y="${GY - 150}" width="120" height="62" rx="12" fill="#0E1420" opacity=".12"/>`;
  s += `<rect x="140" y="${GY - 8}" width="24" height="26" rx="6" fill="${c.wood}"/><rect x="556" y="${GY - 8}" width="24" height="26" rx="6" fill="${c.wood}"/>`;
  // coffee table
  s += `<rect x="300" y="${GY + 54}" width="260" height="14" rx="7" fill="${c.wood}"/>`;
  s += `<rect x="322" y="${GY + 68}" width="12" height="46" rx="4" fill="${c.wood}"/><rect x="526" y="${GY + 68}" width="12" height="46" rx="4" fill="${c.wood}"/>`;
  s += `<rect x="360" y="${GY + 40}" width="52" height="14" rx="4" fill="${c.accent}" opacity=".7"/>`;
  // shelving
  s += `<rect x="812" y="${GY - 250}" width="292" height="10" rx="4" fill="${c.wood}"/>`;
  s += `<rect x="812" y="${GY - 150}" width="292" height="10" rx="4" fill="${c.wood}"/>`;
  for (let i = 0; i < 8; i++) s += `<rect x="${826 + i * 26}" y="${GY - 250 - (34 - (i % 3) * 7)}" width="17" height="${34 - (i % 3) * 7}" rx="2" fill="${i % 3 === 0 ? c.accent : '#0E1420'}" opacity=".5"/>`;
  for (let i = 0; i < 6; i++) s += `<rect x="${840 + i * 26}" y="${GY - 150 - (30 - (i % 2) * 8)}" width="17" height="${30 - (i % 2) * 8}" rx="2" fill="${i % 2 ? c.accent : '#0E1420'}" opacity=".4"/>`;
  s += plant(140, c, 0.85);
  return s;
}
function kitchen(r, c) {
  let s = '';
  // lower run
  s += `<rect x="90" y="${GY - 100}" width="540" height="100" fill="${c.wood}"/>`;
  s += `<rect x="90" y="${GY - 112}" width="540" height="16" rx="4" fill="#3B4149"/>`;
  for (let i = 0; i < 5; i++) {
    s += `<rect x="${102 + i * 106}" y="${GY - 88}" width="94" height="76" rx="5" fill="#fff" opacity=".16"/>`;
    s += `<rect x="${128 + i * 106}" y="${GY - 78}" width="42" height="7" rx="3" fill="#fff" opacity=".45"/>`;
  }
  s += `<rect x="90" y="${GY - 12}" width="540" height="12" fill="#0E1420" opacity=".16"/>`;
  // backsplash + upper cabinets
  s += `<rect x="90" y="${GY - 250}" width="540" height="138" fill="#fff" opacity=".45"/>`;
  s += `<rect x="90" y="${GY - 390}" width="360" height="140" rx="5" fill="${c.soft}"/>`;
  for (let i = 0; i < 3; i++) s += `<rect x="${102 + i * 118}" y="${GY - 378}" width="106" height="116" rx="4" fill="#fff" opacity=".55"/>`;
  s += `<rect x="470" y="${GY - 390}" width="160" height="278" rx="5" fill="#C9CED4"/>`;
  s += `<rect x="484" y="${GY - 376}" width="132" height="250" rx="4" fill="#8E979F" opacity=".5"/>`;
  // island
  s += shade(930, 340);
  s += `<rect x="760" y="${GY - 96}" width="340" height="96" fill="${c.accent}"/>`;
  s += `<rect x="760" y="${GY - 110}" width="340" height="18" rx="5" fill="#3B4149"/>`;
  s += `<rect x="780" y="${GY - 82}" width="300" height="66" rx="6" fill="#fff" opacity=".14"/>`;
  for (let i = 0; i < 3; i++) {
    const x = 812 + i * 108;
    s += `<rect x="${x - 5}" y="${GY - 148}" width="10" height="40" fill="${c.wood}"/><ellipse cx="${x}" cy="${GY - 152}" rx="26" ry="10" fill="${c.wood}"/>`;
    s += `<rect x="${x - 2}" y="${GY - 420}" width="4" height="150" fill="#0E1420" opacity=".45"/>`;
    s += `<path d="M${x - 26} ${GY - 236} l26-42 l26 42 Z" fill="#0E1420" opacity=".72"/>`;
    s += `<ellipse cx="${x}" cy="${GY - 234}" rx="26" ry="6" fill="#FFE9BC"/>`;
  }
  return s;
}
function bedroom(r, c) {
  let s = '';
  s += `<ellipse cx="590" cy="${GY + 96}" rx="360" ry="70" fill="${c.soft}"/>`;
  s += shade(590, 600);
  // headboard + bed
  s += `<rect x="330" y="${GY - 300}" width="520" height="170" rx="16" fill="${c.wood}"/>`;
  s += `<rect x="350" y="${GY - 284}" width="480" height="138" rx="12" fill="#fff" opacity=".18"/>`;
  s += `<rect x="300" y="${GY - 140}" width="580" height="118" rx="12" fill="#FBFAF8"/>`;
  s += `<rect x="300" y="${GY - 76}" width="580" height="54" rx="10" fill="${c.accent}" opacity=".82"/>`;
  s += `<rect x="300" y="${GY - 84}" width="580" height="12" rx="6" fill="#0E1420" opacity=".08"/>`;
  s += `<rect x="366" y="${GY - 176}" width="190" height="66" rx="16" fill="#fff"/>`;
  s += `<rect x="624" y="${GY - 176}" width="190" height="66" rx="16" fill="#fff"/>`;
  s += `<rect x="386" y="${GY - 166}" width="150" height="46" rx="12" fill="${c.soft}" opacity=".8"/>`;
  s += `<rect x="644" y="${GY - 166}" width="150" height="46" rx="12" fill="${c.soft}" opacity=".8"/>`;
  s += `<rect x="290" y="${GY - 26}" width="600" height="14" rx="6" fill="${c.wood}"/>`;
  s += `<rect x="316" y="${GY - 12}" width="16" height="30" fill="${c.wood}"/><rect x="848" y="${GY - 12}" width="16" height="30" fill="${c.wood}"/>`;
  // nightstands + lamps
  for (const x of [200, 970]) {
    s += `<rect x="${x - 52}" y="${GY - 96}" width="104" height="96" rx="8" fill="${c.wood}"/>`;
    s += `<rect x="${x - 38}" y="${GY - 82}" width="76" height="30" rx="5" fill="#fff" opacity=".25"/>`;
    s += `<rect x="${x - 4}" y="${GY - 138}" width="8" height="42" fill="#0E1420" opacity=".5"/>`;
    s += `<path d="M${x - 34} ${GY - 136} h68 l-13 -50 h-42 Z" fill="${c.accent}" opacity=".8"/>`;
  }
  return s;
}
function bathroom(r, c) {
  let s = '';
  // tiled wall
  for (let y = 0; y < 9; y++) for (let x = 0; x < 15; x++)
    s += `<rect x="${(x * 82) - ((y % 2) * 41)}" y="${y * 62}" width="76" height="56" rx="4" fill="#fff" opacity="${0.16 + ((x + y) % 2) * 0.14}"/>`;
  s += `<rect y="${GY}" width="${W}" height="${H - GY}" fill="#D9DDE2"/>`;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 12; x++)
    s += `<rect x="${x * 104 + (y % 2) * 20}" y="${GY + y * 62}" width="96" height="54" rx="4" fill="#fff" opacity=".35"/>`;
  // bathtub
  s += shade(400, 460);
  s += `<rect x="170" y="${GY - 150}" width="460" height="150" rx="30" fill="#fff"/>`;
  s += `<rect x="194" y="${GY - 128}" width="412" height="112" rx="22" fill="#CFE0EC"/>`;
  s += `<rect x="212" y="${GY - 118}" width="200" height="30" rx="14" fill="#fff" opacity=".7"/>`;
  s += `<rect x="600" y="${GY - 250}" width="12" height="100" rx="6" fill="#9AA6B2"/><rect x="558" y="${GY - 256}" width="60" height="12" rx="6" fill="#9AA6B2"/>`;
  // vanity + mirror
  s += `<rect x="760" y="${GY - 120}" width="300" height="120" rx="6" fill="${c.wood}"/>`;
  s += `<rect x="756" y="${GY - 134}" width="308" height="18" rx="5" fill="#fff"/>`;
  s += `<rect x="836" y="${GY - 128}" width="148" height="10" rx="5" fill="#DCE3E8"/>`;
  s += `<rect x="900" y="${GY - 196}" width="10" height="62" rx="5" fill="#9AA6B2"/><rect x="866" y="${GY - 202}" width="52" height="10" rx="5" fill="#9AA6B2"/>`;
  s += `<rect x="826" y="${GY - 400}" width="168" height="180" rx="12" fill="#EAF1F6"/>`;
  s += `<rect x="826" y="${GY - 400}" width="168" height="180" rx="12" fill="none" stroke="#fff" stroke-width="10"/>`;
  s += `<rect x="846" y="${GY - 386}" width="60" height="90" fill="#fff" opacity=".6"/>`;
  s += plant(120, c, 0.62);
  return s;
}
function hallway(r, c) {
  let s = '';
  s += `<rect y="${GY}" width="${W}" height="${H - GY}" fill="${c.wood}"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="0" y="${GY + i * 28}" width="${W}" height="3" fill="#0E1420" opacity=".07"/>`;
  // wardrobe
  s += `<rect x="90" y="${GY - 440}" width="240" height="440" rx="6" fill="${c.wood}"/>`;
  s += `<rect x="104" y="${GY - 424}" width="100" height="408" rx="4" fill="#fff" opacity=".3"/>`;
  s += `<rect x="216" y="${GY - 424}" width="100" height="408" rx="4" fill="#fff" opacity=".18"/>`;
  s += `<rect x="196" y="${GY - 236}" width="8" height="60" rx="4" fill="#9AA6B2"/><rect x="216" y="${GY - 236}" width="8" height="60" rx="4" fill="#9AA6B2"/>`;
  // door
  s += `<rect x="690" y="${GY - 400}" width="220" height="400" rx="4" fill="${c.accent}" opacity=".9"/>`;
  s += `<rect x="710" y="${GY - 380}" width="180" height="160" rx="4" fill="#fff" opacity=".18"/>`;
  s += `<rect x="710" y="${GY - 200}" width="180" height="180" rx="4" fill="#0E1420" opacity=".08"/>`;
  s += `<circle cx="876" cy="${GY - 210}" r="10" fill="#F0D190"/>`;
  // bench + rug + mirror
  s += shade(500, 200);
  s += `<rect x="410" y="${GY - 62}" width="190" height="16" rx="8" fill="${c.soft}"/>`;
  s += `<rect x="424" y="${GY - 46}" width="12" height="46" fill="${c.wood}"/><rect x="574" y="${GY - 46}" width="12" height="46" fill="${c.wood}"/>`;
  s += `<rect x="440" y="${GY - 330}" width="130" height="230" rx="65" fill="#E7EDF2"/>`;
  s += `<rect x="440" y="${GY - 330}" width="130" height="230" rx="65" fill="none" stroke="${c.wood}" stroke-width="8"/>`;
  s += `<rect x="1000" y="${GY + 60}" width="180" height="90" rx="10" fill="${c.soft}" opacity=".9"/>`;
  return s;
}
function balcony(r, c) {
  let s = '';
  // view
  s += `<rect width="${W}" height="${GY + 40}" fill="#C4DCEF"/>`;
  s += `<circle cx="960" cy="150" r="90" fill="#fff" opacity=".5"/>`;
  for (let i = 0; i < 10; i++) {
    const h = 120 + ((i * 97) % 260);
    s += `<rect x="${i * 126 - 30}" y="${GY + 40 - h}" width="${86 + (i % 3) * 16}" height="${h}" fill="#5F7488" opacity="${0.18 + (i % 3) * 0.07}"/>`;
  }
  s += `<rect y="${GY + 20}" width="${W}" height="30" fill="#8FA88F" opacity=".55"/>`;
  // floor
  s += `<rect y="${GY + 40}" width="${W}" height="${H - GY - 40}" fill="${c.wood}"/>`;
  for (let i = 0; i < 7; i++) s += `<rect y="${GY + 44 + i * 32}" width="${W}" height="4" fill="#0E1420" opacity=".08"/>`;
  // railing
  s += `<rect x="0" y="${GY - 8}" width="${W}" height="18" rx="6" fill="#E7E9EC"/>`;
  for (let i = 0; i < 24; i++) s += `<rect x="${20 + i * 50}" y="${GY + 10}" width="7" height="40" fill="#E7E9EC"/>`;
  s += `<rect x="0" y="${GY + 44}" width="${W}" height="12" fill="#CDD2D8"/>`;
  // furniture
  s += shade(280, 200, GY + 210);
  s += `<rect x="180" y="${GY + 120}" width="200" height="20" rx="10" fill="${c.soft}"/>`;
  s += `<rect x="196" y="${GY + 140}" width="14" height="70" fill="${c.wood}"/><rect x="350" y="${GY + 140}" width="14" height="70" fill="${c.wood}"/>`;
  s += `<rect x="440" y="${GY + 100}" width="120" height="120" rx="14" fill="${c.accent}" opacity=".85"/>`;
  s += `<rect x="452" y="${GY + 60}" width="96" height="60" rx="12" fill="${c.accent}"/>`;
  s += plant(900, c, 0.8);
  s += plant(1060, c, 0.55);
  return s;
}

const ROOMS = [livingRoom, kitchen, bedroom, bathroom, hallway, balcony];
const ROOM_NAMES = ['Гостиная', 'Кухня', 'Спальня', 'Санузел', 'Прихожая', 'Балкон'];

function interior(seed) {
  const r = rng(seed * 104729 + 7);
  // Decouple palette from room so 6-cycles don't produce identical images.
  const c = INTERIORS[(seed + Math.floor(seed / ROOMS.length)) % INTERIORS.length];
  const roomIdx = seed % ROOMS.length;
  const openPlan = roomIdx === 3 || roomIdx === 4 || roomIdx === 5; // draws its own floor/walls
  let p = `<defs>${grad('w', '#FFFFFF', c.wall)}${grad('f', c.floor, '#93724F')}${grain('gr', 0.045)}` +
    `<linearGradient id="vig" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0E1420" stop-opacity=".10"/></linearGradient></defs>`;
  p += `<rect width="${W}" height="${H}" fill="url(#w)"/>`;

  if (!openPlan) {
    // floor + baseboard + window with cast light, then furniture on top
    p += `<rect y="${GY}" width="${W}" height="${H - GY}" fill="url(#f)"/>`;
    for (let i = 0; i < 6; i++) p += `<rect y="${GY + 20 + i * 40}" width="${W}" height="4" fill="#0E1420" opacity=".06"/>`;
    p += `<rect y="${GY - 16}" width="${W}" height="18" fill="#FBFAF8"/>`;
    p += `<rect y="${GY}" width="${W}" height="5" fill="#0E1420" opacity=".14"/>`;
    const wx = ri(r, 660, 900);
    p += `<polygon points="${wx},${GY} ${wx + 250},${GY} ${wx + 330},${H} ${wx - 130},${H}" fill="#FFF3D6" opacity=".5"/>`;
    p += `<rect x="${wx}" y="90" width="250" height="${GY - 130}" rx="4" fill="#CFE3F2"/>`;
    p += `<rect x="${wx + 18}" y="118" width="96" height="130" fill="#fff" opacity=".5"/>`;
    p += `<rect x="${wx}" y="90" width="250" height="${GY - 130}" rx="4" fill="none" stroke="#FBFAF8" stroke-width="16"/>`;
    p += `<rect x="${wx + 117}" y="90" width="16" height="${GY - 130}" fill="#FBFAF8"/>`;
    p += `<rect x="${wx - 14}" y="${GY - 44}" width="278" height="14" rx="4" fill="#FBFAF8"/>`;
    if (roomIdx !== 1) p += art(180, 130, 240, 180, c);
  }

  p += ROOMS[roomIdx](r, c);
  p += `<rect width="${W}" height="${H}" fill="url(#vig)"/>`;
  p += `<rect width="${W}" height="${H}" filter="url(#gr)" opacity=".5"/>`;
  return { svg: svg(p), room: ROOM_NAMES[roomIdx] };
}

/* ---------------------------------------------------------------- FLOOR PLAN */
function floorPlan(seed) {
  const r = rng(seed * 65537 + 3);
  const w = 1200, h = 800;
  const rooms = [];
  const cols = ri(r, 2, 3);
  let p = `<rect width="${w}" height="${h}" fill="#FBFAF8"/>`;
  const M = 90, IW = w - M * 2, IH = h - M * 2;
  p += `<rect x="${M}" y="${M}" width="${IW}" height="${IH}" fill="#fff" stroke="#0E1420" stroke-width="10"/>`;
  const splitX = M + IW * (0.42 + r() * 0.16);
  const splitY = M + IH * (0.46 + r() * 0.14);
  p += `<line x1="${splitX}" y1="${M}" x2="${splitX}" y2="${M + IH}" stroke="#0E1420" stroke-width="7"/>`;
  p += `<line x1="${M}" y1="${splitY}" x2="${splitX}" y2="${splitY}" stroke="#0E1420" stroke-width="7"/>`;
  if (cols === 3) p += `<line x1="${splitX}" y1="${splitY}" x2="${M + IW}" y2="${splitY}" stroke="#0E1420" stroke-width="7"/>`;
  rooms.push(['Гостиная', (M + splitX) / 2, (M + splitY) / 2, (splitX - M) * (splitY - M) / 10000]);
  rooms.push(['Спальня', (M + splitX) / 2, (splitY + M + IH) / 2, (splitX - M) * (M + IH - splitY) / 10000]);
  rooms.push(['Кухня', (splitX + M + IW) / 2, cols === 3 ? (M + splitY) / 2 : (M + M + IH) / 2, 14]);
  if (cols === 3) rooms.push(['С/у', (splitX + M + IW) / 2, (splitY + M + IH) / 2, 6]);
  for (const [name, x, y, area] of rooms) {
    p += `<text x="${x.toFixed(0)}" y="${y.toFixed(0)}" font-family="Inter,Arial" font-size="30" font-weight="600" fill="#0E1420" text-anchor="middle">${name}</text>`;
    p += `<text x="${x.toFixed(0)}" y="${(y + 34).toFixed(0)}" font-family="Inter,Arial" font-size="24" fill="#6B7787" text-anchor="middle">${area.toFixed(1)} м²</text>`;
  }
  // doors + windows
  p += `<rect x="${M - 6}" y="${M + IH * 0.6}" width="12" height="90" fill="#fff"/>`;
  p += `<path d="M${M} ${M + IH * 0.6} a90 90 0 0 1 90 90" fill="none" stroke="#B7BFC9" stroke-width="4"/>`;
  for (let i = 0; i < 4; i++) {
    const x = M + 120 + i * (IW - 240) / 3;
    p += `<rect x="${x}" y="${M - 6}" width="110" height="12" fill="#fff" stroke="#0E1420" stroke-width="3"/>`;
  }
  p += `<text x="${w - 100}" y="${h - 40}" font-family="Manrope,Inter,Arial" font-size="26" font-weight="700" fill="#E4002B" text-anchor="end">Rillow</text>`;
  return svg(p, w, h);
}

/* --------------------------------------------------------------- SPECIALISTS */
const SKIN = ['#F0C9A8', '#E2B48C', '#C89170', '#A97551', '#F6D7BC', '#8D5C3D'];
const HAIR = ['#2B2118', '#4A3427', '#6E4B32', '#8E6A45', '#1E1A18', '#B08A5A'];
const SHIRT = ['#E4002B', '#22304A', '#3E6B8C', '#2F6B55', '#6B4A7A', '#B0532E'];
function portrait(seed) {
  const r = rng(seed * 2654435761 + 11);
  const S = 600;
  const skin = pick(r, SKIN), hair = pick(r, HAIR), shirt = pick(r, SHIRT);
  // Even seeds are the roster's female specialists (see buildSpecialists) —
  // keep the portrait consistent with the name rather than random.
  const long = seed % 2 === 0;
  let p = `<defs>${grad('bg', '#F2F4F7', '#E2E7EE')}</defs><rect width="${S}" height="${S}" fill="url(#bg)"/>`;
  p += `<circle cx="300" cy="250" r="185" fill="#fff" opacity=".55"/>`;
  // shoulders
  p += `<path d="M110 600 q0-150 190-176 q190 26 190 176 Z" fill="${shirt}"/>`;
  p += `<path d="M262 424 h76 v70 h-76 Z" fill="${skin}"/>`;
  p += `<path d="M300 470 l-44 -46 h88 Z" fill="#fff" opacity=".9"/>`;
  // hair back
  if (long) p += `<path d="M180 250 q0-140 120-140 q120 0 120 140 v170 q-30-40-40-110 h-160 q-10 70-40 110 Z" fill="${hair}"/>`;
  // head
  p += `<ellipse cx="300" cy="248" rx="106" ry="122" fill="${skin}"/>`;
  p += `<ellipse cx="196" cy="256" rx="16" ry="24" fill="${skin}"/><ellipse cx="404" cy="256" rx="16" ry="24" fill="${skin}"/>`;
  // hair front
  p += `<path d="M194 232 q6-124 106-124 q100 0 106 124 q-26-56-106-56 q-80 0-106 56 Z" fill="${hair}"/>`;
  // features
  p += `<ellipse cx="262" cy="248" rx="9" ry="11" fill="#2B2118"/><ellipse cx="338" cy="248" rx="9" ry="11" fill="#2B2118"/>`;
  p += `<path d="M244 218 q18-12 36-2" stroke="${hair}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  p += `<path d="M320 216 q18-10 36 2" stroke="${hair}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
  p += `<path d="M296 262 q6 22 -6 26" stroke="#0E1420" stroke-width="5" fill="none" opacity=".25" stroke-linecap="round"/>`;
  p += `<path d="M270 316 q30 26 60 0" stroke="#8E4A44" stroke-width="8" fill="none" stroke-linecap="round"/>`;
  // rillow badge
  p += `<rect x="366" y="520" width="120" height="42" rx="10" fill="#fff" opacity=".92"/>`;
  p += `<text x="426" y="548" font-family="Manrope,Inter,Arial" font-size="22" font-weight="700" fill="#E4002B" text-anchor="middle">Rillow</text>`;
  return svg(p, S, S);
}

/* ------------------------------------------------------------------ OG COVER */
function ogCover() {
  const w = 1200, h = 630;
  let p = `<defs>${grad('bg', '#E4002B', '#9B041F', 0, 0, 1, 1)}</defs><rect width="${w}" height="${h}" fill="url(#bg)"/>`;
  for (let i = 0; i < 6; i++) p += `<circle cx="${1000 + i * 30}" cy="${120 + i * 70}" r="${180 - i * 22}" fill="#fff" opacity=".05"/>`;
  p += `<g transform="translate(80 150) scale(2.2)"><path fill="#fff" d="M15 40V13.5L24 6l9 7.5V21c0 3.4-2 6.3-4.9 7.6L34 40h-6.6l-5.2-10H21v10h-6Zm6-15h4a4 4 0 0 0 0-8h-4v8Z"/></g>`;
  p += `<text x="80" y="380" font-family="Manrope,Inter,Arial" font-size="72" font-weight="800" fill="#fff">Rillow</text>`;
  p += `<text x="80" y="450" font-family="Inter,Arial" font-size="34" fill="#FFD7DD">Честная недвижимость. Специалисты на окладе.</text>`;
  p += `<text x="80" y="510" font-family="Inter,Arial" font-size="26" fill="#FFB9C4">rillow.ru</text>`;
  return svg(p, w, h);
}

/* ---------------------------------------------------------------------- main */
const manifest = { exteriors: [], houses: [], interiors: [], plans: [], agents: [] };
for (let i = 1; i <= 16; i++) { writeFileSync(`${OUT}/ext-${i}.svg`, exterior(i)); manifest.exteriors.push(`/img/ext-${i}.svg`); }
for (let i = 1; i <= 8; i++) { writeFileSync(`${OUT}/house-${i}.svg`, houseExterior(i)); manifest.houses.push(`/img/house-${i}.svg`); }
for (let i = 1; i <= 24; i++) { const { svg: s, room } = interior(i); writeFileSync(`${OUT}/int-${i}.svg`, s); manifest.interiors.push({ src: `/img/int-${i}.svg`, room }); }
for (let i = 1; i <= 8; i++) { writeFileSync(`${OUT}/plan-${i}.svg`, floorPlan(i)); manifest.plans.push(`/img/plan-${i}.svg`); }
for (let i = 1; i <= 12; i++) { writeFileSync(`${OUT}/agent-${i}.svg`, portrait(i)); manifest.agents.push(`/img/agent-${i}.svg`); }
writeFileSync(`${OUT}/og-cover.svg`, ogCover());
writeFileSync(`${OUT}/manifest.json`, JSON.stringify(manifest, null, 2));
console.log('images:', manifest.exteriors.length + manifest.houses.length + manifest.interiors.length
  + manifest.plans.length + manifest.agents.length + 1);
