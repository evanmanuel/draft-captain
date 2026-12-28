"""Builds data.json from a checkout of github.com/achedon12/mlbb.
Usage: python3 -I build_data.py <checkout> <output data.json> <output measured.json>
Sources: Mobile Legends wiki (CC BY-SA) and Rone Arena API. Game data (c) Moonton."""
import json, sys
src, out, date = sys.argv[1] + '/src/data/game/', sys.argv[2], sys.argv[3]
L = lambda f: json.load(open(src + f, encoding='utf-8'))
S, H, D = L('statistics.json'), L('heroes.json'), L('duos.json')['heroes']
RANKS = ['epic', 'legend', 'mythic', 'honor', 'glory']
# A hero released this week may have no scores yet; it joins at the next refresh.
ready = lambda k: all(k in S['rankings']['byRank'][r] and r in S['counters'].get(k, {}) for r in RANKS)
print('No scores yet:', [h['slug'] for h in H if not ready(h['slug'])])
H = [h for h in H if ready(h['slug'])]
ix = {h['slug']: i for i, h in enumerate(H)}
heroes = []
for h in H:
    k = h['slug']
    r = {}
    for rk in RANKS:
        rate = S['rankings']['byRank'][rk][k]
        c = S['counters'][k][rk]
        vs = {ix[x['slug']]: x['advantage'] for x in c['strong'] + c['weak'] if x['slug'] in ix}
        mates = {ix[x['slug']]: x['advantage'] for x in S['teammates'].get(k, {}).get(rk, []) if x['slug'] in ix}
        d = D.get(k, {}).get(rk, {})
        mates.update({ix[x['slug']]: x['advantage'] for x in d.get('best', []) + d.get('worst', []) if x['slug'] in ix})
        builds = {ln: b[rk][0]['items'] for ln, b in S['builds'].get(k, {}).items() if b.get(rk)}
        r[rk] = {'win': rate['winRate'], 'pick': rate['pickRate'], 'ban': rate['banRate'],
                 'vs': list(vs.items()), 'with': list(mates.items()), 'items': builds}
    heroes.append({'slug': k, 'name': h['name'], 'roles': h['roles'], 'lanes': h['lanes'],
                   'spec': h['specialties'], 'damage': h['damageType'].replace('Phyiscal', 'Physical'),
                   'ranged': h['attackType'] != 'Melee', 'ranks': r})
with open(out, 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in heroes) + '\n]\n')
with open(date, 'w', encoding='utf-8') as f:
    f.write(json.dumps({'measured': S['rankings']['measuredAt']}) + '\n')
print(len(heroes), 'heroes, measured', S['rankings']['measuredAt'])
