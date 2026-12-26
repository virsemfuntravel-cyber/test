// Tarjeta de fiestas: árbol de 36 fotos de Túnez, de norte a sur.
// Uso: node build.js [salida.png]   (FONTS = carpeta node_modules/@fontsource)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = process.argv[2] || path.join(__dirname, 'VirSem_Felices_Fiestas_Tunez.png');
const F = process.env.FONTS;
const b64 = f => fs.readFileSync(f).toString('base64');
const face = (n, w, f) => `@font-face{font-family:'${n}';font-weight:${w};src:url(data:font/woff2;base64,${b64(path.join(F, f))})}`;
const rows = [
  ['bizerte'],
  ['tabarka', 'ichkeul'],
  ['sidibou', 'carthage', 'tunis'],
  ['bardo', 'dougga', 'zaghouan', 'kelibia'],
  ['nabeul', 'hammamet', 'sousse', 'monastir', 'kairouan'],
  ['mahdia', 'eljem', 'sbeitla', 'sfax', 'kerkennah', 'mides'],
  ['tamerza', 'chebika', 'mosespa', 'tozeur', 'chott', 'matmata', 'douz'],
  ['djerba-mezquita', 'djerba-flamencos', 'djerba-playa', 'djerba-delfines', 'ksour', 'chenini', 'ksarghilane', 'sahara'],
];
const tilt = [-1.5, 2.2, -2.4, 1.8, -1.2, 2.6, -2];
let k = 0, tiles = '';
rows.forEach((r, i) => r.forEach((n, j) => {
  const pitch = 85.5, x = 360 + (j - (r.length - 1) / 2) * pitch, y = 171 + i * 73, a = tilt[k++ % tilt.length];
  tiles += `<img src="data:image/jpeg;base64,${b64(path.join(__dirname, 'photos', n + '.jpg'))}" style="left:${x - 41}px;top:${y - 34}px;transform:rotate(${a}deg)">`;
}));
const pt = (r, d) => [360 + r * Math.sin(d * Math.PI / 180), 99 - r * Math.cos(d * Math.PI / 180)];
let star = '';
for (let i = 0; i < 5; i++) {
  const o = pt(37, i * 72), l = pt(15, i * 72 - 36), r = pt(15, i * 72 + 36);
  star += `<path d="M360 99L${l}L${o}Z" fill="#F7E2AE"/><path d="M360 99L${r}L${o}Z" fill="#C08F3E"/>`;
}
const glow = [[286, 175], [432, 175], [242, 246], [478, 246], [198, 320], [522, 320], [152, 392], [568, 392], [104, 466], [616, 466]]
  .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="1.7" fill="#FFF1C9"/>`).join('');
const html = `<style>${face('Mont', 400, 'montserrat/files/montserrat-latin-400-normal.woff2')}${face('Mont', 500, 'montserrat/files/montserrat-latin-500-normal.woff2')}${face('Disp', 400, 'dm-serif-display/files/dm-serif-display-latin-400-normal.woff2')}
*{margin:0;box-sizing:border-box}body{width:720px;height:912px;position:relative;overflow:hidden;background:radial-gradient(circle at 50% 42%,#0F5A64 0%,#0A434D 52%,#062C35 100%);font-family:Mont;text-align:center;color:#fff}
svg{position:absolute;inset:0}img{position:absolute;width:82px;height:68px;object-fit:cover;border:3px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.42)}
.b,.t,.s{position:absolute;left:0;right:0}.b{top:22px;font-size:27px;font-weight:500;letter-spacing:5px;background:linear-gradient(180deg,#F6DFA6,#CFA052);-webkit-background-clip:text;color:transparent}
.t{top:738px;font:400 60px/1.1 Disp}.s{top:823px;font-size:20px;line-height:31px;color:#E8F0F0}</style>
<svg width="720" height="912"><defs><radialGradient id="g"><stop offset="0" stop-color="#FFD98A" stop-opacity=".75"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient><radialGradient id="h"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".45"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient></defs><circle cx="360" cy="99" r="70" fill="url(#h)"/>${star}${glow}</svg>
<div class="b">VIRSEM FUN &amp; TRAVEL</div>${tiles}
<div class="t">¡Felices Fiestas!</div><div class="s">Gracias por descubrir Túnez con nosotros, de norte a sur.<br>Que el 2027 nos lleve a nuevos destinos.</div>`;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 720, height: 912 }, deviceScaleFactor: 3 });
  await p.setContent(html); await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: OUT }); await b.close();
})();
