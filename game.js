// לוגיקת המשחק והשמירה בדפדפן. התצוגה נמצאת ב-index.html, נרשמת עם Game.on ומציירת את Game.S
{
const KEY = 'shir-betirgum', LAST = 4, PALS = ['kon', 'sakura', 'matsuba', 'fuji'], CLIP = 10;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f\u05b0-\u05c7]/g, '').toLowerCase().replace(/[^a-z0-9א-ת]+/g, ' ').trim();
const flat = t => norm(t.replace(/['’׳]/g, '').replace(/&/g, ' and ')).replace(/^(the|a) /, '').replace(/ /g, '');
// ניחוש נכון: שם השיר או הכינוי שלו, בסלחנות לסימני פיסוק, "the" ושגיאות הקלדה קטנות
const names = s => [s.title, s.title.replace(/\(.*?\)/g, ''), ...s.alias.split('/')].map(flat);
function dist(a, b) { let d = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return d[b.length]; }
// שם מדויק של שיר אחר לא נחשב שגיאת הקלדה (Back in Black מול Back to Black)
const other = (g, s) => !names(s).includes(flat(g)) && SONGS[s.m].some(o => o !== s && names(o).includes(flat(g)));
const hit = (g, s) => !other(g, s) && names(s).some(n => dist(flat(g), n) <= (n.length >= 10 ? 2 : n.length >= 6 ? 1 : 0));
const find = (m, t) => SONGS[m].find(s => s.title === t);

// D = מה שנשמר בדפדפן (אותו מבנה כמו בגרסה הקודמת, כדי שההתקדמות לא תאבד). S = מה שהתצוגה קוראת
let D = { v: 2, mode: 'f', cur: {}, seen: { f: [], h: [] }, log: [], intro: false };
const S = { n: 0, playing: false, error: false }, subs = [];
const cur = () => D.cur[D.mode];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch {} };
function sync() {
  const c = cur();
  Object.assign(S, { mode: D.mode, song: find(D.mode, c.t), pal: PALS[c.pal] || PALS[0], step: c.step, who: c.hint > 0, wrong: c.wrong, done: c.done, intro: D.intro,
    log: D.log.map((x, i) => ({ song: find(x.m, x.t), n: x.n, pal: PALS[x.pal ?? i % 4] })) });
}
const emit = t => { sync(); save(); subs.forEach(f => f(t, S)); };
function deal() {
  const m = D.mode; let pool = SONGS[m].filter(s => !D.seen[m].includes(s.title));
  if (!pool.length) { const last = D.cur[m]?.t; D.seen[m] = []; pool = SONGS[m].filter(s => s.title !== last); }
  const s = pool[Math.floor(Math.random() * pool.length)];
  D.seen[m].push(s.title); D.cur[m] = { t: s.title, step: 1, hint: 0, wrong: [], done: null, pal: D.pal = ((D.pal ?? -1) + 1) % PALS.length };
}
const show = () => { S.n++; S.error = false; emit('new'); };
function finish(n) { const c = cur(); c.done = n; D.log.push({ t: c.t, m: D.mode, n, h: c.hint, pal: c.pal }); emit('done'); }

// השמעה: הקישורים נאספו מראש ב-clips.json (ראו tools/clips.js)
let clips = {}; const audio = new Audio(); audio.preload = 'none';
const stop = () => { audio.pause(); if (S.playing) { S.playing = false; emit('sound'); } };
audio.addEventListener('timeupdate', () => { if (audio.currentTime >= CLIP) stop(); });
audio.addEventListener('ended', stop);
const clip = () => clips[D.mode + S.song.title];
async function play() {
  if (S.playing) return stop();
  const u = clip()?.url; if (!u) return;
  if (audio.src !== u) audio.src = u; audio.currentTime = 0;
  S.playing = true; S.error = false; emit('sound');
  try { await audio.play(); } catch (e) { if (e.name !== 'AbortError') { S.playing = false; S.error = true; emit('sound'); } }
}

window.Game = {
  S, LAST, clip, play, on: f => subs.push(f),
  start() {
    let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (o?.log && o.seen && o.cur) {
      if (o.v !== 2) { // גרסה ראשונה: ניקוד 1-5 במקום מספר שורות
        o.log = o.log.map(x => ({ t: x.t, m: x.m, n: x.p ? Math.min(LAST, 6 - x.p) : 0, h: 0 }));
        for (const m of ['f', 'h']) if (o.cur[m]?.done === null) o.seen[m] = o.seen[m].filter(t => t !== o.cur[m].t);
        o.cur = {}; o.v = 2; o.intro = false;
      }
      D = o;
    }
    for (const m of ['f', 'h']) if (D.cur[m] && !find(m, D.cur[m].t)) delete D.cur[m];
    D.log = D.log.filter(x => find(x.m, x.t));
    if (!cur()) deal();
    show();
    fetch('clips.json').then(r => r.json()).then(x => { clips = x; emit('sound'); }).catch(() => {});
  },
  next() { stop(); deal(); show(); },
  mode(m) { if (m === D.mode) return; stop(); D.mode = m; if (!cur()) deal(); show(); },
  more() { const c = cur(); if (c.done !== null) return; if (c.step < LAST) { c.step++; emit('line'); } else finish(0); },
  who() { cur().hint = 1; emit('who'); },
  seenIntro() { D.intro = true; save(); },
  guess(g) {
    g = g.trim(); const c = cur(); if (!flat(g) || c.done !== null) return;
    if (hit(g, S.song)) return finish(c.step);
    c.wrong.push(g); const more = c.step < LAST; if (more) c.step++; emit('miss'); if (more) emit('line');
  },
};
window.esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
window.linesWord = n => n === 1 ? 'שורה אחת' : n + ' שורות';
}
