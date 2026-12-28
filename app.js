{
const { createEngine, emptySetup, pairKey, mateKey, RANKS, LANES, DEFAULT_BANS } = DraftEngine;
let MEASURED = null; // when the scores were measured, from measured.json
const KEY = 'moba-strategy-v1', OLD_KEY = 'draft-captain-v1', // the app's first name; drafts and profiles saved under it still load
  ROLES = ['Tank', 'Fighter', 'Assassin', 'Mage', 'Marksman', 'Support'];
// The public site has no Setup page: ratings are edited in the private version and saved in setup.json.
const PUBLIC = location.hostname.endsWith('.github.io');
const SLOTS = ['Roam', 'Gold', 'Jungle', 'Mid', 'Exp'], LANE_NAME = { Roam: 'Roam', Gold: 'Gold Lane', Jungle: 'Jungle', Mid: 'Mid Lane', Exp: 'Exp Lane' };
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fresh = () => ({ bans: { ours: [], theirs: [] }, picks: { ours: [], theirs: [] }, me: null, laneFix: {}, history: [] });
let S = { view: 'home', lang: (navigator.language || '').startsWith('id') ? 'id' : 'en', rank: 'mythic', first: 'ours', lane: 'Flex', pref: [], setup: null, draft: fresh() };
let H = [], E, FILE_SETUP = emptySetup(), side = 'ours', role = '', query = '', forMe = true, sel = null, target = null, targetLane = null, more = false, asking = false, msg = '';
let edit = { kind: 'counter', a: 'layla', b: 'atlas' };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY)); } catch { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* private mode: the draft lasts until reload */ } };
const t = (k, v = {}) => TEXT[S.lang][k].replace(/\{(\w+)\}/g, (_, x) => esc(v[x] ?? ''));
const id = s => E.bySlug[s], hero = s => H[id(s)], nm = s => esc(hero(s).name), names = (a, n = 2) => a.slice(0, n).map(i => H[i].name).join(', ');
const GLYPH = { Tank: 'M8 1l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V3z', Fighter: 'M12 1l3 3-7 7 2 2-1 1-2-2-3 3-3-3 3-3-2-2 1-1 2 2z', Assassin: 'M8 0l2 9H6zM4 10h8v2H9v4H7v-4H4z', Mage: 'M8 0l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', Marksman: 'M7 0h2v5H7zM7 11h2v5H7zM0 7h5v2H0zM11 7h5v2h-5zM7 7h2v2H7z', Support: 'M6 1h4v5h5v4h-5v5H6v-5H1V6h5z' };
const icon = (s, banned) => { const h = hero(s), w = h.name.replace(/[^A-Za-z ]/g, '').split(' ').filter(x => x && x !== 'and'); return `<span class="ic ${h.roles[0]}" aria-hidden="true">${esc(w.length > 1 ? w[0][0] + w[1][0] : w[0].slice(0, 3))}${banned ? mi('block') : `<svg viewBox="0 0 16 16"><path d="${GLYPH[h.roles[0]]}"/></svg>`}</span>`; };
const mi = n => `<svg class="mi" viewBox="0 -960 960 960" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const rebuild = () => { E = createEngine(H, S.setup || FILE_SETUP); };
const D = () => S.draft, ids = a => a.map(id), other = x => x === 'ours' ? 'theirs' : 'ours';
const seg = (act, opts, cur, cls = 'seg') => `<div class="${cls}">${opts.map(([v, l, c = v]) => `<button class="${c}" data-a="${act}" data-v="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const teams = () => [['ours', t('ours')], ['theirs', t('theirs')]];
const rankPills = () => seg('rank', RANKS.map(r => [r, (r === S.rank ? mi('military_tech') : '') + t(r === 'glory' ? 'gloryShort' : r), r === 'honor' ? 'w2' : '']), S.rank, 'pills');
const green = i => `color-mix(in srgb, var(--good) ${100 - i * 10}%, var(--line))`;

function mapArt(cls = 'bg') {
  const dots = (a, r, attr) => a.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" ${attr}/>`).join(''), river = 'M-10-10C90 90 130 170 200 200S310 310 410 410';
  const bush = [[96, 96, 24], [152, 84, 18], [88, 168, 20], [304, 304, 24], [248, 316, 18], [312, 232, 20], [238, 148, 22], [162, 252, 22]];
  const towers = [[46, 250], [46, 145], [150, 354], [255, 354], [122, 278], [164, 236]];
  return `<svg class="${cls}" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="#18343c" d="M0 0h400v400H0z"/>${bush.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#1e444d"/>`).join('')}
  <g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${river}" stroke="#22557a" stroke-width="44"/><path d="${river}" stroke="#2f6e9c" stroke-width="26" opacity=".7"/><g stroke="#c7b68c" stroke-width="21" opacity=".88"><path d="M46 354V56q0-10 10-10h288q10 0 10 10v288q0 10-10 10H56L344 56"/></g></g>
  ${dots(towers, 6, 'fill="#0566d9" stroke="#eef0ff" stroke-width="1.5"')}${dots(towers.map(([x, y]) => [400 - x, 400 - y]), 6, 'fill="#930013" stroke="#ffdad7" stroke-width="1.5"')}
  ${dots([[46, 354]], 24, 'fill="#0566d9" stroke="#adc6ff" stroke-width="4"')}${dots([[46, 354]], 11, 'fill="#adc6ff"')}${dots([[354, 46]], 24, 'fill="#930013" stroke="#ffb3ad" stroke-width="4"')}${dots([[354, 46]], 11, 'fill="#ffb3ad"')}</svg>`;
}

/* shared pieces */
const slot = (v, s, on, empty, tag, label) => `<button class="slot ${s ? 'full' : ''} ${on ? 'on' : ''}" data-a="slot" data-v="${v}" aria-label="${label}">${s ? icon(s, !tag) + `<span>${nm(s)}</span>${tag ? `<small>${tag}</small>` : ''}` : empty}</button>`;
const banRow = (w, n) => { const a = D().bans[w]; return `<section class="team ${w} ban"><div class="row between"><h3>${t(w + 'Bans')}</h3><span class="num">${a.length} / ${n}</span></div><div class="slots" style="--n:${n}">${Array.from({ length: n }, (_, i) => { const on = w === side && i === a.length; return slot(`bans:${w}:${i}`, a[i], on, `<span class="num">${i + 1}</span>${on ? `<span>${t('banning')}</span>` : ''}`, '', a[i] ? nm(a[i]) : t(w) + ' ' + (i + 1)); }).join('')}</div></section>`; };
// Pick slots are lanes. A hero lands in its guessed lane, or in the lane the player tapped first.
const pickRow = w => { const L = lanes(); return `<section class="team ${w}"><div class="row"><h3>${t(w)}</h3></div><div class="slots">${SLOTS.map(l => { const s = D().picks[w].find(x => L[id(x)] === l), n = LANE_NAME[l], on = !s && pickSide() === w && (!targetLane || targetLane === l); return slot(`picks:${w}:${l}`, s, on, `${on ? mi('add_circle') : ''}<small>${n}</small>`, n, s ? `${nm(s)}, ${n}` : `${t(w)}, ${n}`); }).join('')}</div></section>`; };
const heroGrid = (act, off, on = []) => `<section class="stack"><div class="find">${mi('search')}<input id="q" type="search" placeholder="${t('search')}" aria-label="${t('search')}" value="${esc(query)}"></div><div class="chips">${['', ...ROLES].map(r => `<button data-a="role" data-v="${r}" aria-pressed="${r === role}">${r || t('all')}</button>`).join('')}</div><div id="grid" class="grid" data-act="${act}">${gridItems(act, off, on)}</div></section>`;
const gridItems = (act, off, on = []) => H.filter(h => (!role || h.roles.includes(role)) && h.name.toLowerCase().includes(query.trim().toLowerCase())).map(h => `<button data-a="${act}" data-v="${h.slug}" ${off(h.slug) ? 'disabled' : ''} ${act === 'pref' ? `aria-pressed="${on.includes(h.slug)}"` : ''}>${icon(h.slug)}<span>${esc(h.name)}</span></button>`).join('') || `<p class="dim" style="grid-column:1/-1">${t('noHero')}</p>`;
const allBans = () => [...D().bans.ours, ...D().bans.theirs], allPicks = () => [...D().picks.ours, ...D().picks.theirs];
const nBans = () => E.bansPerTeam(S.rank);
function turn() { const p = D().picks, done = p.ours.length + p.theirs.length; if (done >= 10) return null; const w = E.pickTurns(S.first)[done]; return p[w].length < 5 ? w : other(w); }
const pickSide = () => target && D().picks[target].length < 5 ? target : turn();
// why(x, i) returns [short tag, reason]. The tag is a word or the hero's win rate.
const suggestion = (list, why, cls = '') => `<div class="sug ${cls}">${list.map((x, i) => { const s = H[x.id].slug, [tag, text] = why(x, i); return `<button data-a="take" data-v="${s}" style="--g:${green(i)}">${icon(s)}<span class="tx"><b>${nm(s)}</b><span class="num ${i < 2 ? 'g' : 'gold'}">${tag}</span><small>${text}</small></span></button>`; }).join('')}</div>`;
const winTag = x => E.win(S.rank, x.id).toFixed(1) + '%';
function whyPick(x, i) {
  const r = [];
  if (x.beats.length) r.push(t('rBeats', { x: names(x.beats.map(f => f.id)) }));
  if (x.pairs.length && (x.usesTeam || !r.length)) r.push(t('rPairs', { x: names(x.pairs.map(f => f.id)) }));
  if (!D().picks.theirs.length && x.closed >= 0.5 && allBans().length) r.push(t('rOpen'));
  if (!r.length) r.push(x.lane ? t('rLane', { x: LANE_NAME[x.lane] }) : t('rUsual', { x: LANE_NAME[H[x.id].lanes[0]] }));
  if (x.losesTo.length) r.push(t('rRisk', { x: names(x.losesTo.map(f => f.id), 1) }));
  return [i === 0 ? t('best') : x.beats.length ? t('counterTag') : winTag(x), r.join('. ')];
}

/* views */
const V = {
  home: () => `<section class="cover">${mapArt()}<div><h1>MOBA Strategy</h1><p class="dim">${t('tagline')}</p></div></section>
    <section class="stack"><div class="row between"><h3>${t('rank')}</h3>${S.rank === 'glory' ? `<span class="num gold">${t('glory')}</span>` : ''}</div>${rankPills()}</section>
    <section class="stack"><h3>${t('firstPick')}</h3>${seg('first', [['ours', t('oursFirst')], ['theirs', t('theirsFirst')]], S.first)}<p class="dim sm">${t('firstHint')}</p></section>
    <section class="card me"><div class="row between"><div class="row">${mi('person_pin')}<div><h3>${t('profile')}</h3><p class="sm">${t('lane')}: ${S.lane === 'Flex' ? t('flex') : LANE_NAME[S.lane]}</p></div></div><button class="btn" data-a="go" data-v="profile">${t('edit')}</button></div><div class="row"><span class="dim sm">${t('pref')}:</span>${S.pref.length ? S.pref.map(p => `<span class="tag">${nm(p)}</span>`).join('') : `<span class="sm dim">${t('none')}</span>`}</div></section>
    ${asking ? `<section class="box" role="alert"><p>${t('eraseAsk')}</p><div class="two"><button class="btn" data-a="erase">${t('erase')}</button><button class="btn main" data-a="keep">${t('keep')}</button></div></section>` : `<div class="${allBans().length + allPicks().length ? 'two' : 'stack'}">${allBans().length + allPicks().length ? `<button class="btn" data-a="resume">${t('resume')}</button>` : ''}<button class="btn main" data-a="start">${mi('swords')}${t('start')}</button></div>`}`,
  profile: () => `<h2>${t('profile')}</h2><section class="stack"><h3>${t('lane')}</h3>${seg('lane', [...SLOTS.map(l => [l, LANE_NAME[l], '']), ['Flex', t('flex'), '']], S.lane, 'pills')}</section><section class="stack"><h3>${t('pref')}</h3><p class="dim">${t('prefHint')}</p></section>${heroGrid('pref', () => false, S.pref)}<div class="dock"><button class="btn main" data-a="go" data-v="home">${mi('check_circle')}${t('done')}</button></div>`,
  bans: () => {
    const n = nBans(), b = D().bans, full = b.ours.length >= n && b.theirs.length >= n;
    return `<div class="row between"><h2>${t('bans')}</h2><span class="num dim">${t('banned', { a: allBans().length, b: 2 * n })}</span></div>${banRow('ours', n)}${banRow('theirs', n)}
    <div class="row"><button class="btn" data-a="undo" ${D().history.length ? '' : 'disabled'}>${mi('undo')}${t('undo')}</button><button class="btn main wide" data-a="go" data-v="picks">${mi('swords')}${t('toPicks')}</button></div>
    ${full ? `<p class="turn">${t('bansFull')}</p>` : `${seg('side', teams(), side)}<section class="stack"><div class="row between"><h3>${t('banSuggest')}</h3><span class="sm g">${t('stronger')}</span></div><p class="dim sm">${t('banWhy')}</p>${suggestion(E.suggestBans(S.rank, { banned: ids(allBans()), enemyFirst: S.first === 'theirs' }), x => [x.win.toFixed(1) + '%', LANE_NAME[H[x.id].lanes[0]] || H[x.id].roles[0]], 'two')}</section>${heroGrid('take', s => b[side].includes(s))}`}`;
  },
  picks: () => {
    const p = D().picks, w = pickSide(), left = 10 - allPicks().length, miss = SLOTS.filter(l => E.missingLanes(ids(p.ours), fixes('ours')).includes(l)), me = forMe && !D().me;
    const sug = w === 'ours' && E.suggestPicks(S.rank, { ours: ids(p.ours), theirs: ids(p.theirs), banned: ids(allBans()), mode: me ? 'me' : 'team', lane: S.lane, preferred: S.pref, only: targetLane, fixed: fixes('ours') });
    const lane = targetLane || (!me && miss.length === 1 && miss[0]);
    return `<div class="row between"><h2>${t('picks')}</h2><span class="num gold">${miss.length > 2 ? '' : miss.length ? t('needs', { x: miss.map(l => LANE_NAME[l]).join(', ') }) : t('needsNone')}</span></div>
    ${w ? `<section class="stack"><h3 id="now" role="status">${t('nowPicks')}${targetLane ? ' ' + LANE_NAME[targetLane] : ''}</h3><div class="seg who">${teams().map(([x, l]) => `<button class="${x}" data-a="now" data-v="${x}" aria-pressed="${x === w}" ${p[x].length > 4 ? 'disabled' : ''}>${l}</button>`).join('')}</div>${w === 'ours' && !D().me ? seg('forme', [['1', t('mePick'), ''], ['', t('matePick')]], forMe ? '1' : '') : ''}</section>` : `<p class="turn" role="status">${t('picksFull')}</p>`}
    ${pickRow('ours')}${pickRow('theirs')}
    <div class="row"><button class="btn" data-a="go" data-v="bans">${t('bans')}</button><button class="btn sq" data-a="undo" aria-label="${t('undo')}" ${D().history.length ? '' : 'disabled'}>${mi('undo')}</button><button class="btn main wide" data-a="confirm" ${left ? 'disabled' : ''}>${mi('check_circle')}${left ? t('left', { n: left }) : t('confirm')}</button></div>
    ${w === 'ours' ? `<section class="stack"><div class="row between"><h3>${lane ? t('pickLane', { x: LANE_NAME[lane] }) : t(me ? 'pickMe' : 'pickTeam')}</h3><span class="sm g">${t('stronger')}</span></div>${suggestion(more ? sug : sug.slice(0, 4), whyPick)}<button class="btn" data-a="more" aria-expanded="${more}">${more ? t('less') : t('more', { n: sug.length })}</button></section>` : w ? `<h3>${t('enemyTurn')}</h3>` : ''}
    ${w ? heroGrid('take', s => allBans().includes(s) || allPicks().includes(s)) : ''}`;
  },
  plan: () => {
    const L = lanes(), tag = w => sel && sideOf(sel) === w ? `<span class="num g">${nm(sel)} · ${LANE_NAME[L[id(sel)]]}</span>` : '', head = w => `<h3><i></i>${t(w)}</h3>`;
    return `<div class="row between"><h2>${t('plan')}</h2><span class="num g">${t('ready')}</span></div>
    <section class="stack"><div class="map" id="map">${mapArt()}${['ours', 'theirs'].flatMap(w => D().picks[w].map(s => { const [x, y] = spot(w, L[id(s)]); return `<button class="tok ${w} ${s === sel ? 'sel' : ''}" data-tok="${s}" data-w="${w}" style="left:${x}%;top:${y}%" aria-label="${nm(s)}, ${LANE_NAME[L[id(s)]]}">${icon(s)}<span>${nm(s)}</span></button>`; })).join('')}</div><p class="dim sm">${t('mapHint')}</p></section>
    <section class="stack"><div class="fight"><div class="side ours"><div class="row between">${head('ours')}${tag('ours')}</div>${five('ours', L)}</div>${sel ? `<svg class="lines" id="lines" role="img" aria-label="${t('good')} / ${t('bad')}"></svg>` : `<p class="dim hint">${t('fightHint')}</p>`}<div class="side theirs">${five('theirs', L)}<div class="row between">${head('theirs')}${tag('theirs') || (sel ? `<span class="dim sm">${t('switchHint')}</span>` : '')}</div></div></div>${sel ? `<p class="row legend sm"><span class="g">${t('good')}</span><span class="b">${t('bad')}</span><span class="dim">${t('even')}</span><span class="dim">${t('dashed')}</span></p>` : ''}</section>
    ${sel ? `<section class="box tips" id="detail">${detail(L)}</section>` : ''}`;
  },
  setup: () => {
    const c = S.setup || FILE_SETUP, k = edit.kind, key = k === 'hero' ? edit.a : k === 'counter' ? pairKey(edit.a, edit.b) : mateKey(edit.a, edit.b), v = c[k][key] || 0, base = createEngine(H), a = id(edit.a), b = id(edit.b);
    const m = k === 'hero' ? { score: E.win(S.rank, a), real: true } : k === 'counter' ? base.matchup(S.rank, a, b) : base.synergy(S.rank, a, b), opts = x => H.map(h => `<option value="${h.slug}" ${h.slug === x ? 'selected' : ''}>${esc(h.name)}</option>`).join(''), f = n => (n > 0 && k !== 'hero' ? '+' : '') + n.toFixed(1) + (k === 'hero' ? '%' : ''), sc = m.real ? m.score : 0;
    const list = ['hero', 'counter', 'mate'].flatMap(q => Object.entries(c[q]).filter(e => e[1]).map(([z, n]) => `<div class="item"><span>${z.split(/[>+]/).map(nm).join(q === 'counter' ? ' › ' : ' + ')} <b class="${n > 0 ? 'g' : 'b'}">${n > 0 ? '+' : ''}${n}</b></span><button class="btn" data-a="drop" data-v="${q}|${z}">${t('resetOne')}</button></div>`)).join('');
    return `<h2>${t('setup')}</h2><p>${t('setupIntro')}</p>${seg('kind', [['counter', t('sCounter')], ['mate', t('sMate')], ['hero', t('sHero')]], k)}
    <section class="stack"><div class="${k === 'hero' ? '' : 'two'}"><label>${t('heroA')}<select id="ea">${opts(edit.a)}</select></label>${k === 'hero' ? '' : `<label>${t(k === 'counter' ? 'against' : 'withH')}<select id="eb">${opts(edit.b)}</select></label>`}</div>${rankPills()}
    <p>${t('source', { r: TEXT[S.lang][S.rank] })}: <b>${m.real ? f(m.score) : t('noScore')}</b></p><div class="row between"><b>${t('change')}</b><div class="step"><button data-a="adj" data-v="-0.5" aria-label="-0.5">−</button><b>${v > 0 ? '+' : ''}${v}</b><button data-a="adj" data-v="0.5" aria-label="+0.5">+</button></div></div><p>${t('result')}: <b>${f(sc + v - (k === 'counter' ? c.counter[pairKey(edit.b, edit.a)] || 0 : 0))}</b></p>${k === 'counter' ? `<p class="dim">${t('better', { a: hero(edit.a).name, b: hero(edit.b).name })}</p>` : ''}</section>
    <section class="box"><h3>${t('sBans')}</h3>${RANKS.map(r => `<div class="row between"><span>${t(r)}</span><div class="step"><button data-a="bn" data-v="${r}|-1" aria-label="${t(r)} -1">−</button><b>${E.bansPerTeam(r)}</b><button data-a="bn" data-v="${r}|1" aria-label="${t(r)} +1">+</button></div></div>`).join('')}</section>
    <section class="box"><h3>${t('changes')}</h3>${list || `<p class="dim">${t('noChanges')}</p>`}<div class="row"><button class="btn main" data-a="copy">${t('copy')}</button><button class="btn" data-a="wipe">${t('resetAll')}</button></div><label>${t('paste')}<textarea id="imp"></textarea></label><div class="row"><button class="btn" data-a="import">${t('apply')}</button><span role="status">${msg}</span></div></section>`;
  },
  about: () => `<h2>${t('about')}</h2><section class="box">${TEXT[S.lang].aboutText.map(x => `<p>${esc(x.replace('{d}', MEASURED ? new Date(MEASURED).toLocaleDateString(S.lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '?'))}</p>`).join('')}</section>`
};
// Lanes set by hand, plus the player's own lane unless a teammate was put there.
function fixes(w) {
  const x = Object.fromEntries(D().picks[w].filter(s => D().laneFix[s]).map(s => [id(s), D().laneFix[s]])), m = D().me;
  if (w === 'ours' && m && !x[id(m)] && hero(m).lanes.includes(S.lane) && !Object.values(x).includes(S.lane)) x[id(m)] = S.lane;
  return x;
}
const lanes = () => ({ ...E.assignLanes(ids(D().picks.ours), fixes('ours')), ...E.assignLanes(ids(D().picks.theirs), fixes('theirs')) });
const SPOT = { ours: { Exp: [11, 40], Jungle: [21, 59], Mid: [44, 56], Roam: [46, 78], Gold: [69, 89] }, theirs: { Exp: [44, 12], Jungle: [63, 20], Mid: [62, 42], Roam: [82, 48], Gold: [87, 67] } };
const spot = (w, l) => SPOT[w][l];
// Both rows run in lane order, so lane opponents face each other.
const inLanes = (w, L) => SLOTS.map(l => D().picks[w].find(s => L[id(s)] === l));
const five = (w, L) => `<div class="five">${inLanes(w, L).map(s => { const f = sel && sideOf(sel) !== w && fight(s); return `<button class="${f && f.real && Math.abs(f.score) >= E.EVEN ? (f.score > 0 ? 'win' : 'lose') : ''}" data-a="sel" data-v="${s}" aria-pressed="${s === sel}">${icon(s)}<span>${nm(s)}</span></button>`; }).join('')}</div>`;
// The selected hero against one on the other side, always scored for our hero.
const fight = o => sideOf(sel) === 'ours' ? E.matchup(S.rank, id(sel), id(o)) : E.matchup(S.rank, id(o), id(sel));
const sideOf = s => D().picks.ours.includes(s) ? 'ours' : 'theirs';
function detail(L) {
  const p = D().picks, w = sideOf(sel), me = id(sel);
  const head = x => `<div class="tiphead">${icon(sel)}<div><h2>${x}</h2><p class="sm">${t('tips')}</p></div><select id="ln" aria-label="${t('laneOf')}">${SLOTS.map(l => `<option value="${l}" ${L[me] === l ? 'selected' : ''}>${LANE_NAME[l]}</option>`).join('')}</select></div>`;
  if (w === 'theirs') {
    const f = ids(p.ours).map(o => ({ o, ...E.matchup(S.rank, o, me) })).sort((a, b) => b.score - a.score), best = f.filter(x => x.score >= E.EVEN), worst = f.filter(x => x.score <= -E.EVEN).reverse();
    return head(t('beat', { x: hero(sel).name })) + `<p>${best.length ? t('bestAnswer', { x: names(best.map(x => x.o)) }) : t('noAnswer')}</p>${worst.length ? `<p>${t('keepAway', { x: names(worst.map(x => x.o)) })}</p>` : ''}`;
  }
  const g = E.plan(S.rank, me, L, ids(p.ours), ids(p.theirs)), N = i => i === undefined ? '' : H[i].name, v = { r: N(g.rival), k: N(g.kill.id), c: N(g.carry), d: names(g.divers) }, lk = { ...v, k: N(g.lateKill.id) };
  const early = g.lane === 'Roam' ? (g.guard ? 'protect' : 'gankR') : g.lane === 'Jungle' ? 'gank' : g.face >= E.EVEN ? 'tower' : g.face <= -E.EVEN ? 'safe' : 'farm', mid = g.guard ? 'protect' : g.push ? 'tower' : 'turtle', late = g.guard ? 'protect' : g.lane === 'Gold' ? 'behind' : hero(sel).spec.includes('Push') ? 'tower' : 'lord';
  const ph = (n, goal, text, k) => `<div class="phase"><div class="row between"><b class="gold">${t(n)} · ${t('g_' + goal.replace('gankR', 'gank'), { x: v.c })}</b><span class="num g">${t('killFirst', { x: k })}</span></div><p class="dim">${text}</p></div>`;
  const ek = ['tower', 'farm'].includes(early) ? v.r : v.k;
  return head(nm(sel)) + (g.avoid ? `<p class="b">${t('careful', { x: N(g.avoid.id) })}</p>` : '') + ph('early', early, t('e_' + early, v), ek) + ph('mid', mid, t('m_' + mid, v), v.k) + ph('late', late, t('l_' + late, lk), lk.k) +
    `<div class="phase"><h3>${t('items')}</h3>${g.items.core.length ? `<p class="dim sm">${t('popular')}</p>` : ''}${g.items.core.map(x => `<div class="item"><b>${esc(x)}</b></div>`).join('')}${g.items.add.length ? `<p class="dim sm added">${t('added')}</p>` : ''}${g.items.add.map(x => `<div class="item"><b>${esc(x.name)}</b><small class="${x.about ? 'us' : 'gold'}">${t('w_' + x.why, { x: x.about ? names(x.about) : '' })}</small></div>`).join('')}</div>`;
}
function drawLines() {
  const svg = $('#lines'); if (!svg || !sel) return;
  const box = svg.getBoundingClientRect(), h = box.height, mid = s => { const r = $(`.five [data-v="${s}"]`).getBoundingClientRect(); return (r.left + r.right) / 2 - box.left; }, w = sideOf(sel), x0 = mid(sel);
  svg.innerHTML = D().picks[other(w)].map(o => {
    const m = fight(o), even = Math.abs(m.score) < E.EVEN, x = mid(o), [a, b] = w === 'ours' ? [x0, x] : [x, x0];
    return `<g style="color:var(--${even ? 'dim' : m.score > 0 ? 'good' : 'bad'})"><path data-real="${m.real}" data-score="${m.score.toFixed(2)}" data-from="${a.toFixed(0)}" data-to="${b.toFixed(0)}" d="M${a} 0C${a} ${h * .52} ${b} ${h * .48} ${b} ${h}" fill="none" stroke="currentColor" stroke-width="${even ? 1.75 : Math.min(4.5, 2 + Math.abs(m.score) / 3)}" stroke-linecap="round" ${m.real ? '' : 'stroke-dasharray="6 6"'}/><circle cx="${x}" cy="${w === 'ours' ? h - 3 : 3}" r="3.5" fill="currentColor"/></g>`;
  }).join('') + `<circle cx="${x0}" cy="${w === 'ours' ? 3 : h - 3}" r="4.5" fill="var(--gold-text)"/>`;
}

function render(top) {
  document.documentElement.lang = S.lang;
  $('#top').innerHTML = `<button class="name" data-a="go" data-v="home" aria-label="MOBA Strategy"><i>${mi('shield')}</i>${S.view === 'home' ? '' : 'MOBA Strategy'}</button>${S.view === 'plan' ? `<button class="chip" data-a="go" data-v="picks"><span>${t('back')}</span></button><button class="chip new" data-a="start"><span>${t('reset')}</span></button>` : `${['bans', 'picks'].includes(S.view) ? `<span class="rank">${t(S.rank === 'glory' ? 'gloryShort' : S.rank)}</span>` : ''}${PUBLIC ? '' : `<button class="chip" data-a="go" data-v="setup"><span>${t('setup')}</span></button>`}<button class="chip" data-a="lang" aria-label="${t('lang')}"><span>${S.lang === 'en' ? 'ID' : 'EN'}</span></button>`}`;
  $('#foot').innerHTML = `<p>Data from <a href="https://arena.rone.dev">Rone Arena API</a>. Game data © Moonton. Hero facts: <a href="https://mobilelegends.fandom.com">Mobile Legends wiki</a>, CC BY-SA.</p><button class="btn" data-a="go" data-v="about">${t('about')}</button><p class="legal">Unofficial project, not affiliated with or endorsed by Moonton. "Mobile Legends: Bang Bang" and all related marks and assets belong to their respective owners.</p>`;
  app.className = S.view; app.innerHTML = V[S.view](); drawLines(); save(); if (top) scrollTo(0, 0);
}
const setupCopy = () => JSON.parse(JSON.stringify(Object.assign(emptySetup(), S.setup || FILE_SETUP)));
const changeSetup = f => { const c = setupCopy(); f(c); S.setup = c; rebuild(); };
const setAdj = (k, key, n) => changeSetup(c => { if (n) c[k][key] = n; else delete c[k][key]; });
// Accept only the shape this page writes: known heroes, numbers in range.
function cleanSetup(raw) {
  const out = emptySetup(), num = (n, lo, hi) => typeof n === 'number' && n >= lo && n <= hi;
  if (!raw || typeof raw !== 'object' || !['hero', 'counter', 'mate', 'bans'].every(k => raw[k] && typeof raw[k] === 'object')) return null;
  for (const [k, sep] of [['hero', null], ['counter', '>'], ['mate', '+']]) for (const [z, n] of Object.entries(raw[k])) { const p = sep ? z.split(sep) : [z]; if (p.length !== (sep ? 2 : 1) || !p.every(s => Object.hasOwn(E.bySlug, s)) || !num(n, -20, 20)) return null; out[k][z] = n; }
  for (const [r, n] of Object.entries(raw.bans)) { if (!RANKS.includes(r) || !Number.isInteger(n) || !num(n, 0, 5)) return null; out.bans[r] = n; }
  return out;
}
const trimBans = () => { for (const w of ['ours', 'theirs']) D().bans[w].length = Math.min(D().bans[w].length, nBans()); };
const forget = s => { delete D().laneFix[s]; if (D().me === s) D().me = null; };
const A = {
  go(v) { S.view = v; asking = false; sel = null; msg = ''; query = ''; role = ''; target = targetLane = null; return true; },
  more() { more = !more; }, lang() { S.lang = S.lang === 'en' ? 'id' : 'en'; }, rank(v) { S.rank = v; trimBans(); }, first(v) { S.first = v; }, lane(v) { S.lane = v; }, side(v) { side = v; }, role(v) { role = v; }, forme(v) { forMe = !!v; }, kind(v) { edit.kind = v; }, sel(v) { sel = sel === v ? null : v; },
  pref(v) { S.pref = S.pref.includes(v) ? S.pref.filter(x => x !== v) : [...S.pref, v]; },
  // On Home a saved draft is only replaced after the player agrees. Keep takes Start's place, so a double tap is safe.
  start() { if (S.view !== 'home' || !(allBans().length + allPicks().length)) return A.erase(); asking = true; requestAnimationFrame(() => $('[data-a=keep]')?.focus()); },
  keep() { asking = false; },
  erase() { S.draft = fresh(); side = 'ours'; forMe = true; return A.go(nBans() ? 'bans' : 'picks'); },
  resume() { return A.go(allPicks().length === 10 ? 'plan' : allPicks().length ? 'picks' : 'bans'); },
  take(v) {
    if (S.view === 'bans') { const b = D().bans; if (b[side].length >= nBans() || b[side].includes(v)) return; b[side].push(v); D().history.push(['bans', side, v]); if (b[side].length >= nBans() && b[other(side)].length < nBans()) side = other(side); }
    else { const w = pickSide(); if (!w || allPicks().includes(v) || allBans().includes(v)) return; D().picks[w].push(v); if (targetLane) D().laneFix[v] = targetLane; D().history.push(['picks', w, v]); if (w === 'ours' && forMe && !D().me) { D().me = v; forMe = false; } target = targetLane = null; role = ''; }
    query = '';
  },
  slot(v) {
    const [k, w, i] = v.split(':'), a = D()[k][w], L = k === 'picks' ? lanes() : null, s = L ? a.find(x => L[id(x)] === i) : a[i];
    if (s) { a.splice(a.indexOf(s), 1); if (L) { if (D().me === s) forMe = true; forget(s); } D().history = D().history.filter(h => !(h[0] === k && h[1] === w && h[2] === s)); }
    if (!L) side = w; else { const again = !s && target === w && targetLane === i; target = again ? null : w; targetLane = again ? null : i; }
  },
  // Changing whose turn it is means the first-pick team was wrong, so the rest of the order follows.
  now(v) { target = targetLane = null; if (turn() !== v) S.first = other(S.first); },
  undo() { const h = D().history.pop(); if (!h) return; target = targetLane = null; const [k, w, s] = h; D()[k][w] = D()[k][w].filter(x => x !== s); if (k === 'picks') { if (D().me === s) forMe = true; forget(s); } else side = w; S.view = k; },
  confirm() { return allPicks().length === 10 && A.go('plan'); },
  adj(v) { const k = edit.kind, key = k === 'hero' ? edit.a : k === 'counter' ? pairKey(edit.a, edit.b) : mateKey(edit.a, edit.b); if (k !== 'hero' && edit.a === edit.b) return; setAdj(k, key, Math.max(-20, Math.min(20, ((S.setup || FILE_SETUP)[k][key] || 0) + +v))); },
  drop(v) { const [k, key] = v.split('|'); setAdj(k, key, 0); },
  bn(v) { const [r, d] = v.split('|'), n = Math.max(0, Math.min(5, E.bansPerTeam(r) + +d)); changeSetup(c => { if (n === DEFAULT_BANS[r]) delete c.bans[r]; else c.bans[r] = n; }); trimBans(); },
  wipe() { S.setup = null; rebuild(); trimBans(); msg = ''; },
  async copy() { const x = JSON.stringify(setupCopy()); try { await navigator.clipboard.writeText(x); msg = t('copied'); render(); } catch { msg = ''; render(); const i = $('#imp'); i.value = x; i.select(); } },
  import() { let c = null; try { c = cleanSetup(JSON.parse($('#imp').value)); } catch { /* not JSON */ } if (c) { S.setup = c; rebuild(); trimBans(); } msg = t(c ? 'applied' : 'badPaste'); }
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const r = A[b.dataset.a](b.dataset.v); if (r instanceof Promise) return;
  const { a, v } = b.dataset; render(r === true);
  if (r !== true) [...document.querySelectorAll('[data-a]')].find(x => x.dataset.a === a && x.dataset.v === v)?.focus({ preventScroll: true });
});
document.addEventListener('input', e => {
  if (e.target.id !== 'q') return; query = e.target.value; const g = $('#grid'), act = g.dataset.act;
  g.innerHTML = gridItems(act, act === 'pref' ? () => false : S.view === 'bans' ? s => D().bans[side].includes(s) : s => allBans().includes(s) || allPicks().includes(s), S.pref);
});
document.addEventListener('change', e => {
  const i = e.target.id, v = e.target.value;
  if (i === 'ea') edit.a = v; else if (i === 'eb') edit.b = v; else if (i === 'ln') setLane(sel, v); else return;
  render(); $('#' + i)?.focus({ preventScroll: true });
});
function setLane(s, lane) { const w = sideOf(s), L = lanes(), old = L[id(s)]; for (const x of D().picks[w]) D().laneFix[x] = L[id(x)]; const o = D().picks[w].find(x => L[id(x)] === lane); if (o) D().laneFix[o] = old; D().laneFix[s] = lane; }
let drag = null;
document.addEventListener('pointerdown', e => { const k = e.target.closest('[data-tok]'); if (!k) return; drag = { k, x: e.clientX, y: e.clientY, moved: false }; k.setPointerCapture(e.pointerId); });
document.addEventListener('pointermove', e => { if (!drag) return; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true; if (!drag.moved) return; const r = $('#map').getBoundingClientRect(), c = n => Math.max(5, Math.min(95, n)); drag.px = c((e.clientX - r.left) / r.width * 100); drag.py = c((e.clientY - r.top) / r.height * 100); drag.k.style.left = drag.px + '%'; drag.k.style.top = drag.py + '%'; });
document.addEventListener('pointerup', () => { if (!drag) return; const { k, moved, px, py } = drag, s = k.dataset.tok, w = k.dataset.w; drag = null; if (moved) setLane(s, LANES.map(l => [l, Math.hypot(spot(w, l)[0] - px, spot(w, l)[1] - py)]).sort((a, b) => a[1] - b[1])[0][0]); else sel = sel === s ? null : s; render(); });
document.addEventListener('pointercancel', () => { if (drag) { drag = null; render(); } });
document.addEventListener('keydown', e => { const k = e.target.closest?.('[data-tok]'); if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); sel = sel === k.dataset.tok ? null : k.dataset.tok; render(); } });
addEventListener('resize', drawLines);

const get = f => fetch(f).then(r => { if (!r.ok) throw Error(f); return r.json(); });
Promise.all([get('data.json'), get('setup.json'), get('measured.json').catch(() => ({}))]).then(([d, s, m]) => {
  MEASURED = m.measured || null;
  H = d; FILE_SETUP = Object.assign(emptySetup(), s); rebuild();
  const old = load();
  if (old && V[old.view]) { S = { ...S, ...old, draft: { ...fresh(), ...old.draft } }; if (!TEXT[S.lang]) S.lang = 'en'; if (!RANKS.includes(S.rank)) S.rank = 'mythic'; S.setup = PUBLIC ? null : S.setup && cleanSetup(S.setup); if (PUBLIC && S.view === 'setup') S.view = 'home'; const ok = x => x in E.bySlug; S.pref = S.pref.filter(ok); if (![...allBans(), ...allPicks()].every(ok)) S.draft = fresh(); if (S.view === 'plan' && allPicks().length < 10) S.view = 'home'; forMe = !D().me; rebuild(); }
  render();
}).catch(() => { app.innerHTML = `<h1>MOBA Strategy</h1><p>${t('loadFail')}</p>`; });
}
