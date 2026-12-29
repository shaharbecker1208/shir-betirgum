// נוף גנרטיבי בסגנון הדפס עץ. אותו שיר נותן תמיד אותו הדפס. ארבע שכבות, אחת לכל שורה.
// box = גובה ורוחב הטקסט, כדי שהשמש וההרים הכהים לא ייכנסו מתחת למילים.
function Scene(W, H, seed, rtl, box) {
  let a = 7; for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619) >>> 0;
  const R = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (x, y) => x + R() * (y - x), pick = l => l[Math.floor(R() * l.length)], f = n => Math.round(n * 10) / 10;
  const U = Math.min(W * .62, H), id = 'g' + a.toString(36) + W;
  const bot = box ? box.h : 0, free = box ? W - box.w : W * .5; // free = הרוחב הפנוי בצד שמול הטקסט
  const wide = W / H > 1.15, open = wide && free > W * .3;
  // קו המים תמיד מתחת לשורה האחרונה, גם במסך נמוך
  const sea = Math.max(H * rr(.7, .76), Math.min(bot + 8 + H * .13, H * .9)), top = open || !box ? H * .3 : Math.min(bot + 6, sea - H * .05);
  const low = Math.min(Math.max(bot + 8, top), sea - H * .03); // הגובה המותר מתחת לטקסט
  const under = (x0, x1) => box && (rtl ? x1 > free : x0 < W - free); // האם התחום הזה מתחת לטקסט
  const side = rtl ? 1 : -1; // הטקסט מימין בעברית, אז הנושא הראשי נוטה לצד השני
  const X = p => rtl ? W * p : W * (1 - p);
  const L = [[], [], [], []], K = [[], [], [], []];
  const P = (l, d, c, key = 1) => { L[l].push(`<path d="${d}" fill="var(--${c})"/>`); if (key) K[l].push(`<path d="${d}"/>`); };
  const bar = (l, x, y, w, h, c) => y < bot + 3 && under(x, x + w) || L[l].push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(h / 2)}" fill="var(--${c})"/>`);

  // 1. שמיים ושמש
  L[0].push(`<rect width="${W}" height="${H}" fill="url(#${id})"/>`);
  const sr = Math.min(U * rr(.13, .2), open ? free * .3 : 1e4, (sea - top) * .62), sx = open ? X(free / W * rr(.4, .62)) : X(rr(.2, .8)), sy = top + sr * rr(.95, 1.25);
  L[0].push(`<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}" fill="var(--sun)"/>`); K[0].push(`<circle cx="${f(sx)}" cy="${f(sy)}" r="${f(sr)}"/>`);

  // 2. הרים רחוקים
  const kind = pick(['fuji', 'fuji', 'range', 'karst']);
  if (kind === 'fuji') {
    // רוחב ההר שבו המדרון כבר נמוך מהשורה האחרונה כשהוא מגיע אל הטקסט
    const slope = (q, d) => { for (let t = 0; t <= 1; t += .02) { const n = 1 - t; if (3 * n * n * t * .32 + 3 * n * t * t * .8 + t ** 3 >= q) return d / (n ** 3 * .05 + 3 * n * n * t * .2 + 3 * n * t * t * .45 + t ** 3); } return d; };
    const px = open ? X(free / W * rr(.42, .6)) : X(rr(.35, .65)), py = top + (sea - top) * .12, w = Math.min(Math.max(W * .42, U * .62), open ? slope((bot + 8 - py) / (sea - py), rtl ? free - px : px - W + free) : 1e4), c = w * .05, base = sea + H * .05;
    P(1, `M${f(px - w * 1.5)} ${f(base)} L${f(px - w)} ${f(sea)} C${f(px - w * .45)} ${f(sea - (sea - py) * .2)} ${f(px - w * .2)} ${f(py + (sea - py) * .32)} ${f(px - c)} ${f(py)} l${f(c * .5)} ${f(c * .22)} l${f(c * .5)} ${f(-c * .2)} l${f(c * .5)} ${f(c * .26)} l${f(c * .5)} ${f(-c * .28)} C${f(px + w * .2)} ${f(py + (sea - py) * .32)} ${f(px + w * .45)} ${f(sea - (sea - py) * .2)} ${f(px + w)} ${f(sea)} L${f(px + w * 1.5)} ${f(base)}Z`, 'far');
    // כיפת שלג עם נטיפים
    const g = (sea - py) * .3, xl = px - w * .135, xr = px + w * .135, n = 7; let d = `M${f(px - c)} ${f(py)} l${f(c * .5)} ${f(c * .22)} l${f(c * .5)} ${f(-c * .2)} l${f(c * .5)} ${f(c * .26)} l${f(c * .5)} ${f(-c * .28)} Q${f(px + w * .075)} ${f(py + g * .55)} ${f(xr)} ${f(py + g)}`;
    for (let i = 1; i <= n; i++) { const x = xr - (xr - xl) * i / n, m = x + (xr - xl) / n / 2; d += ` L${f(m)} ${f(py + g * (i % 2 ? rr(.62, .8) : rr(.5, .66)))} L${f(x)} ${f(i === n ? py + g : py + g * rr(.95, 1.45))}`; }
    P(1, d + ` Q${f(px - w * .075)} ${f(py + g * .55)} ${f(px - c)} ${f(py)}Z`, 'foam');
  } else if (kind === 'range') {
    for (let k = 0; k < 2; k++) { let d = `M0 ${f(sea + H * .05)}`, y0 = low + (sea - low) * (.3 + k * .3), n = wide ? 9 : 5; const ph = R() * 6; for (let i = 0; i <= n; i++) { const x = W * i / n, v = Math.min(H * .055, (sea - low) * .3), y = Math.max(y0 + Math.sin(i * 1.9 + ph) * v + rr(-.3, .3) * v, low + v * .6); d += i ? ` Q${f(x - W / n / 2)} ${f(y - v * rr(.3, 1))} ${f(x)} ${f(y)}` : ` L0 ${f(y)}`; } P(1, d + ` L${W} ${f(sea + H * .05)}Z`, k ? 'mid' : 'far'); if (!k) for (let i = 0; i < 3; i++) bar(1, W * rr(-.05, .7), y0 + H * rr(.07, .13), W * rr(.2, .45), Math.max(7, H * .018), 'sky2'); }
  } else {
    const n = wide ? 6 : 4; for (let i = 0; i < n; i++) { const x = W * (i + rr(.1, .9)) / n, w = U * rr(.07, .14), inText = !open || under(x - w * 1.6, x + w * 1.6), y = (inText ? low : top) + (sea - (inText ? low : top)) * rr(.08, .45); P(1, `M${f(x - w * 1.3)} ${f(sea + H * .05)} C${f(x - w * 1.1)} ${f(y + w * 2)} ${f(x - w)} ${f(y)} ${f(x - w * .1)} ${f(y)} C${f(x + w * .9)} ${f(y + w * .2)} ${f(x + w)} ${f(y + w * 2)} ${f(x + w * 1.5)} ${f(sea + H * .05)}Z`, i % 2 ? 'mid' : 'far'); }
  }
  // ערפל לרגלי ההר
  for (let i = 0; i < 4; i++) { const h = Math.max(9, H * .026), w = W * rr(.25, .55); bar(1, W * rr(-.15, .8), sea - h * (1.2 + i * .82), w, h, 'sky2'); }

  // 3. מים או גבעות
  const land = R() < .42;
  const pine = (l, x, y, s, c) => { P(l, `M${f(x)} ${f(y)} q${f(s * .1)} ${f(-s * .5)} ${f(-s * .04)} ${f(-s)} l${f(s * .07)} 0 q${f(s * .12)} ${f(s * .5)} ${f(s * .05)} ${f(s)}Z`, c, 0); [[0, -1.02, .3], [-.2, -.82, .3], [.22, -.7, .34], [-.14, -.52, .36]].forEach(([u, v, r]) => L[l].push(`<path d="M${f(x + s * (u - r))} ${f(y + s * v)} a${f(s * r * .5)} ${f(s * r * .42)} 0 0 1 ${f(s * r * .7)} ${f(-s * r * .22)} a${f(s * r * .5)} ${f(s * r * .42)} 0 0 1 ${f(s * r * .8)} ${f(s * r * .02)} a${f(s * r * .4)} ${f(s * r * .36)} 0 0 1 ${f(s * r * .5)} ${f(s * r * .2)}Z" fill="var(--${c})"/>`)); };
  if (land) {
    const h1 = sea, ph = R() * 6; let d = `M0 ${H} L0 ${f(h1)}`; const pts = [], n = 6; for (let i = 1; i <= n; i++) { const x = W * i / n, y = h1 + Math.sin(i * 1.3 + ph) * H * .03; d += ` Q${f(x - W / n / 2)} ${f(y - H * .035)} ${f(x)} ${f(y)}`; pts.push([x - W / n / 2, y - H * .012]); }
    P(2, d + ` L${W} ${H}Z`, 'mid'); pts.forEach(([x, y]) => { if (R() < .75) { const px = x + rr(-.04, .04) * W, s = U * rr(.1, .17), m = under(px - s * .8, px + s * .8) ? Math.min(s, (y - bot - 4) / 1.25) : s; if (m > U * .045) pine(2, px, y + 4, m, 'near'); }; });
    for (let i = 0; i < 7; i++) bar(2, W * rr(-.1, .9), sea + H * rr(.05, .22), W * rr(.08, .2), 2.5, 'far');
  } else {
    P(2, `M0 ${f(sea)}H${W}V${H}H0Z`, 'mid');
    for (let i = 0; i < 26; i++) { const t = i / 26; bar(2, W * rr(-.08, .98), sea + 5 + t * t * (H - sea), W * rr(.04, .16) * (.6 + t), 2 + t * 2.5, 'far'); }
    for (let i = 0; i < 7; i++) bar(2, sx - sr * rr(.3, .95), sea + 7 + i * H * .016, sr * rr(.6, 1.5), 3, 'sun');
    if (R() < .8) { const x = X(rr(.5, .8)), y = sea + H * .045, s = Math.min(U * .085, (y - bot - 6) / 1.8); P(2, `M${f(x - s)} ${f(y - s * .28)} Q${f(x)} ${f(y + s * .3)} ${f(x + s * 1.15)} ${f(y - s * .36)} L${f(x + s * .72)} ${f(y + s * .2)} Q${f(x)} ${f(y + s * .4)} ${f(x - s * .66)} ${f(y + s * .16)}Z`, 'near'); P(2, `M${f(x - s * .1)} ${f(y - s * 1.75)} Q${f(x + s * .85)} ${f(y - s)} ${f(x + s * .62)} ${f(y - s * .16)} L${f(x - s * .1)} ${f(y - s * .1)}Z`, 'foam'); }
  }

  // 4. חזית ומזג אוויר
  const fore = land ? 'reeds' : pick(['waves', 'waves', 'reeds']);
  if (fore === 'waves') {
    const r = Math.min(Math.max(30, U * .085), (H - bot - 6) / 2.5), y0 = H - r * 1.75, rows = 5;
    for (let j = 0; j < rows; j++) for (let x = (j % 2 ? 0 : -r); x < W + r * 1.5; x += r * 2) {
      const y = y0 + j * r * .52 + Math.sin(x / W * 5 + a % 7) * r * .22;
      [1, .76, .5, .24].forEach((k, i) => L[3].push(`<circle cx="${f(x)}" cy="${f(y + r * .55)}" r="${f(r * k)}" fill="var(--${i % 2 ? 'foam' : 'near'})"/>` + (i ? '' : `<circle cx="${f(x)}" cy="${f(y + r * .55)}" r="${f(r - 1)}" fill="none" stroke="var(--foam)" stroke-width="2"/>`)));
      if (j === 0) K[3].push(`<path d="M${f(x - r)} ${f(y + r * .55)} a${f(r)} ${f(r)} 0 0 1 ${f(r * 2)} 0"/>`);
    }
  } else {
    P(3, `M0 ${H} L0 ${f(H * .93)} Q${f(W * .3)} ${f(H * .875)} ${f(W * .6)} ${f(H * .945)} T${W} ${f(H * .92)} V${H}Z`, 'near');
    const c0 = rtl ? .02 : .62, n = wide ? 30 : 20; for (let i = 0; i < n; i++) { const x = W * (c0 + R() * .4), h = Math.min(U * rr(.18, .42), Math.max(12, H * .95 - low - 4)), b = U * rr(-.05, .13) * side, y = H * .95; L[3].push(`<path d="M${f(x)} ${f(y)} Q${f(x)} ${f(y - h * .6)} ${f(x + b)} ${f(y - h)}" fill="none" stroke="var(--near)" stroke-width="${f(rr(1.6, 3))}" stroke-linecap="round"/>`); if (i % 3 === 0) { L[3].push(`<path d="M${f(x + b)} ${f(y - h)} q${f(-6 * side)} ${f(U * .05)} ${f(-1 * side)} ${f(U * .1)} q${f(10 * side)} ${f(-U * .03)} ${f(1 * side)} ${f(-U * .1)}Z" fill="var(--foam)"/>`); } if (i % 4 === 0) K[3].push(`<path d="M${f(x)} ${f(y)} Q${f(x)} ${f(y - h * .6)} ${f(x + b)} ${f(y - h)}"/>`); }
  }
  const sky = pick(['birds', 'birds', 'rain', 'petals']);
  if (sky === 'birds') { const x0 = X(open ? free / W * rr(.3, .55) : rr(.2, .8)), y0 = top + H * .015; for (let i = 0; i < 7; i++) { const x = x0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * U * .05 + rr(-4, 4), y = y0 + Math.ceil(i / 2) * U * .028 + rr(-3, 3), s = U * rr(.016, .024); L[3].push(`<path d="M${f(x - s)} ${f(y - s * .3)} Q${f(x - s * .4)} ${f(y - s * .7)} ${f(x)} ${f(y)} Q${f(x + s * .4)} ${f(y - s * .7)} ${f(x + s)} ${f(y - s * .3)}" fill="none" stroke="var(--near)" stroke-width="2.4" stroke-linecap="round" class="fly"/>`); } }
  if (sky === 'rain') for (let i = 0; i < W / 9; i++) { const x = rr(0, W * 1.1), y = rr(low, H * .92), l = U * rr(.05, .14); L[3].push(`<path d="M${f(x)} ${f(y)} l${f(-l * .22)} ${f(l)}" stroke="var(--foam)" stroke-width="1.4" opacity=".75"/>`); }
  if (sky === 'petals') for (let i = 0; i < 26; i++) { const x = rr(0, W), y = rr(low, H * .9), s = U * rr(.009, .017); L[3].push(`<path transform="translate(${f(x)} ${f(y)}) rotate(${f(rr(0, 360))})" d="M0 0 Q${f(s)} ${f(-s)} ${f(s * 2)} 0 Q${f(s)} ${f(s)} 0 0Z" fill="var(--${i % 3 ? 'foam' : 'sun'})"/>`); }

  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sky)"/><stop offset=".34" stop-color="var(--sky2)"/><stop offset="1" stop-color="var(--sky2)"/></linearGradient></defs>` +
    L.map((x, i) => `<g class="layer"><g class="ink">${x.join('')}</g><g class="key">${K[i].join('')}</g></g>`).join('');
}
