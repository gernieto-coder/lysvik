/* Nytt liv – motor del mundo */
(() => {
'use strict';
const D = window.NL;
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const pad = n => String(n).padStart(2, '0');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const wait = ms => new Promise(r => setTimeout(r, ms));
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') el.style.cssText = v; else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(3)) { if (kid == null || kid === false) continue; el.append(kid.nodeType ? kid : document.createTextNode(kid)); }
  return el;
}

/* ================= estado ================= */
const KEY = 'nyttliv-v1';
const DEF = {
  v: 1, started: false, name: '', pname: 'Mia', pg: 'hun', lvl: 2, chap: 1,
  day: 1, t: 480, kr: 3000, en: 85, food: 65, mood: 70, place: 'hjem',
  job: null, apps: {}, fridge: { kaffepose: 1, smor: 1 }, rel: {}, met: {}, contacts: { P: 1, lege: 1, leif: 1 },
  msgs: {}, unread: {}, pend: {}, appts: [], sched: [], bills: [], mail: [], tx: [], fired: {}, flags: {},
  req: null, log: { day: 1, did: [] }, talked: {}, used: {}, dinner: {}, shiftLog: {}, excused: {}, perf: [], shifts: 0,
  xp: 0, phr: {}, miss: [], sound: true, slow: false, ptopic: 0, sick: null, ev: {}, evDay: null, books: []
};
let S = JSON.parse(JSON.stringify(DEF));
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let cloudDoc = null, cloudOK = false, cloudQ = Promise.resolve(), cTts = null, sampleFn = null;
const prog = (s = S) => (s.day || 1) * 1440 + (s.t || 0) + (s.xp || 0);
function save() {
  S.ts = Date.now(); saveLocal();
  if (cloudOK && cloudDoc) { const json = JSON.stringify(S); cloudQ = cloudQ.then(() => cloudDoc.set({ json, prog: prog(), ts: S.ts })).catch(() => {}); }
}
async function cloudInit() {
  const C = window.claude; if (!C || typeof C.use !== 'function') return;
  try { C.use('tts').then(t => { cTts = t || null; }, () => {}); } catch (e) {}
  try { C.use('sample').then(s => { sampleFn = typeof s === 'function' ? s : null; }, () => {}); } catch (e) {}
  try {
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    cloudDoc = db.doc('data/users/' + id + '/nyttliv');
    const snap = await cloudDoc.get();
    if (snap && snap.exists) {
      const d = snap.data(), R = d && d.json ? JSON.parse(d.json) : null;
      if (R && R.started && prog(R) > prog()) {
        S = Object.assign(JSON.parse(JSON.stringify(DEF)), R); saveLocal();
        boot(); toast('☁️ Recuperé tu partida guardada en Claude');
      }
    }
    cloudOK = !(snap && snap.metadata && snap.metadata.fromCache);
    if (cloudOK && S.started) save();
  } catch (e) {}
}

/* ================= voz ================= */
let voice = null;
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
function loadVoices() { try { const vs = synth.getVoices(); voice = vs.find(v => /^(nb|no)([-_]|$)/i.test(v.lang)) || null; } catch (e) {} }
if (synth) { loadVoices(); try { synth.onvoiceschanged = loadVoices; } catch (e) {} }
const canHear = () => !!(voice || cTts);
function say(t) {
  if (!S.sound || !t) return;
  t = String(t).replace(/[«»]/g, '').replace(/…/g, ', ').replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '');
  if (!voice && cTts) { try { cTts.speak(t, { language: 'nb-NO', rate: S.slow ? 0.75 : 1 }).catch(e => { if (e && e.code === 'not_granted') cTts = null; }); return; } catch (e) {} }
  if (!synth) return;
  try { synth.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'nb-NO'; if (voice) u.voice = voice; u.rate = S.slow ? 0.7 : 0.92; synth.speak(u); } catch (e) {}
}
let unlocked = false;
function unlockVoice() { if (unlocked || !synth) return; unlocked = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'nb-NO'; synth.speak(u); } catch (e) {} }
let actx = null;
function sfx(kind) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const seq = { ok: [[660, 0], [880, .09]], bad: [[220, 0], [180, .12]], win: [[523, 0], [659, .1], [784, .2], [1047, .32]], msg: [[880, 0], [1175, .08]], coin: [[988, 0], [1319, .07]] }[kind] || [];
    for (const [f, d] of seq) {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + d;
      o.type = kind === 'bad' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(.1, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .22);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + .24);
    }
  } catch (e) {}
}

/* ================= números y horas ================= */
const N1 = ['null', 'en', 'to', 'tre', 'fire', 'fem', 'seks', 'sju', 'åtte', 'ni', 'ti', 'elleve', 'tolv', 'tretten', 'fjorten', 'femten', 'seksten', 'sytten', 'atten', 'nitten'];
const N10 = ['', '', 'tjue', 'tretti', 'førti', 'femti', 'seksti', 'sytti', 'åtti', 'nitti'];
function numNo(n) {
  if (n >= 1000) { const th = Math.floor(n / 1000), r = n % 1000; return (th === 1 ? 'tusen' : N1[th] + ' tusen') + (r ? (r < 100 ? ' og ' : ' ') + numNo(r).replace(/^hundre/, 'ett hundre') : ''); }
  if (n < 20) return N1[n];
  if (n < 100) return N10[Math.floor(n / 10)] + (n % 10 ? N1[n % 10] : '');
  const hd = Math.floor(n / 100), r = n % 100;
  return (hd === 1 ? 'hundre' : N1[hd] + ' hundre') + (r ? ' og ' + numNo(r) : '');
}
const HN = n => n === 1 ? 'ett' : N1[n];
function tidNo(m) { // 13:15 -> «kvart over ett»
  const hh = Math.floor(m / 60) % 12 || 12, mm = m % 60, nx = hh % 12 + 1;
  return ({ 0: 'klokka ' + HN(hh), 15: 'kvart over ' + HN(hh), 30: 'halv ' + HN(nx), 45: 'kvart på ' + HN(nx) })[mm] || 'klokka ' + hm(m);
}
const at = (d, m) => (d - 1) * 1440 + m;
const abs = () => at(S.day, S.t);
const wd = (d = S.day) => (d - 1) % 7;
const hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
const dayOf = T => Math.floor(T / 1440) + 1;
const minOf = T => T % 1440;
function whenEs(T) { const d = dayOf(T); return (d === S.day ? 'hoy' : d === S.day + 1 ? 'mañana' : D.DAYS_ES[wd(d)]) + ' ' + hm(minOf(T)); }
function whenNo(T) { const d = dayOf(T); return (d === S.day ? 'i dag' : d === S.day + 1 ? 'i morgen' : 'på ' + D.DAYS[wd(d)]) + ' ' + hm(minOf(T)); }
const seed = x => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function weather(d = S.day) {
  if (d === 1) return Object.assign({ temp: -6 }, D.WEATHER[1]);
  return Object.assign({ temp: -9 + Math.floor(seed(d + 100) * 11) }, D.WEATHER[Math.floor(seed(d) * D.WEATHER.length)]);
}
const offer = () => D.PRODUCTS[Math.floor(seed(Math.floor((S.day - 1) / 7) + 50) * D.PRODUCTS.length)].id;
const price = p => p.id === offer() ? Math.round(p.p * 0.75) : p.p;

/* ================= texto: comparar lo que escribís ================= */
const fold = s => String(s || '').toLowerCase().replace(/æ|ä/g, 'ae').replace(/ø|ö/g, 'oe').replace(/å/g, 'aa').replace(/[éèêë]/g, 'e').replace(/[óòô]/g, 'o').replace(/[áàâ]/g, 'a').replace(/[íì]/g, 'i').replace(/[úùü]/g, 'u')
  .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
function lev(a, b) {
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
function kwOK(f, groups) {
  const toks = f.split(' '), padded = ' ' + f + ' ';
  return groups.every(g => g.some(k => { k = fold(k); if (k.includes(' ')) return padded.includes(' ' + k + ' '); return toks.some(t => t === k || (k.length >= 5 && lev(t, k) <= 1)); }));
}
function checkWrite(txt, w) {
  if (w.check) return w.check(txt);
  const f = fold(txt);
  if (!f) return { g: 'empty' };
  if (w.any) return { g: 'ok' };
  if (w.num != null) { const n = parseInt(String(txt).replace(/[^\d]/g, ''), 10); return n === w.num ? { g: 'ok' } : { g: 'bad', fb: 'Era ' + w.num + ' (' + numNo(w.num) + ').' }; }
  const list = (w.acc || []).concat(w.model ? [w.model] : []);
  let best = null, bd = 1e9;
  for (const a of list) { const fa = fold(a); if (fa === f) return { g: 'ok' }; const d = lev(f, fa); if (d < bd) { bd = d; best = a; } }
  const tol = f.length <= 8 ? 1 : f.length <= 20 ? 2 : 3;
  if (best && bd <= tol) return { g: 'close', fix: best === w.model ? w.model : cap(best) + (/[.!?]$/.test(best) ? '' : '.') };
  if (w.kw && kwOK(f, w.kw)) return { g: 'own' };
  return { g: 'bad' };
}

/* ---------- pedidos del café ---------- */
const QTY = { en: 1, ei: 1, et: 1, ett: 1, to: 2, tre: 3, fire: 4, fem: 5 };
const FILL = new Set(['kopp', 'kopper', 'glass', 'stykke', 'stykker', 'og', 'takk', 'jeg', 'vil', 'gjerne', 'ha', 'kan', 'faa', 'tar', 'vi', 'med']);
function matchItem(tk) {
  if (tk.length < 2) return null;
  let best = null, bd = 9;
  for (const it of D.MENU) for (const form of [it.no, it.pl]) {
    const ff = fold(form), d = lev(tk, ff), tol = ff.length <= 3 ? 0 : ff.length <= 6 ? 1 : 2;
    if (d <= tol && d < bd) { bd = d; best = it; }
  }
  return best ? { it: best, typo: bd > 0 } : null;
}
function parseOrder(txt) {
  const toks = fold(txt).split(' ').filter(Boolean), out = {}; let q = null, typos = 0;
  for (const tk of toks) {
    if (QTY[tk] != null) { q = QTY[tk]; continue; }
    if (/^\d+$/.test(tk)) { q = +tk; continue; }
    if (FILL.has(tk)) continue;
    const m = matchItem(tk); if (!m) continue;
    out[m.it.id] = (out[m.it.id] || 0) + (q || 1); q = null; if (m.typo) typos++;
  }
  return { items: out, typos };
}
const itemById = id => D.MENU.find(m => m.id === id);
function orderText(o, style = 0) {
  const parts = Object.entries(o).map(([id, n]) => {
    const it = itemById(id);
    if (it.piece) return n === 1 ? 'et stykke ' + it.no : numNo(n) + ' stykker ' + it.no;
    if (style && it.cup) return n === 1 ? (it.cup === 'glass' ? 'et glass ' : 'en kopp ') + it.no : numNo(n) + (it.cup === 'glass' ? ' glass ' : ' kopper ') + it.no;
    return (n === 1 ? 'en' : numNo(n)) + ' ' + (n === 1 ? it.no : it.pl);
  });
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' og ' + parts[parts.length - 1] : parts[0];
}
const orderTotal = o => Object.entries(o).reduce((s, [id, n]) => s + itemById(id).p * n, 0);

/* ================= mundo: gente, tiempo, eventos ================= */
const P = () => ({ n: S.pname, e: S.pg === 'han' ? '👨🏻' : '👩🏻', es: 'tu pareja' });
const whoOf = k => typeof k === 'object' ? k : k === 'P' ? P() : D.NPCS[k] || { n: k, e: '🙂' };
const pron = () => S.pg === 'han' ? 'han' : 'hun';
const THREADS = {
  P: () => P(), ingrid: () => D.NPCS.ingrid, jonas: () => D.NPCS.jonas, ahmed: () => D.NPCS.ahmed, kari: () => D.NPCS.kari, leif: () => ({ n: 'Leif Elektro', e: '👷🏻‍♂️' }),
  lege: () => ({ n: 'Legekontoret', e: '🩺' }), hotell: () => ({ n: 'Fjordhotellet', e: '🏨' }), lager: () => ({ n: 'Nordlager AS', e: '📦' }), matbua: () => ({ n: 'Matbua Lysvik', e: '🛒' })
};
const thWho = k => (THREADS[k] || (() => ({ n: k, e: '💬' })))();

function partnerHome() { return wd() >= 5 || S.t < 465 || S.t >= 990; }
function todayShift(d = S.day) {
  if (!S.job || d < S.job.start) return null;
  return S.job.shifts.find(s => s.wd === wd(d)) || null;
}
function npcsAt(p) {
  const t = S.t, w = wd(), out = [];
  if (p === 'hjem' && partnerHome()) out.push('P');
  if (p === 'kafe' && w !== 0 && t >= 480 && t < 1020) out.push('ingrid');
  const sh = todayShift();
  if (p === 'kafe' && sh && t >= sh.f - 30 && t < sh.t && S.met.ahmed) out.push('ahmed');
  if (p === 'park' && w === 6 && t >= 720 && t < 840) out.push('ahmed');
  if (p === 'hjem' && t >= 480 && t < 660) out.push('kari');
  if (p === 'butikk' && (w === 1 || w === 3) && t >= 660 && t < 720) out.push('kari');
  if (p === 'park' && w === 5 && t >= 780 && t < 900) out.push('kari');
  if (p === 'park' && (([0, 2, 4].includes(w) && t >= 1020 && t < 1140) || (w >= 5 && t >= 600 && t < 780))) out.push('jonas');
  if (p === 'butikk' && t >= 990 && t < 1020) out.push('jonas');
  return out;
}
function walkMin(a, b) {
  const A = D.PLACES[a], B = D.PLACES[b];
  return 4 + Math.round(Math.hypot(A.x - B.x, A.y - B.y) * 0.22) + (weather().k === 'snø' ? 3 : 0);
}

function msg(th, no, es, o = {}) {
  (S.msgs[th] = S.msgs[th] || []).push({ f: 't', no, es: es || '', T: abs() });
  S.unread[th] = (S.unread[th] || 0) + 1;
  if (o.rk) S.pend[th] = o.rk;
  if (o.contact !== false) S.contacts[th] = 1;
  toast('💬 ' + thWho(th).n + ': ' + no.slice(0, 46) + (no.length > 46 ? '…' : ''));
  sfx('msg');
}
function addTx(no, a) { S.tx.unshift({ d: S.day, t: S.t, no, a }); S.tx = S.tx.slice(0, 30); }
function rel(k, n) { S.rel[k] = clamp((S.rel[k] || 20) + n); }
function did(v, r) { if (S.log.day !== S.day) S.log = { day: S.day, did: [] }; if (!S.log.did.some(x => x[0] === v)) S.log.did.push([v, r]); }
function sched(T, k, data) { S.sched.push({ T, k, data: data || null }); }
function addAppt(a) { S.appts = S.appts.filter(x => !(x.k === a.k && !x.done)); S.appts.push(Object.assign({ done: false }, a)); }
const apptNow = () => S.appts.filter(a => !a.done && !a.missed && a.place === S.place && abs() >= a.T - 240 && abs() <= a.end);
function addMail(m) { S.mail.push(Object.assign({ read: false, d: S.day }, m)); toast('📬 Tenés una carta en el buzón'); }
function addBill(b) { S.bills.push(Object.assign({ id: 'b' + Date.now() + rnd(0, 99), paid: false, late: false }, b)); }

function advance(min, o = {}) {
  if (min <= 0) return;
  S.food = clamp(S.food - min / 60 * 4);
  S.en = clamp(S.en - min / 60 * (o.work ? 7 : 3));
  if (S.food < 15) S.mood = clamp(S.mood - min / 60 * 3);
  if (S.sick && S.day <= S.sick.to) S.en = Math.min(S.en, 55);
  S.t += Math.round(min);
  while (S.t >= 1440) { S.t -= 1440; S.day++; newDay(); }
  tick();
}
function newDay() {
  S.log = { day: S.day, did: [] }; S.talked = {};
  const w = wd();
  if (w < 5) { sched(at(S.day, 720), 'pLunch'); sched(at(S.day, 980), 'pHome'); }
  if (w === 5) sched(at(S.day, 600), 'pWeekend');
  sched(at(S.day, 1260), 'dinnerCheck');
  if (!S.flags.pakke && S.day >= 5) sched(at(S.day, rnd(600, 900)), 'pakke');
  for (const k of ['kari', 'jonas', 'ahmed']) if (S.met[k] && seed(S.day * 7 + k.length) < 0.3) sched(at(S.day, rnd(600, 1200)), 'npcText', k);
  for (const b of S.bills) if (!b.paid && !b.late && S.day > b.due) {
    b.late = true; b.amount += 35;
    addMail({ from: b.from, no: 'PURRING: Du har ikke betalt fakturaen. Nytt beløp: ' + b.amount + ' kr (inkludert purregebyr på 35 kr). Betal snarest.', es: 'RECORDATORIO: no pagaste la factura. Nuevo monto con un recargo de 35 kr. Pagá cuanto antes.' });
  }
}
function tick() {
  const now = abs();
  S.sched.sort((a, b) => a.T - b.T);
  let guard = 0;
  while (S.sched.length && S.sched[0].T <= now && guard++ < 40) { const e = S.sched.shift(); try { (SCHED[e.k] || (() => {}))(e.data, e); } catch (err) { console.error(err); } }
  for (const a of S.appts) if (!a.done && !a.missed && now > a.end) { a.missed = true; try { (MISS[a.k] || (() => {}))(a); } catch (err) { console.error(err); } }
  const sh = todayShift();
  if (sh && !S.shiftLog[S.day] && S.t > sh.f + 60) {
    if (S.excused[S.day]) S.shiftLog[S.day] = 'syk';
    else {
      S.shiftLog[S.day] = 'missed'; rel('ingrid', -20); S.mood = clamp(S.mood - 10);
      msg('ingrid', 'Hei! Hvor er du? Skiftet ditt begynte klokka ' + HN(sh.f / 60 | 0) + '. Du må si ifra hvis du ikke kommer!', '¡Hola! ¿Dónde estás? Tu turno empezaba a las ' + hm(sh.f) + '. ¡Tenés que avisar si no venís!', { rk: 'sorryMissed' });
    }
  }
  if (S.en <= 0 && !S.fainting) { S.fainting = true; toast('😵 Estás agotado/a: te quedaste dormido/a.'); S.place = 'hjem'; sleep(true); S.fainting = false; return; }
  if ((S.t >= 1410 || S.t < 300) && S.place !== 'hjem') { S.place = 'hjem'; toast('🌙 Es muy tarde: volviste a casa.'); }
  if (S.t >= 90 && S.t < 300 && !S.fainting) { S.fainting = true; toast('😴 Te dormiste en el sillón…'); sleep(true); S.fainting = false; }
}
function sleep(forced) {
  const t = S.t, mins = t >= 300 ? 1440 - t + 420 : 420 - t;
  const hrs = mins / 60;
  S.en = forced ? 60 : clamp(hrs >= 7 ? 100 : 55 + hrs * 6);
  if (S.sick && S.day + (t >= 300 ? 1 : 0) <= S.sick.to) S.en = Math.min(S.en, 55);
  S.food = clamp(S.food - 12); S.mood = clamp(S.mood + (hrs >= 7 ? 4 : -4));
  S.t += mins;
  while (S.t >= 1440) { S.t -= 1440; S.day++; newDay(); }
  tick(); save();
  morning();
}

/* ---------- eventos programados ---------- */
const FRIDGE_HAS = id => (S.fridge[id] || 0) > 0;
const canCook = r => r.need.every(FRIDGE_HAS);
const SCHED = {
  invite(d) {
    if (S.apps.kafe !== 'sent') return;
    let day = S.day + 1; if (wd(day) === 0) day++;
    const T = at(day, 600);
    S.flags.inviteT = T; S.apps.kafe = 'invited';
    msg('ingrid', 'Hei ' + S.name + '! Takk for søknaden din 😊 Kan du komme på intervju på ' + D.DAYS[wd(day)] + ' klokka ti? Hilsen Ingrid, Kafé Måken',
      '¡Hola! Gracias por tu postulación. ¿Podés venir a una entrevista el ' + D.DAYS_ES[wd(day)] + ' a las 10? Saludos, Ingrid', { rk: 'invite' });
  },
  hotell() { msg('hotell', 'Takk for din søknad på stillingen som resepsjonist. Dessverre ser vi etter en person med flytende norsk og minst to års erfaring fra resepsjon. Lykke til videre!', 'Gracias por postularte. Lamentablemente buscamos a alguien con noruego fluido y al menos dos años de experiencia en recepción. ¡Suerte!'); S.apps.hotell = 'nei'; },
  lager() { msg('lager', 'Hei! Vi ser at du ikke har førerkort og truckførerbevis. Det er et krav for denne stillingen, så vi kan dessverre ikke tilby deg jobb. Mvh Nordlager', 'Vemos que no tenés licencia de conducir ni carnet de autoelevador. Es requisito, así que lamentablemente no podemos ofrecerte el trabajo.'); S.apps.lager = 'nei'; },
  matbua() { msg('matbua', 'Takk for søknaden! Vi har mottatt den, og vi tar kontakt i januar for å avtale intervju.', '¡Gracias por la postulación! La recibimos y te contactamos en enero para coordinar una entrevista.'); S.apps.matbua = 'venter'; },
  pLunch() {
    if (S.req || S.day < 2) return;
    if (wd() === 4) {
      S.req = { items: ['tacolefser', 'kjottdeig', 'tacokrydder', 'salat'].filter(x => !FRIDGE_HAS(x)), day: S.day, r: 'taco' };
      if (!S.req.items.length) { S.req = null; return; }
      msg('P', 'Det er fredag! 🌮 Taco i kveld? Kan du kjøpe ' + listNo(S.req.items) + ' på vei hjem?', '¡Es viernes! ¿Taco esta noche? ¿Podés comprar ' + listEs(S.req.items) + ' a la vuelta? (En Noruega el viernes es «fredagstaco».)', { rk: 'okReq' });
      return;
    }
    if (Math.random() < 0.35) return;
    const r = pick(D.RECIPES.filter(r => r.id !== 'grot' && r.id !== 'taco' && !canCook(r)));
    if (!r) return;
    S.req = { items: r.need.filter(x => !FRIDGE_HAS(x)), day: S.day, r: r.id };
    msg('P', 'Hei! Kan du kjøpe ' + listNo(S.req.items) + '? Da kan vi lage ' + r.no.toLowerCase() + ' i kveld 😋', '¡Hola! ¿Podés comprar ' + listEs(S.req.items) + '? Así cocinamos ' + r.es.toLowerCase() + ' esta noche.', { rk: 'okReq' });
  },
  pHome() {
    if (S.day === 1) msg('P', 'Første dag på jobb var bra! Jeg er på vei hjem nå 🚌 Har du handlet?', '¡El primer día de trabajo estuvo bien! Voy para casa. ¿Hiciste las compras?', { rk: 'day1Home' });
    else msg('P', pick(['Jeg er på vei hjem 🚌', 'Ferdig på jobb! Kommer hjem snart.', 'Bussen var forsinket, men nå er jeg på vei 😅', 'Kommer hjem om en halvtime ❤️']), pick(['Voy para casa.', '¡Terminé de trabajar! Llego pronto.', 'El colectivo se atrasó, pero ya voy.', 'Llego en media hora.']));
  },
  npcText(k) {
    const T = {
      kari: [['Hei! Jeg har bakt boller. Kom gjerne innom og ta en! 🥐', '¡Hola! Hice bollos. ¡Pasá a buscar uno!'], ['Det har snødd mye i natt. Husk å måke trappa! ❄️', 'Nevó mucho anoche. ¡Acordate de palear la escalera!'], ['Har du sett nordlyset i kveld? Se ut av vinduet! 🌌', '¿Viste la aurora boreal esta noche? ¡Mirá por la ventana!']],
      jonas: [['Løp ti kilometer i dag. Iskaldt! 🥶 Blir du med neste gang?', 'Hoy corrí diez kilómetros. ¡Helado! ¿Te sumás la próxima?'], ['Så du kampen i går? For en kamp! ⚽', '¿Viste el partido ayer? ¡Qué partido!'], ['Tips: Matbua har ' + D.PRODUCTS.find(p => p.id === offer()).no + ' på tilbud denne uka 😉', 'Dato: en Matbua hay oferta esta semana.']],
      ahmed: [['Hei kollega! Hvordan går det? 😊', '¡Hola, colega! ¿Cómo va?'], ['Jeg lærte et nytt ord i dag: «utrolig». Det betyr «increíble»!', 'Hoy aprendí una palabra nueva: «utrolig» = increíble.'], ['God helg! Husk å hvile litt også 😴', '¡Buen fin de semana! Acordate de descansar también.']]
    }[k];
    if (!T) return; const last = (S.msgs[k] || []).map(m => m.no);
    const opts = T.filter(x => !last.includes(x[0])); if (!opts.length) return;
    const [no, es] = pick(opts); msg(k, no, es);
  },
  pWeekend() { msg('P', 'God morgen! Det er lørdag 😊 Skal vi gjøre noe hyggelig i dag?', '¡Buen día! Es sábado. ¿Hacemos algo lindo hoy?', { rk: 'weekend' }); },
  dinnerCheck() {
    if (S.dinner[S.day] || !partnerHome()) return;
    rel('P', -3); S.mood = clamp(S.mood - 5);
    msg('P', 'Vi glemte middagen i dag… Jeg lager noen brødskiver til oss 🥪', 'Hoy nos olvidamos de la cena… Hago unos sándwiches para los dos.');
    if (FRIDGE_HAS('brod')) { S.fridge.brod--; S.food = clamp(S.food + 15); }
  },
  pakke() {
    if (S.flags.pakke) return;
    if (S.place === 'hjem' && !dlgOpen) { S.flags.pakke = 'dør'; toast('🔔 ¡Tocan el timbre!'); sfx('msg'); render(); }
    else hentelapp();
  },
  kariKake() { msg('kari', 'Takk for eggene! Kaka ble kjempegod. Jeg har satt et stykke utenfor døra di 🍰', '¡Gracias por los huevos! La torta salió riquísima. Te dejé un pedazo en la puerta.'); S.flags.kake = 1; },
  bill1() {
    addMail({ from: 'Lysvik Energi', bill: true, no: 'FAKTURA – Lysvik Energi\nStrøm for november: 642,00 kr\nForfallsdato: ' + D.DAYS[wd(S.day + 6)] + ' ' + (S.day + 6) + '.\nBetal i nettbanken før forfallsdato.', es: 'FACTURA de la luz de noviembre: 642 kr. Vence el ' + D.DAYS_ES[wd(S.day + 6)] + ' (día ' + (S.day + 6) + '). Pagá por home banking antes del vencimiento.' });
    addBill({ from: 'Lysvik Energi', no: 'Strøm november', amount: 642, due: S.day + 6 });
  },
  turInvite(d, e) {
    if (!S.met.jonas) { if (S.day < 20) sched(abs() + 1440, 'turInvite'); return; }
    let day = S.day + 1; while (wd(day) !== 6) day++;
    S.flags.turT = at(day, 660);
    msg('jonas', 'Hei! Skal vi gå på tur på søndag? Vi kan møtes i parken klokka elleve. Ta med matpakke! 🥾', '¡Hola! ¿Salimos de caminata el domingo? Nos encontramos en el parque a las 11. ¡Traé vianda!', { rk: 'tur' });
  },
  komfyr() {
    S.flags.komfyr = 'broken';
    modal('🔌 ¡La cocina no anda!', [h('p', {}, 'Querés poner la pava y nada: la hornalla no calienta, el horno tampoco.'), h('p', { class: 'no' }, '«Komfyren virker ikke!»'), h('p', {}, 'Hay un imán en la heladera: «Leif Elektro – elektriker». Llamalo desde el 📱 Teléfono. Mientras tanto no podés cocinar.')]);
    msg('P', 'Komfyren virker ikke 😩 Kan du ringe elektrikeren i dag? Nummeret står på kjøleskapet.', 'La cocina no anda. ¿Podés llamar al electricista hoy? El número está en la heladera.', { rk: 'okElec' });
  },
  syk() {
    S.sick = { from: S.day, to: S.day + 1 }; S.en = Math.min(S.en, 35); S.flags.sickDay = S.day;
    const sh = todayShift();
    modal('🤒 Te despertás enfermo/a', [h('p', { class: 'no' }, 'Du våkner med vondt i halsen og feber.'), h('p', {}, 'Te duele la garganta y tenés fiebre. Hoy no deberías ir a trabajar.'),
      sh ? h('p', {}, '📞 Llamá a Ingrid ANTES de las ' + hm(sh.f) + ' para avisar que no vas. En Noruega se avisa siempre.') : null,
      h('p', {}, '📞 Y llamá al Legekontoret para pedir turno con el médico.')]);
  },
  ch3() {
    S.chap = 3;
    msg('P', 'Hei! Jeg har en idé: skal vi reise til Bergen en helg i januar? 🚆 Toget går gjennom fjellene!', '¡Tengo una idea! ¿Nos vamos a Bergen un fin de semana de enero? ¡El tren cruza las montañas!');
    modal('📖 Terminaste el capítulo 2', [
      h('p', {}, 'Llegaste sin nada y ya tenés vida en Lysvik: trabajo, vecinos, amigos y rutina. Todo en noruego.'),
      h('div', { class: 'sumgrid' }, h('div', {}, h('b', {}, S.shifts), h('small', {}, 'turnos')), h('div', {}, h('b', {}, Math.round(S.kr) + ' kr'), h('small', {}, 'en tu cuenta')), h('div', {}, h('b', {}, nivel()), h('small', {}, 'tu noruego'))),
      h('p', {}, 'El capítulo 3 (viaje a Bergen, un trabajo mejor, la Navidad noruega) llega en la próxima versión. Mientras tanto la vida sigue: trabajás, comprás, cocinás y charlás.')]);
  }
};
const MISS = {
  intervju(a) { msg('ingrid', 'Hei! Du kom ikke på intervjuet i dag? Skal vi prøve igjen i morgen klokka ti?', 'Hoy no viniste a la entrevista. ¿Probamos de nuevo mañana a las 10?', { rk: 'invite2' }); rel('ingrid', -10); },
  elektriker(a) { msg('leif', 'Hei, Leif her. Jeg ringte på hos deg, men ingen åpnet 😕 Jeg kan komme i morgen mellom åtte og ti i stedet.', 'Toqué el timbre pero nadie abrió. Puedo ir mañana entre 8 y 10.'); addAppt({ k: 'elektriker', T: at(S.day + 1, 480), end: at(S.day + 1, 600), place: 'hjem', no: 'Elektrikeren kommer (8–10)', es: 'Viene el electricista (entre 8 y 10)' }); },
  lege(a) { msg('lege', 'Du møtte ikke til legetimen din i dag. Husk å avbestille timen hvis du ikke kan komme. Gebyr: 350 kr.', 'No viniste a tu turno con el médico. Acordate de cancelar si no podés ir. Multa: 350 kr.'); addBill({ from: 'Legekontoret', no: 'Ikke møtt (gebyr)', amount: 350, due: S.day + 10 }); },
  tur(a) { msg('jonas', 'Jeg ventet i parken, men du kom ikke… 😕 Kanskje en annen gang.', 'Te esperé en el parque pero no viniste… Quizás otra vez.'); rel('jonas', -10); }
};
const listNo = ids => { const n = ids.map(id => D.PRODUCTS.find(p => p.id === id).no); return n.length > 1 ? n.slice(0, -1).join(', ') + ' og ' + n[n.length - 1] : n[0]; };
const listEs = ids => ids.map(id => D.PRODUCTS.find(p => p.id === id).es).join(', ');

/* ---------- respuestas a mensajes ---------- */
const YES = { acc: ['ja det passer fint', 'ja det passer bra', 'ja det kan jeg', 'ja gjerne', 'ja takk det passer fint', 'ja det passer', 'det passer fint', 'ja selvfølgelig'], kw: [['ja', 'gjerne', 'passer', 'selvfølgelig', 'klart']] };
const REPLY = {
  invite: { w: Object.assign({ es: 'Decile que sí, que te queda bien.', model: 'Ja, det passer fint. Takk!' }, YES), after() {
    let T = S.flags.inviteT; if (abs() > T - 60) { let d = S.day + 1; if (wd(d) === 0) d++; T = at(d, 600); msg('ingrid', 'Flott! Da sier vi ' + D.DAYS[wd(d)] + ' klokka ti i stedet.', '¡Genial! Entonces el ' + D.DAYS_ES[wd(d)] + ' a las 10.'); }
    else setTimeout(() => { msg('ingrid', 'Flott! Vi ses ' + whenNo(T).replace(/ \d\d:\d\d$/, '') + ' klokka ti på Kafé Måken. Ikke kom for sent! 😉', '¡Genial! Nos vemos ' + whenEs(T).replace(/ \d\d:\d\d$/, '') + ' a las 10 en el café. ¡No llegues tarde!'); save(); render(); }, 900);
    addAppt({ k: 'intervju', T, end: T + 60, place: 'kafe', no: 'Jobbintervju med Ingrid', es: 'Entrevista de trabajo con Ingrid' });
  } },
  invite2: { w: Object.assign({ es: 'Pedí perdón y decile que mañana sí.', model: 'Unnskyld! Ja, det passer fint i morgen.', kw: [['unnskyld', 'beklager', 'ja', 'passer']] }, { acc: YES.acc }), after() {
    let d = S.day + 1; if (wd(d) === 0) d++;
    addAppt({ k: 'intervju', T: at(d, 600), end: at(d, 660), place: 'kafe', no: 'Jobbintervju med Ingrid', es: 'Entrevista de trabajo con Ingrid' });
  } },
  okReq: { w: { es: 'Decile que sí, que lo comprás.', acc: ['ja det skal jeg gjøre', 'ja det kan jeg', 'ja det skal jeg', 'ja jeg kjøper det', 'ja selvfølgelig', 'ok det skal jeg gjøre', 'ja jeg handler på vei hjem'], kw: [['ja', 'ok', 'skal', 'selvfølgelig', 'klart']], model: 'Ja, det skal jeg gjøre!' } },
  day1Home: { w: () => {
    const done = S.flags.shopped;
    return done ? { es: 'Contale que sí, que ya hiciste las compras.', acc: ['ja jeg har handlet', 'ja det har jeg', 'ja jeg handlet i dag', 'ja jeg har handlet mat'], kw: [['ja'], ['handlet', 'har']], model: 'Ja, jeg har handlet!' }
      : { es: 'Contale que todavía no, que vas ahora.', acc: ['nei ikke ennå', 'nei ikke enda', 'nei men jeg går nå', 'ikke ennå jeg går nå', 'nei jeg går nå'], kw: [['nei', 'ikke'], ['ennå', 'enda', 'nå', 'snart']], model: 'Nei, ikke ennå. Jeg går nå!' };
  } },
  weekend: { w: { es: 'Proponé un plan para hoy (Vi kan… / Skal vi…?).', acc: [], kw: [['vi kan', 'skal vi', 'vi skal', 'kan vi', 'la oss', 'jeg vil']], model: 'Vi kan gå en tur i parken!' }, after() { S.mood = clamp(S.mood + 4); rel('P', 3); setTimeout(() => { msg('P', 'God idé! 😊', '¡Buena idea!'); render(); }, 900); } },
  tur: { w: Object.assign({ es: 'Decile que sí, que te encanta la idea.', model: 'Ja, gjerne! Vi ses klokka elleve.' }, { acc: YES.acc.concat(['ja gjerne vi ses klokka elleve', 'ja det høres gøy ut']), kw: [['ja', 'gjerne', 'gøy', 'passer']] }), after() {
    const T = S.flags.turT; addAppt({ k: 'tur', T, end: T + 60, place: 'park', no: 'Tur med Jonas', es: 'Caminata con Jonas' }); rel('jonas', 5);
  } },
  okElec: { w: { es: 'Decile que sí, que lo llamás.', acc: ['ja jeg ringer ham nå', 'ja jeg ringer nå', 'ja det skal jeg gjøre', 'ja jeg ringer', 'ok jeg ringer'], kw: [['ja', 'ok'], ['ringer', 'ringe', 'skal']], model: 'Ja, jeg ringer ham nå.' } },
  sorryMissed: { w: { es: 'Pedí perdón y decí que no se va a repetir.', acc: ['unnskyld det skjer ikke igjen', 'beklager det skjer ikke igjen', 'unnskyld det kommer ikke til å skje igjen'], kw: [['unnskyld', 'beklager']], model: 'Unnskyld! Det skjer ikke igjen.' }, after() { rel('ingrid', 5); } }
};

/* ================= diálogos ================= */
let dlgOpen = false;
async function dialog(cfg) {
  dlgOpen = true;
  const L = $('#dlg'); L.innerHTML = ''; L.classList.remove('hidden');
  const log = h('div', { class: 'dlog' }), ctl = h('div', { class: 'dctl' });
  const sub = h('small', { id: 'dsub' }, cfg.sub || '');
  L.append(h('div', { class: 'dhead' }, h('span', { class: 'de' }, cfg.e || '💬'), h('div', { class: 'dti' }, h('b', {}, cfg.title), sub), cfg.tools || null), log, ctl);
  const ctx = { log, ctl, sub, res: { ok: 0, bad: 0, help: 0, v: {} }, cfg, hist: [], lastWho: null, next: null };
  const q = [...cfg.nodes];
  while (q.length) {
    let n = q.shift();
    if (!n) continue;
    if (typeof n === 'function') { n = n(ctx.res, ctx); if (!n) continue; if (Array.isArray(n)) { q.unshift(...n.filter(Boolean)); continue; } }
    if (n.fx) { (typeof n.fx === 'string' ? FX[n.fx] : n.fx)(ctx.res, ctx); if (!n.say) continue; }
    if (n.say) { await sayNode(ctx, n, q[0]); continue; }
    if (n.nar) { addLine(ctx, h('div', { class: 'nar' }, n.nar)); if (needCont(q[0])) await cont(ctx); continue; }
    if (n.me) { addMe(ctx, n.me); say(n.me); if (needCont(q[0])) await cont(ctx); continue; }
    if (n.ch) { const o = await chooseNode(ctx, n); if (o && o.then) q.unshift(...o.then); continue; }
    if (n.w) { ctx.next = q[0]; const wr = await writeNode(ctx, n); if (wr && wr.insert) q.unshift(...wr.insert); continue; }
  }
  if (!cfg.noEnd) await cont(ctx, cfg.end || 'Seguir ▸');
  L.classList.add('hidden'); dlgOpen = false;
  save(); render();
  return ctx.res;
}
const needCont = nx => !nx || typeof nx === 'function' || nx.say || nx.nar || nx.me || (nx.fx && !nx.ch && !nx.w);
function scrollEnd(ctx) { requestAnimationFrame(() => { ctx.log.scrollTop = ctx.log.scrollHeight; }); }
function addLine(ctx, el) { ctx.log.append(el); scrollEnd(ctx); return el; }
function addMe(ctx, txt, note) { if (ctx.hist) ctx.hist.push([S.name || 'Yo', txt]); return addLine(ctx, h('div', { class: 'me' }, h('div', { class: 'mb' }, txt, note || null))); }
function cont(ctx, label = '▸') {
  return new Promise(res => { ctx.ctl.innerHTML = ''; const b = h('button', { class: 'btn big', onclick: () => { ctx.ctl.innerHTML = ''; res(); } }, label); ctx.ctl.append(b); });
}
function sayNode(ctx, n, nx) {
  const who = whoOf(n.say);
  const hid = n.hide && (S.lvl >= 3 || (n.hide === 2 && S.lvl >= 2)) && canHear();
  const txt = h('div', { class: 'bno' + (hid ? ' blur' : '') }, n.no);
  if (hid) txt.addEventListener('click', () => { if (txt.classList.contains('blur')) { txt.classList.remove('blur'); ctx.res.help++; } });
  const es = n.es ? h('div', { class: 'bes' + (S.lvl === 1 ? '' : ' hidden') }, n.es) : null;
  const tools = h('div', { class: 'btools' }, h('button', { class: 'mini', onclick: () => say(n.no) }, '🔊'),
    es && S.lvl > 1 ? h('button', { class: 'mini', onclick: e => { es.classList.toggle('hidden'); ctx.res.help++; } }, 'ES') : null,
    hid ? h('button', { class: 'mini', onclick: () => { txt.classList.remove('blur'); ctx.res.help++; } }, 'Ver texto') : null);
  addLine(ctx, h('div', { class: 'bub' }, h('div', { class: 'bwho' }, who.e), h('div', { class: 'bbody' }, h('div', { class: 'bname' }, who.n), txt, es, tools)));
  ctx.hist.push([who.n, n.no]); if (!/^Steg/.test(who.n)) ctx.lastWho = n.say;
  say(n.no);
  if (needCont(nx)) return cont(ctx);
  return Promise.resolve();
}
function chooseNode(ctx, n) {
  return new Promise(resolve => {
    ctx.ctl.innerHTML = '';
    const comp = n.ch.every(o => !o.no && !o.icon);
    if (n.q || n.es) ctx.ctl.append(h('div', { class: 'prompt' }, (comp ? '🤔 ' : '💬 ') + (n.q || n.es)));
    const fb = h('div', { class: 'fb hidden' });
    const icons = n.ch.every(o => o.icon);
    const box = h('div', { class: icons ? 'icons' : 'opts' });
    for (const o of (n.keep ? n.ch : shuffle(n.ch))) {
      const b = h('button', { class: 'opt' }, o.icon ? h('span', { class: 'ico' }, o.icon) : null,
        o.no ? h('span', { class: 'ono' }, o.no) : null,
        o.es && (comp || S.lvl === 1) ? h('span', { class: comp ? 'ono' : 'oes' }, o.es) : null);
      b._ok = !!(o.ok || n.any);
      b.addEventListener('click', () => {
        if (b.disabled) return;
        if (o.ok || n.any) {
          sfx('ok'); if (!n.any) { ctx.res.ok++; S.xp += 3; }
          if (o.no && !n.silent) { addMe(ctx, o.no); say(o.no); }
          else if (o.icon && n.done) addLine(ctx, h('div', { class: 'nar ok' }, n.done));
          if (o.rel) rel(o.rel[0], o.rel[1]);
          if (o.fx) (typeof o.fx === 'string' ? FX[o.fx] : o.fx)(ctx.res, ctx);
          ctx.ctl.innerHTML = ''; resolve(o);
        } else {
          sfx('bad'); ctx.res.bad++; b.disabled = true; b.classList.add('wrong');
          fb.classList.remove('hidden'); fb.textContent = '✗ ' + (o.why || 'Mmm, no.');
          if (o.no) S.miss.unshift({ no: o.no, why: o.why || '', d: S.day }); S.miss = S.miss.slice(0, 40);
        }
      });
      box.append(b);
    }
    ctx.ctl.append(box, fb);
  });
}
function charBar(inp) {
  return h('div', { class: 'chars' }, ['æ', 'ø', 'å'].map(c => h('button', { class: 'mini', type: 'button', onclick: () => {
    const s = inp.selectionStart ?? inp.value.length, e = inp.selectionEnd ?? s;
    inp.value = inp.value.slice(0, s) + c + inp.value.slice(e); inp.focus(); try { inp.setSelectionRange(s + 1, s + 1); } catch (x) {}
  } }, c)));
}
function writeNode(ctx, n) {
  return new Promise(resolve => {
    const w = typeof n.w === 'function' ? n.w(ctx.res) : n.w;
    let tries = 0;
    const model = w.model;
    const draw = () => {
      ctx.ctl.innerHTML = '';
      if (w.lab) ctx.ctl.append(h('div', { class: 'prompt' }, '📝 ', h('b', {}, w.lab), S.lvl === 1 && w.es ? h('span', { class: 'oes' }, ' · ' + w.es) : null));
      else ctx.ctl.append(h('div', { class: 'prompt' }, '✍️ ' + w.es));
      const inp = w.pad ? h('textarea', { class: 'inp', rows: 2, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: w.ph || 'Skriv her…' })
        : h('input', { class: 'inp', type: w.num != null ? 'text' : 'text', inputmode: w.num != null ? 'numeric' : 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: w.ph || 'Skriv her…' });
      inp._w = w;
      const fb = h('div', { class: 'fb hidden' });
      const send = h('button', { class: 'btn' }, 'Enviar ➤');
      const row = h('div', { class: 'wrow' }, inp, send);
      const extra = h('div', { class: 'wextra' });
      if (w.num == null) extra.append(charBar(inp));
      if (model && !w.any && w.num == null && !w.check) {
        if (S.lvl === 1) {
          const words = model.replace(/[.!?,«»]/g, '').split(/\s+/).filter(Boolean);
          const bank = h('div', { class: 'bank' }, shuffle(words.concat(sampleN(['ikke', 'er', 'har', 'på', 'til', 'meg'].filter(x => !words.includes(x)), 2))).map(wd_ => h('button', { class: 'chip', type: 'button', onclick: () => { inp.value = (inp.value.trim() + ' ' + wd_).trim(); } }, wd_)));
          extra.append(bank);
        } else if (S.lvl === 2) {
          extra.append(h('button', { class: 'mini', type: 'button', onclick: e => { e.target.replaceWith(h('span', { class: 'hint' }, model.split(' ').map(x => x[0] + x.slice(1).replace(/[a-zæøåA-ZÆØÅ]/g, '_')).join(' '))); ctx.res.help++; } }, '💡 Pista'));
        }
      }
      if (model) extra.append(h('button', { class: 'mini', type: 'button', onclick: () => finish('skip', '') }, '🤷 No sé'));
      ctx.ctl.append(row, extra, fb);
      setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 50);
      let busy = false;
      const go = async () => {
        if (busy) return;
        const txt = inp.value.trim(); let r = checkWrite(txt, w);
        if (r.g === 'empty') { inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400); return; }
        const free = w.num == null && !w.check && !w.any;
        if (free && (r.g === 'bad' || (r.g === 'own' && fold(txt).split(' ').length >= 4))) {
          if (sampleFn) {
            busy = true; send.disabled = true; inp.disabled = true;
            fb.className = 'fb think'; fb.textContent = '🤔 ' + (ctx.lastWho ? whoOf(ctx.lastWho).n : 'El juego') + ' está leyendo lo que escribiste…';
            const a = await aiJudge(ctx, w, txt);
            busy = false; send.disabled = false; inp.disabled = false; fb.className = 'fb hidden';
            if (a && a.ok) return finish('ai', txt, { fix: a.fixed, tip: a.tip, insert: a.reply && ctx.lastWho ? [{ say: ctx.lastWho, no: a.reply, es: a.reply_es || '' }] : null });
            if (a && !a.ok) r = { g: 'bad', fb: a.tip || 'No se entiende bien.', model: a.fixed || model };
            if (!a && r.g === 'bad' && looksNorsk(txt)) return finish('free', txt, r);
          } else if (r.g === 'bad' && looksNorsk(txt)) return finish('free', txt, r);
        }
        if (r.g === 'bad') {
          tries++; sfx('bad');
          if (tries === 1) { ctx.res.bad++; S.miss.unshift({ no: txt, why: 'Mejor: ' + (r.model || model || ''), d: S.day }); S.miss = S.miss.slice(0, 40); }
          if (tries >= 2) return finish('bad', txt, r);
          fb.classList.remove('hidden'); fb.innerHTML = '';
          fb.append(h('div', {}, '✗ ' + (r.fb || 'No es eso.')), (r.model || model) ? h('div', { class: 'model' }, 'Así se diría: ', h('b', {}, r.model || model)) : null,
            h('div', { class: 'row' }, h('button', { class: 'mini', onclick: () => { fb.classList.add('hidden'); inp.value = ''; inp.focus(); } }, '↺ Probar otra vez'), h('button', { class: 'mini', onclick: () => finish('bad', txt, r) }, 'Seguir ▸')));
          return;
        }
        finish(r.g, txt, r);
      };
      send.addEventListener('click', go);
      inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
    };
    const finish = (g, txt, r = {}) => {
      const mdl = r.model || model;
      let note = null;
      if (g === 'ok') { note = h('div', { class: 'mnote ok' }, '✓ ' + (r.fb || pick(['¡Perfecto!', '¡Muy bien!', '¡Exacto!']))); sfx('ok'); ctx.res.ok++; S.xp += 6; say(txt); }
      else if (g === 'close') { note = h('div', { class: 'mnote ok' }, '✓ Casi perfecto → ', h('b', {}, r.fix || mdl)); sfx('ok'); ctx.res.ok++; S.xp += 4; say(r.fix || mdl); }
      else if (g === 'own') { note = h('div', { class: 'mnote ok' }, '✓ ¡Se entiende!' + (mdl ? ' Otra forma: ' : ''), mdl ? h('b', {}, mdl) : null); sfx('ok'); ctx.res.ok++; S.xp += 5; say(txt); }
      else if (g === 'ai') { const same = !r.fix || fold(r.fix) === fold(txt); note = h('div', { class: 'mnote ok' }, same ? '✓ ¡Perfecto!' : '✓ ¡Se entiende! Mejor así: ', same ? null : h('b', {}, r.fix), r.tip ? h('div', { class: 'tip' }, '💡 ' + r.tip) : null); sfx('ok'); ctx.res.ok++; S.xp += 7; say(r.fix || txt); }
      else if (g === 'free') { note = h('div', { class: 'mnote ok' }, '✓ Se entiende. Una forma de decirlo: ', h('b', {}, mdl)); sfx('ok'); ctx.res.ok++; S.xp += 4; say(txt); }
      else if (g === 'skip') { ctx.res.bad++; txt = mdl; note = h('div', { class: 'mnote' }, '🤷 Así se dice. Repetilo en voz alta.'); say(mdl); }
      else { note = h('div', { class: 'mnote bad' }, '✗ ' + (r.fb ? r.fb + ' ' : ''), mdl ? h('span', {}, 'Así: ', h('b', {}, mdl)) : null); if (mdl) say(mdl); }
      const good = ['ok', 'close', 'own', 'ai', 'free'].includes(g);
      if (mdl && !w.any) { const k = g === 'ai' && r.fix ? r.fix : mdl; S.phr[k] = S.phr[k] || { ok: 0, bad: 0, es: w.es || '' }; if (good) S.phr[k].ok++; else S.phr[k].bad++; }
      if (w.store) ctx.res.v[w.store] = txt;
      addMe(ctx, txt || '…', note);
      if (w.after) w.after(ctx.res, g, txt, r);
      ctx.ctl.innerHTML = '';
      resolve({ g, insert: r.insert || null });
    };
    draw();
  });
}
const sampleN = (a, n) => shuffle(a).slice(0, n);

/* ---------- Claude lee lo que escribís (solo dentro de Claude) ---------- */
const NO_WORDS = new Set(['jeg', 'du', 'er', 'og', 'i', 'paa', 'det', 'har', 'ikke', 'en', 'et', 'ei', 'med', 'til', 'for', 'som', 'vi', 'han', 'hun', 'meg', 'deg', 'kan', 'skal', 'vil', 'min', 'mi', 'mitt', 'naa', 'ja', 'nei', 'hei', 'takk', 'bor', 'heter', 'fra', 'her', 'der', 'at', 'av', 'den', 'de', 'saa', 'ogsaa', 'var', 'liker', 'gjerne']);
const looksNorsk = t => { const ws = fold(t).split(' ').filter(Boolean); return ws.length >= 3 && ws.filter(x => NO_WORDS.has(x)).length >= 2; };
const LVL_NAME = { 1: 'A1–A2 (recién llegado)', 2: 'A2', 3: 'B1' };
async function aiJudge(ctx, w, txt) {
  if (!sampleFn) return null;
  const npc = ctx.lastWho ? whoOf(ctx.lastWho).n : 'la otra persona';
  const hist = ctx.hist.slice(-8).map(([a, b]) => a + ': ' + b).join('\n');
  const nx = ctx.next && ctx.next.say ? whoOf(ctx.next.say).n + ' va a decir después: «' + ctx.next.no + '»' : 'Después la conversación sigue.';
  const prompt = 'Sos el motor de conversación de un juego de vida en Noruega para aprender noruego bokmål. El jugador se llama ' + (S.name || 'el jugador') + ', habla español rioplatense y su nivel es ' + LVL_NAME[S.lvl] + '.\n'
    + 'Escena: ' + ctx.cfg.title + (ctx.cfg.sub ? ' (' + ctx.cfg.sub + ')' : '') + '.\nConversación hasta ahora:\n' + hist + '\n\n'
    + 'Consigna que tenía el jugador: «' + (w.lab || w.es || '') + '». Respuesta de ejemplo (NO es la única válida): «' + (w.model || '') + '».\n'
    + 'El jugador escribió: «' + txt + '»\n\n'
    + 'Evaluá con generosidad, como una persona noruega amable: si se entiende y tiene sentido en esta conversación, ok=true aunque diga algo distinto al ejemplo o tenga errores. ok=false solo si no se entiende, no es noruego o no tiene nada que ver.\n'
    + nx + ' Tu "reply" no debe contradecir ni repetir esa línea.\n'
    + 'Respondé SOLO con JSON, sin texto alrededor:\n'
    + '{"ok":true|false,"fixed":"la frase del jugador corregida en bokmål natural, manteniendo SU idea y SUS datos (vacío si no se entiende)","tip":"si hubo errores, máximo 2 frases cortas en español rioplatense explicando el más importante; vacío si está perfecto","reply":"si el jugador contó algo nuevo o personal, una frase corta y simple en noruego (nivel ' + LVL_NAME[S.lvl] + ') que ' + npc + ' diría reaccionando a eso, sin hacer preguntas nuevas; si no, vacío","reply_es":"traducción de reply al español"}';
  try {
    const r = await sampleFn(prompt, { modelTier: 'quick', cache: false });
    const m = String((r && r.text) || '').match(/\{[\s\S]*\}/); if (!m) return null;
    const j = JSON.parse(m[0]);
    const s = v => typeof v === 'string' ? v.trim().slice(0, 300) : '';
    return { ok: !!j.ok, fixed: s(j.fixed), tip: s(j.tip), reply: s(j.reply), reply_es: s(j.reply_es) };
  } catch (e) { if (e && e.code === 'not_granted') sampleFn = null; return null; }
}
const FX = {
  buyCoffee() { S.kr -= 39; addTx('Kafé Måken', -39); S.mood = clamp(S.mood + 5); S.en = clamp(S.en + 8); did('tok', 'en kaffe på kafeen'); }
};

/* ================= actividades ================= */
async function talk(k) {
  if (dlgOpen) return;
  if (k === 'P') return partnerTalk();
  const who = whoOf(k);
  let nodes;
  if (!S.met[k] && INTRO[k]) { nodes = INTRO[k](); S.met[k] = true; S.contacts[k] = 1; }
  else if (S.talked[k]) { toast(who.e + ' ' + who.n + ': «' + pick(['Hei igjen!', 'Ha en fin dag!', 'Vi snakkes!', 'Ha det bra!']) + '»'); say('Hei igjen!'); return; }
  else if (k === 'kari' && S.day >= 4 && !S.flags.kariBags) { nodes = KARI_BAGS(); S.flags.kariBags = 1; }
  else if (k === 'ingrid' && S.place === 'kafe' && !S.job) nodes = INGRID_JOB();
  else {
    const pool = D.TALK[k] || [], used = S.used[k] || [];
    let i = pool.findIndex((_, j) => !used.includes(j));
    if (i < 0) { S.used[k] = []; i = rnd(0, pool.length - 1); }
    if (i < 0 || !pool.length) { toast(who.n + ' te saluda con la mano 👋'); return; }
    (S.used[k] = S.used[k] || []).push(i);
    nodes = pool[i];
  }
  S.talked[k] = true;
  const r = await dialog({ title: who.n, sub: who.es, e: who.e, nodes });
  rel(k, 4 + r.ok - r.bad); S.mood = clamp(S.mood + 3);
  advance(10); save(); render();
}
const INTRO = {
  kari: () => [
    { nar: 'En la escalera te cruzás con una señora con un gorro de lana enorme.' },
    { say: 'kari', no: 'Hei! Er det du som har flyttet inn i første etasje? Jeg heter Kari. Jeg bor i andre etasje.', es: '¡Hola! ¿Vos sos quien se mudó al primer piso? Me llamo Kari. Vivo en el segundo.' },
    { w: { es: 'Saludá y decí cómo te llamás.', acc: ['hei jeg heter ' + S.name, 'hei jeg er ' + S.name, 'hei ja jeg heter ' + S.name, 'ja jeg heter ' + S.name], kw: [['heter', 'jeg er']], model: 'Hei! Ja, jeg heter ' + S.name + '.' } },
    { say: 'kari', no: 'Hyggelig å hilse på deg! Velkommen til Fjordveien.', es: '¡Encantada! Bienvenido/a a la calle Fjordveien.' },
    { ch: [{ no: 'Takk! Hyggelig å hilse på deg også.', es: '¡Gracias! Encantado/a también.', ok: 1 }, { no: 'Takk, jeg er Fjordveien.', es: 'Gracias, yo soy Fjordveien.', ok: 0, why: 'Fjordveien es el nombre de la calle.' }, { no: 'Hyggelig, jeg er sulten.', es: 'Encantado/a, tengo hambre.', ok: 0, why: '«Sulten» = con hambre. No viene al caso.' }] }
  ],
  jonas: () => [
    { nar: 'Un vecino con gorro y ropa de correr frena a tu lado, con la respiración hecha nube.' },
    { say: 'jonas', no: 'Hei! Jeg har sett deg her før. Bor du i nærheten?', es: '¡Hola! Ya te vi por acá. ¿Vivís cerca?' },
    { ch: [{ no: 'Ja, jeg bor i Fjordveien. Vi flyttet hit nylig.', es: 'Sí, vivo en Fjordveien. Nos mudamos hace poco.', ok: 1 }, { no: 'Ja, jeg er nær.', es: 'Sí, soy cerca.', ok: 0, why: 'Para el lugar donde vivís: «Jeg bor i…» (vivo en…).' }, { no: 'Nei, jeg løper ikke.', es: 'No, yo no corro.', ok: 0, why: 'Te preguntó si vivís cerca, no si corrés.' }] },
    { say: 'jonas', no: 'Så kult! Jeg heter Jonas. Jeg løper her nesten hver dag.', es: '¡Qué bueno! Me llamo Jonas. Corro acá casi todos los días.' },
    { w: { es: 'Presentate y decí «encantado/a».', acc: ['jeg heter ' + S.name + ' hyggelig å hilse på deg', 'hyggelig jeg heter ' + S.name], kw: [['heter', 'jeg er']], model: 'Jeg heter ' + S.name + '. Hyggelig å hilse på deg!' } },
    { say: 'jonas', no: 'I like måte! Vi ses sikkert her igjen.', es: '¡Igualmente! Seguro nos vemos de nuevo por acá.' }
  ],
  ahmed: () => [
    { say: 'ahmed', no: 'Hei! Jobber ikke du på Kafé Måken? Jeg er Ahmed, jeg jobber der også.', es: '¡Hola! ¿Vos no trabajás en el Kafé Måken? Soy Ahmed, yo también trabajo ahí.' },
    { w: { es: 'Saludá y presentate.', kw: [['heter', 'jeg er']], acc: ['hei jeg heter ' + S.name], model: 'Hei! Jeg heter ' + S.name + '.' } },
    { say: 'ahmed', no: 'Hyggelig! Vi ses på jobb!', es: '¡Encantado! ¡Nos vemos en el trabajo!' }
  ],
  ingrid: () => S.job ? [{ say: 'ingrid', no: 'Hei! Godt å se deg.', es: '¡Hola! Qué bueno verte.' }] : INGRID_JOB()
};
function INGRID_JOB() {
  const applied = S.apps.kafe;
  return [
    { say: 'ingrid', no: 'Hei og velkommen til Kafé Måken! Er du ny i byen?', es: '¡Hola y bienvenido/a al Kafé Måken! ¿Sos nuevo/a en el pueblo?' },
    { ch: [{ no: 'Ja, vi flyttet hit nylig.', es: 'Sí, nos mudamos hace poco.', ok: 1 }, { no: 'Ja, byen er ny.', es: 'Sí, el pueblo es nuevo.', ok: 0, why: 'Te preguntó si VOS sos nuevo/a acá.' }] },
    applied ? { say: 'ingrid', no: 'Å, du har søkt jobb hos oss? Flott! Jeg tar kontakt veldig snart.', es: '¡Ah, te postulaste con nosotros? ¡Genial! Te contacto muy pronto.', fx: () => { if (S.apps.kafe === 'sent') sched(abs() + 15, 'invite'); } }
      : { say: 'ingrid', no: 'Velkommen! Forresten, vi søker en servitør. Er du interessert?', es: '¡Bienvenido/a! Por cierto, buscamos camarero/a. ¿Te interesa?' },
    applied ? null : { ch: [{ no: 'Ja, veldig! Hvordan kan jeg søke?', es: '¡Sí, mucho! ¿Cómo me postulo?', ok: 1 }, { no: 'Ja, jeg er en servitør.', es: 'Sí, soy un camarero.', ok: 0, why: 'Se entiende, pero la pregunta era si te interesa. Mejor preguntá cómo postularte.' }] },
    applied ? null : { say: 'ingrid', no: 'Bare fyll ut søknaden. Den ligger på jobbtavla, i appen eller på biblioteket.', es: 'Completá la postulación. Está en la bolsa de trabajo, en la app o en la biblioteca.', fx: () => { S.flags.ingridHint = 1; } }
  ].filter(Boolean);
}
function KARI_BAGS() {
  return [
    { nar: 'Kari viene cargando cuatro bolsas del súper y resopla.' },
    { say: 'kari', no: 'Å, kan du hjelpe meg å bære posene opp trappa? De er så tunge!', es: '¡Ay! ¿Me ayudás a subir las bolsas por la escalera? ¡Pesan tanto!' },
    { ch: [{ no: 'Ja, selvfølgelig! Gi meg posene.', es: '¡Sí, claro! Dame las bolsas.', ok: 1, fx: () => rel('kari', 10) }, { no: 'Nei, jeg er tung.', es: 'No, yo soy pesado/a.', ok: 0, why: '«Tung» = pesado. Las pesadas son las bolsas, no vos.' }, { no: 'Ja, du er så tung!', es: '¡Sí, sos tan pesada!', ok: 0, why: '¡Ojo! Le dijiste que ELLA es pesada.' }] },
    { say: 'kari', no: 'Tusen takk! Du er en engel. Vent litt – her, ta en bit av eplekaka mi.', es: '¡Mil gracias! Sos un ángel. Esperá… tomá, un pedazo de mi torta de manzana.', fx: () => { S.food = clamp(S.food + 12); S.mood = clamp(S.mood + 6); } },
    { w: { es: 'Agradecé: «¡Gracias, qué rica!»', acc: ['takk den er kjempegod', 'takk den er så god', 'tusen takk den er nydelig', 'takk den smaker godt', 'mmm takk den er god'], kw: [['takk', 'god', 'nydelig', 'smaker']], model: 'Takk! Den er kjempegod.' } }
  ];
}

async function partnerTalk() {
  if (S.talked.P) { toast(P().e + ' ' + S.pname + ': «' + pick(['Jeg er så glad i deg ❤️', 'Skal vi se en film?', 'Godt å være hjemme!']) + '»'); return; }
  S.talked.P = true;
  const d = S.log.did, verbs = d.map(x => x[0]);
  const model = d.length ? 'I dag ' + d[0][0] + ' jeg ' + d[0][1] + (d[1] ? ', og så ' + d[1][0] + ' jeg ' + d[1][1] : '') + '.' : 'Den var fin, men rolig.';
  const nodes = [
    { say: 'P', no: pick(['Hvordan var dagen din?', 'Hva har du gjort i dag?', 'Fortell! Hvordan har dagen vært?']), es: '¿Cómo estuvo tu día?' },
    { w: { es: d.length ? 'Contale qué hiciste hoy (en pasado: jobbet, handlet, søkte…).' : 'Contale cómo estuvo tu día (fin, rolig, lang…).', acc: [model],
      kw: d.length ? [verbs.concat(['var', 'gikk', 'jobbet', 'handlet', 'lagde', 'søkte', 'snakket', 'møtte', 'spiste', 'kjøpte'])] : [['fin', 'bra', 'grei', 'rolig', 'lang', 'slitsom', 'kjedelig', 'god']], model } },
    { say: 'P', no: pick(['Så bra! Jeg er stolt av deg.', 'Høres ut som en fin dag!', 'Du har vært flink i dag!']), es: pick(['¡Qué bien! Estoy orgulloso/a de vos.', '¡Suena a un lindo día!', '¡Hoy estuviste bárbaro/a!']) }
  ];
  const topic = D.PTALK[S.ptopic % D.PTALK.length]; S.ptopic++;
  if (S.t < 720) nodes.splice(0, 3,
    { say: 'P', no: pick(['God morgen! Har du sovet godt?', 'God morgen, du! Har du sovet godt?']), es: '¡Buen día! ¿Dormiste bien?' },
    { ch: [{ no: 'Ja, takk! Og du?', es: '¡Sí, gracias! ¿Y vos?', ok: 1 }, { no: 'Nei, jeg sov dårlig. Og du?', es: 'No, dormí mal. ¿Y vos?', ok: 1 }, { no: 'Ja, jeg sover nå.', es: 'Sí, estoy durmiendo ahora.', ok: 0, why: '«Sover nå» = estoy durmiendo ahora. Usá pasado: «sov».' }] },
    { say: 'P', no: 'Jeg også. Hva skal du gjøre i dag?', es: 'Yo también. ¿Qué vas a hacer hoy?' },
    { w: { es: 'Contale un plan para hoy (Jeg skal… = voy a…).', acc: [], kw: [['jeg skal', 'skal jeg', 'jeg må', 'jeg vil', 'i dag']], model: 'I dag skal jeg handle og lage middag.' } });
  const r = await dialog({ title: S.pname, sub: 'tu pareja', e: P().e, nodes: nodes.concat(topic) });
  rel('P', 5 + r.ok - r.bad); S.mood = clamp(S.mood + 8); advance(20); save(); render();
}

/* ---------- súper ---------- */
let cart = {}, sec = 'meieri';
function openShop() {
  cart = {}; sec = 'meieri';
  $('#shop').classList.remove('hidden'); drawShop();
}
function cartTotal() { return Object.entries(cart).reduce((s, [id, n]) => s + price(D.PRODUCTS.find(p => p.id === id)) * n, 0); }
function drawShop() {
  const L = $('#shop'); L.innerHTML = '';
  const tot = cartTotal(), n = Object.values(cart).reduce((a, b) => a + b, 0);
  const list = S.req ? h('div', { class: 'slist' }, h('b', {}, '📝 Handleliste'), S.req.items.map(id => { const p = D.PRODUCTS.find(x => x.id === id); const got = cart[id] || FRIDGE_HAS(id); return h('span', { class: 'li' + (got ? ' got' : '') }, (got ? '✓ ' : '◻︎ ') + p.no); })) : null;
  L.append(h('div', { class: 'dhead' }, h('span', { class: 'de' }, '🛒'), h('div', { class: 'dti' }, h('b', {}, 'Matbua'), h('small', {}, 'Tenés ' + Math.round(S.kr) + ' kr · los carteles están en noruego')),
    h('button', { class: 'mini', onclick: () => { L.classList.add('hidden'); } }, '✕ Salir')));
  const body = h('div', { class: 'sbody' });
  if (list) body.append(list);
  body.append(h('div', { class: 'tabs' }, D.SECTIONS.map(([k, no, e]) => h('button', { class: 'tab' + (k === sec ? ' on' : ''), onclick: () => { sec = k; drawShop(); } }, e + ' ' + no))));
  const grid = h('div', { class: 'prods' });
  for (const p of D.PRODUCTS.filter(p => p.s === sec)) {
    const q = cart[p.id] || 0, off = p.id === offer();
    grid.append(h('div', { class: 'prod' + (q ? ' in' : '') },
      off ? h('span', { class: 'tilbud' }, 'Tilbud!') : null,
      h('div', { class: 'pe' }, p.e), h('b', {}, p.no), S.lvl === 1 ? h('small', {}, p.es) : null,
      h('div', { class: 'pp' }, off ? h('s', {}, p.p + ' kr') : null, ' ' + price(p) + ' kr'),
      h('div', { class: 'pq' }, h('button', { class: 'mini', onclick: () => { if (q) { cart[p.id] = q - 1; if (!cart[p.id]) delete cart[p.id]; drawShop(); } } }, '−'), h('span', {}, q), h('button', { class: 'mini', onclick: () => { cart[p.id] = Math.min(5, q + 1); drawShop(); } }, '+'))));
  }
  body.append(grid);
  L.append(body, h('div', { class: 'sfoot' }, h('div', {}, '🧺 ' + n + ' · ', h('b', {}, tot + ' kr')), h('button', { class: 'btn', disabled: !n, onclick: checkout }, 'Til kassen ▸')));
}
async function checkout() {
  const tot = cartTotal(); $('#shop').classList.add('hidden');
  const nodes = [{ nar: 'Hacés la fila en la caja. Hay música navideña de fondo.' },
    { say: 'kasse', no: pick(['Hei! Trenger du pose?', 'Hei hei! Skal du ha pose?']), es: '¡Hola! ¿Necesitás bolsa?', hide: 2 },
    { ch: [{ no: 'Ja, takk.', es: 'Sí, gracias.', ok: 1, fx: () => { S.flags.pose = 1; } }, { no: 'Nei takk, jeg har handlenett.', es: 'No, gracias, traje bolsa.', ok: 1 }, { no: 'Jeg trenger ikke deg.', es: 'No te necesito.', ok: 0, why: '¡Ups! Le dijiste al cajero que no lo necesitás a ÉL.' }] }];
  if (S.lvl >= 2 && Math.random() < 0.5) nodes.push({ say: 'kasse', no: 'Har du medlemskort?', es: '¿Tenés tarjeta de socio?', hide: 2 }, { ch: [{ no: 'Nei, det har jeg ikke.', es: 'No, no tengo.', ok: 1 }, { no: 'Ja, jeg er medlem av kortet.', es: 'Sí, soy socio de la tarjeta.', ok: 0, why: 'No tiene sentido. Si no tenés: «Nei, det har jeg ikke».' }] });
  const pose = 3;
  nodes.push(res => {
    const total = tot + (S.flags.pose ? pose : 0); S.flags.pose = 0; res.v.total = total;
    return [{ say: 'kasse', no: 'Det blir ' + numNo(total) + ' kroner' + (total !== tot ? ', med pose.' : '.'), es: 'Son ' + total + ' coronas.', hide: 1 },
      { w: { es: 'Escribí el total que escuchaste (en números) para pagar con tarjeta.', num: total, ph: '000' } }];
  });
  nodes.push(res => {
    if (res.v.total > S.kr) return [{ say: 'kasse', no: 'Beklager, kortet ditt ble avvist. Har du et annet kort?', es: 'Disculpá, tu tarjeta fue rechazada. ¿Tenés otra?' }, { nar: 'No te alcanza la plata. Dejás las cosas y salís con vergüenza. (Conseguí trabajo o gastá menos.)' }, { fx: r => { r.v.fail = 1; } }];
    return [{ say: 'kasse', no: Math.random() < 0.5 ? 'Vil du ha kvitteringen?' : 'Trenger du kvittering?', es: '¿Querés el ticket?', hide: 2 },
      { ch: [{ no: 'Nei takk, det går fint.', es: 'No, gracias, está bien.', ok: 1 }, { no: 'Ja, takk.', es: 'Sí, gracias.', ok: 1 }, { no: 'Ja, jeg er kvittering.', es: 'Sí, soy un ticket.', ok: 0, why: 'Jaja. Respondé «Ja, takk» o «Nei takk».' }] },
      { say: 'kasse', no: 'Ha en fin dag!', es: '¡Que tengas un lindo día!' },
      { w: { es: 'Respondé «Gracias, igualmente».', acc: ['takk i like måte', 'takk det samme', 'i like måte', 'takk du også', 'takk det samme til deg', 'takk i like maate'], kw: [['like måte', 'det samme', 'du også']], model: 'Takk, i like måte!' } }];
  });
  const r = await dialog({ title: 'Kassen', sub: 'Matbua', e: '🧑🏼‍💼', nodes });
  if (r.v.fail) { advance(15); render(); return; }
  S.kr -= r.v.total; addTx('Matbua', -r.v.total); sfx('coin');
  for (const [id, n] of Object.entries(cart)) S.fridge[id] = (S.fridge[id] || 0) + n;
  did('handlet', 'på Matbua'); S.flags.shopped = 1;
  if (S.req && S.req.items.every(FRIDGE_HAS)) {
    S.req = null; rel('P', 5); S.mood = clamp(S.mood + 4);
    setTimeout(() => { msg('P', pick(['Tusen takk for at du handlet! ❤️', 'Du er best! Takk for handlingen 😘', 'Supert, takk!']), '¡Mil gracias por hacer las compras!'); save(); render(); }, 1500);
  }
  cart = {}; advance(25); save(); render();
}

/* ---------- cocina y comida ---------- */
function openCook() {
  if (S.flags.komfyr === 'broken') return modal('🔌 La cocina no anda', [h('p', {}, 'Komfyren virker ikke. Llamá a Leif Elektro desde el 📱 Teléfono. Mientras tanto podés comer algo frío.')]);
  const L = h('div', { class: 'rlist' }, D.RECIPES.map(r => {
    const ok = canCook(r);
    return h('button', { class: 'recipe' + (ok ? '' : ' off'), onclick: () => { if (!ok) return toast('Te falta: ' + r.need.filter(x => !FRIDGE_HAS(x)).map(x => D.PRODUCTS.find(p => p.id === x).no).join(', ')); closeModal(); cook(r); } },
      h('span', { class: 're' }, r.e), h('span', {}, h('b', {}, r.no), h('small', {}, r.need.map(x => (FRIDGE_HAS(x) ? '✓ ' : '✗ ') + D.PRODUCTS.find(p => p.id === x).no).join(' · '))));
  }));
  modal('📖 Kokeboka', [h('p', { class: 'small' }, 'Elegí una receta. Las instrucciones están en noruego: elegí la acción correcta en cada paso.'), L]);
}
async function cook(r) {
  const keys = Object.keys(D.ACTIONS);
  const nodes = [{ nar: 'Te ponés el delantal. ' + r.es + '.' }];
  r.steps.forEach(([no, es, a], i) => {
    nodes.push({ say: { n: 'Steg ' + (i + 1), e: '📖' }, no, es });
    const wrong = sampleN(keys.filter(k => k !== a && !(a === 'kok' && k === 'vent') && !(a === 'vent' && k === 'kok') && !(a === 'krydre' && k === 'hell')), 3);
    nodes.push({ q: '¿Qué hacés?', done: '✓ ' + D.ACTIONS[a][0] + ' «' + D.ACTIONS[a][1] + '» = ' + D.ACTIONS[a][2], ch: shuffle([a].concat(wrong)).map(k => ({ icon: D.ACTIONS[k][0], ok: k === a ? 1 : 0, why: D.ACTIONS[k][0] + ' es «' + D.ACTIONS[k][1] + '». Fijate en el verbo del paso.' })) });
  });
  const ph = partnerHome();
  nodes.push(res => {
    const q = res.ok / Math.max(1, res.ok + res.bad);
    return ph ? [{ say: 'P', no: q > 0.8 ? 'Mmm! Dette smaker kjempegodt!' : q > 0.5 ? 'Det smaker godt! Litt rart, kanskje, men godt.' : 'Hmm… interessant. Men takk for at du lagde mat!', es: q > 0.8 ? '¡Mmm! ¡Esto está riquísimo!' : q > 0.5 ? 'Está rico. Un poco raro, quizás, pero rico.' : 'Mmm… interesante. ¡Pero gracias por cocinar!' },
      { ch: [{ no: 'Velbekomme!', es: '¡Buen provecho! (se dice al que te agradece la comida)', ok: 1 }, { no: 'Takk for maten!', es: 'Gracias por la comida', ok: 0, why: '«Takk for maten» lo dice quien comió. El que cocinó responde «Velbekomme!».' }, { no: 'God natt!', es: '¡Buenas noches!', ok: 0, why: 'Todavía no es hora de dormir.' }] }] : [{ nar: 'Comés tranquilo/a. Te salió bastante bien.' }];
  });
  const res = await dialog({ title: r.no, sub: 'Kokeboka', e: r.e, nodes });
  for (const id of r.need) S.fridge[id]--;
  for (const id of r.opt || []) if (FRIDGE_HAS(id)) S.fridge[id]--;
  S.food = clamp(S.food + r.food); S.mood = clamp(S.mood + 8);
  if (ph) { rel('P', 6); S.dinner[S.day] = true; }
  else if (S.t >= 900) S.dinner[S.day] = true;
  did('lagde', 'middag'); advance(40); save(); render();
}
function openEat() {
  const ok = D.SNACKS.filter(s => s.need.every(FRIDGE_HAS));
  const pizza = FRIDGE_HAS('pizza') && S.flags.komfyr !== 'broken';
  if (!ok.length && !pizza) return modal('🍽️ No hay nada para comer', [h('p', {}, 'La heladera está casi vacía. Andá a Matbua 🛒 o comé algo en el Kafé Måken.')]);
  modal('🍽️ ¿Qué comés?', [h('div', { class: 'rlist' }, ok.map(s => h('button', { class: 'recipe', onclick: () => { s.need.forEach(id => S.fridge[id]--); S.food = clamp(S.food + s.food); S.mood = clamp(S.mood + (s.mood || 2)); closeModal(); advance(15); toast('😋 ' + cap(s.no)); save(); render(); } }, h('span', { class: 're' }, D.PRODUCTS.find(p => p.id === s.need[0]).e), h('span', {}, h('b', {}, cap(s.no)), S.lvl === 1 ? h('small', {}, s.es) : null))),
    pizza ? h('button', { class: 'recipe', onclick: () => { S.fridge.pizza--; S.food = clamp(S.food + 45); S.mood = clamp(S.mood + 4); if (partnerHome() || S.t >= 900) S.dinner[S.day] = true; closeModal(); advance(25); toast('🍕 Frossenpizza i ovnen…'); save(); render(); } }, h('span', { class: 're' }, '🍕'), h('span', {}, h('b', {}, 'Frossenpizza'), h('small', {}, 'Cena rápida (cuenta como cena)'))) : null)]);
}
async function cafeEat() {
  const nodes = [
    { say: 'ingrid', no: 'Hei! Hva skal det være?', es: '¡Hola! ¿Qué va a ser?' },
    { w: { es: 'Pedí algo del menú (Jeg vil gjerne ha… / Kan jeg få…?).', model: 'Jeg vil gjerne ha en tomatsuppe, takk.', store: 'o', check: t => { const p = parseOrder(t); return Object.keys(p.items).length ? { g: p.typos ? 'close' : 'ok', fix: 'Jeg vil gjerne ha ' + orderText(p.items) + '.' } : { g: 'bad', fb: 'No entendí qué querés. Nombrá algo del menú.' }; } } },
    res => { const p = parseOrder(res.v.o || ''); let o = p.items; if (!Object.keys(o).length) o = { kaffe: 1 }; const tot = orderTotal(o); res.v.ord = o; res.v.tot = tot;
      return [{ say: 'ingrid', no: 'Så ' + orderText(o) + '. Det blir ' + numNo(tot) + ' kroner.', es: 'Entonces ' + orderText(o) + '. Son ' + tot + ' coronas.', hide: 1 }, { w: { es: '¿Cuánto pagás? Escribilo en números.', num: tot } },
        { say: 'ingrid', no: 'Takk! Vær så god. Velkommen igjen!', es: '¡Gracias! Acá tenés. ¡Volvé pronto!' }]; }
  ];
  const r = await dialog({ title: 'Kafé Måken', sub: 'como cliente', e: '☕', nodes, tools: menuBtn() });
  const tot = r.v.tot || 0; if (tot > S.kr) { toast('💳 Kortet ble avvist… no te alcanza.'); return; }
  S.kr -= tot; addTx('Kafé Måken', -tot);
  const food = Object.entries(r.v.ord || {}).reduce((s, [id, n]) => s + (['suppe', 'baguette'].includes(id) ? 35 : ['vaffel', 'kanelbolle', 'skolebolle', 'gulrotkake'].includes(id) ? 15 : 3) * n, 0);
  S.food = clamp(S.food + food); S.en = clamp(S.en + 6); S.mood = clamp(S.mood + 5); rel('ingrid', 2);
  did('spiste', 'på Kafé Måken'); advance(30); save(); render();
}
function menuBtn() {
  return h('button', { class: 'mini', onclick: () => modal('📋 Meny – Kafé Måken', [h('p', { class: 'small' }, 'Åpent tirsdag–søndag 08–17'), h('div', { class: 'menu' }, D.MENU.map(m => h('div', { class: 'mi' }, h('span', {}, m.e + ' ' + m.no), h('b', {}, m.p + ' kr'))))], true) }, '📋 Meny');
}

/* ---------- trabajo: postulaciones y entrevista ---------- */
async function apply(id) {
  const j = D.JOBS.find(x => x.id === id);
  const titles = { kafe: ['servitør', 'servitor'], hotell: ['resepsjonist'], lager: ['lagermedarbeider'], matbua: ['butikkmedarbeider'] }[id];
  const nodes = [
    { nar: 'Formulario de postulación de ' + j.firm + '. Todo en noruego: leé cada campo y completalo.' },
    { w: { lab: 'Fornavn og etternavn', es: 'nombre y apellido', any: true, store: 'navn' } },
    { w: { lab: 'Telefonnummer', es: 'número de teléfono (inventá uno)', any: true } },
    { w: { lab: 'Hvilken stilling søker du på?', es: '¿a qué puesto te postulás?', acc: titles, kw: [titles], model: cap(titles[0]) } },
    { w: { lab: 'Fortell kort om deg selv', es: 'contá brevemente sobre vos (1–2 frases)', pad: true, acc: [], kw: [['jeg'], ['heter', 'kommer', 'bor', 'har', 'er', 'liker', 'snakker', 'jobbet']], model: 'Jeg heter ' + S.name + ' og kommer fra Argentina. Jeg har jobbet på en restaurant.' } },
    { w: { lab: 'Når kan du begynne?', es: '¿cuándo podés empezar?', acc: ['i morgen', 'med en gang', 'nå', 'når som helst', 'straks'], kw: [['morgen', 'en gang', 'nå', 'når som helst', 'straks', 'snart', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag', 'søndag', 'uke']], model: 'Jeg kan begynne med en gang.' } },
    { nar: '✉️ Søknaden er sendt! (La postulación se envió.) Te van a responder por mensaje.' }
  ];
  await dialog({ title: 'Søknad: ' + j.title, sub: j.firm, e: j.e, nodes });
  S.apps[id] = 'sent'; did('søkte', 'jobb');
  if (id === 'kafe') sched(abs() + rnd(60, 120), 'invite');
  else sched(abs() + rnd(180, 600), id);
  advance(20); save(); render();
}
async function interview(a) {
  const late = abs() > a.T + 10;
  const nodes = [
    { nar: 'Ingrid te espera en una mesa junto a la ventana, con dos tazas y una libreta.' },
    { say: 'ingrid', no: 'Hei, velkommen! Du må være ' + S.name + '? Jeg er Ingrid. Sett deg!', es: '¡Hola, bienvenido/a! ¿Sos ' + S.name + '? Soy Ingrid. ¡Sentate!' },
    late ? { say: 'ingrid', no: 'Du er litt sen, men det går fint denne gangen.', es: 'Llegaste un poco tarde, pero por esta vez está bien.', fx: () => rel('ingrid', -5) } : null,
    late ? { ch: [{ no: 'Unnskyld, det skjer ikke igjen.', es: 'Perdón, no se va a repetir.', ok: 1 }, { no: 'Ja, jeg er sen.', es: 'Sí, soy tarde.', ok: 0, why: 'Mejor pedir perdón: «Unnskyld, det skjer ikke igjen».' }] } : null,
    { say: 'ingrid', no: 'Vil du ha noe å drikke? Kaffe eller te?', es: '¿Querés tomar algo? ¿Café o té?' },
    { ch: [{ no: 'Ja takk, gjerne en kaffe.', es: 'Sí, gracias, un café.', ok: 1 }, { no: 'Nei takk, det går bra.', es: 'No, gracias, estoy bien.', ok: 1 }, { no: 'Ja, jeg vil ha.', es: 'Sí, yo quiero tener.', ok: 0, why: '«Jeg vil ha» queda incompleto: ¿qué querés? Mejor «Ja takk, gjerne en kaffe».' }] },
    { say: 'ingrid', no: 'Fortell litt om deg selv.', es: 'Contame un poco sobre vos.' },
    { w: { es: 'Contale quién sos: nombre, de dónde venís, que te mudaste hace poco.', pad: true, acc: [], kw: [['jeg'], ['heter', 'kommer fra', 'bor', 'flyttet', 'er']], model: 'Jeg heter ' + S.name + ', jeg kommer fra Argentina, og jeg flyttet til Lysvik nylig.' } },
    { say: 'ingrid', no: 'Har du jobbet på kafé eller restaurant før?', es: '¿Trabajaste antes en un café o restaurante?' },
    { ch: [{ no: 'Ja, jeg jobbet på en restaurant i tre år.', es: 'Sí, trabajé tres años en un restaurante.', ok: 1 }, { no: 'Nei, men jeg lærer fort.', es: 'No, pero aprendo rápido.', ok: 1 }, { no: 'Ja, jeg jobber på restaurant i morgen.', es: 'Sí, trabajo en un restaurante mañana.', ok: 0, why: 'Te pregunta por el pasado («har du jobbet… før?»). Usá pasado: «jobbet».' }] },
    { say: 'ingrid', no: 'Hvorfor vil du jobbe hos oss?', es: '¿Por qué querés trabajar con nosotros?' },
    { w: { es: 'Decí por qué: te gusta trabajar con gente, el café, querés practicar noruego… (Fordi… = porque…)', pad: true, acc: [], kw: [['liker', 'vil', 'fordi', 'hyggelig', 'lære', 'øve', 'mennesker', 'folk', 'kaffe', 'trives', 'elsker']], model: 'Fordi jeg liker å jobbe med mennesker, og jeg vil lære mer norsk.' } },
    { say: 'ingrid', no: 'Vi har mye å gjøre i helgene. Kan du jobbe på lørdager?', es: 'Los fines de semana hay mucho trabajo. ¿Podés trabajar los sábados?' },
    { ch: [{ no: 'Ja, det kan jeg.', es: 'Sí, puedo.', ok: 1 }, { no: 'Ja, jeg kan ikke.', es: 'Sí, no puedo.', ok: 0, why: '«Ja» + «kan ikke» se contradicen.' }, { no: 'Lørdag er en dag.', es: 'El sábado es un día.', ok: 0, why: 'Verdad, pero no responde la pregunta.' }] },
    { say: 'ingrid', no: 'Arbeidstiden er fra ti til tre, og timelønnen er hundre og åttifem kroner.', es: '', hide: 1 },
    { q: '¿Qué te dijo Ingrid?', ch: [{ es: 'Horario de 10 a 15, y pagan 185 kr la hora.', ok: 1 }, { es: 'Horario de 10 a 13, y pagan 158 kr la hora.', ok: 0, why: '«Tre» = tres (15 h). «Hundre og åttifem» = 185.' }, { es: 'Horario de 2 a 3, y pagan 185 kr por día.', ok: 0, why: '«Fra ti til tre» = de diez a tres. «Timelønn» = sueldo por hora.' }] },
    { say: 'ingrid', no: 'Har du noen spørsmål til meg?', es: '¿Tenés alguna pregunta para mí?' },
    { q: 'Hacé una pregunta (¡ojo con el orden de las palabras!)', ch: [{ no: 'Når kan jeg begynne?', es: '¿Cuándo puedo empezar?', ok: 1 }, { no: 'Hva skal jeg ha på meg på jobb?', es: '¿Qué me pongo para trabajar?', ok: 1 }, { no: 'Når jeg kan begynne?', es: '¿Cuándo yo puedo empezar?', ok: 0, why: 'En las preguntas el verbo va antes del sujeto: «Når KAN JEG begynne?»' }] },
    res => {
      const good = res.ok / Math.max(1, res.ok + res.bad) >= 0.55;
      return [{ say: 'ingrid', no: good ? 'Du virker veldig flink. Jeg vil gjerne ansette deg! Du kan begynne denne uka.' : 'Takk. Norsken din er ikke perfekt ennå, men jeg liker deg. Vi prøver med en prøveperiode!', es: good ? 'Parecés muy capaz. ¡Me gustaría contratarte! Podés empezar esta semana.' : 'Gracias. Tu noruego todavía no es perfecto, pero me caés bien. ¡Probemos con un período de prueba!' },
        { say: 'ingrid', no: 'Du jobber onsdag, fredag og lørdag, fra ti til tre. Velkommen på laget!', es: 'Trabajás miércoles, viernes y sábado, de 10 a 15. ¡Bienvenido/a al equipo!' },
        { w: { es: 'Agradecé y decí «nos vemos el miércoles» (Vi ses på onsdag).', acc: ['tusen takk vi ses på onsdag', 'takk vi ses på onsdag', 'tusen takk vi ses', 'takk vi ses'], kw: [['takk']], model: 'Tusen takk! Vi ses på onsdag.' } }];
    }
  ].filter(Boolean);
  const r = await dialog({ title: 'Jobbintervju', sub: 'Kafé Måken · Ingrid', e: '👩🏼‍🍳', nodes });
  a.done = true; S.apps.kafe = 'hired'; S.met.ingrid = true; S.contacts.ingrid = 1;
  S.job = { id: 'kafe', firm: 'Kafé Måken', role: 'servitør', wage: 185, start: S.day + 1, shifts: [{ wd: 2, f: 600, t: 900 }, { wd: 4, f: 600, t: 900 }, { wd: 5, f: 600, t: 900 }] };
  S.chap = 2; rel('ingrid', 10 + r.ok); did('var', 'på jobbintervju'); S.mood = clamp(S.mood + 12);
  advance(45); sfx('win');
  modal('🎉 ¡Tenés trabajo!', [h('p', { class: 'no' }, 'Servitør på Kafé Måken'), h('p', {}, 'Miércoles, viernes y sábado de 10 a 15 · 185 kr la hora. Mirá tus turnos en 📱 → Kalender.'), h('p', { class: 'small' }, 'Capítulo 2: la rutina. Ahora la vida se complica un poco más.')]);
  if (!S.fired.ch2) { S.fired.ch2 = 1; sched(at(4, 540), 'bill1'); sched(at(6, 1080), 'turInvite'); sched(at(8, 450), 'komfyr'); sched(at(10, 420), 'syk'); sched(at(13, 600), 'ch3'); fixPastSched(); }
  save(); render();
}
function fixPastSched() { const now = abs(); S.sched.forEach(e => { if (e.T < now) e.T = now + 30; }); }

/* ---------- turno de camarero ---------- */
async function shift(sh) {
  const late = S.t > sh.f + 5;
  const hours = (sh.t - sh.f) / 60, nCust = 4 + S.lvl + (S.shifts >= 3 ? 1 : 0);
  const cats = D.CUSTOMERS.slice();
  const nodes = [];
  const first = !S.met.ahmed;
  nodes.push({ nar: '☕ Te ponés el delantal. Turno de ' + hm(sh.f) + ' a ' + hm(sh.t) + '. Tocá «📋 Meny» si querés ver los precios.' });
  if (late) nodes.push({ say: 'ingrid', no: 'Du er sen! Skiftet begynte klokka ' + HN(sh.f / 60 | 0) + '.', es: '¡Llegás tarde! El turno empezaba a las ' + hm(sh.f) + '.', fx: () => rel('ingrid', -6) },
    { ch: [{ no: 'Unnskyld, det skjer ikke igjen.', es: 'Perdón, no se repite.', ok: 1 }, { no: 'Ja, klokka er sen.', es: 'Sí, el reloj es tarde.', ok: 0, why: 'Pedí perdón: «Unnskyld, det skjer ikke igjen».' }] });
  if (first) nodes.push(
    { say: 'ahmed', no: 'Hei! Jeg er Ahmed. Jeg kom til Norge for tre år siden. Du er den nye, sant?', es: '¡Hola! Soy Ahmed. Llegué a Noruega hace tres años. Vos sos el/la nuevo/a, ¿no?' },
    { ch: [{ no: 'Ja, det er min første dag.', es: 'Sí, es mi primer día.', ok: 1 }, { no: 'Ja, jeg er tre år.', es: 'Sí, tengo tres años.', ok: 0, why: '«For tre år siden» = hace tres años (habla de él).' }] },
    { say: 'ahmed', no: 'Ikke vær nervøs. Hvis du ikke forstår en kunde, si bare: «Unnskyld, kan du gjenta?»', es: 'No te pongas nervioso/a. Si no entendés a un cliente, decí: «Perdón, ¿podés repetir?»' },
    { w: { es: 'Practicalo: «Perdón, ¿podés repetir?»', acc: ['unnskyld kan du gjenta', 'unnskyld kan du gjenta det'], kw: [['unnskyld'], ['gjenta']], model: 'Unnskyld, kan du gjenta?' } },
    { fx: () => { S.met.ahmed = true; S.contacts.ahmed = 1; } });
  const bossAt = new Set(sampleN([...Array(nCust).keys()].slice(1), S.lvl >= 2 ? 2 : 1));
  const evAt = S.shifts >= 1 ? rnd(1, nCust - 1) : -1;
  for (let i = 0; i < nCust; i++) {
    if (i === evAt) nodes.push(() => shiftEvent());
    if (bossAt.has(i)) nodes.push(() => { const b = pick(D.BOSS_TASKS); return [{ say: 'ingrid', no: b.no, es: b.es, hide: 2 }, { q: '¿Qué te pidió Ingrid?', done: '✓ ' + b.es, ch: shuffle([b.a].concat(sampleN(D.BOSS_ICONS.filter(x => x !== b.a), 3))).map(ic => ({ icon: ic, ok: ic === b.a ? 1 : 0, why: 'No era eso. Escuchá otra vez (🔊).' })) }]; });
    nodes.push(res => customer(res, cats.splice(rnd(0, cats.length - 1), 1)[0], i));
  }
  nodes.push(res => {
    const q = res.ok / Math.max(1, res.ok + res.bad);
    return [{ say: 'ingrid', no: q > 0.8 ? 'Kjempebra jobba i dag! Kundene var fornøyde.' : q > 0.55 ? 'Bra jobba! Det går bedre og bedre.' : 'Takk for i dag. Du må lytte litt bedre til bestillingene, ok?', es: q > 0.8 ? '¡Excelente trabajo hoy! Los clientes quedaron contentos.' : q > 0.55 ? '¡Buen trabajo! Cada vez mejor.' : 'Gracias por hoy. Tenés que escuchar mejor los pedidos, ¿sí?' },
      S.shifts === 3 ? { say: 'ingrid', no: 'Forresten: kan vi ta en liten prat etter neste skift?', es: 'Por cierto: ¿podemos charlar un rato después del próximo turno?' } : null,
      { ch: [{ no: 'Takk for i dag! Ha det!', es: '¡Gracias por hoy! ¡Chau!', ok: 1 }, { no: 'Takk for maten!', es: 'Gracias por la comida', ok: 0, why: '«Takk for maten» es después de comer. Al irte del trabajo: «Takk for i dag!»' }] }].filter(Boolean);
  });
  const tips = { v: 0 };
  const ctxTools = menuBtn();
  const r = await dialog({ title: 'Skift på Kafé Måken', sub: 'Propinas: 0 kr', e: '☕', nodes, tools: ctxTools, end: 'Terminar el turno ▸', _tips: tips });
  const wage = Math.round(hours * S.job.wage), tip = r.v.tips || 0;
  S.kr += wage + tip; addTx('Lønn Kafé Måken (' + hours + ' t)', wage); if (tip) addTx('Tips', tip);
  const q = r.ok / Math.max(1, r.ok + r.bad);
  S.perf.push(+q.toFixed(2)); S.shifts++; S.shiftLog[S.day] = 'ok';
  rel('ingrid', q > 0.8 ? 6 : q > 0.55 ? 3 : -3); S.mood = clamp(S.mood + (q > 0.6 ? 6 : -4));
  did('jobbet', 'på kafeen');
  const until = at(S.day, sh.t) - abs(); advance(Math.max(30, until), { work: true }); sfx('coin');
  if (S.shifts >= 4 && !S.flags.bossTalk) { S.flags.bossTalk = 1; await bossTalk(); }
  modal('💰 Fin del turno', [h('div', { class: 'sumgrid' }, h('div', {}, h('b', {}, wage + ' kr'), h('small', {}, 'sueldo (' + hours + ' h × ' + S.job.wage + ')')), h('div', {}, h('b', {}, tip + ' kr'), h('small', {}, 'propinas')), h('div', {}, h('b', {}, Math.round(q * 100) + '%'), h('small', {}, 'pedidos bien'))),
    h('p', { class: 'small' }, 'En la vida real te pagan una vez por mes; acá, al final de cada turno.')]);
  save(); render();
}
function customer(res, c, i) {
  const [name, e] = c, who = { n: name, e };
  const nItems = Math.min(3, 1 + (S.lvl >= 2 ? rnd(0, 1) : 0) + (S.lvl >= 3 || S.shifts >= 2 ? rnd(0, 1) : 0));
  const o = {};
  for (const it of sampleN(D.MENU, nItems)) o[it.id] = Math.random() < (S.lvl === 1 ? 0.15 : 0.3) ? 2 : 1;
  let say_ = pick(['Hei! Jeg vil gjerne ha ', 'Hei, kan jeg få ', 'Hallo! Jeg tar ', 'God dag! Vi tar ']) + orderText(o, S.lvl >= 2 && Math.random() < 0.5 ? 1 : 0) + ', takk.';
  let final = Object.assign({}, o);
  if (S.lvl >= 2 && Math.random() < (S.lvl === 3 ? 0.45 : 0.25)) {
    const ks = Object.keys(o), old = pick(ks), nu = pick(D.MENU.filter(m => !o[m.id]));
    if (nu) { const n = final[old]; delete final[old]; final[nu.id] = n; say_ += ' Nei, forresten – ikke ' + itemById(old).no + ', men ' + nu.no + '.'; }
  }
  let mod = null;
  if (S.lvl >= 3 && Math.random() < 0.35) {
    const DEF_ = { kaffe: 'kaffen', latte: 'latten', cappuccino: 'cappuccinoen', te: 'teen', kakao: 'kakaoen' };
    const drinks = Object.keys(final).filter(id => DEF_[id]);
    if (drinks.length) { mod = pick(D.MODS); say_ += ' Og ' + DEF_[pick(drinks)] + ' ' + mod.no + ', takk.'; }
  }
  const tot = orderTotal(final), bad0 = { v: 0 };
  const nodes = [
    { fx: r => { bad0.v = r.bad; } },
    { say: who, no: say_, es: 'Pide: ' + Object.entries(final).map(([id, n]) => n + '× ' + itemById(id).no).join(', ') + (mod ? ' (' + mod.es + ')' : ''), hide: 2 },
    { w: { es: 'Anotá el pedido en la libreta (cantidad + producto).', pad: true, ph: 'f.eks. 2 kaffe og en vaffel', model: orderText(final) + (mod ? ' ' + mod.no : ''),
      check: t => {
        const p = parseOrder(t), want = final, keys = new Set(Object.keys(want).concat(Object.keys(p.items)));
        const miss = [], extra = [];
        for (const k of keys) { const a = p.items[k] || 0, b = want[k] || 0; if (a < b) miss.push((b - a) + '× ' + itemById(k).no); if (a > b) extra.push((a - b) + '× ' + itemById(k).no); }
        const modOK = !mod || fold(t).includes(fold(mod.kw));
        if (!miss.length && !extra.length && modOK) return { g: p.typos ? 'close' : 'ok', fix: orderText(final) + (mod ? ' ' + mod.no : ''), fb: '¡Pedido correcto!' };
        return { g: 'bad', fb: [miss.length ? 'Falta: ' + miss.join(', ') + '.' : '', extra.length ? 'Sobra: ' + extra.join(', ') + '.' : '', !modOK ? 'Te faltó anotar: ' + mod.no + '.' : ''].join(' ').trim() };
      } } },
    { say: who, no: pick(['Hva blir det?', 'Hvor mye blir det?', 'Hva koster det?']), es: '¿Cuánto es?' },
    { w: { es: 'Calculá el total con el 📋 Meny y escribilo en números.', num: tot, ph: 'kr' } },
    { me: 'Det blir ' + numNo(tot) + ' kroner.' }
  ];
  const talk_ = D.CAFE_TALK.filter(x => x.l <= S.lvl + 1);
  if (Math.random() < 0.6) {
    const t = pick(talk_);
    nodes.push({ say: who, no: t.q, es: t.es, hide: 2 });
    nodes.push(t.ch ? { ch: t.ch } : { w: t.w });
  }
  nodes.push({ fx: r => { const errs = r.bad - bad0.v, tip = Math.max(0, (errs ? 12 - errs * 6 : 20) + rnd(0, 12)); r.v.tips = (r.v.tips || 0) + tip; const sub = $('#dsub'); if (sub) sub.textContent = 'Propinas: ' + r.v.tips + ' kr · cliente ' + (i + 1); } },
    { say: who, no: pick(['Tusen takk!', 'Takk skal du ha!', 'Takk, ha en fin dag!', 'Takk! Så hyggelig her.']), es: '¡Gracias!' });
  return nodes;
}
async function bossTalk() {
  const avg = S.perf.reduce((a, b) => a + b, 0) / Math.max(1, S.perf.length);
  const nodes = [
    { say: 'ingrid', no: 'Har du fem minutter? Jeg vil gjerne snakke litt med deg.', es: '¿Tenés cinco minutos? Me gustaría hablar un poco con vos.' },
    { ch: [{ no: 'Ja, selvfølgelig.', es: 'Sí, claro.', ok: 1 }, { no: 'Nei, jeg har fem minutter.', es: 'No, tengo cinco minutos.', ok: 0, why: '«Nei» + «har fem minutter» no tiene sentido.' }] },
    { say: 'ingrid', no: avg > 0.7 ? 'Du har gjort en veldig god jobb. Kundene liker deg, og norsken din blir bedre hver uke.' : 'Du jobber hardt, og det setter jeg pris på. Men noen ganger blir bestillingene feil. Du må spørre hvis du ikke forstår.', es: '', hide: 1 },
    { q: '¿Qué te dijo?', ch: avg > 0.7 ? [{ es: 'Que hacés muy buen trabajo, a los clientes les caés bien y tu noruego mejora cada semana.', ok: 1 }, { es: 'Que los clientes se quejan de vos.', ok: 0, why: '«Kundene liker deg» = los clientes te quieren.' }]
      : [{ es: 'Que trabajás mucho y lo valora, pero a veces los pedidos salen mal: si no entendés, preguntá.', ok: 1 }, { es: 'Que te va a despedir.', ok: 0, why: 'No. «Setter pris på» = valora. Te pide que preguntes si no entendés.' }] },
    { say: 'ingrid', no: 'Vi trenger noen på søndager også. Kan du jobbe søndag fra elleve til fire?', es: 'También necesitamos a alguien los domingos. ¿Podés trabajar el domingo de 11 a 16?' },
    { q: 'Vos decidís: ¿aceptás el domingo?', ch: [
      { no: 'Ja, det kan jeg gjerne.', es: 'Sí, con gusto.', ok: 1, fx: () => { S.job.shifts.push({ wd: 6, f: 660, t: 960 }); S.flags.sunday = 1; rel('ingrid', 6); } },
      { no: 'Dessverre, søndag er familiedag for oss.', es: 'Lamentablemente, el domingo es día de familia para nosotros.', ok: 1, fx: () => { rel('P', 5); } }] },
    res => [{ say: 'ingrid', no: S.flags.sunday ? 'Supert, tusen takk!' : 'Det forstår jeg godt. Familien er viktig.', es: S.flags.sunday ? '¡Genial, mil gracias!' : 'Lo entiendo perfectamente. La familia es importante.' },
      avg > 0.55 ? { say: 'ingrid', no: 'Og en ting til: fra neste uke får du hundre og nittifem kroner timen.', es: '', hide: 1, fx: () => { S.job.wage = 195; } } : { say: 'ingrid', no: 'Vi tar en ny prat om lønn om en måned.', es: 'Volvemos a hablar de sueldo en un mes.' },
      avg > 0.55 ? { q: '¿Qué cambia?', ch: [{ es: 'Desde la semana que viene te pagan 195 kr la hora.', ok: 1 }, { es: 'Desde la semana que viene trabajás 9 horas más.', ok: 0, why: '«Hundre og nittifem kroner timen» = 195 kr por hora.' }] } : null,
      avg > 0.55 ? { w: { es: 'Agradecé con alegría.', acc: ['så fint tusen takk', 'tusen takk', 'så hyggelig tusen takk', 'tusen hjertelig takk'], kw: [['takk']], model: 'Så fint! Tusen takk!' } } : null].filter(Boolean)
  ];
  await dialog({ title: 'En prat med sjefen', sub: 'Ingrid', e: '👩🏼‍🍳', nodes });
  advance(15);
}

/* ---------- llamadas ---------- */
const CALLS = {
  leif: () => S.flags.komfyr === 'broken' && !S.appts.some(a => a.k === 'elektriker' && !a.done) ? [
    { say: 'leif', no: 'Leif Elektro, Leif her.', es: 'Leif Elektro, habla Leif.' },
    { w: { es: 'Saludá y decí que la cocina no funciona.', acc: ['hei komfyren min virker ikke', 'hei komfyren virker ikke', 'komfyren virker ikke', 'hei komfyren fungerer ikke', 'hei jeg heter ' + S.name + ' komfyren virker ikke'], kw: [['komfyr', 'komfyren', 'komfyren min'], ['ikke']], model: 'Hei! Komfyren min virker ikke.' } },
    { say: 'leif', no: 'Å, det var kjedelig. Hva er adressen?', es: 'Uf, qué macana. ¿Cuál es la dirección?' },
    { w: { es: 'Decí tu dirección (está en el cartel de tu casa).', acc: ['fjordveien 12', 'det er fjordveien 12', 'adressen er fjordveien 12', 'fjordveien tolv', 'det er fjordveien tolv'], kw: [['fjordveien'], ['12', 'tolv']], model: 'Det er Fjordveien 12.' } },
    { say: 'leif', no: 'Jeg kan komme i morgen tidlig, mellom åtte og ti. Passer det?', es: 'Puedo ir mañana temprano, entre las 8 y las 10. ¿Te sirve?', hide: 1 },
    { ch: [{ no: 'Ja, i morgen mellom åtte og ti passer fint.', es: 'Sí, mañana entre 8 y 10 me viene bien.', ok: 1 }, { no: 'Ja, i dag klokka ti passer fint.', es: 'Sí, hoy a las 10 me viene bien.', ok: 0, why: 'Dijo «i morgen» (mañana), entre «åtte og ti» (8 y 10).' }, { no: 'Ja, mellom ti og tolv.', es: 'Sí, entre 10 y 12.', ok: 0, why: 'Escuchá de nuevo: «mellom åtte og ti».' }] },
    { say: 'leif', no: 'Flott, da ses vi i morgen. Ha det!', es: '¡Genial, nos vemos mañana! ¡Chau!', fx: () => addAppt({ k: 'elektriker', T: at(S.day + 1, 480), end: at(S.day + 1, 600), place: 'hjem', no: 'Elektrikeren kommer (8–10)', es: 'Viene el electricista (entre 8 y 10)' }) },
    { ch: [{ no: 'Ha det bra, takk!', es: '¡Chau, gracias!', ok: 1 }, { no: 'God natt!', es: '¡Buenas noches!', ok: 0, why: 'Es de día: «Ha det bra!».' }] }
  ] : null,
  lege: () => S.sick && S.day <= S.sick.to && S.flags.legeFor !== S.sick.from ? (() => {
    const today = S.t < 720, T = today ? at(S.day, 795) : at(S.day + 1, 585), m = minOf(T);
    const opts = [hm(m), hm(m + 30), hm(m - 30), hm((m + 720) % 1440)];
    return [
      { say: 'hanne', no: 'Legekontoret, Hanne her. Hva kan jeg hjelpe deg med?', es: 'Consultorio, habla Hanne. ¿En qué te puedo ayudar?' },
      { w: { es: 'Decí que estás enfermo/a y querés pedir un turno (bestille time).', acc: ['jeg er syk og vil gjerne bestille en time', 'jeg vil gjerne bestille en time', 'jeg trenger en legetime', 'jeg er syk og trenger en time', 'hei jeg vil gjerne bestille time'], kw: [['time', 'legetime', 'lege', 'legen']], model: 'Hei! Jeg er syk og vil gjerne bestille en time.' } },
      { say: 'hanne', no: 'Hva er fødselsnummeret ditt?', es: '¿Cuál es tu número de identidad (fødselsnummer)?' },
      { ch: [{ no: 'Jeg har ikke fødselsnummer ennå, men jeg har D-nummer.', es: 'Todavía no tengo fødselsnummer, pero tengo número D (para recién llegados).', ok: 1 }, { no: 'Jeg er født i nummer tolv.', es: 'Nací en el número doce.', ok: 0, why: '«Fødselsnummer» es el número de identidad noruego. Los recién llegados suelen tener «D-nummer».' }] },
      { say: 'hanne', no: 'Det går fint. Hva er problemet?', es: 'Está bien. ¿Cuál es el problema?' },
      { w: { es: 'Contá tus síntomas: dolor de garganta (vondt i halsen) y fiebre (feber).', acc: ['jeg har vondt i halsen og feber', 'jeg har feber og vondt i halsen', 'jeg har vondt i halsen og jeg har feber'], kw: [['vondt', 'feber', 'halsen', 'syk', 'hoste']], model: 'Jeg har vondt i halsen og feber.' } },
      { say: 'hanne', no: 'Du kan få time ' + (today ? 'i dag' : 'i morgen') + ' ' + tidNo(m) + ' hos doktor Berg.', es: '', hide: 1 },
      { q: '¿A qué hora es el turno?', ch: opts.map((o, i) => ({ es: (today ? 'Hoy' : 'Mañana') + ' a las ' + o, ok: i === 0 ? 1 : 0, why: '«' + tidNo(m) + '» = ' + hm(m) + '. ¡Ojo con «halv» y «kvart»!' })) },
      { say: 'hanne', no: 'Passer det?', es: '¿Te sirve?' },
      { w: Object.assign({ es: 'Decí que sí.', model: 'Ja, det passer fint. Takk!' }, YES) },
      { fx: () => { S.flags.legeFor = S.sick.from; addAppt({ k: 'lege', T, end: T + 45, place: 'lege', no: 'Legetime hos doktor Berg', es: 'Turno con la doctora Berg' }); } }
    ];
  })() : null,
  ingrid: () => S.sick && S.day <= S.sick.to && todayShift() && !S.excused[S.day] && !S.shiftLog[S.day] ? [
    { say: 'ingrid', no: 'Kafé Måken, Ingrid.', es: 'Kafé Måken, habla Ingrid.' },
    { w: { es: 'Decí que estás enfermo/a y que hoy no podés ir a trabajar.', acc: ['jeg er syk og kan ikke komme på jobb i dag', 'hei jeg er syk i dag og kan ikke komme på jobb', 'jeg er syk og kan ikke jobbe i dag', 'hei det er ' + S.name + ' jeg er syk og kan ikke komme i dag'], kw: [['syk'], ['ikke']], model: 'Hei, det er ' + S.name + '. Jeg er syk og kan ikke komme på jobb i dag.' } },
    { say: 'ingrid', no: 'Å nei, stakkars deg! God bedring. Husk å sende meg en egenmelding.', es: '', hide: 1 },
    { q: '¿Qué te pidió?', ch: [{ es: 'Que le mandes una «egenmelding» (tu propia declaración de que estás enfermo/a).', ok: 1 }, { es: 'Que le mandes un mensaje cuando estés en camino.', ok: 0, why: '«Egenmelding» = el aviso de enfermedad que hace uno mismo (sin médico), por unos días.' }, { es: 'Que vengas igual a la tarde.', ok: 0, why: 'Te dijo «God bedring» = que te mejores.' }] },
    { ch: [{ no: 'Takk, det skal jeg gjøre.', es: 'Gracias, lo voy a hacer.', ok: 1, fx: () => { S.excused[S.day] = true; rel('ingrid', 4); } }, { no: 'God bedring til deg også!', es: '¡Que te mejores vos también!', ok: 0, why: 'La enferma no es ella 😅' }] }
  ] : null
};
async function call(k) {
  closePhone();
  const who = whoOf(k === 'leif' ? 'leif' : k === 'lege' ? 'hanne' : k);
  const nodes = (CALLS[k] && CALLS[k]()) || [{ say: k === 'lege' ? 'hanne' : k, no: k === 'lege' ? 'Legekontoret, Hanne her. Ring oss hvis du blir syk!' : k === 'leif' ? 'Leif Elektro. Ring hvis noe slutter å virke!' : pick(['Hei! Hva skjer?', 'Hei, så hyggelig at du ringer!']), es: k === 'lege' ? 'Llamanos si te enfermás.' : k === 'leif' ? 'Llamá si algo deja de funcionar.' : '¡Hola! ¿Qué onda?' }];
  const r = await dialog({ title: '📞 ' + thWho(k).n, sub: 'llamada', e: who.e, nodes });
  advance(8); save(); render();
}

/* ---------- citas ---------- */
async function startAppt(a) {
  if (a.k === 'intervju') return interview(a);
  if (a.k === 'elektriker') return elecVisit(a);
  if (a.k === 'lege') return doctor(a);
  if (a.k === 'tur') return tur(a);
}
async function elecVisit(a) {
  await dialog({ title: 'Elektrikeren', sub: 'Leif Elektro', e: '👷🏻‍♂️', nodes: [
    { nar: '🔔 Ding-dong. Leif está en la puerta con una caja de herramientas y nieve en las botas.' },
    { say: 'leif', no: 'Hei! Leif fra Leif Elektro. Hvor er komfyren?', es: '¡Hola! Leif, de Leif Elektro. ¿Dónde está la cocina?' },
    { ch: [{ no: 'Den står på kjøkkenet. Kom inn!', es: 'Está en la cocina. ¡Pasá!', ok: 1 }, { no: 'Jeg står på kjøkkenet.', es: 'Yo estoy parado/a en la cocina.', ok: 0, why: 'Te pregunta dónde está LA cocina (komfyren): «Den står…».' }] },
    { nar: 'Diez minutos después…' },
    { say: 'leif', no: 'Sikringen var gått. Nå virker den igjen. Men ikke bruk komfyren og vaskemaskinen samtidig.', es: '', hide: 1 },
    { q: '¿Qué te aconsejó Leif?', ch: [{ es: 'No usar la cocina y el lavarropas al mismo tiempo (saltaba el fusible).', ok: 1 }, { es: 'Comprar una cocina nueva.', ok: 0, why: '«Nå virker den igjen» = ahora funciona de nuevo.' }, { es: 'Lavar la cocina con la máquina.', ok: 0, why: '«Samtidig» = al mismo tiempo.' }] },
    { say: 'leif', no: 'Regningen kommer på e-post. Det blir ni hundre og femti kroner.', es: '', hide: 1 },
    { w: { es: '¿Cuánto vas a pagar? Escribilo en números.', num: 950 } },
    { w: { es: 'Agradecé la ayuda (takk for hjelpen).', acc: ['tusen takk for hjelpen', 'takk for hjelpen', 'mange takk for hjelpen'], kw: [['takk']], model: 'Tusen takk for hjelpen!' } }
  ] });
  a.done = true; S.flags.komfyr = 'ok'; addBill({ from: 'Leif Elektro', no: 'Reparasjon komfyr', amount: 950, due: S.day + 10 });
  msg('leif', 'Faktura: Reparasjon av komfyr, 950 kr. Forfallsdato om ti dager. Takk for oppdraget!', 'Factura: reparación de cocina, 950 kr. Vence en diez días.', { contact: true });
  did('fikk', 'besøk av elektrikeren'); advance(30); save(); render();
}
async function doctor(a) {
  await dialog({ title: 'Legetime', sub: 'Doktor Berg', e: '👩🏽‍⚕️', nodes: [
    { nar: 'Sala de espera. Revistas viejas, una planta y una pantalla que dice tu número.' },
    { say: 'berg', no: 'Hei, kom inn og sett deg. Hva er problemet?', es: 'Hola, pasá y sentate. ¿Cuál es el problema?' },
    { w: { es: 'Contá tus síntomas.', acc: ['jeg har vondt i halsen og feber', 'jeg har feber og vondt i halsen'], kw: [['vondt', 'feber', 'halsen', 'hoste', 'syk']], model: 'Jeg har vondt i halsen og feber.' } },
    { say: 'berg', no: 'Hvor lenge har du hatt feber?', es: '¿Hace cuánto que tenés fiebre?' },
    { ch: [{ no: 'Siden i går kveld.', es: 'Desde anoche.', ok: 1 }, { no: 'I to timer siden.', es: 'En dos horas atrás.', ok: 0, why: '«Hace dos horas» = «for to timer siden».' }, { no: 'Neste uke.', es: 'La semana que viene.', ok: 0, why: 'Eso es futuro.' }] },
    { say: 'berg', no: 'Er du allergisk mot noen medisiner?', es: '¿Sos alérgico/a a algún medicamento?' },
    { ch: [{ no: 'Nei, ikke som jeg vet om.', es: 'No, que yo sepa.', ok: 1 }, { no: 'Ja, mot kaffe.', es: 'Sí, al café.', ok: 0, why: 'El café no es un medicamento 😄' }] },
    { say: 'berg', no: 'Åpne munnen og si «aaa».', es: 'Abrí la boca y decí «aaa».' },
    { ch: [{ no: 'Aaaa…', es: 'Aaaa…', ok: 1 }, { no: 'Ha det!', es: '¡Chau!', ok: 0, why: '¡No te vayas todavía!' }] },
    { say: 'berg', no: 'Det er en virusinfeksjon. Du trenger ikke antibiotika. Drikk mye, hvil, og ta paracet hvis du har vondt. Du bør være hjemme i to dager.', es: '', hide: 1 },
    { q: '¿Qué te dijo la médica?', ch: [{ es: 'Es un virus: descansar, tomar mucho líquido, paracetamol si duele, y dos días en casa.', ok: 1 }, { es: 'Necesitás antibióticos durante dos semanas.', ok: 0, why: '«Du trenger ikke antibiotika» = NO necesitás antibióticos.' }, { es: 'Podés trabajar mañana normalmente.', ok: 0, why: '«Du bør være hjemme i to dager» = deberías quedarte dos días en casa.' }] },
    { w: { es: 'Agradecé: «Gracias por la ayuda».', acc: ['tusen takk for hjelpen', 'takk for hjelpen', 'mange takk'], kw: [['takk']], model: 'Tusen takk for hjelpen!' } }
  ] });
  a.done = true; S.kr -= 160; addTx('Egenandel lege', -160); did('var', 'hos legen'); S.mood = clamp(S.mood + 5);
  toast('🩺 Pagaste 160 kr (egenandel: lo que paga el paciente)'); advance(30); save(); render();
}
async function tur(a) {
  const pack = FRIDGE_HAS('brod') || FRIDGE_HAS('sjokolade');
  await dialog({ title: 'Tur med Jonas', sub: 'Turstien langs fjorden', e: '🥾', nodes: [
    { say: 'jonas', no: 'Hei! Så bra at du kom. Har du med matpakke?', es: '¡Hola! Qué bueno que viniste. ¿Trajiste vianda?' },
    pack ? { ch: [{ no: 'Ja, jeg har med brødskiver og sjokolade.', es: 'Sí, traje sándwiches y chocolate.', ok: 1 }, { no: 'Ja, jeg er matpakke.', es: 'Sí, soy vianda.', ok: 0, why: '«Har med» = traer (conmigo).' }] }
      : { ch: [{ no: 'Nei, jeg glemte den…', es: 'No, me la olvidé…', ok: 1 }, { no: 'Nei, jeg pakker ikke mat.', es: 'No, yo no empaco comida.', ok: 0, why: 'Se entiende, pero suena raro. «Jeg glemte den» = me la olvidé.' }] },
    pack ? null : { say: 'jonas', no: 'Ingen fare, jeg har nok til oss begge!', es: '¡No hay problema, tengo para los dos!' },
    { nar: 'Caminan una hora por el sendero junto al fiordo. Hay nieve hasta los tobillos y el sol apenas asoma entre las montañas.' },
    { say: 'jonas', no: 'Se der! Et rådyr!', es: '', hide: 1 },
    { q: '¿Qué vio Jonas?', ch: [{ es: 'Un corzo (un ciervo chico).', ok: 1 }, { es: 'Un río.', ok: 0, why: 'Río = «elv». «Rådyr» = corzo.' }, { es: 'Un auto rojo.', ok: 0, why: '«Rød» = rojo, pero «rådyr» es un animal.' }] },
    { say: 'jonas', no: 'I Norge hilser vi på alle vi møter på tur. Se, der kommer noen!', es: 'En Noruega saludamos a todos los que cruzamos en una caminata. ¡Mirá, ahí viene alguien!' },
    { say: { n: 'En turgåer', e: '🚶🏼‍♀️' }, no: 'Hei hei!', es: '¡Hola!' },
    { w: { es: 'Saludá.', acc: ['hei', 'hei hei', 'heisann', 'hallo', 'hei på deg'], kw: [['hei', 'hallo', 'heisann', 'god dag']], model: 'Hei!' } },
    { say: 'jonas', no: 'Hva synes du om norsk natur?', es: '¿Qué te parece la naturaleza noruega?' },
    { w: { es: 'Decí qué te parece (Den er… helt fantastisk / vakker / kald…).', acc: ['den er helt fantastisk', 'den er vakker', 'den er nydelig', 'den er fantastisk'], kw: [['fin', 'vakker', 'nydelig', 'fantastisk', 'flott', 'kald', 'pen', 'utrolig', 'liker', 'magisk', 'stor']], model: 'Den er helt fantastisk!' } },
    { say: 'jonas', no: 'Nå tar vi en pause og spiser. På tur smaker alt bedre!', es: 'Ahora paramos y comemos. ¡En una caminata todo es más rico!', fx: () => { S.food = clamp(S.food + 25); if (pack) { if (FRIDGE_HAS('brod')) S.fridge.brod--; else S.fridge.sjokolade--; } } },
    { say: 'jonas', no: 'Takk for turen! Vi må gjøre dette igjen.', es: '¡Gracias por la caminata! Tenemos que repetirlo.' },
    { w: { es: 'Agradecé la caminata (takk for turen).', acc: ['takk for turen', 'takk i like måte', 'takk for turen i like måte', 'takk for i dag'], kw: [['takk']], model: 'Takk for turen!' } }
  ].filter(Boolean) });
  a.done = true; rel('jonas', 15); S.mood = clamp(S.mood + 15); S.en = clamp(S.en - 15); did('gikk', 'på tur med Jonas'); advance(150); save(); render();
}

/* ================= interfaz ================= */
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.tm); toast.tm = setTimeout(() => el.classList.remove('on'), 2600); }
const mq = [];
function modal(title, kids, now) {
  const M = $('#modal');
  if (!now && !M.classList.contains('hidden')) { mq.push([title, kids]); return; }
  M.innerHTML = '';
  M.append(h('div', { class: 'mcard' }, h('h3', {}, title), kids, h('button', { class: 'btn big', onclick: closeModal }, mq.length ? 'OK ▸' : 'OK')));
  M.classList.remove('hidden');
}
function closeModal() { $('#modal').classList.add('hidden'); if (mq.length) { const [t, k] = mq.shift(); modal(t, k); return; } render(); }
const nivel = () => S.xp < 150 ? 'A1' : S.xp < 450 ? 'A2' : S.xp < 900 ? 'A2+' : S.xp < 1500 ? 'B1' : 'B1+';
function skyClass() { const t = S.t; return t < 540 || t >= 960 ? 'night' : t < 630 || t >= 870 ? 'dusk' : 'day'; }

/* tocar una tarea te lleva al lugar y abre lo que hace falta */
async function goDo(place, fn) {
  if (place && S.place !== place) { await go(place, true); if (dlgOpen) return; }
  if (fn) fn();
}
const toThread = th => () => { openPhone('meld'); phoneTh = th; S.unread[th] = 0; drawPhone(); };
function goals() {
  const G = [], now = abs();
  for (const a of S.appts.filter(a => !a.done && !a.missed && a.end >= now).sort((x, y) => x.T - y.T).slice(0, 2)) G.push(['📅', a.no + ' · ' + whenNo(a.T), a.es + ' · ' + whenEs(a.T) + ' · ' + D.PLACES[a.place].no, () => goDo(a.place)]);
  const sh = todayShift();
  if (sh && !S.shiftLog[S.day] && !S.excused[S.day]) G.push(['☕', 'Jobb ' + hm(sh.f) + '–' + hm(sh.t), 'Turno en Kafé Måken (' + hm(sh.f) + '–' + hm(sh.t) + ')', () => goDo('kafe')]);
  if (S.sick && S.day <= S.sick.to) {
    if (sh && !S.excused[S.day] && !S.shiftLog[S.day]) G.push(['📞', 'Ring Ingrid', 'Avisale que estás enfermo/a', () => call('ingrid')]);
    if (S.flags.legeFor !== S.sick.from) G.push(['📞', 'Ring legekontoret', 'Pedí turno con el médico', () => call('lege')]);
  }
  if (S.flags.komfyr === 'broken' && !S.appts.some(a => a.k === 'elektriker' && !a.done)) G.push(['📞', 'Ring Leif Elektro', 'La cocina no anda: llamá al electricista', () => call('leif')]);
  for (const th in S.pend) G.push(['💬', 'Svar ' + thWho(th).n, 'Respondé el mensaje', toThread(th)]);
  if (S.req) G.push(['🛒', 'Handle: ' + listNo(S.req.items), 'Comprá lo que te pidió ' + S.pname + ' en Matbua', () => goDo('butikk', openShop)]);
  if (!S.job && !['sent', 'invited'].includes(S.apps.kafe)) G.push(['💼', 'Finn en jobb', 'Mirá los avisos de trabajo', () => openPhone('jobb')]);
  const bill = S.bills.find(b => !b.paid);
  if (bill) G.push(['💳', 'Betal: ' + bill.no + ' (' + bill.amount + ' kr)', 'Pagalo antes del día ' + bill.due, () => openPhone('bank')]);
  if (S.t >= 960 && S.t < 1260 && !S.dinner[S.day] && partnerHome()) G.push(['🍝', 'Lag middag', 'Cociná algo para cenar con ' + S.pname, () => goDo('hjem', openCook)]);
  if (S.flags.pakke === 'dør') G.push(['🔔', 'Åpne døra!', 'Tocan el timbre en tu casa', () => goDo('hjem', pakkeDoor)]);
  if (S.flags.pakke === 'hent' && S.mail.every(m => m.read)) G.push(['📦', 'Hent pakken', 'Retirá tu paquete en Matbua (llevá documento)', pakkeHent]);
  if (S.mail.some(m => !m.read)) G.push(['📬', 'Sjekk postkassen', 'Tenés cartas sin leer', () => goDo('hjem', openMail)]);
  if (S.t >= 1260) G.push(['🛏️', 'Gå og legg deg', 'Ya es tarde: andá a dormir', () => goDo('hjem')]);
  return G.slice(0, 5);
}
function actions() {
  const A = [], p = S.place, now = abs();
  for (const a of apptNow()) {
    if (now < a.T - 15 && a.k !== 'elektriker') A.push({ e: '⏳', no: 'Vente til ' + hm(minOf(a.T)), es: 'Esperar hasta la cita', fn: () => { advance(a.T - now - 5); render(); }, pri: 1 });
    else if (a.k === 'elektriker' && now < a.T) A.push({ e: '⏳', no: 'Vente på elektrikeren', es: 'Esperar al electricista', fn: () => { advance(a.T - now + rnd(10, 50)); render(); }, pri: 1 });
    else A.push({ e: a.k === 'elektriker' ? '🔔' : '▶️', no: a.no, es: a.es, fn: () => startAppt(a), pri: 2 });
  }
  const sh = todayShift();
  if (p === 'kafe' && sh && !S.shiftLog[S.day] && !S.excused[S.day]) {
    if (S.t < sh.f - 30) A.push({ e: '⏳', no: 'Vente til skiftet (' + hm(sh.f) + ')', es: 'Esperar a que empiece tu turno', fn: () => { advance(sh.f - S.t - 10); render(); }, pri: 1 });
    else if (S.t <= sh.f + 60) A.push({ e: '🧑‍🍳', no: 'Start skiftet', es: 'Empezar tu turno de camarero/a', fn: () => shift(sh), pri: 2 });
  }
  if (p === 'hjem') {
    A.push({ e: '🍳', no: 'Lage mat', es: 'Cocinar una receta', fn: openCook });
    A.push({ e: '🥪', no: 'Spise noe', es: 'Comer algo rápido', fn: openEat });
    if (S.mail.some(m => !m.read)) A.push({ e: '📬', no: 'Sjekke postkassen', es: 'Revisar el buzón', fn: openMail, pri: 1 });
    if (S.flags.pakke === 'dør') A.push({ e: '🔔', no: 'Åpne døra', es: '¡Tocan el timbre! Abrí la puerta', fn: pakkeDoor, pri: 2 });
    if (S.flags.kake) A.push({ e: '🍰', no: 'Spise kaka fra Kari', es: 'Comer la torta que te dejó Kari', fn: () => { S.flags.kake = 0; S.food = clamp(S.food + 15); S.mood = clamp(S.mood + 5); did('spiste', 'kake fra Kari'); toast('🍰 ¡Riquísima! Kari cocina increíble.'); advance(10); render(); }, pri: 1 });
    if (S.t >= 1080 && S.t < 1380 && !S.flags['tv' + S.day]) A.push({ e: '📺', no: 'Se på nyhetene', es: 'Mirar el noticiero (escuchar · 30 min)', fn: tv });
    if (S.flags.mate) A.push({ e: '🧉', no: 'Lage mate', es: 'Tomar unos mates (15 min)', fn: mate });
    A.push({ e: '🛋️', no: 'Slappe av', es: 'Descansar un rato (30 min)', fn: () => { S.en = clamp(S.en + 8); S.mood = clamp(S.mood + 3); advance(30); render(); } });
    if (S.t >= 1200 || S.en < 30) A.push({ e: '🛏️', no: 'Sove', es: 'Dormir hasta mañana', fn: () => sleep(), pri: S.t >= 1290 ? 2 : 0 });
  }
  if (p === 'butikk') A.push({ e: '🛒', no: 'Handle', es: 'Hacer las compras', fn: openShop, pri: S.req ? 1 : 0 });
  if (p === 'butikk' && S.flags.pakke === 'hent') A.push({ e: '📦', no: 'Hente pakke', es: 'Retirar tu paquete (Post i butikk)', fn: pakkeHent, pri: 1 });
  if (p === 'bibl' && S.flags.lanekort) A.push({ e: '📖', no: 'Låne en bok', es: 'Leer un libro cortito (40 min)', fn: book });
  if (p === 'park' && wd() === 5 && S.t >= 600 && S.t < 840) A.push({ e: '🧺', no: 'Loppemarked (lørdag 10–14)', es: 'Feria de cosas usadas: mirar y regatear', fn: loppe, pri: 1 });
  if (p === 'kafe' && npcsAt('kafe').includes('ingrid') && !(sh && S.t >= sh.f - 30 && S.t < sh.t && !S.shiftLog[S.day])) A.push({ e: '🍲', no: 'Kjøpe noe å spise', es: 'Pedir algo para comer o tomar', fn: cafeEat });
  if (p === 'kafe' && wd() === 0) A.push({ e: '🔒', no: 'Stengt på mandager', es: 'Los lunes el café está cerrado', fn: () => toast('Kafé Måken: «Stengt på mandager» = cerrado los lunes.') });
  if (p === 'bibl') {
    A.push({ e: '💼', no: 'Jobbtavla', es: 'Ver avisos de trabajo', fn: () => { openPhone('jobb'); } });
    A.push({ e: '📰', no: 'Lese avisa', es: 'Leer el diario (15 min)', fn: () => { openPhone('nyheter'); S.xp += 3; did('var', 'på biblioteket'); advance(15); } });
    A.push({ e: '📚', no: 'Norskkafé (torsdag 17–19)', es: 'Café de idioma: charlas para practicar', fn: () => wd() === 3 && S.t >= 1020 && S.t < 1140 ? normkafe() : toast('La «norskkafé» es los jueves de 17 a 19.') });
  }
  if (p === 'park') A.push({ e: '🚶', no: 'Gå en tur', es: 'Caminar junto al fiordo (30 min)', fn: () => { S.mood = clamp(S.mood + 8); S.en = clamp(S.en - 6); did('gikk', 'en tur i parken'); advance(30); toast('🌲 Aire frío y el fiordo quieto. Te despeja.'); render(); } });
  if (p === 'lege' && !apptNow().length) A.push({ e: '🚪', no: 'Resepsjonen', es: 'Sin turno no te atienden', fn: () => toast('«Du må bestille time først.» = Primero tenés que pedir turno (llamá por teléfono).') });
  return A.sort((a, b) => (b.pri || 0) - (a.pri || 0));
}
async function normkafe() {
  if (S.flags['nk' + S.day]) return toast('Ya fuiste hoy a la norskkafé.');
  S.flags['nk' + S.day] = 1;
  await dialog({ title: 'Norskkafé', sub: 'Biblioteket · torsdag', e: '📚', nodes: [
    { nar: 'Una ronda de sillas, café de termo y gente de muchos países. Una voluntaria jubilada coordina.' },
    { say: { n: 'Frivillig', e: '👩🏻‍🦳' }, no: 'Velkommen! Vi snakker om jul i dag. Hva spiser dere til jul i hjemlandet ditt?', es: '¡Bienvenido/a! Hoy hablamos de Navidad. ¿Qué comen en Navidad en tu país?' },
    { w: { es: 'Contá qué se come en Navidad en tu país (Vi spiser…).', acc: [], kw: [['vi spiser', 'spiser', 'vi har', 'vi lager']], model: 'Vi spiser asado og drikker sider.' } },
    { say: { n: 'Frivillig', e: '👩🏻‍🦳' }, no: 'Spennende! I Norge spiser mange ribbe eller pinnekjøtt på julaften, den tjuefjerde desember.', es: '', hide: 1 },
    { q: '¿Cuándo comen ribbe o pinnekjøtt?', ch: [{ es: 'En Nochebuena, el 24 de diciembre (julaften).', ok: 1 }, { es: 'El 25 de diciembre al mediodía.', ok: 0, why: '«Julaften, den tjuefjerde desember» = el 24.' }, { es: 'En Año Nuevo.', ok: 0, why: '«Jul» = Navidad.' }] }
  ] });
  S.xp += 10; S.mood = clamp(S.mood + 6); did('var', 'på norskkafé'); advance(90); save(); render();
}

/* ================= sorpresas: cosas que pasan al llegar a un lugar ================= */
const STRANGERS = [['En turist', '🧑🏻‍🦰'], ['En dame', '👩🏼‍🦳'], ['En mann', '👨🏽'], ['En student', '🧑🏻‍🎓'], ['En gutt', '👦🏼']];
const stranger = () => { const [n, e] = pick(STRANGERS); return { n, e }; };
function tidOrd(m) { // 15:20 -> «ti på halv fire»
  const hh = Math.floor(m / 60) % 12 || 12, mm = m % 60, H = HN(hh), N = HN(hh % 12 + 1);
  return { 0: 'klokka ' + H, 5: 'fem over ' + H, 10: 'ti over ' + H, 15: 'kvart over ' + H, 20: 'ti på halv ' + N, 25: 'fem på halv ' + N, 30: 'halv ' + N,
    35: 'fem over halv ' + N, 40: 'ti over halv ' + N, 45: 'kvart på ' + N, 50: 'ti på ' + N, 55: 'fem på ' + N }[mm];
}
const THANKS_W = { es: 'Respondé «de nada».', acc: ['bare hyggelig', 'ingen årsak', 'ikke noe problem', 'null problem', 'bare hyggelig ha en fin dag'], kw: [['hyggelig', 'årsak', 'problem']], model: 'Bare hyggelig!' };
const EV = [
  { id: 'vei', at: ['butikk', 'park', 'bibl', 'kafe'], nodes: s => { const t = pick(['legekontoret', 'biblioteket', 'Matbua', 'Kafé Måken'].filter(x => fold(x) !== fold(D.PLACES[S.place].no))); return [
    { say: s, no: 'Unnskyld, vet du hvor ' + t + ' er?', es: 'Disculpá, ¿sabés dónde queda ' + t + '?', hide: 2 },
    { ch: [{ no: 'Ja, gå rett fram og ta til venstre.', es: 'Sí, seguí derecho y doblá a la izquierda.', ok: 1 },
      { no: 'Ja, det koster femti kroner.', es: 'Sí, cuesta cincuenta coronas.', ok: 0, why: '«Hvor» = dónde. Te preguntaron dónde queda, no el precio.' },
      { no: 'Nei, jeg heter ikke det.', es: 'No, no me llamo así.', ok: 0, why: 'No te preguntó tu nombre: «vet du hvor… er?» = ¿sabés dónde está…?' }] },
    { say: s, no: 'Tusen takk for hjelpen!', es: '¡Mil gracias por la ayuda!' },
    { w: THANKS_W }]; } },
  { id: 'klokka', at: ['park', 'butikk', 'bibl'], nodes: s => { const r5 = Math.round(S.t / 5) * 5 % 1440, ord = tidOrd(r5); return [
    { say: s, no: 'Unnskyld, vet du hva klokka er? Mobilen min er tom for strøm.', es: 'Perdón, ¿sabés qué hora es? Se me quedó sin batería el celular.', hide: 2 },
    { w: { es: 'Mirás tu reloj: son las ' + hm(r5) + '. Decilo en noruego (Den er… / Klokka er…).', model: 'Den er ' + ord + '.', check: t => {
      const f = fold(t); if (!f) return { g: 'empty' };
      const alt = [fold(ord).replace(/^klokka /, ''), fold(tidNo(r5)).replace(/^klokka /, '')];
      if (r5 % 60 === 20) alt.push('tjue over ' + fold(HN(Math.floor(r5 / 60) % 12 || 12)));
      if (r5 % 60 === 40) alt.push('tjue paa ' + fold(HN(Math.floor(r5 / 60) % 12 + 1)));
      const digits = t.replace(/[^\d]/g, ''), want = hm(r5).replace(':', '');
      if (alt.some(a => (' ' + f + ' ').includes(' ' + a + ' ')) || digits === want || digits === String(+want)) return { g: 'ok', fb: '¡Exacto! Son las ' + hm(r5) + '.' };
      return { g: 'bad', fb: 'Son las ' + hm(r5) + '.', model: 'Den er ' + ord + '.' };
    } } },
    { say: s, no: 'Takk! Da rekker jeg bussen.', es: '¡Gracias! Entonces llego al colectivo.' }]; } },
  { id: 'hund', at: ['park'], who: () => ({ n: 'Hundeeier', e: '👩🏻‍🦰' }), title: 'En hund!', nodes: s => [
    { nar: '🐕 Un perro enorme y peludo viene corriendo hacia vos, moviendo la cola.' },
    { say: s, no: 'Unnskyld! Ikke vær redd, han er snill. Han vil bare hilse.', es: '¡Perdón! No te asustes, es bueno. Solo quiere saludar.', hide: 2 },
    { q: '¿Qué te dijo la dueña?', ch: [{ es: 'Que no tengas miedo: es bueno y solo quiere saludar.', ok: 1 }, { es: 'Que el perro muerde y que te alejes.', ok: 0, why: '«Snill» = bueno, manso. «Hilse» = saludar.' }, { es: 'Que el perro tiene hambre.', ok: 0, why: 'No dijo nada de comida.' }] },
    { ch: [{ no: 'Så søt hund! Hva heter han?', es: '¡Qué perro lindo! ¿Cómo se llama?', ok: 1 }, { no: 'Jeg er redd for deg.', es: 'Te tengo miedo (a vos).', ok: 0, why: '«Deg» = vos: le dijiste que le tenés miedo a ELLA.' }, { no: 'Han er snill å spise.', es: 'Es bueno para comer.', ok: 0, why: '¡Uy, no! Eso no tiene sentido (y suena feo).' }] },
    { say: s, no: 'Han heter Bamse. Han er tre år. Har du dyr selv?', es: 'Se llama Bamse. Tiene tres años. ¿Vos tenés mascotas?' },
    { w: { es: 'Contale si tenés mascota o si te gustan los perros (Jeg har… / Jeg liker…).', acc: [], kw: [['jeg har', 'jeg liker', 'jeg elsker', 'hund', 'katt', 'dyr', 'nei', 'ja']], model: 'Nei, men jeg liker hunder veldig godt.' } },
    { say: s, no: 'Så hyggelig! Ha en fin dag!', es: '¡Qué lindo! ¡Que tengas buen día!' }], after() { S.mood = clamp(S.mood + 6); did('møtte', 'en søt hund i parken'); } },
  { id: 'bilde', at: ['park'], who: () => ({ n: 'Turister', e: '🧑🏻‍🤝‍🧑🏽' }), nodes: s => [
    { say: s, no: 'Unnskyld, kan du ta et bilde av oss? Med fjorden bak oss.', es: 'Perdón, ¿nos sacás una foto? Con el fiordo atrás.', hide: 2 },
    { ch: [{ no: 'Ja, selvfølgelig! Smil!', es: '¡Sí, claro! ¡Sonrían!', ok: 1 }, { no: 'Ja, jeg tar fjorden.', es: 'Sí, me llevo el fiordo.', ok: 0, why: 'Te pidieron que les saques una foto a ELLOS.' }, { no: 'Nei, jeg har ikke bil.', es: 'No, no tengo auto.', ok: 0, why: '«Bilde» = foto; «bil» = auto.' }] },
    { say: s, no: 'Tusen takk! Du snakker godt norsk. Hvor kommer du fra?', es: '¡Mil gracias! Hablás bien noruego. ¿De dónde sos?' },
    { w: { es: 'Contales de dónde sos y hace cuánto vivís en Noruega.', acc: [], kw: [['kommer fra', 'er fra', 'fra']], model: 'Jeg kommer fra Sør-Amerika. Jeg har bodd i Norge i noen uker.' } },
    { say: s, no: 'Spennende! Lykke til i Norge!', es: '¡Qué interesante! ¡Suerte en Noruega!' }], after() { S.mood = clamp(S.mood + 5); } },
  { id: 'lue', at: ['park', 'butikk', 'bibl'], who: () => ({ n: 'En dame', e: '👵🏽' }), nodes: s => [
    { nar: 'En el piso ves un gorro de lana azul, todo mojado de nieve.' },
    { say: s, no: 'Unnskyld, har du sett en blå lue? Jeg har mistet den et sted her.', es: 'Perdón, ¿viste un gorro azul? Lo perdí por acá.', hide: 2 },
    { ch: [{ no: 'Ja! Er det denne?', es: '¡Sí! ¿Es este?', ok: 1 }, { no: 'Nei, jeg har ikke en blå bil.', es: 'No, no tengo un auto azul.', ok: 0, why: '«Lue» = gorro (de lana).' }, { no: 'Ja, jeg liker blått.', es: 'Sí, me gusta el azul.', ok: 0, why: 'Te preguntó si VISTE su gorro.' }] },
    { say: s, no: 'Å, tusen takk! Mormoren min strikket den til meg.', es: '¡Ay, mil gracias! Me lo tejió mi abuela.' },
    { w: THANKS_W }], after() { S.mood = clamp(S.mood + 5); } },
  { id: 'smak', at: ['butikk'], who: () => ({ n: 'Butikkansatt', e: '🧑🏼‍🍳' }), nodes: s => [
    { nar: 'Al lado de la entrada hay una mesita con un queso marrón cortado en fetitas.' },
    { say: s, no: 'Hei! Vil du smake på brunost? Det er gratis i dag.', es: '¡Hola! ¿Querés probar queso marrón (brunost)? Hoy es gratis.', hide: 2 },
    { ch: [
      { no: 'Ja takk, gjerne!', es: '¡Sí, gracias, con gusto!', ok: 1, then: [
        { nar: 'Es dulce, un poco como el dulce de leche… pero es queso. Raro y rico.', fx: () => { S.food = clamp(S.food + 3); } },
        { say: s, no: 'Hva synes du?', es: '¿Qué te parece?' },
        { w: { es: 'Decí qué te parece (Den er god / søt / rar…).', acc: ['den er god', 'den er søt', 'den er veldig god', 'den er rar men god'], kw: [['god', 'godt', 'søt', 'rar', 'deilig', 'nydelig', 'liker', 'smaker', 'spesiell']], model: 'Den er søt! Litt rar, men god.' } },
        { say: s, no: 'Haha, de fleste utlendinger sier det! Den er fin på vafler.', es: '¡Jaja, casi todos los extranjeros dicen eso! Queda rica en waffles.' }] },
      { no: 'Nei takk, jeg er mett.', es: 'No, gracias, estoy lleno/a.', ok: 1 },
      { no: 'Ja, jeg er brunost.', es: 'Sí, soy queso marrón.', ok: 0, why: 'Jaja. Para aceptar: «Ja takk, gjerne!»' }] }] },
  { id: 'egg', at: ['hjem'], gap: 8, when: () => S.met.kari && npcsAt('hjem').includes('kari'), who: () => D.NPCS.kari, title: 'Kari', nodes: s => [
    { nar: 'Tocan la puerta. Es Kari, con delantal y harina en la nariz.' },
    { say: 'kari', no: 'Hei! Jeg baker kake til barnebarna, men jeg har ikke nok egg. Kan jeg låne to egg av deg?', es: '¡Hola! Estoy haciendo una torta para mis nietos, pero no me alcanzan los huevos. ¿Me prestás dos?', hide: 2 },
    { q: FRIDGE_HAS('egg') ? 'Tenés huevos en la heladera.' : 'No tenés huevos en la heladera…', ch: FRIDGE_HAS('egg')
      ? [{ no: 'Ja, selvfølgelig! Vent litt.', es: '¡Sí, claro! Esperá un momento.', ok: 1, fx: () => { rel('kari', 8); sched(abs() + 180, 'kariKake'); } }, { no: 'Ja, du kan låne meg.', es: 'Sí, podés prestarme a mí.', ok: 0, why: 'Ella te pide huevos a vos: «Ja, selvfølgelig!» alcanza.' }]
      : [{ no: 'Beklager, jeg har ingen egg i dag.', es: 'Perdón, hoy no tengo huevos.', ok: 1 }, { no: 'Ja, her er to egg.', es: 'Sí, acá tenés dos huevos.', ok: 0, why: '¡No tenés huevos! Mirá la heladera.' }] },
    { say: 'kari', no: FRIDGE_HAS('egg') ? 'Du er en engel! Tusen takk.' : 'Ingen fare, jeg spør i tredje etasje.', es: FRIDGE_HAS('egg') ? '¡Sos un ángel! Mil gracias.' : 'No pasa nada, le pregunto al del tercero.' }] },
  { id: 'vask', at: ['hjem'], gap: 5, when: () => partnerHome() && S.t >= 990 && S.t < 1260, who: () => P(), title: () => S.pname, nodes: s => [
    { say: 'P', no: 'Leiligheten er så rotete… Skal vi lage en vaskeliste? Hva vil du gjøre: støvsuge eller vaske badet?', es: 'El depto está tan desordenado… ¿Hacemos una lista de limpieza? ¿Qué querés hacer: pasar la aspiradora o limpiar el baño?', hide: 2 },
    { ch: [{ no: 'Jeg kan støvsuge.', es: 'Yo paso la aspiradora.', ok: 1 }, { no: 'Jeg vasker badet.', es: 'Yo limpio el baño.', ok: 1 }, { no: 'Jeg vil vaske støvsugeren.', es: 'Quiero lavar la aspiradora.', ok: 0, why: '«Støvsuge» = pasar la aspiradora; «støvsugeren» = la aspiradora.' }] },
    { say: 'P', no: 'Greit! Da tar jeg oppvasken og søpla.', es: '¡Bueno! Entonces yo lavo los platos y saco la basura.' },
    { w: { es: 'Cerrá el trato («¡Trato hecho!»).', acc: ['avtale', 'det er en avtale', 'greit', 'ok avtale', 'supert', 'flott'], kw: [['avtale', 'greit', 'ok', 'supert', 'flott', 'bra']], model: 'Avtale!' } }],
    min: 45, after() { rel('P', 4); S.mood = clamp(S.mood + 3); did('vasket', 'leiligheten'); } },
  { id: 'lanekort', at: ['bibl'], once: 1, must: () => !S.flags.lanekort, who: () => ({ n: 'Bibliotekaren', e: '👩🏽‍🦱' }), nodes: s => [
    { say: s, no: 'Hei! Er du ny her? Vil du ha et lånekort? Det er gratis.', es: '¡Hola! ¿Sos nuevo/a? ¿Querés un carnet de la biblioteca? Es gratis.', hide: 2 },
    { ch: [{ no: 'Ja, gjerne! Hva trenger du?', es: '¡Sí, con gusto! ¿Qué necesitás?', ok: 1 }, { no: 'Nei, jeg har ikke penger.', es: 'No, no tengo plata.', ok: 0, why: 'Dijo que es gratis («gratis»).' }] },
    { say: s, no: 'Bare navnet og adressen din.', es: 'Solo tu nombre y tu dirección.' },
    { w: { es: 'Decí tu nombre y tu dirección (vivís en Fjordveien 12).', model: 'Jeg heter ' + S.name + ', og jeg bor i Fjordveien 12.', check: t => {
      const f = fold(t); if (!f) return { g: 'empty' };
      if (f.includes('fjordveien') && (f.includes('12') || f.includes('tolv'))) return { g: 'ok', fb: '¡Listo, anotado!' };
      return { g: 'bad', fb: 'Te faltó la dirección: Fjordveien 12.', model: 'Jeg heter ' + S.name + ', og jeg bor i Fjordveien 12.' };
    } } },
    { say: s, no: 'Takk! Her er lånekortet ditt. Du kan låne bøker i tre uker.', es: '¡Gracias! Acá tenés tu carnet. Podés llevarte libros por tres semanas.', hide: 2 },
    { q: '¿Por cuánto tiempo te prestan los libros?', ch: [{ es: 'Tres semanas.', ok: 1 }, { es: 'Tres días.', ok: 0, why: '«Uker» = semanas; «dager» = días.' }, { es: 'Tres meses.', ok: 0, why: '«Uker» = semanas; «måneder» = meses.' }] }],
    after() { S.flags.lanekort = 1; setTimeout(() => toast('📚 Ahora podés sacar libros: «Låne en bok».'), 400); } }
];
async function maybeEvent(p) {
  if (dlgOpen || apptNow().length) return;
  if (S.evDay && S.evDay.d === S.day && S.evDay.n >= 2) return;
  const sh = todayShift(); if (p === 'kafe' && sh && !S.shiftLog[S.day] && S.t >= sh.f - 90) return;
  const pool = EV.filter(e => e.at.includes(p) && (!e.once || !S.ev[e.id]) && (S.ev[e.id] == null || S.day - S.ev[e.id] >= (e.gap || 6)) && (!e.when || e.when()));
  const must = pool.find(e => e.must && e.must());
  if (!pool.length || (!must && Math.random() > 0.4)) return;
  const e = must || pick(pool);
  S.ev[e.id] = S.day; S.evDay = { d: S.day, n: (S.evDay && S.evDay.d === S.day ? S.evDay.n : 0) + 1 };
  const who = e.who ? e.who() : stranger();
  const r = await dialog({ title: (typeof e.title === 'function' ? e.title() : e.title) || who.n, sub: 'algo que pasa en ' + D.PLACES[p].no, e: who.e, nodes: e.nodes(who) });
  if (e.after) e.after(r);
  S.xp += 4; advance(e.min || 10); save(); render();
}

/* ---------- el paquete de tu familia ---------- */
function hentelapp() {
  S.flags.pakke = 'hent';
  addMail({ from: 'Posten', no: 'HENTELAPP\nVi har prøvd å levere en pakke til deg, men du var ikke hjemme.\nHent pakken på Matbua (Post i butikk) innen 14 dager.\nTa med gyldig legitimasjon.\nHentekode: 4471', es: 'AVISO DE RETIRO: intentamos entregarte un paquete, pero no estabas. Retiralo en Matbua (el correo dentro del súper) dentro de 14 días. Llevá un documento válido. Código de retiro: 4471.' });
}
const PAKKE_OPEN = [
  { nar: '📦 Abrís la caja: ¡es de tu familia! Adentro hay yerba, un frasco de dulce de leche y una carta: «Te extrañamos. ¡Convidales mate a los noruegos!»' },
  { fx: () => { S.flags.pakke = 'done'; S.flags.mate = 1; S.mood = clamp(S.mood + 15); did('fikk', 'en pakke hjemmefra'); } }
];
async function pakkeDoor() {
  const bud = { n: 'Postbudet', e: '🧑🏽‍✈️' };
  await dialog({ title: 'Det ringer på', sub: 'Tocan el timbre', e: '🔔', nodes: [
    { say: bud, no: 'Hei! Jeg har en pakke til ' + S.name + '. Er det deg?', es: '¡Hola! Tengo un paquete para ' + S.name + '. ¿Sos vos?', hide: 2 },
    { ch: [{ no: 'Ja, det er meg.', es: 'Sí, soy yo.', ok: 1 }, { no: 'Ja, jeg er en pakke.', es: 'Sí, soy un paquete.', ok: 0, why: 'Jaja. «Det er meg» = soy yo.' }] },
    { say: bud, no: 'Fint. Kan du signere her, takk?', es: 'Bien. ¿Firmás acá, por favor?' },
    { ch: [{ no: 'Ja, selvfølgelig.', es: 'Sí, claro.', ok: 1 }, { no: 'Nei, jeg kan ikke skrive.', es: 'No, no sé escribir.', ok: 0, why: '¡Sí que sabés! «Signere» = firmar.' }] },
    { say: bud, no: 'Takk! Ha en fin dag.', es: '¡Gracias! Que tengas buen día.' }].concat(PAKKE_OPEN) });
  advance(10); save(); render();
}
async function pakkeHent() {
  if (dlgOpen || S.flags.pakke !== 'hent') return;
  if (S.place !== 'butikk') return goDo('butikk', pakkeHent);
  await dialog({ title: 'Post i butikk', sub: 'el mostrador del correo en Matbua', e: '📦', nodes: [
    { say: 'kasse', no: 'Hei! Hva kan jeg hjelpe deg med?', es: '¡Hola! ¿En qué te puedo ayudar?' },
    { w: { es: 'Decí que venís a buscar un paquete.', acc: ['jeg skal hente en pakke', 'jeg vil hente en pakke', 'jeg skal hente pakken min', 'hei jeg skal hente en pakke'], kw: [['hente', 'henter'], ['pakke', 'pakken', 'pakka']], model: 'Hei! Jeg skal hente en pakke.' } },
    { say: 'kasse', no: 'Har du hentekoden?', es: '¿Tenés el código de retiro?' },
    { w: { es: 'Escribí el código de retiro (está en la carta de Posten que llegó al buzón).', num: 4471, ph: '0000' } },
    { say: 'kasse', no: 'Takk. Og så trenger jeg legitimasjon.', es: '', hide: 1 },
    { q: '¿Qué te pide ahora?', ch: [{ es: 'Un documento de identidad (pasaporte, carnet).', ok: 1 }, { es: 'Tu dirección de mail.', ok: 0, why: '«Legitimasjon» = documento de identidad.' }, { es: 'Que pagues el envío.', ok: 0, why: 'No pidió plata: «legitimasjon» = documento.' }] },
    { me: 'Vær så god, her er passet mitt.' },
    { say: 'kasse', no: 'Takk! Her er pakken din.', es: '¡Gracias! Acá está tu paquete.' }].concat(PAKKE_OPEN) });
  advance(10); save(); render();
}
async function mate() {
  if (S.flags['mate' + S.day]) return toast('🧉 Ya tomaste mate hoy. ¡La yerba no es infinita!');
  S.flags['mate' + S.day] = 1; S.mood = clamp(S.mood + 6); S.en = clamp(S.en + 6);
  if (partnerHome() && !S.flags.mateP) {
    S.flags.mateP = 1;
    await dialog({ title: S.pname, sub: 'tu pareja', e: P().e, nodes: [
      { nar: 'Calentás el agua, cebás el primero. Desde el sillón, ' + S.pname + ' mira con curiosidad.' },
      { say: 'P', no: 'Det lukter som gress! Hva er det?', es: '¡Huele a pasto! ¿Qué es eso?' },
      { w: { es: 'Explicale qué es el mate (Det er… / Vi drikker det…).', acc: [], kw: [['mate', 'te', 'drikk', 'drikker']], model: 'Det er mate. Vi drikker det hjemme hver dag.' } },
      { say: 'P', no: 'Spennende! Kan jeg smake?', es: '¡Qué interesante! ¿Puedo probar?' },
      { ch: [{ no: 'Ja, vær så god! Men forsiktig, det er varmt.', es: '¡Sí, tomá! Pero cuidado, está caliente.', ok: 1 }, { no: 'Ja, du er varm.', es: 'Sí, vos estás caliente.', ok: 0, why: '¡Ojo! Le dijiste algo muy distinto. «Det er varmt» = está caliente (el mate).' }] },
      { say: 'P', no: 'Hmm… bittert! Men jeg liker det, tror jeg.', es: 'Mmm… ¡amargo! Pero creo que me gusta.' }] });
    rel('P', 4);
  } else toast('🧉 Unos mates mirando la nieve por la ventana. Como en casa.');
  advance(15); save(); render();
}

/* ---------- tele, libros y feria ---------- */
const WNO = { snø: 'snø', sol: 'sol, men kaldt', skyet: 'overskyet', vind: 'mye vind', sludd: 'sludd' };
const tempNo = t => t < 0 ? 'minus ' + numNo(-t) : t === 0 ? 'null' : numNo(t);
async function tv() {
  if (S.flags['tv' + S.day]) return toast('📺 Ya viste el noticiero hoy.');
  S.flags['tv' + S.day] = 1;
  const nyhet = pick(D.NEWS), other = sampleN(D.NEWS.filter(n => n !== nyhet), 2), W = weather(S.day + 1);
  const anchor = { n: 'Nyhetsoppleseren', e: '📺' }, met = { n: 'Meteorologen', e: '🧑🏼‍💼' };
  const r = await dialog({ title: 'Nyhetene kl. 19', sub: 'el noticiero en la tele', e: '📺', nodes: [
    { nar: 'Te acomodás en el sillón y prendés la tele.' },
    { say: anchor, no: 'God kveld. Dette er nyhetene. ' + nyhet[0] + '.', es: nyhet[1] + '.', hide: 2 },
    { q: '¿De qué habló la noticia?', ch: [{ es: nyhet[1], ok: 1 }].concat(other.map(o => ({ es: o[1], ok: 0, why: 'No era esa. Escuchala otra vez (🔊).' }))) },
    { say: met, no: 'Og så været. I morgen blir det ' + WNO[W.k] + ' i Lysvik, og temperaturen blir ' + tempNo(W.temp) + ' grader.', es: 'Y ahora el clima: mañana en Lysvik ' + W.es + ', con ' + W.temp + ' grados.', hide: 2 },
    { q: '¿Cómo va a estar el tiempo mañana?', done: '✓ Mañana: ' + W.es, ch: D.WEATHER.map(x => ({ icon: x.e, ok: x.k === W.k ? 1 : 0, why: 'No. Escuchá otra vez el pronóstico (🔊).' })) },
    { w: { es: W.temp < 0 ? '¿Cuántos grados bajo cero va a hacer? (escribilo en números)' : '¿Cuántos grados va a hacer? (en números)', num: Math.abs(W.temp), ph: 'grader' } },
    partnerHome() ? { say: 'P', no: W.k === 'snø' ? 'Mer snø! Da må vi ta på ullsokker i morgen.' : W.k === 'vind' ? 'Uff, mye vind. Husk lua i morgen!' : 'Ok, det høres greit ut.', es: W.k === 'snø' ? '¡Más nieve! Mañana hay que ponerse medias de lana.' : W.k === 'vind' ? 'Uf, mucho viento. ¡Mañana acordate del gorro!' : 'Bueno, suena bien.' } : null] });
  S.xp += 5; S.mood = clamp(S.mood + 3); did('så', 'på nyhetene'); advance(30); save(); render();
}
async function book() {
  if (S.flags['bok' + S.day]) return toast('📖 Ya leíste hoy. Mañana podés sacar otro.');
  const left = D.BOKER.filter(b => !S.books.includes(b.t)); const b = left.length ? left[0] : pick(D.BOKER);
  S.flags['bok' + S.day] = 1; if (!S.books.includes(b.t)) S.books.push(b.t);
  const bk = { n: '«' + b.t + '»', e: '📖' };
  await dialog({ title: b.t, sub: 'un libro cortito de la biblioteca', e: '📖', nodes: [
    { nar: 'Elegís un libro fino de la sección «Lettlest» (lectura fácil) y te sentás junto a la ventana.' },
    ...b.no.map((line, i) => ({ say: bk, no: line, es: i === b.no.length - 1 ? b.es : '' })),
    ...b.q.map(([q, ok, ...bad]) => ({ q, ch: [{ es: ok, ok: 1 }].concat(bad.map(x => ({ es: x, ok: 0, why: 'Releé el texto: la respuesta está ahí.' }))) })),
    { w: { es: 'Escribí una frase sobre cómo es esto en tu país.', acc: [], kw: [['er', 'har', 'vi', 'det', 'man', 'jeg', 'ikke']], model: b.w } }] });
  S.xp += 8; S.mood = clamp(S.mood + 4); did('leste', 'en bok på biblioteket'); advance(40); save(); render();
}
async function loppe() {
  if (S.flags['loppe' + S.day]) return toast('🧺 Ya recorriste la feria hoy.');
  S.flags['loppe' + S.day] = 1;
  const it = pick(D.LOPPE), p = it.p, low = Math.round(p * 0.6 / 10) * 10, mid = Math.round((p + low) / 2 / 10) * 10, sel = { n: 'Selgeren', e: '🧓🏼' };
  let bought = 0;
  await dialog({ title: 'Loppemarked', sub: 'feria de cosas usadas en el parque', e: '🧺', nodes: [
    { nar: 'Mesas con cosas viejas, chocolate caliente en termos y gente regateando con guantes puestos. Algo te llama la atención: ' + it.e + ' ' + it.es + '.' },
    { say: sel, no: 'Hei! Vil du kjøpe ' + it.no + '? Bare ' + numNo(p) + ' kroner!', es: '¡Hola! ¿Querés comprar ' + it.es + '? ¡Solo ' + p + ' coronas!', hide: 2 },
    { w: { es: '¿Cuánto pide? (en números)', num: p, ph: 'kr' } },
    { q: 'Regateá o andate.', ch: [
      { no: 'Det er litt dyrt. Kan du ta ' + numNo(low) + '?', es: 'Es un poco caro. ¿Me lo dejás en ' + low + '?', ok: 1, then: [
        { say: sel, no: 'Hmm… ' + numNo(mid) + ', da. Det er min siste pris.', es: 'Mmm… ' + mid + ', entonces. Es mi último precio.', hide: 2 },
        { q: '¿Te lo llevás por ' + mid + ' kr? (tenés ' + Math.round(S.kr) + ' kr)', ch: [
          { no: 'Greit, avtale!', es: '¡Bueno, trato hecho!', ok: 1, fx: () => { bought = mid; } },
          { no: 'Nei takk, det er for dyrt for meg.', es: 'No, gracias, es muy caro para mí.', ok: 1 }] }] },
      { no: 'Nei takk, jeg bare ser.', es: 'No, gracias, solo estoy mirando.', ok: 1 },
      { no: 'Kan du ta ' + numNo(p + 50) + '?', es: '¿Me lo dejás en ' + (p + 50) + '?', ok: 0, why: '¡Le ofreciste MÁS de lo que pide! Regatear es ofrecer menos.' }] },
    () => bought ? [{ say: sel, no: 'Takk! Kos deg med den.', es: '¡Gracias! Que lo disfrutes.' }] : [{ say: sel, no: 'Greit, ha en fin dag!', es: '¡Bueno, buen día!' }]] });
  if (bought) { S.kr -= bought; addTx('Loppemarked', -bought); S.mood = clamp(S.mood + 8); did('kjøpte', it.no + ' på loppemarkedet'); sfx('coin'); }
  S.xp += 5; advance(40); save(); render();
}

/* ---------- imprevistos durante el turno (uno por turno, desde el segundo) ---------- */
const SHIFT_EV = [
  { id: 'kald', nodes: c => [
    { say: c, no: 'Unnskyld, men kaffen min er helt kald.', es: 'Perdón, pero mi café está completamente frío.', hide: 2 },
    { w: { es: 'Pedí disculpas y ofrecé hacerle uno nuevo.', acc: ['beklager jeg lager en ny', 'unnskyld jeg lager en ny til deg', 'beklager jeg lager en ny til deg', 'beklager jeg henter en ny'], kw: [['unnskyld', 'beklager'], ['ny', 'nytt', 'varm']], model: 'Beklager! Jeg lager en ny til deg.' } },
    { say: c, no: 'Takk, det var snilt av deg.', es: 'Gracias, muy amable.' }] },
  { id: 'engelsk', nodes: c => [
    { say: c, no: 'Oi, du har en aksent! Vil du heller snakke engelsk?', es: '¡Uy, tenés acento! ¿Preferís hablar en inglés?', hide: 2 },
    { ch: [{ no: 'Takk, men jeg vil gjerne øve på norsk!', es: 'Gracias, pero me gustaría practicar noruego.', ok: 1 }, { no: 'Ja, jeg er engelsk.', es: 'Sí, soy inglés/a.', ok: 0, why: 'Te preguntó si preferís HABLAR inglés, no si sos inglés/a.' }, { no: 'Nei, jeg har ingen aksent.', es: 'No, no tengo acento.', ok: 0, why: 'Mmm… un poquito sí 😉. Mejor: «quiero practicar noruego».' }] },
    { say: c, no: 'Så flott! Du snakker godt norsk, altså.', es: '¡Qué bien! La verdad es que hablás bien noruego.', fx: () => { S.mood = clamp(S.mood + 4); } }] },
  { id: 'notter', nodes: c => [
    { nar: 'En la vitrina hay un cartelito: «Gulrotkake – inneholder valnøtter».' },
    { say: c, no: 'Jeg er allergisk mot nøtter. Er det nøtter i gulrotkaka?', es: 'Soy alérgico/a a los frutos secos. ¿La torta de zanahoria tiene nueces?', hide: 2 },
    { ch: [{ no: 'Ja, dessverre. Det er valnøtter i den.', es: 'Sí, lamentablemente. Tiene nueces.', ok: 1 }, { no: 'Nei, den er helt uten nøtter.', es: 'No, no tiene nada de nueces.', ok: 0, why: '¡Peligro! El cartel dice «inneholder valnøtter» = contiene nueces.' }, { no: 'Ja, jeg er også allergisk.', es: 'Sí, yo también soy alérgico/a.', ok: 0, why: 'Te preguntó por la torta, no por vos.' }] },
    { say: c, no: 'Takk for at du sjekket! Da tar jeg heller en skolebolle.', es: '¡Gracias por fijarte! Entonces mejor me llevo un skolebolle.' }] },
  { id: 'veksel', nodes: c => { const a = pick(D.MENU.filter(m => m.p < 60)), b = pick(D.MENU.filter(m => m.p < 60 && m !== a)), tot = a.p + b.p; return [
    { say: c, no: 'Hei! En ' + a.no + ' og en ' + b.no + ', takk. Jeg betaler kontant.', es: 'Un/a ' + a.no + ' y un/a ' + b.no + '. Pago en efectivo.', hide: 2 },
    { w: { es: 'Calculá el total con el 📋 Meny (en números).', num: tot, ph: 'kr' } },
    { say: c, no: 'Her er to hundre kroner.', es: 'Acá tenés doscientas coronas.' },
    { w: { es: 'Calculá el vuelto (vekslepenger): 200 − ' + tot + '.', num: 200 - tot, ph: 'kr' } },
    { me: 'Her er ' + numNo(200 - tot) + ' kroner tilbake.' },
    { say: c, no: 'Takk! Det er ikke så mange som betaler kontant lenger, hehe.', es: '¡Gracias! Ya casi nadie paga en efectivo, jeje.' }]; } },
  { id: 'telefon', who: { n: 'I telefonen', e: '☎️' }, nodes: c => [
    { nar: '☎️ Suena el teléfono del café. Ingrid está ocupada: atendés vos.' },
    { say: c, no: 'Hei, er det Kafé Måken? Har dere åpent på mandag?', es: 'Hola, ¿es el Kafé Måken? ¿Abren el lunes?', hide: 2 },
    { ch: [{ no: 'Nei, dessverre. Vi har stengt på mandager.', es: 'No, lamentablemente. Los lunes está cerrado.', ok: 1 }, { no: 'Ja, vi har åpent hele mandagen.', es: 'Sí, abrimos todo el lunes.', ok: 0, why: 'Mirá el cartel: abre de martes a domingo.' }, { no: 'Nei, jeg jobber ikke på mandag.', es: 'No, yo no trabajo el lunes.', ok: 0, why: 'Preguntó por el café, no por vos.' }] },
    { say: c, no: 'Ok. Når åpner dere på tirsdag, da?', es: 'Bueno. ¿Y a qué hora abren el martes?' },
    { w: { es: 'Decile a qué hora abren (a las 8).', acc: ['vi åpner klokka åtte', 'klokka åtte', 'vi åpner klokken åtte', 'vi åpner klokka 8'], kw: [['åtte', '8']], model: 'Vi åpner klokka åtte.' } },
    { say: c, no: 'Supert, takk! Ha det.', es: '¡Genial, gracias! Chau.' }] },
  { id: 'maskin', nodes: c => [
    { say: 'ingrid', no: 'Å nei! Kaffemaskinen virker ikke. Vi har bare te og kakao en stund.', es: '', hide: 1 },
    { q: '¿Qué pasó?', ch: [{ es: 'Se rompió la máquina de café: por un rato solo hay té y chocolate.', ok: 1 }, { es: 'Se terminó el té.', ok: 0, why: '«Kaffemaskinen virker ikke» = la máquina de café no anda.' }, { es: 'Ingrid se va a su casa.', ok: 0, why: 'No. «En stund» = un rato.' }] },
    { say: c, no: 'Hei! En cappuccino, takk.', es: '¡Hola! Un cappuccino, por favor.' },
    { w: { es: 'Explicale que la máquina no anda y ofrecé té o chocolate.', acc: [], kw: [['beklager', 'unnskyld', 'dessverre', 'virker ikke', 'ødelagt'], ['te', 'kakao']], model: 'Beklager, kaffemaskinen virker ikke. Vil du ha te eller kakao?' } },
    { say: c, no: 'Ok, da tar jeg en kakao.', es: 'Bueno, entonces una chocolatada.' }] },
  { id: 'barn', who: { n: 'Ella (6 år)', e: '👧🏼' }, nodes: c => [
    { nar: 'Una nena se trepa a la banqueta del mostrador mientras la mamá paga.' },
    { say: c, no: 'Hvorfor snakker du så rart?', es: '¿Por qué hablás tan raro?', hide: 2 },
    { ch: [{ no: 'Fordi jeg kommer fra et annet land. Jeg lærer norsk!', es: 'Porque vengo de otro país. ¡Estoy aprendiendo noruego!', ok: 1 }, { no: 'Fordi jeg er seks år.', es: 'Porque tengo seis años.', ok: 0, why: 'La que tiene seis años es ella 😄' }, { no: 'Jeg snakker ikke.', es: 'Yo no hablo.', ok: 0, why: 'Le estás hablando… Explicale que venís de otro país.' }] },
    { say: c, no: 'Kult! Da kan jeg lære deg et ord: «snøfnugg». Det betyr når snøen faller, sånn ❄️', es: '¡Qué bueno! Entonces te enseño una palabra: «snøfnugg» = copo de nieve.' }] }
];
function shiftEvent() {
  const seen = S.ev.shift || [];
  let pool = SHIFT_EV.filter(e => !seen.includes(e.id)); if (!pool.length) { S.ev.shift = []; pool = SHIFT_EV; }
  const e = pick(pool); S.ev.shift = (S.ev.shift || []).concat(e.id);
  const [n, em] = pick(D.CUSTOMERS);
  return e.nodes(e.who || { n, e: em });
}
function openMail() {
  const L = S.mail.filter(m => !m.read);
  L.forEach(m => m.read = true);
  modal('📬 Postkassen', L.map(m => h('div', { class: 'letter' }, h('small', {}, 'Fra: ' + m.from), h('pre', { class: 'no' }, m.no), h('details', {}, h('summary', {}, 'Ver en español'), h('p', {}, m.es)))));
  save();
}

function render() {
  if (!S.started) return;
  const app = $('#app'); app.className = 'app ' + skyClass();
  document.body.className = skyClass();
  const W = weather(), pl = D.PLACES[S.place];
  const unread = Object.values(S.unread).reduce((a, b) => a + b, 0) + Object.keys(S.pend).filter(k => !S.unread[k]).length;
  const bar = (e, v, c) => h('div', { class: 'stat' }, h('span', {}, e), h('div', { class: 'sb' }, h('i', { style: 'width:' + v + '%;background:' + (v < 20 ? 'var(--bad)' : c) })));
  const hud = h('header', { class: 'hud' },
    h('div', { class: 'hrow' }, h('div', { class: 'when' }, h('b', {}, cap(D.DAYS[wd()]) + ' ' + hm(S.t)), h('small', {}, 'Dag ' + S.day + ' · ' + W.e + ' ' + W.temp + '° · Kap. ' + S.chap)),
      h('div', { class: 'money' + (S.kr < 300 ? ' low' : '') }, Math.round(S.kr).toLocaleString('es-AR') + ' kr')),
    h('div', { class: 'stats' }, bar('⚡', S.en, 'var(--ok)'), bar('🍽️', S.food, 'var(--warm)'), bar('🙂', S.mood, 'var(--sky)')));
  const people = npcsAt(S.place);
  const scene = h('section', { class: 'scene' },
    h('div', { class: 'pe' }, pl.e), h('div', { class: 'pn' }, h('b', {}, pl.no), h('small', {}, pl.sub + (S.lvl === 1 ? ' · ' + pl.es : ''))),
    people.length ? h('div', { class: 'people' }, people.map(k => { const w = whoOf(k); return h('button', { class: 'person', onclick: () => talk(k) }, h('span', { class: 'pem' }, w.e), h('span', {}, w.n), S.talked[k] ? null : h('i', {}, '💬')); })) : h('div', { class: 'empty' }, S.place === 'hjem' ? 'No hay nadie en casa.' : 'No ves a nadie conocido.'));
  const G = goals();
  const gl = h('section', { class: 'card goals' }, h('h4', {}, 'I dag · para hacer'), G.length ? G.map(([e, no, es, fn]) => h('button', { class: 'goal', onclick: fn || null }, h('span', {}, e), h('div', {}, h('b', {}, no), h('small', {}, es)), fn ? h('i', { class: 'gar' }, '›') : null)) : h('p', { class: 'small' }, 'Nada urgente. Viví tu día: salí, charlá, comprá, cociná.'));
  const AC = actions();
  if (S.place !== 'hjem') AC.push({ e: '🏠', no: 'Gå hjem', es: 'Volver a casa (' + walkMin(S.place, 'hjem') + ' min caminando)', fn: () => go('hjem') });
  AC.push({ e: '🗺️', no: 'Gå et annet sted', es: 'Ir a otro lugar del pueblo', fn: openMap });
  const acts = h('section', { class: 'acts' }, AC.map(a => h('button', { class: 'act' + (a.pri === 2 ? ' pri' : a.pri === 1 ? ' hi' : ''), onclick: a.fn }, h('span', { class: 'ae' }, a.e), h('span', {}, h('b', {}, a.no), h('small', {}, a.es)))));
  const dock = h('nav', { class: 'dock' },
    h('button', { onclick: () => openPhone() }, h('span', {}, '📱'), 'Telefon', unread ? h('i', { class: 'badge' }, unread) : null),
    h('button', { onclick: openMap }, h('span', {}, '🗺️'), 'Gå til…'),
    h('button', { onclick: () => { advance(30); render(); } }, h('span', {}, '⏳'), '30 min'));
  app.innerHTML = ''; app.append(hud, scene, gl, acts, dock);
}

/* ---------- mapa ---------- */
function openMap() {
  const M = $('#map'); M.innerHTML = '';
  const W = weather();
  const box = h('div', { class: 'mapbox' }, h('div', { class: 'fjord' }), h('div', { class: 'road' }));
  for (const [k, p] of Object.entries(D.PLACES)) {
    const here = k === S.place, m = here ? 0 : walkMin(S.place, k), ppl = npcsAt(k).filter(x => x !== 'P' || k !== 'hjem');
    box.append(h('button', { class: 'pin' + (here ? ' here' : ''), style: 'left:' + p.x + '%;top:' + p.y + '%', onclick: () => go(k) },
      h('span', { class: 'pine' }, p.e), h('b', {}, p.no), h('small', {}, here ? 'estás acá' : '🚶 ' + m + ' min'), ppl.length ? h('span', { class: 'pp' }, ppl.map(x => whoOf(x).e).join('')) : null));
  }
  M.append(h('div', { class: 'dhead' }, h('span', { class: 'de' }, '🗺️'), h('div', { class: 'dti' }, h('b', {}, 'Lysvik'), h('small', {}, W.no + ' · ' + W.temp + '°' + (W.k === 'snø' ? ' · caminar tarda más' : ''))), h('button', { class: 'mini', onclick: () => M.classList.add('hidden') }, '✕')), box,
    h('p', { class: 'small center' }, 'Las caritas muestran quién está en cada lugar ahora.'));
  M.classList.remove('hidden');
}
async function go(k, noEv) {
  $('#map').classList.add('hidden');
  if (k === S.place) return;
  if (S.place === 'hjem' && S.flags.pakke === 'dør') { hentelapp(); toast('📦 Te fuiste sin abrir: el correo dejó un aviso en el buzón.'); }
  const m = walkMin(S.place, k);
  S.place = k; advance(m); S.en = clamp(S.en - 1);
  render(); save();
  // encuentros automáticos con vecinos que todavía no conocés
  const ppl = npcsAt(k).filter(x => x !== 'P' && !S.met[x] && INTRO[x] && x !== 'ingrid');
  if (ppl.length && !dlgOpen) { await wait(350); talk(ppl[0]); }
  else if (!dlgOpen && !noEv) { await wait(350); maybeEvent(k); }
}

/* ---------- teléfono ---------- */
let phoneTab = 'home', phoneTh = null;
function openPhone(tab) { phoneTab = tab || 'home'; phoneTh = null; $('#phone').classList.remove('hidden'); drawPhone(); }
function closePhone() { $('#phone').classList.add('hidden'); render(); }
function drawPhone() {
  const L = $('#phone'); L.innerHTML = '';
  const APPS = [['meld', '💬', 'Meldinger'], ['tel', '📞', 'Telefon'], ['kal', '📅', 'Kalender'], ['jobb', '💼', 'Jobb'], ['bank', '💳', 'Bank'], ['nyheter', '📰', 'Nyheter'], ['ordbok', '📖', 'Ordbok'], ['innst', '⚙️', 'Innstillinger']];
  const top = h('div', { class: 'ptop' }, h('span', {}, hm(S.t)), h('b', {}, phoneTab === 'home' ? 'Telefon' : (APPS.find(a => a[0] === phoneTab) || [, , 'Meldinger'])[2]),
    h('button', { class: 'mini', onclick: () => { if (phoneTab === 'home') closePhone(); else if (phoneTab === 'meld' && phoneTh) { phoneTh = null; drawPhone(); } else { phoneTab = 'home'; drawPhone(); } } }, phoneTab === 'home' ? '✕' : '‹ Volver'));
  const body = h('div', { class: 'pbody' });
  if (phoneTab === 'home') {
    const unread = Object.values(S.unread).reduce((a, b) => a + b, 0);
    body.append(h('div', { class: 'agrid' }, APPS.map(([k, e, n]) => h('button', { class: 'app-i', onclick: () => { phoneTab = k; drawPhone(); } }, h('span', {}, e), n,
      k === 'meld' && (unread || Object.keys(S.pend).length) ? h('i', { class: 'badge' }, unread || '!') : null, k === 'bank' && S.bills.some(b => !b.paid) ? h('i', { class: 'badge' }, '!') : null))));
  }
  if (phoneTab === 'meld') {
    if (!phoneTh) {
      const ths = Object.keys(S.msgs).sort((a, b) => S.msgs[b][S.msgs[b].length - 1].T - S.msgs[a][S.msgs[a].length - 1].T);
      if (!ths.length) body.append(h('p', { class: 'small center' }, 'Sin mensajes todavía.'));
      for (const th of ths) { const w = thWho(th), last = S.msgs[th][S.msgs[th].length - 1];
        body.append(h('button', { class: 'thr', onclick: () => { phoneTh = th; S.unread[th] = 0; drawPhone(); render(); } }, h('span', { class: 'te' }, w.e), h('span', { class: 'tt' }, h('b', {}, w.n), h('small', {}, (last.f === 'me' ? 'Du: ' : '') + last.no)), S.unread[th] ? h('i', { class: 'badge' }, S.unread[th]) : S.pend[th] ? h('i', { class: 'badge' }, '!') : null)); }
    } else {
      const th = phoneTh, list = h('div', { class: 'chat' });
      for (const m of S.msgs[th] || []) {
        const es = m.es ? h('div', { class: 'ces' + (S.lvl === 1 ? '' : ' hidden') }, m.es) : null;
        list.append(h('div', { class: 'cm ' + (m.f === 'me' ? 'me' : 'them') }, h('div', {}, m.no), es, m.f !== 'me' ? h('div', { class: 'ctools' }, h('button', { class: 'mini', onclick: () => say(m.no) }, '🔊'), es && S.lvl > 1 ? h('button', { class: 'mini', onclick: () => es.classList.toggle('hidden') }, 'ES') : null) : null, h('small', {}, D.DAYS[wd(dayOf(m.T))].slice(0, 3) + ' ' + hm(minOf(m.T)))));
      }
      body.append(list);
      if (S.pend[th]) body.append(h('button', { class: 'btn big', onclick: () => reply(th) }, '✍️ Responder'));
      setTimeout(() => { body.scrollTop = body.scrollHeight; }, 20);
    }
  }
  if (phoneTab === 'tel') {
    const C = Object.keys(S.contacts).filter(k => ['P', 'lege', 'leif', 'ingrid', 'jonas', 'ahmed', 'kari'].includes(k));
    body.append(h('p', { class: 'small' }, 'Llamá cuando necesites algo: turnos, arreglos, avisar que estás enfermo/a…'));
    for (const k of C) { const w = thWho(k), urgent = CALLS[k] && CALLS[k]();
      body.append(h('div', { class: 'thr' }, h('span', { class: 'te' }, w.e), h('span', { class: 'tt' }, h('b', {}, w.n), h('small', {}, { P: 'tu pareja', lege: 'consultorio médico · 61 23 45 67', leif: 'electricista · imán en la heladera', ingrid: 'tu jefa', jonas: 'vecino', ahmed: 'compañero', kari: 'vecina' }[k])),
        h('button', { class: 'mini' + (urgent ? ' hot' : ''), onclick: () => k === 'P' ? toast(S.pname + ' está ' + (partnerHome() ? 'en casa' : 'trabajando') + '. Mejor mandale un mensaje 😉') : call(k) }, '📞 Ring'))); }
  }
  if (phoneTab === 'kal') {
    const now = abs(), items = [];
    for (const a of S.appts.filter(a => !a.done && !a.missed && a.end >= now)) items.push([a.T, '📅 ' + a.no, a.es + ' · ' + D.PLACES[a.place].no]);
    for (let d = S.day; d < S.day + 7; d++) { const sh = todayShift(d); if (sh && !S.shiftLog[d] && !(d === S.day && S.excused[d])) items.push([at(d, sh.f), '☕ Jobb ' + hm(sh.f) + '–' + hm(sh.t), 'Turno en Kafé Måken']); }
    items.sort((a, b) => a[0] - b[0]);
    if (!items.length) body.append(h('p', { class: 'small center' }, 'Nada en el calendario esta semana.'));
    for (const [T, no, es] of items) body.append(h('div', { class: 'kal' }, h('b', {}, cap(D.DAYS[wd(dayOf(T))]) + ' ' + hm(minOf(T))), h('div', {}, h('span', {}, no), h('small', {}, (dayOf(T) === S.day ? 'hoy · ' : dayOf(T) === S.day + 1 ? 'mañana · ' : '') + es))));
  }
  if (phoneTab === 'jobb') {
    for (const j of D.JOBS.filter(j => S.day >= j.from)) {
      const st = S.apps[j.id];
      body.append(h('div', { class: 'ad' }, h('div', { class: 'adh' }, h('span', {}, j.e), h('div', {}, h('b', {}, j.title), h('small', {}, j.firm))),
        j.text.map(t => h('p', { class: 'no' }, t)), h('details', {}, h('summary', {}, 'Ver resumen en español'), h('p', { class: 'small' }, j.es)),
        st ? h('div', { class: 'st' }, { sent: '✉️ Postulación enviada', invited: '📅 Te invitaron a una entrevista', hired: '✅ Trabajás acá', nei: '❌ Rechazada (leé el mensaje)', venter: '⏳ Te contactan en enero' }[st] || st)
          : h('button', { class: 'btn', onclick: () => { closePhone(); apply(j.id); } }, 'Søk på stillingen')));
    }
  }
  if (phoneTab === 'bank') {
    body.append(h('div', { class: 'bal' }, h('small', {}, 'Brukskonto'), h('b', {}, Math.round(S.kr).toLocaleString('es-AR') + ' kr')));
    const unpaid = S.bills.filter(b => !b.paid);
    if (unpaid.length) body.append(h('h4', {}, 'Regninger (facturas)'));
    for (const b of unpaid) body.append(h('div', { class: 'bill' + (b.late ? ' late' : '') }, h('div', {}, h('b', {}, b.from), h('small', {}, b.no + ' · Forfall: ' + cap(D.DAYS[wd(b.due)]) + ' (dag ' + b.due + ')' + (b.late ? ' · PURRING' : ''))), h('b', {}, b.amount + ' kr'),
      h('button', { class: 'mini hot', onclick: () => { if (S.kr < b.amount) return toast('No te alcanza la plata.'); S.kr -= b.amount; b.paid = true; addTx(b.from, -b.amount); sfx('coin'); toast('✅ Betalt! (pagado)'); save(); drawPhone(); } }, 'Betal')));
    body.append(h('h4', {}, 'Siste bevegelser (últimos movimientos)'));
    for (const t of S.tx.slice(0, 12)) body.append(h('div', { class: 'tx' }, h('span', {}, cap(D.DAYS[wd(t.d)]).slice(0, 3) + ' · ' + t.no), h('b', { class: t.a >= 0 ? 'pos' : '' }, (t.a >= 0 ? '+' : '') + t.a + ' kr')));
  }
  if (phoneTab === 'nyheter') {
    const W = weather(S.day + 1), ids = [0, 1, 2].map(i => Math.floor(seed(S.day * 3 + i) * D.NEWS.length));
    const items = [...new Set(ids)].map(i => D.NEWS[i]);
    if (S.day === 1) items.unshift(['Kafé Måken søker servitør', 'El Kafé Måken busca camarero/a']);
    if (S.day >= 8 && S.day <= 10) items.unshift(['Influensa: mange syke i Lysvik', 'Gripe: muchos enfermos en Lysvik']);
    items.unshift(['Været i morgen: ' + W.no.toLowerCase() + ', ' + W.temp + ' grader', 'El clima mañana: ' + W.es + ', ' + W.temp + ' grados']);
    for (const [no, es] of items) body.append(h('div', { class: 'news' }, h('b', { class: 'no' }, no), h('details', {}, h('summary', {}, 'ES'), h('small', {}, es))));
  }
  if (phoneTab === 'ordbok') {
    body.append(h('div', { class: 'bal' }, h('small', {}, 'Tu nivel aproximado'), h('b', {}, nivel()), h('small', {}, S.xp + ' puntos de noruego')));
    const ph = Object.entries(S.phr).sort((a, b) => (b[1].bad - b[1].ok) - (a[1].bad - a[1].ok)).slice(0, 40);
    if (ph.length) body.append(h('h4', {}, 'Frases que practicaste'));
    for (const [no, v] of ph) body.append(h('div', { class: 'tx' }, h('span', { class: 'no' }, no), h('button', { class: 'mini', onclick: () => say(no) }, '🔊'), h('small', {}, (v.bad > v.ok ? '⚠️ ' : '✓ ') + v.ok + '/' + (v.ok + v.bad))));
    if (S.miss.length) { body.append(h('h4', {}, 'Errores recientes')); for (const m of S.miss.slice(0, 10)) body.append(h('div', { class: 'tx' }, h('span', {}, h('s', {}, m.no), h('small', {}, ' ' + m.why)))); }
  }
  if (phoneTab === 'innst') {
    const lv = [[1, 'Recién llegado/a', 'Ves todo en noruego y en español. Al escribir tenés banco de palabras.'], [2, 'Me defiendo (A2)', 'Noruego visible; la traducción, solo si la pedís. Pistas con las primeras letras.'], [3, 'Avanzado (B1)', 'Escuchás primero: el texto aparece solo si lo pedís. Sin pistas. Clientes más difíciles.']];
    body.append(h('h4', {}, 'Nivel de ayuda'), lv.map(([n, t, d]) => h('button', { class: 'lvl' + (S.lvl === n ? ' on' : ''), onclick: () => { S.lvl = n; save(); drawPhone(); } }, h('b', {}, t), h('small', {}, d))));
    body.append(h('h4', {}, 'Sonido'), h('div', { class: 'row' }, h('button', { class: 'mini', onclick: () => { S.sound = !S.sound; save(); drawPhone(); } }, S.sound ? '🔊 Voz activada' : '🔇 Voz apagada'), h('button', { class: 'mini', onclick: () => { S.slow = !S.slow; save(); drawPhone(); say('Hei! Hvordan har du det?'); } }, S.slow ? '🐢 Voz lenta' : '🐇 Voz normal')),
      canHear() ? null : h('p', { class: 'small' }, '⚠️ Tu dispositivo no tiene voz noruega: vas a ver siempre los textos.'));
    let armed = false;
    const rb = h('button', { class: 'mini', onclick: () => { if (!armed) { armed = true; rb.textContent = '⚠️ Tocá otra vez para borrar la partida'; return; } try { localStorage.removeItem(KEY); } catch (e) {} S = JSON.parse(JSON.stringify(DEF)); save(); closePhone(); setup(); } }, '🗑️ Empezar una vida nueva');
    body.append(h('h4', {}, 'Partida'), rb);
  }
  L.append(h('div', { class: 'phone' }, top, body));
}
async function reply(th) {
  const rk = S.pend[th], R = REPLY[rk]; if (!R) { delete S.pend[th]; drawPhone(); return; }
  $('#phone').classList.add('hidden');
  const last = (S.msgs[th] || []).filter(m => m.f !== 'me').slice(-1)[0];
  let written = '';
  const w = typeof R.w === 'function' ? R.w() : R.w;
  const r = await dialog({ title: thWho(th).n, sub: 'respuesta por mensaje', e: thWho(th).e, end: 'Volver al chat ▸', nodes: [
    last ? { say: th === 'P' ? 'P' : { n: thWho(th).n, e: thWho(th).e }, no: last.no, es: last.es } : null,
    { w: Object.assign({}, w, { after: (res, g, txt, rr) => { written = g === 'skip' || g === 'bad' ? (w.model || txt) : txt; } }) }
  ].filter(Boolean) });
  delete S.pend[th];
  S.msgs[th].push({ f: 'me', no: written || w.model, T: abs() });
  if (R.after) R.after(r);
  advance(3); save();
  phoneTab = 'meld'; phoneTh = th; $('#phone').classList.remove('hidden'); drawPhone(); render();
}

/* ---------- mañana ---------- */
function morning() {
  const W = weather(), sh = todayShift(), ap = S.appts.filter(a => !a.done && dayOf(a.T) === S.day);
  modal('☀️ ' + cap(D.DAYS[wd()]) + ' · dag ' + S.day, [
    h('p', { class: 'no' }, 'God morgen! ' + W.e + ' ' + W.no + ', ' + W.temp + ' grader.'),
    S.lvl === 1 ? h('p', { class: 'small' }, '¡Buen día! ' + cap(W.es) + ', ' + W.temp + ' grados.') : null,
    sh && !S.excused[S.day] ? h('p', {}, '☕ Hoy trabajás de ' + hm(sh.f) + ' a ' + hm(sh.t) + '.') : null,
    ap.map(a => h('p', {}, '📅 ' + hm(minOf(a.T)) + ' · ' + a.es)),
    wd() === 0 ? h('p', { class: 'small' }, 'Lunes: el Kafé Måken está cerrado.') : null,
    S.kr < 400 ? h('p', { class: 'small warn' }, '⚠️ Te queda poca plata: ' + Math.round(S.kr) + ' kr.') : null,
    S.food < 30 ? h('p', { class: 'small warn' }, '🍽️ Tenés hambre: desayuná algo (🥪 Spise noe o una 🥣 havregrøt).') : null
  ]);
  render();
}

/* ================= inicio ================= */
function setup() {
  const app = $('#app'); app.innerHTML = ''; app.className = 'app dusk'; document.body.className = 'dusk';
  let pg = S.pg || 'hun', lvl = S.lvl || 2;
  const name = h('input', { class: 'inp', placeholder: 'Tu nombre', value: S.name || '', maxlength: 20 });
  const pn = h('input', { class: 'inp', placeholder: 'Nombre de tu pareja', value: S.pname || 'Mia', maxlength: 20 });
  const gbox = h('div', { class: 'row' }), lbox = h('div', { class: 'lvls' });
  const drawG = () => { gbox.innerHTML = ''; [['hun', '👩🏻 Ella (hun)'], ['han', '👨🏻 Él (han)']].forEach(([k, t]) => gbox.append(h('button', { class: 'mini' + (pg === k ? ' on' : ''), onclick: () => { pg = k; drawG(); } }, t))); };
  const drawL = () => { lbox.innerHTML = ''; [[1, '🌱 Recién llegado/a', 'Todo traducido, banco de palabras'], [2, '🙂 Me defiendo (A2)', 'Noruego primero, ayuda si la pedís'], [3, '🔥 Avanzado (B1)', 'Escuchás primero, sin pistas']].forEach(([n, t, d]) => lbox.append(h('button', { class: 'lvl' + (lvl === n ? ' on' : ''), onclick: () => { lvl = n; drawL(); } }, h('b', {}, t), h('small', {}, d)))); };
  drawG(); drawL();
  app.append(h('div', { class: 'intro card' },
    h('div', { class: 'logo' }, '🏔️'), h('h1', {}, 'Nytt liv'), h('p', { class: 'tag' }, 'Una vida nueva en Noruega, en noruego.'),
    h('p', {}, 'Te acabás de mudar a ', h('b', {}, 'Lysvik'), ', un pueblo junto a un fiordo, con tu pareja. Tenés unos ahorros, un departamento casi vacío y ningún trabajo.'),
    h('p', {}, 'Todo pasa en noruego: los mensajes, el súper, el trabajo, los vecinos, el médico. El tiempo corre con cada cosa que hacés, y la gente del pueblo tiene su propia vida.'),
    h('label', {}, 'Tu nombre (para los formularios)', name), h('label', {}, 'Tu pareja', pn), gbox,
    h('h4', {}, '¿Cuánto noruego sabés?'), lbox,
    h('button', { class: 'btn big', onclick: () => {
      unlockVoice();
      S = JSON.parse(JSON.stringify(DEF));
      S.name = (name.value.trim() || 'Alex').replace(/[<>]/g, ''); S.pname = (pn.value.trim() || 'Mia').replace(/[<>]/g, ''); S.pg = pg; S.lvl = lvl; S.started = true;
      newDay(); S.sched = S.sched.filter(e => e.k !== 'pLunch');
      save(); render(); startDay1();
    } }, 'Empezar mi vida en Lysvik ▸')));
}
async function startDay1() {
  await dialog({ title: 'Lunes, 08:00', sub: 'Fjordveien 12 · día 1', e: '🏠', nodes: [
    { nar: 'Ayer llegaron a Lysvik. Todavía hay cajas por todos lados. Afuera, nieve y un cielo que recién empieza a aclarar.' },
    { say: 'P', no: 'God morgen! Har du sovet godt?', es: '¡Buen día! ¿Dormiste bien?' },
    { ch: [{ no: 'Ja, takk! Og du?', es: '¡Sí, gracias! ¿Y vos?', ok: 1 }, { no: 'Ja, jeg sover nå.', es: 'Sí, estoy durmiendo ahora.', ok: 0, why: '«Sover nå» = estoy durmiendo ahora. Te preguntó si dormiste bien.' }, { no: 'God natt!', es: '¡Buenas noches!', ok: 0, why: '¡Es de mañana! «God natt» se dice al irse a dormir.' }] },
    { say: 'P', no: 'Jeg også. I dag begynner jeg i den nye jobben min. Jeg er litt nervøs!', es: 'Yo también. Hoy empiezo en mi trabajo nuevo. ¡Estoy un poco nervioso/a!' },
    { w: { es: 'Deseale suerte: «¡Suerte!»', acc: ['lykke til', 'lykke til i dag', 'lykke til med jobben', 'lykke til med den nye jobben'], kw: [['lykke']], model: 'Lykke til!' } },
    { say: 'P', no: 'Takk! Kjøleskapet er helt tomt. Kan du handle i dag? Jeg sender deg en liste.', es: '¡Gracias! La heladera está vacía. ¿Podés hacer las compras hoy? Te mando una lista.' },
    { ch: [{ no: 'Ja, selvfølgelig.', es: 'Sí, por supuesto.', ok: 1 }, { no: 'Nei, jeg har ikke kjøleskap.', es: 'No, no tengo heladera.', ok: 0, why: 'Sí tienen heladera, está vacía («tomt»).' }, { no: 'Ja, jeg sender deg en liste.', es: 'Sí, te mando una lista.', ok: 0, why: 'La lista te la manda ' + pron() + '. Vos decí que sí: «Ja, selvfølgelig».' }] },
    { say: 'P', no: 'Og husk å se etter jobb! Kafeen i sentrum søker folk, tror jeg. Ha det!', es: '¡Y acordate de buscar trabajo! Creo que el café del centro busca gente. ¡Chau!' },
    { ch: [{ no: 'Ha det! Vi ses i kveld.', es: '¡Chau! Nos vemos a la noche.', ok: 1 }, { no: 'Hei hei, god natt.', es: 'Chau, buenas noches.', ok: 0, why: 'Es de mañana. «Vi ses i kveld» = nos vemos a la noche.' }] },
    { nar: S.pname + ' se va. Estás solo/a en tu nueva casa, con el celular en la mano.' }
  ] });
  S.req = { items: ['melk', 'brod', 'egg', 'ost', 'tomater'], day: 1, r: 'omelett' };
  S.t = 495;
  msg('P', 'Handleliste 🛒: melk, brød, egg, ost og tomater. Og noe til middag? Kanskje pasta? ❤️', 'Lista: leche, pan, huevos, queso y tomates. ¿Y algo para la cena? ¿Fideos, quizás?', { rk: 'okReq' });
  save(); render();
  setTimeout(() => modal('📱 Cómo se juega', [
    h('p', {}, '👉 Arriba ves el día, la hora, la plata y cómo estás: ⚡ energía, 🍽️ hambre, 🙂 ánimo.'),
    h('p', {}, '🗺️ «Gå til…» te lleva a otro lugar (caminar lleva tiempo). 📱 El teléfono tiene mensajes, llamadas, avisos de trabajo, el banco y las noticias.'),
    h('p', {}, '📝 «I dag» te recuerda lo pendiente. Lo que no hagas, también tiene consecuencias.'),
    h('p', {}, '✍️ Vas a escribir mucho: no hace falta que sea perfecto. Si se entiende, vale. Tenés botones æ ø å.')]), 400);
}
function boot() {
  if (!S.started) return setup();
  if (S.log.day !== S.day) S.log = { day: S.day, did: [] };
  render();
}
document.addEventListener('click', unlockVoice, { once: true });
boot();
cloudInit();
window.__nl = { setSample(f) { sampleFn = f; }, get S() { return S; }, set S(v) { S = v; }, advance, render, talk, shift, todayShift, checkWrite, parseOrder, orderText, apply, sleep, openShop, cook, go, abs, at, save, tick, D, npcsAt, CALLS, call, EV, maybeEvent, tv, book, loppe, mate, pakkeDoor, pakkeHent, shiftEvent, tidOrd, interview: () => interview(S.appts.find(a => a.k === 'intervju')) };
})();
