// Draft engine: pure functions, no page access, so the same file runs in the app and in tests.
// Score unit: percentage points of win rate. Positive is good for the first hero named.
(function (root) {
  const RANKS = ['epic', 'legend', 'mythic', 'honor', 'glory'];
  const LANES = ['Exp', 'Jungle', 'Mid', 'Gold', 'Roam'];
  const PICK_ORDER = [1, 2, 2, 2, 2, 1];
  const DEFAULT_BANS = { epic: 3, legend: 4, mythic: 5, honor: 5, glory: 5 };
  const STRONG = 1.5; // a score this far from zero counts as a strong counter
  const LANE_BONUS = 2; // points a suggestion gains when its usual lane is still empty
  const EVEN = 0.5;   // smaller than this is an even fight

  const pairKey = (a, b) => a + '>' + b;
  const emptySetup = () => ({ hero: {}, counter: {}, mate: {}, bans: {} });
  const mateKey = (a, b) => [a, b].sort().join('+');

  function createEngine(heroes, setup) {
    setup = Object.assign(emptySetup(), setup);
    const n = heroes.length;
    const bySlug = Object.fromEntries(heroes.map((h, i) => [h.slug, i]));
    const table = (field, flip) => {
      const out = {};
      for (const r of RANKS) {
        const m = (out[r] = new Map());
        heroes.forEach((h, a) => h.ranks[r][field].forEach(([b, v]) => {
          m.set(a * n + b, v);
          if (!m.has(b * n + a)) m.set(b * n + a, flip * v);
        }));
      }
      return out;
    };
    const vs = table('vs', -1), mates = table('with', 1);

    // Score at this rank, else the average of the other ranks, else null.
    function look(t, rank, a, b) {
      const k = a * n + b;
      if (t[rank].has(k)) return t[rank].get(k);
      const o = RANKS.map(r => t[r].get(k)).filter(v => v !== undefined);
      return o.length ? o.reduce((x, y) => x + y, 0) / o.length : null;
    }
    const win = (rank, a) => heroes[a].ranks[rank].win;
    const heroAdj = a => setup.hero[heroes[a].slug] || 0;
    const counterAdj = (a, b) => (setup.counter[pairKey(heroes[a].slug, heroes[b].slug)] || 0)
      - (setup.counter[pairKey(heroes[b].slug, heroes[a].slug)] || 0);

    // real: true when a measured or hand-set score exists. Otherwise the overall win rates decide.
    // Roles are not used: tested on known pairs, they guessed the winner only 53% of the time.
    function matchup(rank, a, b) {
      const s = look(vs, rank, a, b), adj = counterAdj(a, b);
      if (s === null && !adj) return { score: (win(rank, a) - win(rank, b)) / 2, real: false };
      return { score: (s || 0) + adj, real: true };
    }
    function synergy(rank, a, b) {
      const s = look(mates, rank, a, b), adj = setup.mate[mateKey(heroes[a].slug, heroes[b].slug)] || 0;
      return s === null && !adj ? { score: 0, real: false } : { score: (s || 0) + adj, real: true };
    }
    const bansPerTeam = rank => setup.bans[rank] ?? DEFAULT_BANS[rank];

    const spread = (rank, f) => {
      const v = heroes.map(h => f(h.ranks[rank])), mean = v.reduce((a, b) => a + b, 0) / n;
      return { mean, sd: Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / n) || 1 };
    };
    // Popular heroes that also win. Enemy picks first: lean towards win rate.
    function suggestBans(rank, { banned = [], enemyFirst = false, count = 10 } = {}) {
      const p = spread(rank, r => Math.log(r.pick + 0.05)), w = spread(rank, r => r.win), k = enemyFirst ? 0.65 : 0.5;
      const out = new Set(banned);
      return heroes.map((h, i) => {
        const r = h.ranks[rank];
        const score = (1 - k) * (Math.log(r.pick + 0.05) - p.mean) / p.sd + k * (r.win + heroAdj(i) - w.mean) / w.sd;
        return { id: i, score, win: r.win, pick: r.pick };
      }).filter(x => !out.has(x.id) && x.win + heroAdj(x.id) >= 50).sort((a, b) => b.score - a.score).slice(0, count);
    }

    // Lowest-cost way to put a team in lanes; fixed = {heroId: lane}. Returns {heroId: lane}.
    function assignLanes(team, fixed = {}) {
      const cost = (h, l) => {
        const i = heroes[h].lanes.indexOf(l);
        if (fixed[h]) return fixed[h] === l ? -100 : 100;
        return i === 0 ? 0 : i > 0 ? 1 : Object.values(heroes[h].ranks).some(r => r.items[l]) ? 2 : 6;
      };
      let best = null;
      (function walk(i, used, sum, map) {
        if (best && sum - 100 * team.length >= best.sum) return;
        if (i === team.length) { if (!best || sum < best.sum) best = { sum, map: { ...map } }; return; }
        for (const l of LANES) if (!used.includes(l)) walk(i + 1, [...used, l], sum + cost(team[i], l), { ...map, [team[i]]: l });
      })(0, [], 0, {});
      return best ? best.map : {};
    }
    function missingLanes(team, fixed) {
      const a = assignLanes(team, fixed);
      return LANES.filter(l => !Object.values(a).includes(l));
    }

    /* Pick score, in the order of the approved design:
       the higher of solo and team fit, then openness early, counters later, a penalty for a strong enemy counter, setup. */
    function scorePick(rank, id, { ours = [], theirs = [], banned = [], missing = LANES } = {}) {
      const solo = win(rank, id) - 50;
      const pairs = ours.map(o => ({ id: o, ...synergy(rank, id, o) })).filter(x => x.real).sort((a, b) => b.score - a.score);
      const lane = heroes[id].lanes.find(l => missing.includes(l));
      const team = Math.max(-6, Math.min(6, pairs.reduce((s, x) => s + x.score, 0) * 0.6)) + (lane ? 1.5 : -2);
      const late = Math.min(1, theirs.length / 4);
      const gone = new Set([...banned, ...ours]);
      const counters = heroes.map((_, b) => b).filter(b => { if (b === id) return false; const m = look(vs, rank, id, b); return m !== null && m + counterAdj(id, b) <= -STRONG; });
      const open = counters.filter(b => !gone.has(b) && !theirs.includes(b));
      const closed = counters.length ? 1 - open.length / counters.length : 1;
      const fights = theirs.map(b => ({ id: b, ...matchup(rank, id, b) }));
      const known = fights.filter(f => f.real);
      const beats = known.filter(f => f.score >= EVEN).sort((a, b) => b.score - a.score);
      const losesTo = known.filter(f => f.score <= -STRONG).sort((a, b) => a.score - b.score);
      const score = Math.max(solo, team)
        + (1 - late) * 4 * closed
        + late * beats.reduce((s, f) => s + f.score, 0)
        + losesTo.reduce((s, f) => s + 1.5 * f.score, 0)
        + heroAdj(id);
      return { id, score, solo, team, lane, beats, losesTo, pairs: pairs.filter(x => x.score >= EVEN), closed, open: open.length, usesTeam: team > solo };
    }
    // A chosen lane, or the player's own lane, comes first, with preferred heroes ahead.
    // Otherwise an empty lane only adds LANE_BONUS: a second hero of the same role is never ruled out.
    function suggestPicks(rank, ctx) {
      const { ours = [], theirs = [], banned = [], mode = 'team', lane = 'Flex', preferred = [], count = 10, only = null, fixed = {} } = ctx;
      const missing = missingLanes(ours, fixed);
      const taken = new Set([...ours, ...theirs, ...banned]);
      const want = only ? [only] : mode === 'me' && lane !== 'Flex' ? [lane] : missing;
      const strict = !!only || (mode === 'me' && lane !== 'Flex'), worth = x => x.score + (!strict && x.fits ? LANE_BONUS : 0);
      return heroes.map((_, i) => i).filter(i => !taken.has(i)).map(i => {
        const s = scorePick(rank, i, { ours, theirs, banned, missing: want });
        s.fits = heroes[i].lanes.some(l => want.includes(l));
        s.preferred = mode === 'me' && preferred.includes(heroes[i].slug);
        return s;
      }).sort((a, b) => (strict && b.fits - a.fits) || (b.preferred - a.preferred) || worth(b) - worth(a)).slice(0, count);
    }

    // Side to pick at a given number of picks already made. first: 'ours' | 'theirs'
    function pickTurns(first) {
      const other = first === 'ours' ? 'theirs' : 'ours';
      return PICK_ORDER.flatMap((c, i) => Array(c).fill(i % 2 ? other : first));
    }

    const has = (h, ...w) => w.some(x => heroes[h].spec.includes(x) || heroes[h].roles.includes(x));
    const soft = h => has(h, 'Marksman') ? 3 : has(h, 'Mage') ? 2 : has(h, 'Assassin') ? 1.5 : has(h, 'Support') ? 1 : 0;

    // Popular build first, then answers to the enemy team. Rules use item effects from the game data.
    function items(rank, id, lane, theirs) {
      const h = heroes[id], b = h.ranks[rank].items;
      const core = b[lane] || Object.values(b)[0] || [];
      const magic = theirs.filter(t => heroes[t].damage === 'Magic').length, phys = theirs.filter(t => heroes[t].damage === 'Physical').length;
      const heal = theirs.filter(t => has(t, 'Regen')), tanks = theirs.filter(t => has(t, 'Tank')), burst = theirs.filter(t => has(t, 'Burst', 'Assassin'));
      const front = has(id, 'Tank', 'Fighter') || (has(id, 'Support') && !h.ranged), mage = h.damage === 'Magic';
      const add = [];
      const put = (name, why, about) => { if (!core.includes(name) && !add.some(x => x.name === name)) add.push({ name, why, about }); };
      if (heal.length) put(front && has(id, 'Tank', 'Support') ? 'Dominance Ice' : mage ? 'Glowing Wand' : 'Sea Halberd', 'heal', heal);
      if (front) {
        if (magic >= 3) put("Athena's Shield", 'magic');
        if (phys >= 3) put('Antique Cuirass', 'phys');
      } else {
        if (tanks.length) put(mage ? 'Divine Glaive' : 'Malefic Roar', 'tank', tanks);
        if (burst.length >= 2) put(has(id, 'Marksman') && phys >= 3 ? 'Wind of Nature' : 'Winter Crown', 'burst', burst);
      }
      put('Immortality', 'late');
      return { core, add: add.slice(0, 3) };
    }

    // Facts for one hero's plan; the page turns them into sentences.
    function plan(rank, id, lanes, own, enemy) {
      const lane = lanes[id], fights = enemy.map(e => ({ id: e, ...matchup(rank, id, e) }));
      const rival = enemy.find(e => lanes[e] === lane);
      const kill = [...fights].sort((a, b) => (b.score + soft(b.id)) - (a.score + soft(a.id)))[0];
      const lateKill = [...fights].sort((a, b) => (b.score + 2 * soft(b.id)) - (a.score + 2 * soft(a.id)))[0];
      const avoid = [...fights].filter(f => f.score <= -EVEN).sort((a, b) => a.score - b.score)[0] || null;
      const face = rival === undefined ? 0 : matchup(rank, id, rival).score;
      const carry = own.find(o => lanes[o] === 'Gold');
      const divers = enemy.filter(e => has(e, 'Assassin', 'Chase'));
      const guard = carry !== undefined && carry !== id && (has(id, 'Tank', 'Support', 'Guard') || lane === 'Roam') && divers.length > 0;
      return { lane, rival, face, kill, lateKill, avoid, carry, divers, guard, push: face >= EVEN || has(id, 'Push'), items: items(rank, id, lane, enemy) };
    }
    return { heroes, bySlug, matchup, synergy, bansPerTeam, suggestBans, suggestPicks, scorePick, assignLanes, missingLanes, pickTurns, plan, win, STRONG, EVEN };
  }
  const api = { createEngine, emptySetup, pairKey, mateKey, RANKS, LANES, DEFAULT_BANS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DraftEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
