// אוסף קישורי תצוגה מקדימה מ-iTunes אל clips.json. הרצה: node tools/clips.js  (ממשיך מאיפה שנעצר; ‎--all מתחיל מחדש)
const fs = require('fs'), path = require('path'), { execFile } = require('child_process');
const root = path.join(__dirname, '..'), out = path.join(root, 'clips.json');
const SONGS = eval(fs.readFileSync(path.join(root, 'songs.js'), 'utf8') + ';SONGS');
// שירים שהאמן הרשום בהם הוא הכותב, או שיש להם הרבה ביצועים: כל ביצוע עם שם זהה מתאים
const ANY = new Set(['לו יהי', 'הליכה לקיסריה', 'הרעות', 'ואולי', 'חורשת האקליפטוס', 'אנחנו שנינו מאותו הכפר', 'היו זמנים', "הפינג'אן", 'אליפלט', 'גבעת התחמושת', 'ימים לבנים', 'את תלכי בשדה', 'הכניסיני תחת כנפך', 'התקווה', 'שיר העמק', 'בערבות הנגב', 'באב אל וואד', 'שיר לשלום', 'מה אברך', 'בשנה הבאה', 'Bella ciao', 'את אני והמלחמה הבאה', 'יונתן הקטן', 'פרח נתתי לנורית', 'הבה נגילה', 'זמר נוגה', 'כנרת', 'אל ארצי', 'קום והתהלך בארץ', 'מעוז צור', 'חד גדיא', 'החיטה צומחת שוב', 'Moon River', 'Over the Rainbow', 'Bésame mucho']);
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f\u05b0-\u05c7'’׳"״]/g, '').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9א-ת]+/g, ' ').trim().replace(/^(the|a) /, '');
const bare = s => (norm(String(s).replace(/[([].*?[)\]]/g, '')) || norm(s)).replace(/ (pt|part) 2$/, '');
function near(a, b) { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i); }
const STOP = new Set(['and', 'the', 'של', 'להקת', 'הפרויקט', 'troupe']);
function pick(res, s) {
  const names = [s.title, ...s.alias.split('/')].map(bare), who = [s.artist, s.artistAlt].flatMap(a => norm(a).split(' ')).filter(w => w.length > 2 && !STOP.has(w));
  const ok = res.filter(r => {
    if (!/^https:\/\/[a-z0-9.-]+\.apple\.com\//.test(r.previewUrl || '')) return false;
    if (/karaoke|קריוקי|פלייבק|playback|tribute|instrumental|made famous/i.test(r.trackName + r.artistName + r.collectionName)) return false;
    const t = bare(String(r.trackName).split(' - ')[0]), full = norm(r.trackName);
    if (!names.some(n => n === t || n === full)) return false;
    const ra = norm(r.artistName).split(' ');
    const need = s.m === 'f' ? Math.min(2, norm(s.artist).split(' ').filter(w => w.length > 2 && !STOP.has(w)).length) || 1 : 1;
    const got = new Set(who.filter(w => ra.some(x => x === w || (w.length > 4 && near(x, w))))).size;
    return ANY.has(s.title) || got >= need || [s.artist, s.artist.split(' & ')[0]].some(a => norm(r.artistName) === norm(a));
  });
  const odd = r => /\b(live|remix|demo|acoustic|mix|sped|slowed)\b|הופעה/i.test(r.trackName + ' ' + r.collectionName);
  return ok.find(r => !odd(r)) || ok[0];
}
const curl = u => new Promise(r => execFile('curl', ['-sS', '-m', '15', '-w', '\n%{http_code}', u], { maxBuffer: 1e7 }, (e, o = '') => { const i = o.lastIndexOf('\n'); r([+o.slice(i + 1), o.slice(0, i)]); }));
const wait = s => new Promise(r => setTimeout(r, s * 1000));
async function search(term, country) {
  for (let k = 0; k < 6; k++) {
    const [c, b] = await curl('https://itunes.apple.com/search?' + new URLSearchParams({ term, media: 'music', entity: 'song', limit: '50', country }));
    await wait(4);
    if (c === 200) return JSON.parse(b).results;
    await wait(30);
  }
  throw new Error('blocked');
}
(async () => {
  const done = fs.existsSync(out) && !process.argv.includes('--all') ? JSON.parse(fs.readFileSync(out)) : {};
  for (const s of [...SONGS.f, ...SONGS.h]) {
    const k = s.m + s.title; if (k in done) continue;
    try {
      const C = s.m === 'h' ? 'IL' : 'US';
      let h = pick(await search(s.title + ' ' + s.artist, C), s);
      // בחנות האמריקאית חסרים לפעמים המקוריים, אז מנסים גם את הבריטית
      if (!h) h = pick(await search(s.m === 'h' || ANY.has(s.title) ? s.title : s.title + ' ' + s.artist, s.m === 'h' ? C : 'GB'), s);
      done[k] = h ? { url: h.previewUrl, link: h.trackViewUrl, by: h.trackName + ' / ' + h.artistName } : null;
      fs.writeFileSync(out, JSON.stringify(done, null, 0).replace(/},"|null,"/g, x => x.slice(0, -1) + '\n"'));
    } catch (e) { console.log('skip', k, e.message); }
  }
  const v = Object.values(done); console.log('found', v.filter(Boolean).length, 'of', v.length);
})();
module.exports = { pick };
