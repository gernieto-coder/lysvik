/* Lysvik – motor del juego */
(() => {
'use strict';
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sample = (a, n) => shuffle(a).slice(0, n);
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

/* ---------- estado ---------- */
const KEY = 'lysvik-v1';
const DEF = { lys: 0, words: {}, games: {}, streak: 0, lastDay: '', sound: true, slow: false, intro: false, placed: false, askedTest: false, open: {} };
let S = JSON.parse(JSON.stringify(DEF));
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
const saveLocal = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
/* nube: solo existe cuando el juego corre dentro de Claude; guarda el progreso por persona */
let cloudDoc = null, cloudOK = false, cloudQ = Promise.resolve(), cTts = null;
const save = () => {
  S.ts = Date.now(); saveLocal();
  if (cloudOK && cloudDoc) { const json = JSON.stringify(S), lys = S.lys; cloudQ = cloudQ.then(() => cloudDoc.set({ json, lys, ts: S.ts })).catch(() => {}); }
};
async function cloudInit() {
  const C = window.claude; if (!C || typeof C.use !== 'function') return;
  try { C.use('tts').then(t => { cTts = t || null; }, () => {}); } catch (e) {}
  try {
    const [db, user] = await Promise.all([C.use('db'), C.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    cloudDoc = db.doc('data/users/' + id + '/lysvik');
    const snap = await cloudDoc.get();
    if (snap && snap.exists) {
      const d = snap.data(), R = d && d.json ? JSON.parse(d.json) : null;
      if (R && (R.lys || 0) > S.lys) {
        S = Object.assign(JSON.parse(JSON.stringify(DEF)), R); saveLocal();
        if (S.intro) $('#modal').className = 'modal hidden';
        if (!$('#hub').classList.contains('hidden')) renderHub();
        toast('☁️ Progreso recuperado: ' + S.lys + ' ✨', 2600);
      }
    }
    cloudOK = !(snap && snap.metadata && snap.metadata.fromCache);
    if (cloudOK && S.lys > 0) save();
  } catch (e) {}
}
const dayStr = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();

function track(no, es, ok) {
  const w = S.words[no] || (S.words[no] = { es, ok: 0, bad: 0 });
  w.es = es; if (ok) w.ok++; else w.bad++; w.t = Date.now();
}
const stars = w => Math.max(0, Math.min(3, w.ok - w.bad));
const weight = no => { const w = S.words[no]; return w ? 1 + (3 - stars(w)) * 1.2 : 3; };
function wpick(list, key, n) {
  const pool = list.map(x => ({ x, w: weight(key(x)) })), out = [];
  while (out.length < n && pool.length) {
    let r = Math.random() * pool.reduce((s, p) => s + p.w, 0), i = 0;
    while (i < pool.length - 1 && r > pool[i].w) { r -= pool[i].w; i++; }
    out.push(pool.splice(i, 1)[0].x);
  }
  return out;
}

/* ---------- voz y sonido ---------- */
let voice = null;
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
function loadVoices() { try { const vs = synth.getVoices(); voice = vs.find(v => /^(nb|no)([-_]|$)/i.test(v.lang)) || null; } catch (e) {} }
if (synth) { loadVoices(); try { synth.onvoiceschanged = loadVoices; } catch (e) {} }
function say(t) {
  if (!S.sound) return;
  t = t.replace(/…/g, ', ');
  if (!voice && cTts) { try { cTts.speak(t, { language: 'nb-NO', rate: S.slow ? 0.75 : 1 }).catch(e => { if (e && e.code === 'not_granted') cTts = null; }); return; } catch (e) {} }
  if (!synth) return;
  try {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'nb-NO'; if (voice) u.voice = voice; u.rate = S.slow ? 0.7 : 0.92;
    synth.speak(u);
  } catch (e) {}
}
let unlocked = false;
function unlockVoice() { // iOS exige que la primera voz salga de un toque directo
  if (unlocked || !synth) return; unlocked = true;
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; u.lang = 'nb-NO'; synth.speak(u); } catch (e) {}
}
let actx = null;
function sfx(kind) {
  if (!S.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const seq = { ok: [[660, 0], [880, .09]], bad: [[220, 0], [180, .12]], win: [[523, 0], [659, .1], [784, .2], [1047, .32]], tap: [[520, 0]] }[kind] || [];
    for (const [f, d] of seq) {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + d;
      o.type = kind === 'bad' ? 'sawtooth' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(kind === 'tap' ? .05 : .12, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .22);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + .24);
    }
  } catch (e) {}
}

/* ---------- números y hora ---------- */
const N1 = ['null','en','to','tre','fire','fem','seks','sju','åtte','ni','ti','elleve','tolv','tretten','fjorten','femten','seksten','sytten','atten','nitten'];
const N10 = ['','','tjue','tretti','førti','femti','seksti','sytti','åtti','nitti'];
function numNo(n) {
  if (n >= 1000) { const th = Math.floor(n / 1000), r = n % 1000; return (th === 1 ? 'tusen' : N1[th] + ' tusen') + (r ? (r < 100 ? ' og ' : ' ') + numNo(r).replace(/^hundre/, 'ett hundre') : ''); }
  if (n < 20) return N1[n];
  if (n < 100) return N10[Math.floor(n / 10)] + (n % 10 ? N1[n % 10] : '');
  const hd = Math.floor(n / 100), r = n % 100;
  return (hd === 1 ? 'hundre' : N1[hd] + ' hundre') + (r ? ' og ' + numNo(r) : '');
}
function tidNo(hh, m) {
  const H = n => n === 1 ? 'ett' : N1[n], nx = hh % 12 + 1;
  return ({ 0: H(hh), 5: 'fem over ' + H(hh), 10: 'ti over ' + H(hh), 15: 'kvart over ' + H(hh), 20: 'ti på halv ' + H(nx), 25: 'fem på halv ' + H(nx),
    30: 'halv ' + H(nx), 35: 'fem over halv ' + H(nx), 40: 'ti over halv ' + H(nx), 45: 'kvart på ' + H(nx), 50: 'ti på ' + H(nx), 55: 'fem på ' + H(nx) })[m];
}
const tidHint = m => ({ 0: 'hora en punto', 5: '«over» = pasadas', 10: '«over» = pasadas', 15: '«kvart over» = y cuarto',
  20: '«ti på halv fire» = 10 min ANTES de las 3:30', 25: '«fem på halv fire» = 5 min ANTES de las 3:30', 30: '¡Ojo! «halv fire» = 3:30 (media hora PARA las cuatro)',
  35: '«fem over halv fire» = 5 min DESPUÉS de las 3:30', 40: '«ti over halv fire» = 10 min DESPUÉS de las 3:30', 45: '«kvart på» = menos cuarto', 50: '«på» = para / menos', 55: '«på» = para / menos' })[m];

/* plural: dos formas equivocadas pero creíbles */
function plWrong(w, mode) {
  const e = w.no.endsWith('e'), right = w[mode];
  const c = mode === 'pl' ? [e ? w.no + 'r' : w.no + 'er', w.no, w.no + 'e'] : [e ? w.no + 'ne' : w.no + 'ene', w.no + 'a', w.pl + 'ne', w.def + 'e'];
  return [...new Set(c)].filter(x => x !== right).slice(0, 2);
}

/* ---------- UI común ---------- */
let roundId = 0, timers = [];
const later = (fn, ms) => { const id = roundId; timers.push(setTimeout(() => { if (id === roundId) fn(); }, ms)); };
function stage() { const s = $('#stage'); s.replaceChildren(); return s; }
function toast(msg, ms = 1800) { const t = h('div', { class: 'toast' }, msg); document.body.append(t); setTimeout(() => t.remove(), ms); }
function show(name) {
  for (const id of ['hub', 'play', 'ordbok']) $('#' + id).classList.toggle('hidden', id !== name);
  $('#nav').classList.toggle('hidden', name === 'play');
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.s === name));
  $('#sheet').className = 'sheet hidden';
  window.scrollTo(0, 0);
}
function bubble(who, no, opt = {}) {
  const txt = h('div', { class: 'b-no' + (opt.hidden ? ' blur' : '') }, no);
  const gl = h('div', { class: 'b-gl hidden' }, (opt.peek || []).map(([a, b]) => h('span', { class: 'gl' }, h('b', null, a), ' = ' + b)));
  const el = h('div', { class: 'bubble' }, h('div', { class: 'b-who' }, who),
    h('div', { class: 'b-body' }, txt, opt.es && h('div', { class: 'b-es' }, opt.es), gl,
      h('div', { class: 'b-btns' },
        h('button', { class: 'mini', onclick: () => say(no) }, '🔊 Hør igjen'),
        opt.hidden && h('button', { class: 'mini', onclick: e => { txt.classList.remove('blur'); e.target.remove(); } }, '👁 Vis tekst'),
        opt.peek && opt.peek.length && h('button', { class: 'mini', onclick: () => { gl.classList.toggle('hidden'); el.peeked = true; } }, '💡 Ayuda'))));
  el.reveal = () => txt.classList.remove('blur');
  if (!opt.mute) later(() => say(no), 300);
  return el;
}
function finish(ok, info, done) {
  const good = ok || info.solved;
  sfx(good ? 'ok' : 'bad');
  const sh = $('#sheet'); sh.className = 'sheet ' + (good ? 'good' : 'nope');
  sh.replaceChildren(
    h('div', { class: 'sh-t' }, ok ? pick(['Riktig! 🎉', 'Bra jobba! ⭐', 'Flott! ✨', 'Helt riktig! 👏', 'Kjempebra! 🌟']) : good ? 'Riktig – til slutt! 👍' : pick(['Nesten! 💪', 'Ikke helt …', 'Uff da! Neste gang går det.'])),
    info.no && h('div', { class: 'sh-no' }, info.no, h('button', { class: 'mini', onclick: () => say(info.no) }, '🔊')),
    info.es && h('div', { class: 'sh-es' }, info.es),
    info.tip && h('div', { class: 'sh-tip' }, '💡 ' + info.tip),
    h('button', { class: 'btn big', onclick: () => { sh.className = 'sheet hidden'; done(ok); } }, 'Neste ➜'));
}

/* ---------- minijuegos ---------- */
const GAMES = {};
const ORDER = ['kafe', 'fiske', 'post', 'troll', 'prat', 'buss', 'klaer'];

/* 1. Kafé */
GAMES.kafe = {
  e: '☕', no: 'Kafeen', es: 'Escuchar pedidos · comida · números', who: '👩‍🍳', need: 0, n: 4, pts: 4,
  how: 'Kari te deja a cargo del café. Escuchá lo que pide cada cliente, armá la bandeja y después cobrá: tecleá en la caja el precio que oís.',
  lv: ['Pedidos cortos, precios redondos', 'Pedidos más largos, primero solo de oído', 'Clientes que cambian de idea y precios de 3 cifras', 'B1 · Pedidos grandes para el dugnad: cambios de idea y precios de 4 cifras'],
  task(ctx, done) {
    const lvl = ctx.lvl, st = stage();
    const menu = wpick(CAFE, x => x.g + ' ' + x.sg, 8);
    const order = sample(menu, lvl === 1 ? rnd(1, 2) : lvl === 4 ? 3 : rnd(2, 3)).map(it => ({ it, q: lvl === 1 ? (Math.random() < .65 ? 1 : 2) : rnd(1, 3) }));
    const fmt = o => o.q === 1 ? o.it.g + ' ' + o.it.sg : numNo(o.q) + ' ' + o.it.pl;
    const list = a => a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' og ' + a[a.length - 1];
    const items = list(order.map(fmt));
    let txt = pick(CAFE_ORDERS).replace('{x}', items);
    if (lvl >= 3 && Math.random() < (lvl === 3 ? .45 : .7)) {
      const decoy = pick(menu.filter(m => !order.some(o => o.it === m)));
      txt = 'Hei! Jeg vil gjerne ha ' + decoy.g + ' ' + decoy.sg + ' … nei, vent! Jeg tar heller ' + items + ', takk.';
    }
    const peek = order.map(o => [o.it.g + ' ' + o.it.sg, o.it.es]);
    if (order.some(o => o.q > 1)) peek.push(['to / tre', 'dos / tres']);
    const bub = bubble(pick(CUSTOMERS), txt, { hidden: lvl >= 2, peek });
    let clean = true, tries = 0; const tray = new Map();
    const trayEl = h('div', { class: 'tray' });
    const drawTray = () => {
      trayEl.replaceChildren(...(tray.size ? [...tray].map(([it, q]) => h('button', { onclick: () => { q > 1 ? tray.set(it, q - 1) : tray.delete(it); drawTray(); } }, it.e, h('small', null, '×' + q)))
        : [h('span', { class: 'ph' }, '🍽️ Brett (bandeja): tocá el menú para servir')]));
    };
    drawTray();
    const menuEl = h('div', { class: 'menu' }, menu.map(it => h('button', { onclick: () => { sfx('tap'); tray.set(it, (tray.get(it) || 0) + 1); drawTray(); } },
      h('span', { class: 'e' }, it.e), lvl < 3 && h('small', null, it.sg))));
    const serve = h('button', { class: 'btn big', onclick: check }, '🛎️ Server!');
    st.append(h('div', { class: 'task' }, 'Kunden bestiller · el cliente pide'), bub, trayEl, menuEl, serve);
    function check() {
      const good = order.every(o => tray.get(o.it) === o.q) && tray.size === order.length;
      if (good) { sfx('ok'); order.forEach(o => track(o.it.g + ' ' + o.it.sg, o.it.es, clean && !bub.peeked)); return pay(); }
      clean = false; tries++; bub.reveal(); trayEl.classList.remove('shake'); void trayEl.offsetWidth; trayEl.classList.add('shake'); sfx('bad');
      if (tries >= 2) { order.forEach(o => track(o.it.g + ' ' + o.it.sg, o.it.es, false)); finish(false, { no: txt, es: 'Pedía: ' + order.map(o => o.q + ' × ' + o.it.e + ' ' + o.it.sg).join(' · ') }, done); }
      else { toast('Ikke helt … hør en gang til! 👂'); say(txt); }
    }
    function pay() {
      const price = lvl === 1 ? rnd(4, 19) * 5 : lvl === 2 ? rnd(21, 199) : lvl === 3 ? rnd(101, 999) : rnd(1050, 4999);
      const ptxt = pick(['Det blir {n} kroner.', 'Det koster {n} kroner.', '{N} kroner, takk!']).replace('{n}', numNo(price)).replace('{N}', numNo(price).replace(/^./, c => c.toUpperCase()));
      const st2 = stage(); let val = '', t2 = 0;
      const b2 = bubble('👩‍🍳', ptxt, { hidden: lvl >= 2, peek: [['kroner', 'coronas'], ['tjue · tretti · førti · femti', '20 · 30 · 40 · 50'], ['seksti · sytti · åtti · nitti', '60 · 70 · 80 · 90'], ['hundre', '100'], ['tusen', '1000']] });
      const till = h('div', { class: 'till' }, '— kr');
      const upd = () => till.textContent = (val || '—') + ' kr';
      const keys = h('div', { class: 'keys' }, ['1','2','3','4','5','6','7','8','9','⌫','0','OK'].map(k => h('button', { class: k === 'OK' ? 'okk' : '', onclick: () => {
        if (k === '⌫') val = val.slice(0, -1); else if (k === 'OK') return ok2(); else if (val.length < 4) { val += k; sfx('tap'); }
        upd();
      } }, k)));
      st2.append(h('div', { class: 'task' }, 'Kassa · tecleá el precio en la caja'), b2, till, keys);
      function ok2() {
        if (+val === price) return finish(clean, { no: ptxt, es: price + ' kr · ' + numNo(price), solved: true }, done);
        clean = false; t2++; b2.reveal(); sfx('bad'); till.classList.remove('shake'); void till.offsetWidth; till.classList.add('shake');
        if (t2 >= 2) finish(false, { no: ptxt, es: 'Era ' + price + ' kr = ' + numNo(price) }, done); else { val = ''; upd(); toast('Hør en gang til! 👂'); say(ptxt); }
      }
    }
  }
};

/* 2. Fiske */
GAMES.fiske = {
  e: '🎣', no: 'Brygga', es: 'Género en / ei / et · forma definida · plural', who: '🧔', need: 0, n: 8, pts: 2,
  how: 'Lars pesca palabras. Antes de que el pez se escape, tirálo al balde correcto: EN, EI o ET. (En bokmål las palabras «ei» también aceptan «en», pero si acertás «ei» sos un crack.)',
  lv: ['Género, peces tranquilos', 'Más rápido + forma definida (bilen, boka, huset)', 'Peces veloces y más formas definidas', 'B1 · Plural: biler, bøker, barna, hendene… ¡con los irregulares!'],
  task(ctx, done) {
    const lvl = ctx.lvl, st = stage();
    if (!ctx.q) ctx.q = wpick(NOUNS, x => x.g + ' ' + x.no, ctx.n);
    const w = ctx.q[ctx.i] || pick(NOUNS);
    const plMode = lvl === 4 && w.pl && Math.random() < .75 ? pick(['pl', 'dpl']) : null;
    const defMode = !plMode && lvl >= 2 && Math.random() < (lvl === 2 ? .4 : .6);
    const e = w.no.endsWith('e'), stem = e ? w.no.slice(0, -1) : w.no;
    let opts = defMode ? [e ? w.no + 'n' : w.no + 'en', stem + 'a', e ? w.no + 't' : w.no + 'et'] : ['en', 'ei', 'et'];
    let idx = { en: 0, ei: 1, et: 2 }[w.g];
    if (defMode) opts[idx] = w.def;
    if (plMode) { opts = shuffle([w[plMode], ...plWrong(w, plMode)]); idx = opts.indexOf(w[plMode]); }
    const fish = h('div', { class: 'fish', style: 'animation-duration:' + [0, 11, 8.5, 6.5, 7.5][lvl] + 's' }, h('span', { class: 'e' }, w.e), plMode ? w.no + ' → ' + (plMode === 'pl' ? 'mange …' : 'alle …') : defMode ? w.g + ' ' + w.no : w.no);
    const res = h('div', { class: 'res' });
    const water = h('div', { class: 'water' }, fish, res);
    let over = false;
    const answer = i => {
      if (over) return; over = true;
      const ok = i === idx || (!plMode && w.g === 'ei' && i === 0);
      fish.classList.add('done', ok ? 'good' : 'nope');
      if (plMode) {
        track(w[plMode], w.es + (plMode === 'pl' ? ' (plural)' : ' (plural definido)'), ok);
        res.replaceChildren((ok ? '✓ ' : i < 0 ? '🌊 Fisken svømte bort! ' : '✗ ') + w.g + ' ' + w.no + ' → ' + w.pl + ' → ' + w.dpl, h('small', null, '= ' + w.es + ' · plural · plural definido'));
        sfx(ok ? 'ok' : 'bad'); say(w.pl + ', ' + w.dpl);
        return later(() => done(ok), ok ? 1700 : 3000);
      }
      track(w.g + ' ' + w.no, w.es, ok);
      res.replaceChildren((ok ? (w.g === 'ei' && i === 1 && !defMode ? '⭐ Hunkjønn! ' : '✓ ') : (i < 0 ? '🌊 Fisken svømte bort! ' : '✗ ')) + w.g + ' ' + w.no + ' → ' + w.def, h('small', null, '= ' + w.es + (w.g === 'ei' ? ' · también: en ' + w.no + ' → ' + (e ? w.no + 'n' : w.no + 'en') : '')));
      sfx(ok ? 'ok' : 'bad'); if (ok) say(w.g + ' ' + w.no + ', ' + w.def);
      later(() => done(ok), ok ? 1500 : 2800);
    };
    fish.addEventListener('animationend', () => answer(-1));
    st.append(h('div', { class: 'task' }, plMode === 'pl' ? 'Flertall? · ¿plural? («mange …» = muchos/as)' : plMode === 'dpl' ? 'Bestemt flertall? · ¿plural definido? («alle …» = todos los/las)' : defMode ? 'Bestemt form? · ¿cuál es la forma definida («el/la …»)?' : 'En, ei eller et? · ¿a qué balde va?'), water,
      h('div', { class: 'buckets' }, opts.map((o, i) => h('button', { onclick: () => answer(i) }, defMode || plMode ? o : '🪣 ' + o.toUpperCase()))));
  }
};

/* 3. Posten */
GAMES.post = {
  e: '📮', no: 'Posten', es: 'Direcciones · colores · preposiciones', who: '👨‍✈️', need: 20, n: 6, pts: 2,
  how: 'Ola, el cartero, necesita ayuda. Leé (o escuchá) dónde vive cada vecino y tocá la casa correcta para entregar el correo.',
  lv: ['Colores: «det røde huset»', 'Ubicación: ved siden av, overfor, mellom …', 'Casas de colores repetidos y lugares sin cartel', 'B1 · Solo de oído: Ola habla y no hay texto'],
  task(ctx, done) {
    const lvl = ctx.lvl, st = stage(), COLS = 4;
    let cells, clue, target;
    for (let tries = 0; tries < 200 && !clue; tries++) {
      const lms = sample(LANDMARKS, lvl === 1 ? 2 : 3), pal = sample(COLORS, lvl === 1 ? 6 : lvl === 2 ? 4 : 3);
      cells = shuffle([...lms.map(lm => ({ lm })), ...Array.from({ length: 8 - lms.length }, (_, i) => ({ color: lvl === 1 ? pal[i] : pick(pal) }))]);
      cells.forEach((k, i) => { k.r = Math.floor(i / COLS); k.c = i % COLS; });
      const houses = cells.filter(k => k.color), L = cells.filter(k => k.lm), cands = [];
      const rels = [];
      for (const X of L) {
        rels.push({ no: 'ved siden av ' + X.lm.no, es: 'al lado de ' + X.lm.es, gl: [['ved siden av', 'al lado de'], [X.lm.no, X.lm.es]], t: k => k.r === X.r && Math.abs(k.c - X.c) === 1 });
        rels.push({ no: 'til venstre for ' + X.lm.no, es: 'a la izquierda de ' + X.lm.es, gl: [['til venstre for', 'a la izquierda de'], [X.lm.no, X.lm.es]], t: k => k.r === X.r && k.c === X.c - 1 });
        rels.push({ no: 'til høyre for ' + X.lm.no, es: 'a la derecha de ' + X.lm.es, gl: [['til høyre for', 'a la derecha de'], [X.lm.no, X.lm.es]], t: k => k.r === X.r && k.c === X.c + 1 });
        rels.push({ no: 'overfor ' + X.lm.no, es: 'enfrente de ' + X.lm.es, gl: [['overfor', 'enfrente de (cruzando la calle)'], [X.lm.no, X.lm.es]], t: k => k.r !== X.r && k.c === X.c });
        for (const Y of L) if (Y !== X && Y.r === X.r && Y.c === X.c + 2)
          rels.push({ no: 'mellom ' + X.lm.no + ' og ' + Y.lm.no, es: 'entre ' + X.lm.es + ' y ' + Y.lm.es, gl: [['mellom', 'entre'], [X.lm.no, X.lm.es], [Y.lm.no, Y.lm.es]], t: k => k.r === X.r && k.c === X.c + 1 });
      }
      for (const t of houses) {
        const sameCol = houses.filter(k => k.color === t.color);
        if (lvl === 1) { if (sameCol.length === 1) cands.push({ t, no: 'det ' + t.color.def + ' huset', es: 'la casa de color ' + t.color.es, gl: [[t.color.no, t.color.es], ['huset', 'la casa']] }); continue; }
        for (const r of rels) if (r.t(t)) {
          if (houses.filter(r.t).length === 1 && lvl === 2) cands.push({ t, no: 'huset ' + r.no, es: 'la casa ' + r.es, gl: r.gl });
          else if (sameCol.filter(r.t).length === 1 && (lvl === 2 || sameCol.length > 1)) cands.push({ t, no: 'det ' + t.color.def + ' huset ' + r.no, es: 'la casa de color ' + t.color.es + ' ' + r.es, gl: [[t.color.no, t.color.es], ...r.gl] });
        }
      }
      if (cands.length) { clue = pick(cands); target = clue.t; }
    }
    const [name, pron] = pick(PEOPLE);
    const txt = pick(POST_T).replace('{n}', name).replace('{p}', pron).replace('{d}', clue.no);
    const bub = bubble('👨‍✈️', txt, { hidden: lvl >= 4, peek: [...clue.gl, ['bor', 'vive']] });
    let tries = 0, over = false;
    const mk = k => {
      const el = k.lm ? h('div', { class: 'cell' }, h('span', { class: 'e' }, k.lm.e), lvl < 3 && h('small', null, k.lm.no))
        : h('button', { class: 'cell house', onclick: () => tap(k, el) }, h('div', { class: 'hs', style: '--c:' + k.color.hex }, h('i')));
      return el;
    };
    const town = h('div', { class: 'town' }, h('div', { class: 'row' }, cells.filter(k => k.r === 0).map(mk)), h('div', { class: 'road' }), h('div', { class: 'row' }, cells.filter(k => k.r === 1).map(mk)));
    st.append(h('div', { class: 'task' }, 'Hvor bor ' + name + '? · tocá la casa'), bub, town);
    function tap(k, el) {
      if (over) return;
      const info = { no: txt, es: (pron === 'Hun' ? 'Ella' : 'Él') + ' vive en ' + clue.es.replace(/de el /g, 'del ') + '.' };
      if (k === target) { over = true; el.classList.add('good'); clue.gl.forEach(([a, b]) => track(a, b, tries === 0 && !bub.peeked)); info.solved = true; return finish(tries === 0, info, done); }
      tries++; el.classList.add('nope', 'shake'); sfx('bad');
      if (tries >= 2) { over = true; clue.gl.forEach(([a, b]) => track(a, b, false)); [...town.querySelectorAll('.house')][cells.filter(c => c.color).indexOf(target)].classList.add('good'); finish(false, info, done); }
      else toast('Ikke der … prøv igjen!');
    }
  }
};

/* 4. Trollbrua */
GAMES.troll = {
  e: '🧌', no: 'Trollbrua', es: 'Orden de las palabras · regla V2 · ikke', who: '🧌', need: 45, n: 6, pts: 3,
  how: 'El troll Trym solo deja cruzar el puente a quien habla con las palabras en orden. Armá la oración tabla por tabla y cruzá con la cabra.',
  lv: ['Oraciones simples e inversión (V2)', 'Ikke, verbos modales y preguntas', 'Subordinadas: fordi, at, hvis, når …', 'B1 · Sin ayudas y con una tabla trampa que sobra: om/hvis, sin/hans, siden…'],
  task(ctx, done) {
    const st = stage();
    if (!ctx.q) ctx.q = wpick(TROLL.filter(s => s.l === ctx.lvl), s => s.w.join(' '), ctx.n);
    const s = ctx.q[ctx.i % ctx.q.length], end = s.q ? '?' : '.';
    const full = s.w.join(' ') + end;
    let placed = s.w.slice(0, s.f).map(t => ({ t, fix: true })), tries = 0;
    const pool = shuffle([...s.w.slice(s.f), ...(s.d ? [s.d] : [])].map(t => ({ t })));
    const bridge = h('div', { class: 'bridge' }), poolEl = h('div', { class: 'pool' });
    const goat = h('div', { class: 'goat' }, '🐐'), troll = h('div', { class: 'troll' }, '🧌');
    const go = h('button', { class: 'btn big', onclick: check }, '🐐 Gå over brua!');
    const draw = () => {
      bridge.replaceChildren(...placed.map((p, i) => h('button', { class: 'plank' + (p.fix ? ' fix' : ''), onclick: () => { if (p.fix) return; placed.splice(i, 1); p.used = false; draw(); } }, p.t)), h('span', { class: 'punct' }, end));
      poolEl.replaceChildren(...pool.map(p => h('button', { class: 'plank' + (p.used ? ' gone' : ''), onclick: () => { p.used = true; placed.push(p); sfx('tap'); draw(); } }, p.t)));
      go.disabled = placed.length < s.w.length;
    };
    draw();
    st.append(h('div', { class: 'goal' }, h('small', null, 'Si til trollet · decile al troll'), '«' + s.es + '»'),
      h('div', { class: 'river' }, goat, troll, bridge), poolEl, go);
    function check() {
      const got = placed.map(p => p.t).join(' ');
      const good = got === s.w.join(' ') || (s.alt || []).some(a => a.join(' ') === got);
      if (good) { track(full, s.es, tries === 0); goat.style.left = '78%'; troll.textContent = '😴'; say(got + end); go.disabled = true; return later(() => finish(tries === 0, { no: got + end, es: s.es, tip: s.tip, solved: true }, done), 900); }
      tries++; sfx('bad'); troll.textContent = '👹';
      bridge.classList.remove('shake'); void bridge.offsetWidth; bridge.classList.add('shake');
      if (tries >= 2) { track(full, s.es, false); return finish(false, { no: full, es: s.es, tip: s.tip }, done); }
      let k = 0; while (k < placed.length && placed[k].t === s.w[k]) k++;
      placed.splice(k).forEach(p => p.used = false);
      toast('GRRR! Feil rekkefølge! 👹 Las tablas mal puestas se cayeron.' + (s.d ? ' (Ojo: una tabla sobra.)' : ''), 2400);
      later(() => { troll.textContent = '🧌'; draw(); }, 500);
    }
  }
};

/* 5. Busstasjonen */
GAMES.buss = {
  e: '🚌', no: 'Busstasjonen', es: 'La hora en noruego (¡halv fire = 3:30!)', who: '👩‍✈️', need: 100, n: 6, pts: 2,
  how: 'Solveig maneja el bus y anuncia las salidas. Poné el reloj de la estación en la hora que dice para que el bus salga puntual.',
  lv: ['En punto, y media, y cuarto', 'Todas las horas (ti på halv, fem over …)', 'Solo de oído', 'B1 · Atrasos y adelantos: «forsinket med et kvarter»'],
  task(ctx, done) {
    const lvl = ctx.lvl, st = stage();
    let hh = rnd(1, 12);
    let m; do { m = lvl === 1 ? pick([0, 15, 30, 45, 30]) : pick([5, 10, 20, 25, 35, 40, 50, 55, 30, 15, 45]); } while (m === ctx.lastM);
    ctx.lastM = m;
    const t = tidNo(hh, m), city = pick(CITIES);
    let txt = pick(BUS_T).replace('{c}', city).replace('{t}', t), hint = tidHint(m), key = m === 0 ? 'klokka ' + t : t.replace(/ \S+$/, ' …'), keyEs = tidHint(m);
    const peek = [['går', 'sale'], ['klokka', 'a las'], ['pista', tidHint(m)]];
    if (lvl === 4) {
      const D = pick(DELAYS), late = Math.random() < .6, was = hh + ':' + String(m).padStart(2, '0');
      const T = ((hh % 12) * 60 + m + (late ? D[0] : -D[0]) + 720) % 720; hh = Math.floor(T / 60) || 12; m = T % 60;
      txt = late ? 'Bussen til ' + city + ' som skulle gå klokka ' + t + ', er forsinket med ' + D[1] + '.' : 'I dag går bussen til ' + city + ' ' + D[1] + ' tidligere enn vanlig. Den pleier å gå klokka ' + t + '.';
      hint = 'Salía a las ' + was + (late ? ' y se atrasa ' : ' y hoy sale ') + D[0] + ' min' + (late ? '' : ' antes');
      key = late ? 'forsinket med ' + D[1] : D[1] + ' tidligere'; keyEs = (late ? 'atrasado ' : 'más temprano: ') + D[0] + ' min';
      peek.splice(0, 3, ['forsinket med', 'atrasado'], ['tidligere enn vanlig', 'más temprano que de costumbre'], ['et kvarter · en halv time', '15 min · media hora'], ['skulle gå · pleier å gå', 'tenía que salir · suele salir']);
    }
    const bub = bubble('👩‍✈️', txt, { hidden: lvl >= 3, peek });
    let H = rnd(1, 12), M = pick([0, 30]), tries = 0;
    if (H === hh && M === m) H = H % 12 + 1;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 200 200'); svg.setAttribute('class', 'clock');
    const nums = Array.from({ length: 12 }, (_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${100 + Math.sin(a) * 74}" y="${100 - Math.cos(a) * 74 + 7}" text-anchor="middle" font-size="19" font-weight="900" fill="#14203f" font-family="Nunito,sans-serif">${i + 1}</text>`; }).join('');
    const ticks = Array.from({ length: 60 }, (_, i) => `<line x1="100" y1="7" x2="100" y2="${i % 5 ? 10 : 14}" stroke="#14203f" stroke-width="${i % 5 ? 1 : 2.5}" transform="rotate(${i * 6} 100 100)"/>`).join('');
    svg.innerHTML = `<circle cx="100" cy="100" r="96" fill="#fff" stroke="#ffd66b" stroke-width="6"/>${ticks}${nums}<line id="hh" x1="100" y1="100" x2="100" y2="54" stroke="#14203f" stroke-width="7" stroke-linecap="round"/><line id="mm" x1="100" y1="100" x2="100" y2="28" stroke="#e0483e" stroke-width="4.5" stroke-linecap="round"/><circle cx="100" cy="100" r="6" fill="#14203f"/>`;
    const upd = () => { svg.querySelector('#hh').setAttribute('transform', `rotate(${(H % 12 + M / 60) * 30} 100 100)`); svg.querySelector('#mm').setAttribute('transform', `rotate(${M * 6} 100 100)`); };
    upd();
    const stepper = (lab, fn) => h('div', { class: 'step' }, h('small', null, lab), h('div', null, h('button', { onclick: () => { fn(-1); sfx('tap'); upd(); } }, '−'), h('button', { onclick: () => { fn(1); sfx('tap'); upd(); } }, '+')));
    st.append(h('div', { class: 'task' }, 'Still klokka · poné el reloj en hora'), bub, svg,
      h('div', { class: 'steps' }, stepper('Time · hora', d => { H = (H - 1 + d + 12) % 12 + 1; }), stepper('Minutter · minutos', d => { M = (M + d * 5 + 60) % 60; })),
      h('button', { class: 'btn big', onclick: () => {
        const dig = hh + ':' + String(m).padStart(2, '0');
        if (H === hh && M === m) { track(key, keyEs, tries === 0 && !bub.peeked); return finish(tries === 0, { no: txt, es: 'Sale a las ' + dig, tip: hint, solved: true }, done); }
        tries++; sfx('bad'); bub.reveal(); svg.classList.remove('shake'); void svg.getBoundingClientRect(); svg.classList.add('shake');
        if (tries >= 2) { track(key, keyEs, false); H = hh; M = m; upd(); finish(false, { no: txt, es: 'Era a las ' + dig, tip: hint }, done); }
        else toast('Bussen venter … prøv igjen! 💡 ' + hint, 3200);
      } }, '🔔 Avgang!'));
  }
};

/* 6. Klesskapet */
GAMES.klaer = {
  e: '🧥', no: 'Klesskapet', es: 'Ropa · clima · adjetivos (den røde lua)', who: '👵', need: 140, n: 5, pts: 3,
  how: 'Bestemor Ingrid mira por la ventana y te dice qué ponerte. Elegí del ropero exactamente lo que dice… en Noruega no hay mal tiempo, solo mala ropa.',
  lv: ['Prendas: lue, skjerf, votter …', 'Con colores: den røde lua, de blå vottene', 'Con negación: «… men ikke …»', 'B1 · Solo de oído: tres prendas con color + «men ikke»'],
  task(ctx, done) {
    const lvl = ctx.lvl, st = stage();
    let wx; do { wx = pick(WEATHER); } while (wx === ctx.lastW); ctx.lastW = wx;
    const byId = id => CLOTHES.find(c => c.id === id);
    const pool = wx.pool.map(byId).filter(c => lvl === 1 || c.col);
    const nReq = lvl === 1 ? rnd(2, 3) : lvl === 4 ? Math.min(3, pool.length - 1) : 2;
    const byNo = n => COLORS.find(c => c.no === n);
    const col = () => byNo(pick(WCOLORS));
    const other = c => byNo(pick(WCOLORS.filter(n => n !== c.no)));
    const mkT = (item, c) => ({ item, c });
    const picks = wpick(pool, c => c.ind, nReq + (lvl >= 3 ? 1 : 0));
    const req = picks.slice(0, nReq).map(it => mkT(it, lvl > 1 ? col() : null));
    const neg = lvl >= 3 && picks[nReq] ? mkT(picks[nReq], col()) : null;
    const name = t => t.c ? ({ pl: 'de', et: 'det' }[t.item.g] || 'den') + ' ' + t.c.def + ' ' + t.item.def : t.item.ind;
    const list = a => a.length === 1 ? a[0] : a.slice(0, -1).join(', ') + ' og ' + a[a.length - 1];
    let txt = wx.no + ' ' + (lvl >= 3 ? 'Du trenger ' : 'Ta på deg ') + list(req.map(name)) + (neg ? ', men ikke ' + name(neg) : '') + '.';
    let tiles = [...req]; if (neg) tiles.push(neg);
    if (lvl > 1) [...tiles].forEach(t => tiles.push(mkT(t.item, other(t.c))));
    const rest = shuffle(CLOTHES.filter(c => !tiles.some(t => t.item === c)));
    while (tiles.length < 8 && rest.length) { const it = rest.pop(); tiles.push(mkT(it, lvl > 1 && it.col ? col() : null)); }
    tiles = shuffle(tiles);
    const peek = [...req, ...(neg ? [neg] : [])].flatMap(t => [[t.item.ind, t.item.es], ...(t.c ? [[t.c.no, t.c.es]] : [])]);
    peek.push(lvl >= 3 ? ['du trenger … men ikke', 'necesitás … pero no'] : ['ta på deg', 'ponete']);
    const bub = bubble('👵', txt, { hidden: lvl >= 4, peek, es: wx.e + ' ' + wx.es });
    const on = new Set(); let tries = 0;
    const worn = h('div', { class: 'worn' });
    const drawW = () => worn.replaceChildren(...(on.size ? ['🧍', ...[...on].map(t => t.item.e)] : [h('small', null, '🧍 Du har ingenting på deg ennå …')]));
    drawW();
    const ward = h('div', { class: 'ward' }, tiles.map(t => { const b = h('button', { style: t.c ? '--c:' + t.c.hex : '', onclick: () => { on.has(t) ? on.delete(t) : on.add(t); b.classList.toggle('on'); sfx('tap'); drawW(); } }, t.item.e); return b; }));
    st.append(h('div', { class: 'task' }, 'Kle på deg! · vestite'), bub, worn, ward, h('button', { class: 'btn big', onclick: () => {
      const good = on.size === req.length && req.every(t => on.has(t));
      const info = { no: txt, es: 'Había que ponerse: ' + req.map(t => t.item.e + ' ' + name(t)).join(' · ') };
      const tr = ok => req.forEach(t => { track(t.item.ind, t.item.es, ok); if (t.c) track(t.c.no, t.c.es, ok); });
      if (good) { tr(tries === 0 && !bub.peeked); info.solved = true; return finish(tries === 0, info, done); }
      tries++; sfx('bad'); ward.classList.remove('shake'); void ward.offsetWidth; ward.classList.add('shake');
      if (tries >= 2) { tr(false); finish(false, info, done); } else { toast('Hm … ikke helt. Les en gang til! 👀'); say(txt); }
    } }, '✅ Ferdig!'));
  }
};

/* 7. Praten */
GAMES.prat = {
  e: '💬', no: 'Praten', es: 'Conversación real · frases de todos los días', who: '🧔', need: 70, n: 5, pts: 4,
  how: 'Charlá con los vecinos. Elegí la respuesta que diría un noruego: las otras tienen errores típicos de quienes hablamos español. Cada respuesta natural suma amistad ❤️ y al final te llevás un dato de cultura.',
  lv: ['Presentarse y tomar un café', 'Invitaciones y excursiones', 'En el médico y el dugnad del barrio', 'B1 · Entrevista de trabajo y llamar al dueño del depto'],
  task(ctx, done) {
    const st = stage();
    if (!ctx.sc) { const list = PRAT.filter(p => p.l === ctx.lvl), gs = S.games.prat; ctx.sc = list[(gs ? gs.plays : 0) % list.length]; ctx.hist = []; ctx.note = '🇳🇴 ' + ctx.sc.kultur; }
    const sc = ctx.sc, t = sc.turns[ctx.i];
    ctx.hist.push({ who: sc.who, no: t.n, es: t.es });
    const chat = h('div', { class: 'chat' });
    const drawChat = () => chat.replaceChildren(...ctx.hist.map((m, i) => h('button', { class: 'msg ' + (m.me ? 'me' : 'npc') + (i === ctx.hist.length - 1 ? ' pop' : ''), onclick: () => say(m.no) },
      !m.me && h('span', { class: 'av' }, m.who), h('div', null, h('b', null, m.no), h('small', null, m.es)))));
    drawChat();
    const why = h('div', { class: 'sh-tip hidden' });
    let tries = 0, over = false;
    const opts = h('div', { class: 'opts' }, shuffle(t.a.map((txt, i) => ({ txt, i }))).map(o => { const b = h('button', { onclick: () => {
      if (over || b.disabled) return;
      if (o.i === 0) {
        over = true; sfx('ok'); track(t.a[0], t.esA, tries === 0); if (tries === 0) ctx.love = (ctx.love || 0) + 1;
        ctx.hist.push({ me: true, no: t.a[0], es: t.esA }); drawChat(); opts.classList.add('hidden'); why.classList.add('hidden'); say(t.a[0]);
        hearts.textContent = '❤️'.repeat(ctx.love || 0) + '🤍'.repeat(sc.turns.length - (ctx.love || 0));
        window.scrollTo(0, document.body.scrollHeight);
        later(() => done(tries === 0), 2300);
      } else { tries++; sfx('bad'); b.disabled = true; b.classList.add('nope'); why.className = 'sh-tip'; why.textContent = sc.who + ' Hæ? 🤔  💡 ' + t.why[o.i - 1]; }
    } }, o.txt); return b; }));
    const hearts = h('div', { class: 'hearts' }, '❤️'.repeat(ctx.love || 0) + '🤍'.repeat(sc.turns.length - (ctx.love || 0)));
    st.append(h('div', { class: 'task' }, sc.title + ' · con ' + sc.name), hearts, chat, why, h('div', { class: 'task' }, 'Hva sier du? · ¿qué decís?'), opts);
    later(() => say(t.n), 300);
    window.scrollTo(0, document.body.scrollHeight);
  }
};

/* ---------- flujo de partida ---------- */
function exitGame() { roundId++; timers.forEach(clearTimeout); timers = []; try { synth && synth.cancel(); } catch (e) {} renderHub(); show('hub'); }
function openGame(id) {
  const G = GAMES[id], gs = S.games[id] || (S.games[id] = { lvl: 1, plays: 0 });
  roundId++; show('play'); $('#ptitle').textContent = G.e + ' ' + G.no; $('#dots').replaceChildren();
  let lvl = gs.lvl;
  const lv = h('div', { class: 'lvls' });
  const draw = () => lv.replaceChildren(...G.lv.map((d, i) => h('button', { class: 'lvl' + (lvl === i + 1 ? ' on' : ''), onclick: () => { lvl = i + 1; draw(); } }, h('b', null, 'Nivå ' + (i + 1)), h('span', null, d + (gs.lvl === i + 1 ? ' · recomendado' : '')))));
  draw();
  stage().append(h('div', { class: 'card intro' }, h('div', { class: 'big-e' }, G.e), h('h2', null, G.no), h('p', null, G.how), lv,
    h('button', { class: 'btn big', onclick: () => { unlockVoice(); runRound(id, lvl); } }, '▶ Start!')));
}
function runRound(id, lvl) {
  const G = GAMES[id], my = ++roundId;
  const ctx = { lvl, i: 0, n: G.n, first: 0, lys: 0 };
  const step = () => {
    if (my !== roundId) return;
    $('#dots').replaceChildren(...Array.from({ length: ctx.n }, (_, i) => h('i', { class: i < ctx.i ? 'd' : i === ctx.i ? 'c' : '' })));
    if (ctx.i >= ctx.n) return endRound(id, ctx);
    G.task(ctx, ok => { if (my !== roundId) return; ctx.i++; if (ok) ctx.first++; ctx.lys += ok ? G.pts : 1; step(); });
  };
  step();
}
function endRound(id, ctx) {
  const G = GAMES[id], gs = S.games[id] || (S.games[id] = { lvl: 1, plays: 0 }), before = S.lys, gain = ctx.lys + 3, news = [];
  S.lys += gain; gs.plays++;
  const today = dayStr();
  if (S.lastDay !== today) { const y = new Date(); y.setDate(y.getDate() - 1); S.streak = S.lastDay === dayStr(y) ? S.streak + 1 : 1; S.lastDay = today; }
  if (ctx.first / ctx.n >= .8 && ctx.lvl === gs.lvl && gs.lvl < 4) { gs.lvl++; news.push('⬆️ ¡Subiste a Nivå ' + gs.lvl + ' en ' + G.no + '!'); }
  ORDER.forEach(k => { if (!S.open[k] && GAMES[k].need > before && GAMES[k].need <= S.lys) news.push('🔓 Nytt sted! Se abrió ' + GAMES[k].e + ' ' + GAMES[k].no); });
  if (stageOf(before) !== stageOf(S.lys)) news.push('🌌 ' + stageOf(S.lys));
  if (ctx.note) news.push(ctx.note);
  save(); sfx('win');
  const perfect = ctx.first === ctx.n;
  stage().append(h('div', { class: 'card intro end' }, h('div', { class: 'big-e' }, perfect ? '🏆' : ctx.first / ctx.n >= .5 ? '🌟' : '💪'),
    h('h2', null, perfect ? 'Perfekt!' : ctx.first / ctx.n >= .5 ? 'Bra jobba!' : 'Godt forsøk!'),
    h('p', null, ctx.first + ' de ' + ctx.n + ' a la primera'),
    h('div', { class: 'gain' }, '+' + gain + ' ✨ lys'),
    news.map(n => h('div', { class: 'news' }, n)),
    h('div', { class: 'row2' }, h('button', { class: 'btn ghost', onclick: exitGame }, '🏘️ Til bygda'), h('button', { class: 'btn', onclick: () => openGame(id) }, '🔁 En gang til'))));
}

/* ---------- pueblo ---------- */
const STAGES = [[0, 'Mørketid – la noche polar'], [40, 'Et lite lys – una lucecita'], [120, 'Bygda våkner – el pueblo despierta'], [280, 'Nordlyset danser – la aurora baila'], [600, 'Lysvik skinner! – ¡Lysvik brilla!']];
const stageOf = l => STAGES.filter(s => l >= s[0]).pop()[1];
function renderHub() {
  const nextS = STAGES.find(s => s[0] > S.lys), prevS = STAGES.filter(s => S.lys >= s[0]).pop();
  const pct = nextS ? Math.round((S.lys - prevS[0]) / (nextS[0] - prevS[0]) * 100) : 100;
  const d = new Date(), di = Math.floor(d.getTime() / 864e5), w = NOUNS[di % NOUNS.length], tip = INGRID_TIPS[di % INGRID_TIPS.length];
  const known = Object.keys(S.words).length;
  const ordTxt = 'Dagens ord: ' + w.g + ' ' + w.no;
  $('#hub').replaceChildren(
    h('div', { class: 'head' }, h('div', null, h('h1', null, 'Lysvik'), h('small', null, 'Aprendé noruego encendiendo la aurora')),
      h('div', { class: 'chips' }, h('div', { class: 'chip' }, '✨ ' + S.lys), h('div', { class: 'chip' }, '🔥 ' + S.streak))),
    h('div', { class: 'bubble' }, h('div', { class: 'b-who' }, '👵'), h('div', { class: 'b-body' },
      h('div', { class: 'b-no' }, known ? tip[0] : 'Velkommen til Lysvik!'), h('div', { class: 'b-es' }, known ? tip[1] : '¡Bienvenido/a a Lysvik! Empezá por el café o el muelle.'),
      h('div', { class: 'b-btns' }, h('button', { class: 'mini', onclick: () => say(known ? tip[0] : 'Velkommen til Lysvik!') }, '🔊 Hør'),
        h('button', { class: 'mini', onclick: () => { say(w.g + ' ' + w.no); toast(w.e + ' ' + w.g + ' ' + w.no + ' = ' + w.es, 2600); } }, w.e + ' ' + ordTxt)))),
    !S.placed && h('button', { class: 'card test-cta', onclick: () => { unlockVoice(); placement(); } }, h('span', { class: 'e' }, '🧭'), h('div', null, h('b', null, '¿Ya sabés noruego?'), h('small', null, 'Hacé la prueba de nivel (4 min) y saltá lo que ya sabés.'))),
    h('div', { class: 'prog' }, h('div', { class: 'lab' }, h('span', null, '🌌 ' + prevS[1]), h('span', null, nextS ? S.lys + ' / ' + nextS[0] + ' ✨' : 'Maks!')), h('div', { class: 'bar' }, h('i', { style: 'width:' + pct + '%' }))),
    h('div', { class: 'grid' }, ORDER.map(id => {
      const G = GAMES[id], locked = S.lys < G.need && !S.open[id], gs = S.games[id];
      return h('button', { class: 'place' + (locked ? ' locked' : gs && gs.plays ? ' lit' : ''), onclick: () => locked ? toast('🔒 Te faltan ' + (G.need - S.lys) + ' ✨ para abrir ' + G.no) : openGame(id) },
        h('div', { class: 'e' }, G.e), h('b', null, G.no), h('span', null, locked ? '🔒 Se abre con ' + G.need + ' ✨' : G.es), !locked && h('div', { class: 'lv' }, 'Nivå ' + (gs ? gs.lvl : 1)));
    })));
}

/* ---------- ordbok ---------- */
function renderOrdbok() {
  const ws = Object.entries(S.words).sort((a, b) => stars(a[1]) - stars(b[1]) || (b[1].t || 0) - (a[1].t || 0));
  const strong = ws.filter(([, w]) => stars(w) >= 2).length;
  let armed = false;
  const reset = h('button', { class: 'btn ghost', onclick: () => { if (!armed) { armed = true; reset.textContent = '⚠️ Tocá otra vez para borrar todo'; return; } try { localStorage.removeItem(KEY); } catch (e) {} S = JSON.parse(JSON.stringify(DEF)); S.intro = true; save(); renderOrdbok(); } }, '🗑️ Reiniciar progreso');
  const tog = (lab, key) => { const b = h('button', { class: 'btn ghost', onclick: () => { S[key] = !S[key]; save(); renderOrdbok(); if (key === 'slow' || S.sound) say('Hei! Jeg heter Ingrid.'); } }, lab + ': ' + (S[key] ? 'på ✓' : 'av')); return b; };
  $('#ordbok').replaceChildren(
    h('div', { class: 'head' }, h('div', null, h('h1', null, 'Ordboka'), h('small', null, 'Tu diccionario: se llena solo mientras jugás'))),
    h('div', { class: 'stat' }, h('div', null, h('b', null, ws.length), h('span', null, 'ord · vistas')), h('div', null, h('b', null, strong), h('span', null, 'aprendidas ★★')), h('div', null, h('b', null, S.streak), h('span', null, 'dager på rad'))),
    ws.length ? h('div', { class: 'wl' }, ws.map(([no, w]) => h('button', { class: 'wrow', onclick: () => say(no.replace(' …', '')) }, h('div', null, h('b', null, no), h('span', null, w.es)), h('div', { class: 'st' }, '★'.repeat(stars(w)) + '☆'.repeat(3 - stars(w))))))
      : h('div', { class: 'card' }, 'Todavía no hay palabras. Jugá en el pueblo y van a aparecer acá. Las más flojas salen primero, y el juego te las repite más seguido. 🔊 Tocá una palabra para escucharla.'),
    h('h2', { class: 's' }, 'Innstillinger · ajustes'),
    h('div', { class: 'set' }, h('button', { class: 'btn ghost', onclick: () => { unlockVoice(); placement(); } }, '🧭 Prueba de nivel' + (S.placed ? ' (repetir)' : '')), tog('🔊 Lyd', 'sound'), tog('🐢 Sakte tale (voz lenta)', 'slow'), reset),
    h('p', { style: 'color:var(--mut);font-size:13px;margin-top:12px' }, voice ? 'Voz noruega detectada: ' + voice.name + '.' : cTts ? 'Voz: la de Claude, leyendo en noruego.' : synth ? ( 'Si no escuchás la voz en noruego, instalá la voz «Norsk bokmål» en los ajustes de texto a voz de tu dispositivo. El juego funciona igual leyendo.') : 'Este navegador no tiene texto a voz; el juego funciona igual leyendo.'),
    h('p', { style: 'color:var(--mut);font-size:13px' }, cloudOK ? '☁️ Tu progreso se guarda en tu cuenta de Claude y te sigue al celular y a la compu.' : '💾 Tu progreso se guarda en este dispositivo.'));
}

/* ---------- cielo con aurora ---------- */
function sky() {
  const c = $('#sky'), x = c.getContext('2d'); let W, H;
  const st = Array.from({ length: 80 }, () => [Math.random(), Math.random() * .75, Math.random() * 6]);
  const fit = () => { W = c.width = Math.max(120, Math.round(innerWidth / 3)); H = c.height = Math.max(160, Math.round(innerHeight / 3)); };
  fit(); addEventListener('resize', fit);
  const bands = [{ hue: 150, y: .16, a: .05, f: 1.6, s: .21, len: .34 }, { hue: 178, y: .27, a: .045, f: 2.5, s: -.16, len: .28 }, { hue: 278, y: .1, a: .035, f: 1.1, s: .12, len: .24 }];
  let last = 0;
  const frame = ts => {
    requestAnimationFrame(frame); if (ts - last < 60) return; last = ts; const t = ts / 1000;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#040716'); g.addColorStop(.6, '#0b1536'); g.addColorStop(1, '#17284f');
    x.globalCompositeOperation = 'source-over'; x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (const s of st) { x.fillStyle = 'rgba(255,255,255,' + (.35 + .35 * Math.sin(t * 1.3 + s[2])) + ')'; x.fillRect(s[0] * W, s[1] * H, 1, 1); }
    const p = .18 + .82 * Math.min(1, S.lys / 600);
    x.globalCompositeOperation = 'lighter';
    for (const b of bands) for (let i = 0; i < W; i += 2) {
      const u = i / W, y = (b.y + Math.sin(u * 6.28 * b.f + t * b.s * 3) * b.a + Math.sin(u * 13 + t * b.s * 5) * b.a * .4) * H;
      const L = b.len * H * (.7 + .3 * Math.sin(u * 20 + t * .7)), al = p * (.3 + .2 * Math.sin(u * 9 + t * b.s * 4 + b.hue));
      const gr = x.createLinearGradient(0, y, 0, y + L);
      gr.addColorStop(0, 'hsla(' + b.hue + ',100%,70%,0)'); gr.addColorStop(.15, 'hsla(' + b.hue + ',100%,66%,' + al + ')'); gr.addColorStop(1, 'hsla(' + (b.hue + 40) + ',100%,60%,0)');
      x.fillStyle = gr; x.fillRect(i, y, 2, L);
    }
  };
  requestAnimationFrame(frame);
}

/* ---------- prueba de nivel ---------- */
const TAREAS = { kafe: 'números de oído', fiske: 'género, formas y plural', post: 'lugares y adjetivos', troll: 'orden de las palabras', prat: 'conversación', buss: 'la hora', klaer: 'ropa y concordancia' };
const canHear = () => S.sound && !!(voice || cTts);
const hm = (H, M) => H + ':' + String(M).padStart(2, '0');
function numWrong(n) {
  const r = n % 100, base = n - r, first = [], rest = [];
  if (r >= 13 && r <= 19) first.push(base + (r % 10) * 10);
  if (r % 10 === 0 && r >= 30) first.push(base + 10 + r / 10);
  rest.push(n + 10, n - 10, n + 100, n - 100, n + 1, n + 5);
  return [...new Set([...first, ...shuffle(rest)])].filter(x => x > 0 && x !== n).slice(0, 3);
}
function timeWrong(H, M) {
  const nx = H % 12 + 1, pv = (H + 10) % 12 + 1;
  const c = [[nx, M], [H, (60 - M) % 60], [pv, M], [H, (M + 30) % 60], [nx, (60 - M) % 60]].map(([a, b]) => hm(a, b));
  return [...new Set(c)].filter(x => x !== hm(H, M)).slice(0, 3);
}
function testItem(k, l) {
  if (k === 'kafe') {
    const n = l === 1 ? rnd(4, 19) * 5 : l === 2 ? rnd(13, 99) : l === 3 ? rnd(101, 999) : rnd(1050, 9999);
    return { q: 'Det blir ' + numNo(n) + ' kroner.', es: '¿Cuánto hay que cobrar?', au: 1, a: [n, ...numWrong(n)].map(x => x + ' kr'), tip: numNo(n) + ' = ' + n };
  }
  if (k === 'fiske') {
    const regular = w => w.pl === (w.no.endsWith('e') ? w.no + 'r' : w.no + 'er');
    if (l === 1) { const w = pick(NOUNS.filter(x => x.g !== 'ei')); return { q: w.no, es: w.e + ' ' + w.es + ' · ¿en, ei o et?', a: [w.g, ...['en', 'ei', 'et'].filter(g => g !== w.g)], fixed: ['en', 'ei', 'et'] }; }
    if (l === 2) { const w = pick(NOUNS.filter(x => x.g !== 'ei' && x.def !== 'treet')), e = w.no.endsWith('e'); return { q: w.g + ' ' + w.no, es: w.e + ' ¿Forma definida? (el/la …)', tip: w.g + ' ' + w.no + ' → ' + w.def + ' (' + w.es + ')', a: [w.def, ...[e ? w.no + 'n' : w.no + 'en', (e ? w.no.slice(0, -1) : w.no) + 'a', e ? w.no + 't' : w.no + 'et'].filter(x => x !== w.def).slice(0, 2)] }; }
    const w = pick(NOUNS.filter(x => x.pl && !regular(x))), mode = l === 3 ? 'pl' : 'dpl';
    return { q: w.g + ' ' + w.no, es: w.e + (l === 3 ? ' ¿Plural? («mange …»)' : ' ¿Plural definido? («alle …»: todos los/las …)'), a: [w[mode], ...plWrong(w, mode)], tip: w.g + ' ' + w.no + ' → ' + w.pl + ' → ' + w.dpl + ' (' + w.es + ')' };
  }
  if (k === 'buss') {
    let H = rnd(1, 12), M = l === 1 ? pick([0, 15, 30, 45, 30]) : pick([5, 10, 20, 25, 35, 40, 50, 55]);
    let q = 'Bussen går klokka ' + tidNo(H, M) + '.', tip = tidHint(M);
    if (l === 4) {
      const D = pick(DELAYS), late = Math.random() < .6, t = tidNo(H, M);
      const T = ((H % 12) * 60 + M + (late ? D[0] : -D[0]) + 720) % 720; H = Math.floor(T / 60) || 12; M = T % 60;
      tip = (late ? 'forsinket med ' : 'tidligere: ') + D[1] + ' = ' + D[0] + ' min';
      q = late ? 'Bussen som skulle gå klokka ' + t + ', er forsinket med ' + D[1] + '.' : 'I dag går bussen ' + D[1] + ' tidligere enn vanlig. Den pleier å gå klokka ' + t + '.';
    }
    return { q, es: '¿A qué hora sale el bus?', au: l >= 3, tip, a: [hm(H, M), ...timeWrong(H, M)] };
  }
  if (k === 'prat') {
    const sc = pick(PRAT.filter(p => p.l === l)), t = pick(sc.turns);
    return { q: t.n, es: sc.who + ' ' + sc.name + ' te dice esto. ¿Qué respondés?', a: t.a, why: t.why, au: l >= 4 };
  }
  return pick(TEST.filter(x => x.k === k && x.l === l));
}
function placeOffer() {
  S.askedTest = true; save();
  const m = $('#modal'); m.className = 'modal';
  m.replaceChildren(h('div', { class: 'card pop' }, h('div', { class: 'big-e' }, '🧭'), h('h2', null, 'Hvor mye norsk kan du?'),
    h('p', null, '¿Cuánto noruego sabés? Hacé una prueba corta (unos 4 minutos) y Lysvik se adapta: te abre los lugares que ya dominás y arrancás cada uno en tu nivel, hasta Nivå 4 (B1). Así no perdés tiempo con lo fácil.'),
    h('button', { class: 'btn big', onclick: () => { m.className = 'modal hidden'; unlockVoice(); placement(); } }, '🧭 Hacer la prueba'),
    h('button', { class: 'btn ghost', style: 'width:100%;margin-top:10px', onclick: () => { m.className = 'modal hidden'; } }, 'Ahora no, empiezo desde el principio')));
}
function placement() {
  const my = ++roundId, res = {};
  let ai = 0, tier = 2, best = 0, asked = 0;
  show('play'); $('#ptitle').textContent = '🧭 Prueba de nivel';
  const dots = () => $('#dots').replaceChildren(...ORDER.map((_, i) => h('i', { class: i < ai ? 'd' : i === ai ? 'c' : '' })));
  const next = () => {
    if (my !== roundId) return;
    dots();
    if (ai >= ORDER.length) return result();
    const k = ORDER[ai], G = GAMES[k], it = testItem(k, tier), st = stage(); asked++;
    const spanish = /^«/.test(it.q), audio = it.au && canHear();
    const prompt = spanish ? h('div', { class: 'goal' }, h('small', null, 'Traducí · ¿cómo se dice?'), it.q)
      : bubble(G.who, it.q, { hidden: audio, mute: !audio && /[«»]/.test(it.q) });
    const opts = it.fixed ? it.fixed.map(t => ({ t, ok: t === it.a[0] })) : shuffle(it.a.map((t, i) => ({ t: String(t), ok: i === 0, i })));
    let over = false;
    const tip = h('div', { class: 'sh-tip hidden' });
    const go = h('button', { class: 'btn big hidden', onclick: () => step(go.ok) }, 'Neste ➜');
    const box = h('div', { class: 'opts' + (opts.every(o => o.t.length <= 4) ? ' row' : '') });
    const answer = (o, b) => {
      if (over) return; over = true; prompt.reveal && prompt.reveal();
      [...box.children].forEach((x, i) => { x.disabled = true; if (opts[i] && opts[i].ok) x.classList.add('good'); });
      if (o && o.ok) { sfx('ok'); later(() => step(true), 800); return; }
      sfx('bad'); if (b) b.classList.add('nope');
      const right = opts.find(x => x.ok).t;
      const why = o && it.why ? it.why[o.i - 1] : it.tip;
      tip.className = 'sh-tip'; tip.textContent = '✓ ' + right + (why ? ' · 💡 ' + why : '');
      if (!spanish) say(it.q);
      go.ok = false; go.classList.remove('hidden');
    };
    box.append(...opts.map(o => { const b = h('button', { onclick: () => answer(o, b) }, o.t); b._ok = o.ok; return b; }));
    st.append(h('div', { class: 'task' }, G.e + ' ' + G.no + ' · ' + TAREAS[k] + ' · Nivå ' + tier), prompt, h('div', { class: 'task' }, it.es), box,
      h('button', { class: 'btn ghost', style: 'width:100%', onclick: e => { if (!over) { e.target.disabled = true; answer(null); } } }, '🤷 Vet ikke · no sé'), tip, go);
  };
  const step = ok => {
    if (my !== roundId) return;
    if (ok) { best = tier; if (tier < 4) { tier++; return next(); } }
    res[ORDER[ai]] = Math.max(1, best); ai++; tier = 2; best = 0; next();
  };
  const result = () => {
    const vals = ORDER.map(k => res[k]), avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const lab = avg < 1.6 ? 'Estás empezando (≈ A1)' : avg < 2.4 ? 'Nivel A2' : avg < 3.3 ? 'A2 avanzado, rumbo a B1' : '¡Nivel B1!';
    ORDER.forEach(k => { const gs = S.games[k] || (S.games[k] = { lvl: 1, plays: 0 }); gs.lvl = res[k]; if (res[k] >= 2) S.open[k] = true; });
    S.placed = true; S.askedTest = true; save(); sfx('win');
    $('#dots').replaceChildren();
    stage().append(h('div', { class: 'card intro end' }, h('div', { class: 'big-e' }, avg >= 3.3 ? '🏆' : avg >= 2.4 ? '🌟' : '🌱'), h('h2', null, 'Ferdig!'),
      h('p', null, lab + ' · ' + asked + ' preguntas'),
      h('div', { class: 'place-res' }, ORDER.map(k => h('div', null, h('span', null, GAMES[k].e + ' ' + GAMES[k].no), h('b', null, '●'.repeat(res[k]) + '○'.repeat(4 - res[k]) + ' Nivå ' + res[k])))),
      h('div', { class: 'news' }, '🔓 Se abrieron los lugares donde sacaste Nivå 2 o más, y cada uno arranca en tu nivel. Podés cambiar de nivel al entrar a cada lugar.'),
      h('button', { class: 'btn big', onclick: exitGame }, '🏘️ Til bygda!')));
  };
  next();
}

/* ---------- intro ---------- */
function intro() {
  const slides = [
    ['🌌', 'Velkommen til Lysvik!', 'Llegaste a un pueblito del norte de Noruega en plena mørketid, la noche polar. Dicen que la aurora (nordlyset) solo baila cuando el pueblo está lleno de palabras… y hace rato que nadie la ve.'],
    ['👵', 'Jeg heter Ingrid.', 'Soy la abuela del pueblo. Acá no hay lecciones: hay trabajo. Atendé el café, pescá con Lars, repartí cartas, convencé al troll, charlá con los vecinos… todo en noruego. Cada cosa bien hecha da ✨ lys (luz).'],
    ['✨', 'Tenn nordlyset!', '¡Encendé la aurora! Con más lys se abren lugares nuevos y el cielo se enciende. Tocá 🔊 para escuchar, 💡 si necesitás ayuda, y mirá tu 📖 Ordboka: se llena sola con lo que vas aprendiendo.']
  ];
  let i = 0; const m = $('#modal');
  const draw = () => { const s = slides[i]; m.className = 'modal'; m.replaceChildren(h('div', { class: 'card pop' }, h('div', { class: 'big-e' }, s[0]), h('h2', null, s[1]), h('p', null, s[2]),
    h('button', { class: 'btn big', onclick: () => { if (i < 2) say(slides[i + 1][1]); if (++i < slides.length) draw(); else { m.className = 'modal hidden'; S.intro = true; save(); placeOffer(); } } }, i < slides.length - 1 ? 'Neste ➜' : '▶ La oss begynne!'))); };
  draw();
}

/* ---------- arranque ---------- */
$('#exit').addEventListener('click', exitGame);
document.querySelectorAll('#nav button').forEach(b => b.addEventListener('click', () => { if (b.dataset.s === 'hub') renderHub(); else renderOrdbok(); show(b.dataset.s); }));
sky(); renderHub(); show('hub'); cloudInit();
if (!S.intro) intro(); else if (!S.placed && !S.askedTest) placeOffer();
window.__lysvik = { S: () => S, GAMES, testItem, placement, numNo, tidNo, add: n => { S.lys += n; save(); renderHub(); } };
})();
