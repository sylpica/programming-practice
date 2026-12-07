import json, struct
from mpmath import mp, mpf, mpc, acos, acosh, asin, asinh, atan, atanh, cos, cosh, exp, log, log10, sin, sinh, sqrt, tan, tanh, atan2, fabs
mp.dps = 60
def bits(x):
    f = float(x)
    if f != f: return 'nan'
    return struct.pack('>d', f).hex()
def unbits(h):
    if h == 'nan': return float('nan')
    return struct.unpack('>d', bytes.fromhex(h))[0]
data = json.load(open('cpython_cmath.json'))
inputs = data['inputs']
FUNCS = {'acos': acos, 'acosh': acosh, 'asin': asin, 'asinh': asinh, 'atan': atan, 'atanh': atanh,
         'cos': cos, 'cosh': cosh, 'exp': exp, 'log': log, 'log10': log10, 'sin': sin, 'sinh': sinh,
         'sqrt': sqrt, 'tan': tan, 'tanh': tanh}
out = {}
start = 121  # specials は CPython 実測が正。grid+random のみ真値を求める
for name, f in FUNCS.items():
    rows = []
    for (reh, imh) in inputs[start:]:
        z = mpc(mpf(unbits(reh)), mpf(unbits(imh)))
        try:
            r = f(z)
            rows.append([bits(r.real), bits(r.imag)])
        except Exception:
            rows.append(None)
    out[name] = rows
    print(name, 'done')
# phase / polar の真値
rows = []
for (reh, imh) in inputs[start:]:
    re, im = unbits(reh), unbits(imh)
    ph = atan2(mpf(im), mpf(re))
    ab = fabs(mpc(mpf(re), mpf(im))) if False else sqrt(mpf(re)**2 + mpf(im)**2)
    rows.append([bits(ab), bits(ph)])
out['polar'] = rows
json.dump(out, open('mpmath_truth.json', 'w'))
print('truth done')
