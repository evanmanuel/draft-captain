"""Builds data.json from a checkout of github.com/achedon12/mlbb.
Usage: python3 -I build_data.py <checkout> <output data.json>
Sources: Mobile Legends wiki (CC BY-SA) and Rone Arena API. Game data (c) Moonton."""
import json, sys
src, out = sys.argv[1] + '/src/data/game/', sys.argv[2]
L = lambda f: json.load(open(src + f, encoding='utf-8'))
S, H, D = L('statistics.json'), L('heroes.json'), L('duos.json')['heroes']
RANKS = ['epic', 'legend', 'mythic', 'honor', 'glory']
ix = {h['slug']: i for i, h in enumerate(H)}
heroes = []
for h in H:
    k = h['slug']
    r = {}
    for rk in RANKS:
        rate = S['rankings']['byRank'][rk][k]
        c = S['counters'][k][rk]
        vs = {ix[x['slug']]: x['advantage'] for x in c['strong'] + c['weak']}
        mates = {ix[x['slug']]: x['advantage'] for x in S['teammates'][k].get(rk, [])}
        d = D[k].get(rk, {})
        mates.update({ix[x['slug']]: x['advantage'] for x in d.get('best', []) + d.get('worst', [])})
        builds = {ln: b[rk][0]['items'] for ln, b in S['builds'][k].items() if b.get(rk)}
        r[rk] = {'win': rate['winRate'], 'pick': rate['pickRate'], 'ban': rate['banRate'],
                 'vs': list(vs.items()), 'with': list(mates.items()), 'items': builds}
    heroes.append({'slug': k, 'name': h['name'], 'roles': h['roles'], 'lanes': h['lanes'],
                   'spec': h['specialties'], 'damage': h['damageType'].replace('Phyiscal', 'Physical'),
                   'ranged': h['attackType'] != 'Melee', 'ranks': r})
with open(out, 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in heroes) + '\n]\n')
print(len(heroes), 'heroes, measured', S['rankings']['measuredAt'])
