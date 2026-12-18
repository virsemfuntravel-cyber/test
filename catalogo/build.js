const fs = require('fs');
const path = require('path');
const QR = require('qrcode');
const { chromium } = require('playwright');

const OUT = process.argv[2] || path.join(__dirname, 'catalogo.pdf');

// ---------- Palette ----------
const C = {
  ink: '#0E3B3F', ink2: '#15504F', sea: '#2A8C8C', seaSoft: '#D7ECE9',
  gold: '#D4A24C', goldDeep: '#B9862F', goldSoft: '#F4E6C8',
  sand: '#FAF5EC', clay: '#9A6F22', text: '#1D2B2C', muted: '#5E6B6A', line: '#E7DDCB',
};

// ---------- SVG helpers ----------
const palm = (x, y, h, c, s = 1) => {
  const tx = x + 6 * s, ty = y - h;
  const fr = [[-170, 34], [-140, 40], [-105, 30], [-70, 32], [-35, 40], [-8, 34]]
    .map(([a, L]) => {
      const r = a * Math.PI / 180, ex = tx + L * s * Math.cos(r), ey = ty + L * s * Math.sin(r) + 12 * s;
      const cx = tx + L * s * 0.5 * Math.cos(r), cy = ty + L * s * 0.5 * Math.sin(r) - 8 * s;
      return `<path d="M${tx} ${ty} Q${cx} ${cy} ${ex} ${ey}" stroke="${c}" stroke-width="${3.4 * s}" fill="none" stroke-linecap="round"/>`;
    }).join('');
  return `<path d="M${x} ${y} Q${x + 8 * s} ${y - h / 2} ${tx} ${ty}" stroke="${c}" stroke-width="${3.6 * s}" fill="none" stroke-linecap="round"/>${fr}`;
};
const dome = (x, y, w, h, wall, shade) =>
  `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${wall}"/>
   <path d="M${x} ${y - h} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y - h} Z" fill="${wall}"/>
   <path d="M${x + w * 0.38} ${y} V${y - h * 0.45} A${w * 0.12} ${w * 0.12} 0 0 1 ${x + w * 0.62} ${y - h * 0.45} V${y} Z" fill="${shade}"/>`;
const ghorfa = (x, y, w, h, wall, door) =>
  `<path d="M${x} ${y} V${y - h + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y - h + w / 2} V${y} Z" fill="${wall}"/>
   <rect x="${x + w * 0.36}" y="${y - h * 0.45}" width="${w * 0.28}" height="${h * 0.3}" rx="2" fill="${door}"/>`;
const stars = (n, seed, w, h) => {
  let s = seed, o = '';
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < n; i++) o += `<circle cx="${(rnd() * w).toFixed(1)}" cy="${(rnd() * h).toFixed(1)}" r="${(0.5 + rnd() * 1.1).toFixed(2)}" fill="#fff" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`;
  return o;
};
const sky = (id, a, b) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="400" height="200" fill="url(#${id})"/>`;
const svg = (inner) => `<svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;

const scenes = {
  ajim: svg(`${sky('g1', '#F6D9A0', '#F1B866')}
    <circle cx="300" cy="78" r="30" fill="#FCEBC4"/>
    <rect y="150" width="400" height="50" fill="${C.sea}"/>
    <path d="M0 160 Q50 155 100 160 T200 160 T300 160 T400 160" stroke="#8FCFC6" stroke-width="2" fill="none" opacity=".7"/>
    <path d="M0 152 H400 V158 H0Z" fill="#E9C58A"/>
    ${dome(150, 152, 70, 34, '#FBF4E6', '#C9A26A')}
    ${dome(228, 152, 46, 22, '#F4E8D2', '#C9A26A')}
    ${palm(95, 152, 70, C.ink, 1)} ${palm(320, 152, 52, C.ink, .8)}`),
  ghilane: svg(`${sky('g2', '#0B2D31', '#2C5E5C')}
    ${stars(60, 7, 400, 120)}
    <circle cx="320" cy="48" r="14" fill="#F8EBC9"/><circle cx="326" cy="44" r="13" fill="#123A3D"/>
    <path d="M0 150 Q90 112 190 140 T400 128 V200 H0Z" fill="#B9862F"/>
    <path d="M0 175 Q120 140 240 168 T400 160 V200 H0Z" fill="#D4A24C"/>
    <path d="M170 146 L200 112 L232 146 Z" fill="#F4E6C8"/><path d="M196 146 L200 124 L205 146Z" fill="#E7A24A" opacity=".9"/>
    ${palm(60, 150, 62, '#0A2427', .9)} ${palm(92, 152, 48, '#0A2427', .75)} ${palm(330, 142, 56, '#0A2427', .85)}`),
  mosespa: svg(`${sky('g3', '#F0B07A', '#E0745A')}
    <circle cx="110" cy="92" r="34" fill="#FBD7A6"/>
    <path d="M0 140 Q110 108 220 134 T400 122 V200 H0Z" fill="#E7A86A"/>
    ${dome(180, 150, 46, 26, '#F2D7B0', '#B9784A')}${dome(232, 150, 64, 34, '#F7E2C2', '#B9784A')}${dome(302, 150, 38, 20, '#EED0A4', '#B9784A')}
    <path d="M0 165 Q140 140 260 160 T400 155 V200 H0Z" fill="#D18E52"/>`),
  ksour: svg(`${sky('g4', '#F7E0B4', '#EDC48A')}
    <circle cx="70" cy="60" r="22" fill="#FFF3D9"/>
    <path d="M0 165 Q120 150 230 160 T400 150 V200 H0Z" fill="#C98B4F"/>
    ${[0, 1, 2].map(r => [0, 1, 2, 3, 4, 5].slice(0, 6 - r).map(c => ghorfa(150 + r * 17 + c * 34, 162 - r * 30, 30, 32, ['#D9A066', '#CF955B', '#C4894F'][r], '#6E4325')).join('')).join('')}
    `),
  eljem: svg(`${sky('g5', '#CFE6E3', '#F3E2BF')}
    <path d="M30 168 Q200 70 370 168 Z" fill="#D2A266"/>
    ${[0, 1, 2].map(t => { let o = ''; const y = 162 - t * 26, n = 11 - t * 2; for (let i = 0; i < n; i++) { const x = 60 + t * 28 + i * (280 - t * 56) / n; o += `<path d="M${x} ${y} V${y - 12} A6 6 0 0 1 ${x + 12} ${y - 12} V${y} Z" fill="#8B5A2E"/>`; } return o; }).join('')}
    <rect y="166" width="400" height="34" fill="#E6C48C"/>
    ${palm(345, 170, 58, C.ink, .8)}`),
  sidibou: svg(`${sky('g6', '#9FD3E6', '#E8F4F4')}
    <rect y="150" width="400" height="50" fill="#2B78A8"/>
    <rect x="40" y="92" width="96" height="70" fill="#FFFFFF"/><rect x="128" y="108" width="80" height="54" fill="#F6F3EE"/>
    <path d="M160 108 A26 26 0 0 1 212 108 Z" fill="#1F5FA8"/>
    <rect x="70" y="118" width="22" height="44" rx="11" fill="#1F5FA8"/><rect x="104" y="108" width="16" height="18" fill="#1F5FA8"/>
    <rect x="150" y="128" width="14" height="16" fill="#1F5FA8"/>
    <circle cx="46" cy="96" r="14" fill="#C64B8C"/><circle cx="58" cy="88" r="10" fill="#D96AA4"/><circle cx="36" cy="106" r="9" fill="#B33D7B"/>
    <rect x="232" y="120" width="70" height="42" fill="#FFFFFF"/><rect x="258" y="136" width="14" height="26" fill="#1F5FA8"/>
    ${palm(345, 162, 64, '#1C4A3F', .85)}`),
  grand: svg(`${sky('g7', '#F6D9A0', '#EFAE6A')}
    <circle cx="250" cy="86" r="34" fill="#FCE6B8"/>
    <rect y="140" width="170" height="60" fill="#2B78A8"/>
    <rect x="18" y="98" width="58" height="46" fill="#fff"/><path d="M76 120 A20 20 0 0 1 116 120 Z" fill="#1F5FA8"/><rect x="76" y="120" width="40" height="24" fill="#F6F3EE"/>
    <rect x="38" y="116" width="12" height="28" rx="6" fill="#1F5FA8"/>
    <path d="M150 150 Q260 104 400 132 V200 H150Z" fill="#C98B4F"/>
    <path d="M120 176 Q270 136 400 166 V200 H120Z" fill="#D4A24C"/>
    ${dome(290, 140, 40, 22, '#F7E2C2', '#B9784A')}
    ${palm(190, 168, 64, C.ink, .9)} ${palm(370, 150, 50, C.ink, .75)}`),
  cover: `<svg viewBox="0 0 800 420" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="cs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E3B3F" stop-opacity="0"/><stop offset="1" stop-color="#1F5B57"/></linearGradient>
    <radialGradient id="sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#F7D48C"/><stop offset=".7" stop-color="#E9B25A"/><stop offset="1" stop-color="#E9B25A" stop-opacity="0"/></radialGradient></defs>
    <rect width="800" height="420" fill="url(#cs)"/>
    <circle cx="560" cy="210" r="120" fill="url(#sun)"/>
    <path d="M0 300 Q60 290 120 300 T240 300 V420 H0Z" fill="#2A8C8C" opacity=".9"/>
    <path d="M0 312 Q30 308 60 312 T120 312 T180 312" stroke="#9FD6CF" stroke-width="2" fill="none" opacity=".6"/>
    <path d="M140 300 Q330 200 520 270 T800 240 V420 H140Z" fill="#B9862F"/>
    <path d="M200 340 Q400 260 600 320 T800 300 V420 H200Z" fill="#D4A24C"/>
    <path d="M0 380 Q260 320 520 370 T800 360 V420 H0Z" fill="#E8C27A"/>
    ${palm(120, 330, 120, '#0A2A2D', 1.6)} ${palm(185, 338, 86, '#0A2A2D', 1.2)}
    ${palm(700, 300, 92, '#0A2A2D', 1.3)}
  </svg>`,
};

// ---------- Photos ----------
const PHDIR = process.env.PHOTOS || path.join(__dirname, 'photos');
const ph = (n) => { const f = path.join(PHDIR, n + '.jpg'); return fs.existsSync(f) ? `<img class="ph" src="file://${f}" alt="">` : (scenes[n] || ''); };
// ---------- Icons ----------
const ic = {
  star: `<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.5 1.3 6.6L12 17.2 6.1 20.5l1.3-6.6L2.5 9.4l6.6-.8z" fill="currentColor"/></svg>`,
  column: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9h18M4 9l8-5 8 5M6 9v9M10 9v9M14 9v9M18 9v9M3 20h18"/></svg>`,
  eclipse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="5.2" fill="currentColor"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke-linecap="round"/></svg>`,
  plane: `<svg viewBox="0 0 24 24"><path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.5V18l-2 1.5V21l3.5-1 3.5 1v-1.5L13 18v-5z" fill="currentColor"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5l8.5 7 8.5-7"/></svg>`,
  chat: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 20l1.4-4A8 8 0 1 1 8.6 19z"/></svg>`,
  globe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>`,
  insta: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor"/></svg>`,
  cal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>`,
};
const stars5 = `<span class="stars">${ic.star.repeat(5)}</span>`;

// ---------- Content ----------
const circuits = [
  { d: '3 días', s: 'mosespa', t: 'Sáhara, Star Wars y oasis de montaña', h: ['Matmata', 'Chott el Djerid', 'Mos Espa en Tozeur', 'Chebika y Tamerza en 4x4'], o: 'Salida Djerba o Douz' },
  { d: '4 días', s: 'ksour', t: 'Tesoros del Sur', h: ['Ksour bereberes', 'Tataouine', 'Dunas de Douz', 'Oasis de Tozeur'], o: 'Salida Djerba o Douz' },
  { d: '5 días', s: 'eljem', t: 'Desierto y Patrimonio', h: ['Anfiteatro de El Jem', 'Matmata', 'Douz y Tozeur', 'Kairuán'], o: 'Salida Djerba o Douz' },
  { d: '8 días', s: 'kairouan', t: 'Gran Tour de Túnez · esencial', h: ['Túnez y Sidi Bou Said', 'Kairuán · El Jem · Zaghouan', 'Tozeur · Douz · Matmata', 'Día de playa en Hammamet'], o: 'Salida Túnez · grupos e individuales' },
];
const grand = [
  ['1', 'Llegada a Túnez'], ['2', 'Medina, Bardo, Cartago, Sidi Bou Said'], ['3', 'Dougga y Kairuán'],
  ['4', 'El Jem y Matmata'], ['5', 'Douz: dunas y camello'], ['6', 'Ksar Ghilane en 4x4 · jaima'],
  ['7', 'Chott el Djerid y Tozeur'], ['8', 'Chebika, Tamerza y Mos Espa'], ['9', 'Ksar Ouled Soltane y Chenini'],
  ['10', 'Djerba: Guellala, Ajim, Houmt Souk'], ['11', 'Djerba: día libre o en barco'], ['12', 'Salida desde Djerba'],
];
const excursions = [
  ['Mar y naturaleza', ['Barco pirata a la Isla de los Flamencos', 'Crucero a las islas Bibane', 'Avistamiento de delfines', 'Buceo y parasailing']],
  ['Cultura y gastronomía', ['Djerba en un día', 'Clase de cocina tunecina', 'Ruta gastronómica por los zocos', 'Noche oriental con música']],
  ['Aventura', ['Quad y buggy', 'Paseo en camello']],
  ['Servicios', ['Traslados aeropuerto']],
];
const included = ['Recibimiento personalizado en el aeropuerto', 'Hoteles en media pensión', 'Almuerzos en restaurantes seleccionados', 'Entradas a sitios y monumentos',
  'Guía acreditado por la Oficina Nacional de Turismo', 'Conductor acreditado por la Oficina Nacional de Turismo', 'Parking y peajes de autopista', 'Interlocutor único de la cotización al regreso'];
const calendar = [
  ['Semana Santa', 'Sáb 20 mar · Jue 25 mar', '3, 5 y 8 días', false],
  ['Puente de mayo', 'Sáb 1 may', '3 y 5 días', false],
  ['Verano', 'Cada sábado, 26 jun – 28 ago', '3, 5 y 8 días', false],
  ['Eclipse total de sol', 'Sáb 31 jul – Mar 3 ago', 'Especial eclipse en el desierto', true],
  ['Puente del Pilar', 'Vie 8 oct', '3 y 5 días', false],
  ['Diciembre', 'Sáb 4 dic', '3 y 5 días', false],
  ['Nochevieja en el Sáhara', 'Dom 26 dic', '5 y 8 días', false],
  ['Reyes', 'Dom 2 ene 2028', '3 y 5 días', false],
];
const conditions = [
  ['01', 'Tarifas netas', 'Precio neto por persona según tamaño del grupo y temporada. Comisión o margen para la agencia según acuerdo.'],
  ['02', 'Respuesta rápida', 'Cotización en 24 h. Por WhatsApp, respuesta habitual en menos de una hora en horario laboral.'],
  ['03', 'Pago y cancelación', 'Depósito, plazos y condiciones de cancelación indicados en cada cotización. Pago seguro en EUR, USD o GBP.'],
  ['04', 'Vuelo cancelado', 'Si se cancela un vuelo internacional sin alternativa en 72 h, el viaje se aplaza hasta 24 meses (según condiciones).'],
  ['05', 'Material de venta', 'Programas en español, fotos y textos listos para su web o folleto.'],
  ['06', 'Conexión directa', 'Reserva en Bókun y otras plataformas, o por correo con confirmación escrita.'],
];

(async () => {
  const qrOpts = { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: C.ink, light: '#00000000' } };
  const qrWa = await QR.toString('https://wa.me/21653123746', qrOpts);
  const qrWeb = await QR.toString('https://virsemfuntravel.com', qrOpts);
  const F = (f) => 'file://' + path.join(__dirname, 'node_modules/@fontsource', f);

  const header = (n, label) => `<div class="runhead"><span class="mono-s">VS</span><span>VirSem Fun &amp; Travel · Catálogo B2B 2027</span><span class="rh-r">${label}</span></div>`;
  const footer = (n) => `<div class="runfoot"><span>direction@virsemfuntravel.com · WhatsApp +216 53 123 746 · virsemfuntravel.com</span><span class="pn">${String(n).padStart(2, '0')}</span></div>`;

  const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Catálogo B2B 2027 · VirSem Fun &amp; Travel · FITUR Madrid</title>
<style>
@font-face{font-family:Fraunces;src:url(${F('fraunces/files/fraunces-latin-600-normal.woff2')});font-weight:600}
@font-face{font-family:Fraunces;src:url(${F('fraunces/files/fraunces-latin-700-normal.woff2')});font-weight:700}
@font-face{font-family:Fraunces;src:url(${F('fraunces/files/fraunces-latin-400-italic.woff2')});font-weight:400;font-style:italic}
@font-face{font-family:Fraunces;src:url(${F('fraunces/files/fraunces-latin-600-italic.woff2')});font-weight:600;font-style:italic}
${[400, 500, 600, 700, 800].map(w => `@font-face{font-family:Manrope;src:url(${F(`manrope/files/manrope-latin-${w}-normal.woff2`)});font-weight:${w}}`).join('\n')}
@page{size:A4;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:#888}
body{font-family:Manrope,sans-serif;color:${C.text};font-size:9.2pt;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:297mm;position:relative;overflow:hidden;background:${C.sand};page-break-after:always;padding:20mm 16mm 18mm}
.page:last-child{page-break-after:auto}
h1,h2,h3,.serif{font-family:Fraunces,serif;font-weight:600;letter-spacing:-.01em}
h2{font-size:23pt;line-height:1.12;color:${C.ink};margin:2mm 0 3mm}
h2 em{font-style:italic;font-weight:400;color:${C.goldDeep}}
.eyebrow{font-size:7.2pt;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:${C.sea}}
.lead{font-size:10pt;color:${C.muted};max-width:150mm}
.runhead{position:absolute;top:8mm;left:16mm;right:16mm;display:flex;align-items:center;gap:3mm;font-size:7pt;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${C.muted};border-bottom:.3mm solid ${C.line};padding-bottom:2.5mm}
.rh-r{margin-left:auto;color:${C.sea}}
.mono-s{display:inline-grid;place-items:center;width:6mm;height:6mm;border-radius:1.4mm;background:${C.ink};color:${C.gold};font-family:Fraunces,serif;font-size:7pt;letter-spacing:0}
.runfoot{position:absolute;bottom:7mm;left:16mm;right:16mm;display:flex;justify-content:space-between;font-size:6.8pt;color:${C.muted};border-top:.3mm solid ${C.line};padding-top:2.5mm}
.pn{font-weight:800;color:${C.ink}}
.stars{display:inline-flex;gap:.6mm;color:${C.gold}}
.stars svg{width:3.6mm;height:3.6mm}

/* COVER */
.cover{background:${C.ink};color:#fff;padding:0}
.cover .art{position:absolute;left:0;right:0;bottom:0;height:110mm}
.cover .art svg{width:100%;height:100%;display:block}
.cover .top{position:absolute;top:14mm;left:16mm;right:16mm;display:flex;align-items:center;gap:4mm}
.logo{width:15mm;height:15mm;border-radius:3.5mm;background:${C.gold};color:${C.ink};display:grid;place-items:center;font-family:Fraunces,serif;font-weight:700;font-size:15pt}
.brand b{display:block;font-family:Fraunces,serif;font-size:15pt;font-weight:600}
.brand span{font-size:7.6pt;letter-spacing:.14em;text-transform:uppercase;color:#BFD6D2}
.fitur-tag{margin-left:auto;border:.35mm solid ${C.gold};color:${C.gold};border-radius:20mm;padding:2mm 4.5mm;font-size:7.4pt;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.cover .hero{position:absolute;top:50mm;left:16mm;right:16mm}
.cover .hero .eyebrow{color:${C.gold}}
.cover h1{font-size:44pt;line-height:1.02;margin:5mm 0 6mm;color:#fff}
.cover h1 em{font-style:italic;font-weight:400;color:${C.gold}}
.cover .sub{font-size:11pt;line-height:1.55;color:#D5E5E2;max-width:125mm}
.rating{display:inline-flex;align-items:center;gap:4mm;margin-top:8mm;background:rgba(255,255,255,.08);border:.3mm solid rgba(255,255,255,.22);border-radius:4mm;padding:3.5mm 5mm}
.rating .big{font-family:Fraunces,serif;font-size:26pt;font-weight:600;color:#fff;line-height:1}
.rating .big small{font-size:12pt;color:#BFD6D2}
.rating .stars svg{width:4.6mm;height:4.6mm}
.rating .lbl{font-size:7.6pt;color:#D5E5E2;margin-top:1mm}
.cover .bottom{position:absolute;left:16mm;right:16mm;bottom:12mm;display:flex;justify-content:space-between;align-items:flex-end;color:${C.ink}}
.cover .bottom .meet{background:${C.sand};border-radius:4mm;padding:4.5mm 6mm;box-shadow:0 2mm 6mm rgba(0,0,0,.18)}
.meet .k{font-size:7pt;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:${C.sea}}
.meet .v{font-family:Fraunces,serif;font-size:15pt;font-weight:600;margin-top:.8mm}
.meet .d{font-size:8.4pt;color:${C.muted}}
.cover .bottom .wa{font-size:8.4pt;font-weight:700;text-align:right;color:${C.ink};background:${C.gold};padding:3mm 5mm;border-radius:20mm}

.cstats{display:grid;grid-template-columns:repeat(4,1fr);margin-top:12mm;border-top:.3mm solid rgba(255,255,255,.18);padding-top:6mm}
.cstats div{padding:0 4mm;border-left:.3mm solid rgba(212,162,76,.5)}
.cstats div:first-child{padding-left:0;border-left:0}
.cstats b{display:block;font-family:Fraunces,serif;font-size:20pt;font-weight:600;color:${C.gold};line-height:1}
.cstats span{display:block;font-size:7.6pt;color:#C9DDD9;margin-top:1.6mm;line-height:1.4}
img.ph{width:100%;height:100%;object-fit:cover;display:block}
.cover .photo{position:absolute;inset:0}
.cover .photo:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,38,41,.92) 0%,rgba(9,38,41,.82) 45%,rgba(9,38,41,.62) 62%,rgba(9,38,41,0) 80%,rgba(9,38,41,.35) 100%)}
.back .photo{position:absolute;left:0;right:0;bottom:0;height:105mm}
.back .photo:after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,${C.ink} 0%,rgba(14,59,63,.55) 30%,rgba(14,59,63,0) 60%,rgba(14,59,63,.45) 100%)}
.back .legal{color:#fff !important}
.back .rating{background:rgba(9,38,41,.72)}
.cover .top,.cover .hero,.cover .bottom{z-index:2}
/* P2 */
.intro{display:grid;grid-template-columns:1.25fr 1fr;gap:10mm;align-items:end}
.intro p{font-size:10pt;color:${C.muted}}
.kpis{display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr;gap:3.5mm;margin:9mm 0 5mm}
.kpi{background:#fff;border:.3mm solid ${C.line};border-radius:3.5mm;padding:5mm 4.5mm}
.kpi .n{font-family:Fraunces,serif;font-size:24pt;font-weight:600;color:${C.ink};line-height:1}
.kpi .t{font-size:7.8pt;color:${C.muted};margin-top:2mm}
.kpi.ta{background:${C.ink};border-color:${C.ink};color:#fff}
.kpi.ta .n{color:#fff}.kpi.ta .n small{font-size:12pt;color:#9FC2BD}
.kpi.ta .t{color:#C9DDD9}
.kpi.ta .stars{margin-top:2mm}
.strip{display:flex;flex-wrap:wrap;gap:2mm;align-items:center;font-size:7.6pt}
.strip .k{font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C.muted};margin-right:1mm;font-size:6.8pt}
.pill{border:.3mm solid ${C.line};background:#fff;border-radius:20mm;padding:1.2mm 3.2mm;font-weight:600;color:${C.ink}}
.sep{height:.3mm;background:${C.line};margin:9mm 0 8mm}
.reasons{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:5mm}
.reason{display:grid;grid-template-columns:13mm 1fr;gap:4mm;background:#fff;border-radius:3.5mm;padding:5mm;border:.3mm solid ${C.line}}
.reason .i{width:13mm;height:13mm;border-radius:3mm;display:grid;place-items:center;background:${C.goldSoft};color:${C.goldDeep}}
.reason .i svg{width:6.5mm;height:6.5mm}
.reason .n{font-family:Fraunces,serif;font-size:17pt;font-weight:600;color:${C.ink};line-height:1}
.reason .n span{font-family:Manrope;font-size:8.6pt;font-weight:800;color:${C.sea};margin-left:1.5mm;letter-spacing:0}
.reason p{font-size:8.4pt;color:${C.muted};margin-top:1.6mm}
.reason.hl{background:${C.ink};border-color:${C.ink}}
.reason.hl .n{color:#fff}.reason.hl .n span{color:${C.gold}}.reason.hl p{color:#C9DDD9}
.reason.hl .i{background:rgba(212,162,76,.18);color:${C.gold}}

.promise{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm;margin-top:8mm;background:${C.goldSoft};border-radius:4mm;padding:6mm 7mm}
.promise .k{font-family:Fraunces,serif;font-size:11.5pt;font-weight:600;color:${C.ink};padding-left:3mm;border-left:.8mm solid ${C.gold}}
.promise p{font-size:8pt;color:${C.text};margin-top:1.6mm}
/* P3 circuits */
.grid6{display:grid;grid-template-columns:1fr 1fr;gap:4mm;margin-top:4mm}
.feat{display:grid;grid-template-columns:52mm 1fr;background:#fff;border:.3mm solid ${C.gold};border-radius:3.5mm;overflow:hidden;margin-top:5mm;box-shadow:0 0 0 .6mm ${C.goldSoft}}
.feat .img{position:relative}.feat .img svg{width:100%;height:100%;display:block}
.feat .badge.new{left:auto;right:3mm;background:${C.gold};color:${C.ink}}
.feat .body{padding:4mm 5mm}
.feat h3{font-size:14pt;color:${C.ink}}
.feat .from{display:flex;align-items:center;gap:1.3mm;font-size:7.6pt;font-weight:700;color:${C.sea};margin-top:1mm}
.feat .from svg{width:3.2mm;height:3.2mm}
.feat ol{list-style:none;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(6,auto);grid-auto-flow:column;gap:.7mm 5mm;margin:2.4mm 0 0;font-size:7.5pt;white-space:nowrap;color:${C.text}}
.feat ol b{display:inline-block;width:7mm;color:${C.goldDeep};font-weight:800}
.feat .foot{padding-top:2.2mm;border-top:.3mm dashed ${C.line};display:flex;justify-content:space-between;font-size:7.4pt;font-weight:700;margin-top:2.6mm}
.feat .foot .p{color:${C.clay}}.feat .foot .q{color:${C.ink}}
.card{background:#fff;border-radius:3.5mm;overflow:hidden;border:.3mm solid ${C.line};display:flex;flex-direction:column}
.card .img{height:28mm;position:relative}
.card .img svg{width:100%;height:100%;display:block}
.badge{position:absolute;top:3mm;left:3mm;background:${C.ink};color:#fff;font-size:7pt;font-weight:800;letter-spacing:.06em;padding:1.2mm 2.8mm;border-radius:20mm}
.card .body{padding:3.8mm 4.5mm 4mm;display:flex;flex-direction:column;flex:1}
.card h3{font-size:12.2pt;color:${C.ink};line-height:1.2}
.card ul{list-style:none;margin:1.5mm 0 2mm;font-size:8pt;color:${C.muted};display:flex;flex-wrap:wrap;gap:.6mm 0}
.card li{display:inline}
.card li+li:before{content:"·";margin:0 1.6mm;color:${C.gold};font-weight:800}
.card .from{display:flex;align-items:center;gap:1.3mm;font-size:7.6pt;font-weight:700;color:${C.sea}}
.card .from svg{width:3.2mm;height:3.2mm}
.card .foot{margin-top:auto;padding-top:2.6mm;border-top:.3mm dashed ${C.line};display:flex;justify-content:space-between;font-size:7.4pt;font-weight:700;margin-top:2.6mm}
.card .foot .p{color:${C.clay}}
.card .foot .q{color:${C.ink}}
.note{margin-top:5mm;font-size:8pt;color:${C.muted};display:flex;gap:2mm;align-items:center}
.note b{color:${C.ink}}

/* P4 */
.exc{display:grid;grid-template-columns:62mm 1fr;gap:8mm;background:${C.ink};color:#fff;border-radius:5mm;padding:8mm;margin-top:5mm}
.exc h2{color:#fff;font-size:20pt}
.exc h2 em{color:${C.gold}}
.exc .eyebrow{color:${C.gold}}
.exc p{font-size:8.6pt;color:#C9DDD9;margin-top:2mm}
.exc .cats{display:flex;flex-direction:column;gap:3.4mm}
.cat .k{font-size:6.8pt;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${C.gold};margin-bottom:1.4mm}
.cat .chips{display:flex;flex-wrap:wrap;gap:1.6mm}
.chip{font-size:7.8pt;font-weight:600;background:rgba(255,255,255,.07);border:.3mm solid rgba(255,255,255,.2);border-radius:20mm;padding:1.1mm 3mm;color:#fff}
.incl{display:grid;grid-template-columns:1fr 1fr;gap:2.8mm 6mm;margin-top:6mm}
.inc{display:flex;gap:3mm;align-items:center;background:#fff;border:.3mm solid ${C.line};border-radius:3mm;padding:3.2mm 4mm;font-size:8.6pt;font-weight:600;color:${C.ink}}
.inc .c{flex:none;width:6.5mm;height:6.5mm;border-radius:50%;background:${C.seaSoft};color:${C.sea};display:grid;place-items:center}
.inc .c svg{width:3.8mm;height:3.8mm}
.groupband{display:flex;gap:6mm;align-items:center;margin-top:5mm;background:${C.goldSoft};border-radius:3.5mm;padding:4.5mm 6mm}
.groupband .n{font-family:Fraunces,serif;font-size:26pt;font-weight:600;color:${C.ink};line-height:1;white-space:nowrap}
.groupband p{font-size:8.8pt;color:${C.text}}

/* P5 */
table{width:100%;border-collapse:separate;border-spacing:0;margin-top:5mm;background:#fff;border:.3mm solid ${C.line};border-radius:3.5mm;overflow:hidden;font-size:8.6pt}
th{background:${C.ink};color:#fff;text-align:left;font-size:7pt;letter-spacing:.14em;text-transform:uppercase;font-weight:800;padding:3mm 4.5mm}
td{padding:2.65mm 4.5mm;border-top:.3mm solid ${C.line}}
td:first-child{font-weight:700;color:${C.ink}}
td.dt{display:flex;align-items:center;gap:2mm}
td.dt svg{width:3.4mm;height:3.4mm;color:${C.sea};flex:none}
tr.hl td{background:${C.goldSoft}}
tr.hl td:last-child{font-weight:800;color:${C.goldDeep}}
.tnote{font-size:7.4pt;color:${C.muted};margin-top:2mm}
.conds{display:grid;grid-template-columns:1fr 1fr 1fr;gap:3.5mm;margin-top:5mm}
.cond{background:#fff;border:.3mm solid ${C.line};border-radius:3.5mm;padding:4.5mm}
.cond .no{font-family:Fraunces,serif;font-size:10pt;font-weight:600;color:${C.gold}}
.cond h3{font-size:11pt;color:${C.ink};margin:1mm 0 1.6mm}
.cond p{font-size:7.9pt;color:${C.muted};line-height:1.5}

/* BACK */
.back{background:${C.ink};color:#fff}
.back .art{position:absolute;left:0;right:0;bottom:0;height:100mm;opacity:.95}
.back .art svg{width:100%;height:100%;display:block}
.back .eyebrow{color:${C.gold}}
.back h2{color:#fff;font-size:38pt;line-height:1.04;margin:5mm 0 5mm}
.back h2 em{color:${C.gold}}
.back .sub{font-size:10.5pt;color:#D5E5E2;max-width:140mm}
.agenda{display:grid;grid-template-columns:repeat(3,1fr);gap:3.5mm;margin-top:9mm}
.ag{border:.3mm solid rgba(255,255,255,.2);border-radius:3.5mm;padding:4.5mm;background:rgba(255,255,255,.05)}
.ag .k{font-size:6.8pt;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${C.gold}}
.ag .v{font-family:Fraunces,serif;font-size:12.5pt;font-weight:600;margin-top:1.2mm}
.ag .d{font-size:8pt;color:#C9DDD9;margin-top:.6mm}
.contact{display:grid;grid-template-columns:1fr auto auto;gap:6mm;margin-top:9mm;background:${C.sand};color:${C.ink};border-radius:5mm;padding:7mm;align-items:center}
.contact .row{display:flex;align-items:center;gap:3mm;font-size:9.4pt;font-weight:700;padding:1.6mm 0}
.contact .row svg{width:4.6mm;height:4.6mm;color:${C.sea};flex:none}
.contact .who{font-size:8pt;color:${C.muted};margin-top:2mm;font-weight:500}
.qr{text-align:center;font-size:6.8pt;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C.muted}}
.qr .box{width:28mm;height:28mm;background:#fff;border-radius:3mm;padding:2.5mm;border:.3mm solid ${C.line};margin-bottom:1.8mm}
.qr svg{width:100%;height:100%;display:block}
.back .legal{position:absolute;z-index:2;left:16mm;right:16mm;bottom:8mm;display:flex;justify-content:space-between;font-size:6.8pt;color:${C.ink};font-weight:700}
.back .rating{margin-top:0}
</style></head><body>

<!-- 1 COVER -->
<section class="page cover">
  <div class="photo">${ph('cover')}</div>
  <div class="top">
    <div class="logo">VS</div>
    <div class="brand"><b>VirSem Fun &amp; Travel</b><span>DMC receptivo en Túnez · sede en Djerba</span></div>
    <div class="fitur-tag">FITUR Madrid 2027</div>
  </div>
  <div class="hero">
    <div class="eyebrow">Catálogo profesional 2027 · Agencias y turoperadores</div>
    <h1>Túnez de norte a sur,<br>del Mediterráneo<br>al <em>Sáhara.</em></h1>
    <p class="sub">Circuitos a medida, viajes de grupo todo incluido, excursiones privadas y traslados. Desde Djerba, sin intermediarios, con tarifas netas para agencias.</p>
    <div class="rating">
      <div class="big">4,9<small>/5</small></div>
      <div>${stars5}<div class="lbl">Valoración de nuestros viajeros en Tripadvisor</div></div>
    </div>
    <div class="cstats">
      <div><b>3–12</b><span>días · circuitos<br>listos para vender</span></div>
      <div><b>100&nbsp;%</b><span>local · equipo<br>y base en Djerba</span></div>
      <div><b>33</b><span>experiencias con<br>salida de Djerba</span></div>
      <div><b>4</b><span>idiomas · ES, FR,<br>EN y árabe</span></div>
    </div>
  </div>
  <div class="bottom">
    <div class="meet"><div class="k">Nos vemos en FITUR</div><div class="v">IFEMA Madrid · 20, 21 y 22 de enero</div><div class="d">Jornadas profesionales · reuniones de 20 minutos</div></div>
    <div class="wa">Pida su cita · WhatsApp +216 53 123 746</div>
  </div>
</section>

<!-- 2 ABOUT + WHY -->
<section class="page">
  ${header(2, 'Quiénes somos')}
  <div class="intro">
    <div>
      <div class="eyebrow">DMC licenciado en Túnez</div>
      <h2>Su equipo en destino,<br><em>de la cotización al regreso.</em></h2>
    </div>
    <p>Somos una agencia de viajes y DMC con base en Djerba. Diseñamos y operamos nosotros mismos cada circuito, con guías y conductores acreditados por la Oficina Nacional de Turismo y atención en español, francés, inglés y árabe.</p>
  </div>
  <div class="kpis">
    <div class="kpi ta"><div class="n">4,9<small>/5</small></div>${stars5}<div class="t">Valoración en Tripadvisor</div></div>
    <div class="kpi"><div class="n">100&nbsp;%</div><div class="t">Local: equipo y base en Djerba</div></div>
    <div class="kpi"><div class="n">3–12</div><div class="t">Días · circuitos listos para vender</div></div>
    <div class="kpi"><div class="n">33</div><div class="t">Experiencias con salida de Djerba</div></div>
  </div>
  <div class="strip"><span class="k">Proveedor de</span><span class="pill">Civitatis</span><span class="pill">GetYourGuide</span><span class="pill">Bókun</span><span class="pill">TourHub</span>
    <span class="k" style="margin-left:4mm">Idiomas</span><span class="pill">Español</span><span class="pill">Français</span><span class="pill">English</span><span class="pill">العربية</span></div>
  <div class="sep"></div>
  <div class="eyebrow">Por qué vender Túnez en 2027</div>
  <h2>Cuatro motivos para <em>programar Túnez</em> este año</h2>
  <div class="reasons">
    <div class="reason"><div class="i">${ic.star}</div><div><div class="n">50<span>años de Star Wars</span></div><p>1977–2027: Mos Espa, Mos Eisley, Matmata y Ksar Hadada, en circuitos de 3 a 12 días. El aniversario que sus clientes querrán vivir en los decorados originales.</p></div></div>
    <div class="reason"><div class="i">${ic.column}</div><div><div class="n">2027<span>Capital del Turismo Árabe</span></div><p>Un año de visibilidad para la cultura tunecina: Cartago, Kairuán, El Jem, Dougga.</p></div></div>
    <div class="reason hl"><div class="i">${ic.eclipse}</div><div><div class="n">2 ago<span>Eclipse total de sol</span></div><p>Noche en el desierto y observación del eclipse. Plazas limitadas: reserve pronto para sus grupos.</p></div></div>
    <div class="reason"><div class="i">${ic.plane}</div><div><div class="n">Djerba<span>puerta del Sáhara</span></div><p>Más vuelos desde la Península. Sus clientes de playa, a un día del desierto.</p></div></div>
  </div>
  <div class="promise">
    <div><div class="k">Operación propia</div><p>Diseñamos y operamos cada programa: sin subcontratación en destino.</p></div>
    <div><div class="k">Profesionales acreditados</div><p>Guías y conductores acreditados por la Oficina Nacional de Turismo.</p></div>
    <div><div class="k">Interlocutor único</div><p>Una sola persona para su grupo, de la cotización al regreso, con seguimiento por WhatsApp.</p></div>
  </div>
  ${footer(2)}
</section>

<!-- 3 CIRCUITS -->
<section class="page">
  ${header(3, 'Circuitos')}
  <div class="eyebrow">Nuestros circuitos</div>
  <h2>Programas <em>listos para vender</em></h2>
  <p class="lead">Salidas desde Djerba, Túnez, Sousse o Hammamet. Cada programa se adapta a su cliente: fechas, hoteles, idioma y ritmo.</p>
  <div class="feat"><div class="img">${ph('grand')}<span class="badge">12 días</span><span class="badge new">Nuevo 2027</span></div><div class="body">
    <h3>Gran Tour de Túnez · de norte a sur</h3>
    <div class="from">${ic.pin}Llegada a Túnez · regreso desde Djerba · grupos e individuales</div>
    <ol>${grand.map(([d, x]) => `<li><b>D${d}</b>${x}</li>`).join('')}</ol>
    <div class="foot"><span class="p">Tarifa neta B2B bajo petición</span><span class="q">Programa detallado →</span></div></div></div>
  <div class="grid6">
    ${circuits.map(c => `<div class="card"><div class="img">${ph(c.s)}<span class="badge">${c.d}</span></div><div class="body">
      <h3>${c.t}</h3><ul>${c.h.map(x => `<li>${x}</li>`).join('')}</ul>
      <div class="from">${ic.pin}${c.o}</div>
      <div class="foot"><span class="p">Tarifa neta B2B bajo petición</span><span class="q">Programa detallado →</span></div></div></div>`).join('')}
  </div>
  <div class="note"><b>¿Otro itinerario?</b> Diseñamos programas a medida para grupos, incentivos e individuales.</div>
  ${footer(3)}
</section>

<!-- 4 EXCURSIONS + GROUPS -->
<section class="page">
  ${header(4, 'Excursiones y grupos')}
  <div class="exc">
    <div>
      <div class="eyebrow">Para sus clientes en Djerba</div>
      <h2>Excursiones desde el hotel, <em>privadas o en grupo</em></h2>
      <p>¿Vende Djerba con vuelo y hotel? Añada nuestras excursiones a su paquete o a su web.</p>
      <p>Recogida en el hotel, guía y seguimiento por WhatsApp.</p>
    </div>
    <div class="cats">${excursions.map(([k, xs]) => `<div class="cat"><div class="k">${k}</div><div class="chips">${xs.map(x => `<span class="chip">${x}</span>`).join('')}</div></div>`).join('')}</div>
  </div>
  <div style="margin-top:9mm" class="eyebrow">Viajes de grupo</div>
  <h2>Historia, cultura y desierto. <em>Todo incluido.</em></h2>
  <p class="lead">Cada grupo se gestiona con un interlocutor único, desde la cotización hasta el regreso.</p>
  <div class="incl">${included.map(x => `<div class="inc"><span class="c">${ic.check}</span>${x}</div>`).join('')}</div>
  <div class="groupband"><div class="n">Grupos a medida</div><p>Grupos culturales, asociaciones, colegios profesionales, incentivos y viajes de fin de curso. Cotización por tramos de grupo y temporada.</p></div>
  ${footer(4)}
</section>

<!-- 5 CALENDAR + CONDITIONS -->
<section class="page">
  ${header(5, 'Salidas y condiciones')}
  <div class="eyebrow">Calendario</div>
  <h2>Salidas 2027 para <em>el calendario español</em></h2>
  <table><thead><tr><th>Periodo</th><th>Salida</th><th>Programas</th></tr></thead><tbody>
  ${calendar.map(([a, b, c, h]) => `<tr${h ? ' class="hl"' : ''}><td>${a}</td><td class="dt">${ic.cal}${b}</td><td>${c}</td></tr>`).join('')}
  </tbody></table>
  <div class="tnote">Fechas sujetas a confirmación. Gran Tour de 12 días: salidas a la carta. Otras fechas a la carta para grupos y clientes individuales.</div>
  <div style="margin-top:9mm" class="eyebrow">Trabajar con nosotros</div>
  <h2>Condiciones <em>para agencias</em></h2>
  <div class="conds">${conditions.map(([n, t, p]) => `<div class="cond"><div class="no">${n}</div><h3>${t}</h3><p>${p}</p></div>`).join('')}</div>
  ${footer(5)}
</section>

<!-- 6 BACK -->
<section class="page back">
  <div class="photo">${ph('djerba')}</div>
  <div class="top" style="position:absolute;top:14mm;left:16mm;right:16mm;display:flex;align-items:center;gap:4mm">
    <div class="logo">VS</div>
    <div class="brand"><b>VirSem Fun &amp; Travel</b><span>DMC receptivo en Túnez · sede en Djerba</span></div>
  </div>
  <div style="margin-top:22mm;position:relative;z-index:1">
    <div class="eyebrow">Cita en FITUR</div>
    <h2>Hablemos en<br><em>FITUR Madrid.</em></h2>
    <p class="sub">Le presentamos los programas 2027 y preparamos con usted una cotización para su próximo grupo. Reuniones de 20 minutos con agencias y turoperadores: pida su cita.</p>
    <div class="agenda">
      <div class="ag"><div class="k">Dónde</div><div class="v">IFEMA Madrid</div><div class="d">Feria Internacional de Turismo</div></div>
      <div class="ag"><div class="k">Cuándo</div><div class="v">20, 21 y 22 enero 2027</div><div class="d">Jornadas profesionales</div></div>
      <div class="ag"><div class="k">Formato</div><div class="v">Reuniones de 20 min</div><div class="d">Con cita previa</div></div>
    </div>
    <div class="contact">
      <div>
        <div class="row">${ic.mail}direction@virsemfuntravel.com</div>
        <div class="row">${ic.chat}WhatsApp +216 53 123 746</div>
        <div class="row">${ic.globe}virsemfuntravel.com</div>
        <div class="row">${ic.insta}@virsem_fun.travel</div>
        <div class="who">Wissem Bouguerba, Manager</div>
      </div>
      <div class="qr"><div class="box">${qrWa}</div>WhatsApp</div>
      <div class="qr"><div class="box">${qrWeb}</div>Web</div>
    </div>
    <div class="rating" style="margin-top:7mm"><div class="big">4,9<small>/5</small></div><div>${stars5}<div class="lbl">Valoración de nuestros viajeros en Tripadvisor</div></div></div>
  </div>
  <div class="legal"><span>VirSem Fun &amp; Travel · Agencia de viajes y DMC licenciada · Djerba, Túnez</span><span>Catálogo B2B 2027</span></div>
</section>
</body></html>`;

  const htmlPath = path.join(__dirname, 'catalogo.html');
  fs.writeFileSync(htmlPath, html);
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + htmlPath);
  await page.evaluate(() => document.fonts.ready);
  // overflow check
  const over = await page.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const pr = p.getBoundingClientRect(); let max = 0;
    p.querySelectorAll('*').forEach(e => { if (e.closest('.art') || e.closest('.runfoot') || e.closest('.legal')) return; const r = e.getBoundingClientRect(); if (r.height) max = Math.max(max, r.bottom - pr.top); });
    return `p${i + 1}: content bottom ${(max / 3.7795).toFixed(1)}mm`;
  }));
  console.log(over.join('\n'));
  await page.pdf({ path: OUT, format: 'A4', printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log('PDF ->', OUT);
})();
