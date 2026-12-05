#!/usr/bin/env python3
"""Generate src/core/scoutWeights.js from the original Delphi ScoutRatingUnit.pas."""
import re, json, sys
src = open(sys.argv[1], encoding='latin1').read().replace('\r', '')
out = {}
for key, fn in [('GK','GKScoutRating'),('D','DScoutRating'),('DM','DMScoutRating'),
                ('M','MScoutRating'),('AM','AMScoutRating'),('W','WScoutRating'),('A','AScoutRating')]:
    m = re.search(r'function %s\(Player: PStaff\): Double;\nvar.*?\nend;' % fn, src, re.S)
    body = m.group(0)
    terms = []
    for mm in re.finditer(r'dblSum:=dblSum \+ (\(21 - (\w+)\)|(\w+)) / (\d+) \* (\d+);', body):
        inverted = mm.group(2) is not None
        name = mm.group(2) or mm.group(3)
        terms.append({'f': name, 'inv': inverted, 'den': int(mm.group(4)), 'w': int(mm.group(5))})
    den = re.search(r'Result:=dblSum / \((\d+) \+ (\d+)\) \* 100;', body)
    out[key] = {'terms': terms, 'total': int(den.group(1)) + int(den.group(2))}
    # sanity: sum of weights must equal denominator
    s = sum(t['w'] for t in terms)
    assert s == out[key]['total'], (key, s, out[key]['total'])
js = "// AUTO-GENERATED from ScoutRatingUnit.pas by tools/gen-scout-weights.py - do not edit\n"
js += "'use strict';\nmodule.exports = " + json.dumps(out, indent=1) + ";\n"
open('src/core/scoutWeights.js', 'w').write(js)
print({k: (len(v['terms']), v['total']) for k, v in out.items()})
