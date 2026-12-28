// Stops a bad refresh from reaching players. Usage: node tools/check_data.js <previous data.json>
// Names and slugs go into the page as HTML, so their characters are checked too.
const assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
const E = require('../engine.js'), read = f => JSON.parse(fs.readFileSync(f)), root = f => path.join(__dirname, '..', f);
const H = read(root('data.json')), old = read(process.argv[2]), { measured } = read(root('measured.json'));
const num = (n, a, b, why) => assert(typeof n === 'number' && n >= a && n <= b, `${why}: ${n}`);
const plain = s => assert(typeof s === 'string' && /^[\p{L}\p{N} .,'’&:()\/-]{1,40}$/u.test(s), `unexpected text: ${JSON.stringify(s)}`);

const age = (Date.now() - Date.parse(measured)) / 864e5;
assert(age > -1 && age < 8, `source is ${age.toFixed(1)} days old`);
const slugs = new Set(H.map(h => h.slug));
assert.equal(slugs.size, H.length, 'duplicate heroes');
for (const h of old) assert(slugs.has(h.slug), `${h.slug} is missing`);

for (const h of H) {
  assert(/^[a-z0-9-]+$/.test(h.slug), `bad slug: ${h.slug}`);
  [h.name, h.damage, ...h.roles, ...h.spec].forEach(plain);
  assert(h.roles.length && h.lanes.length && h.lanes.every(l => E.LANES.includes(l)), `${h.slug}: roles or lanes`);
  for (const r of E.RANKS) {
    const x = h.ranks[r], at = `${h.slug} ${r}`;
    num(x.win, 20, 80, at + ' win'); num(x.pick, 0, 100, at + ' pick'); num(x.ban, 0, 100, at + ' ban');
    // Teammate scores from few games can be extreme; the engine caps what they add.
    for (const [k, max] of [['vs', 40], ['with', 100]]) for (const [i, s] of x[k]) { assert(H[i], `${at}: unknown hero ${i}`); num(s, -max, max, at + ' ' + k); }
    for (const [lane, items] of Object.entries(x.items)) { assert(E.LANES.includes(lane), `${at}: lane ${lane}`); items.forEach(plain); }
  }
}
const share = f => H.filter(f).length / H.length;
for (const r of E.RANKS) {
  assert(share(h => h.ranks[r].vs.length >= 6) > .9, `${r}: too few counter scores`);
  assert(share(h => Object.values(h.ranks[r].items).some(i => i.length >= 3)) > .9, `${r}: too few builds`);
}

const e = E.createEngine(H);
for (let g = 0; g < 200; g++) {
  const ten = [...new Set(Array.from({ length: 10 }, (_, k) => (g * 37 + k * 13) % H.length))], r = E.RANKS[g % 5];
  assert.equal(ten.length, 10);
  const o = ten.slice(0, 5), t = ten.slice(5), lanes = { ...e.assignLanes(o), ...e.assignLanes(t) };
  assert.equal(e.suggestBans(r).length, 10);
  assert(e.suggestPicks(r, { ours: o.slice(0, 2), theirs: t.slice(0, 2) }).length === 10);
  for (const h of o) assert(e.plan(r, h, lanes, o, t).kill);
}
console.log(`${H.length} heroes, measured ${measured}, all checks passed`);
