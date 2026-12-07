import json, struct
from mpmath import mp, mpf, mpc, acos, acosh, asin, asinh, atan, atanh, cos, cosh, exp, log, log10, sin, sinh, sqrt, tan, tanh, atan2
mp.dps = 800
def bits(x):
    f = float(x)
    if f != f: return 'nan'
    return struct.pack('>d', f).hex()
FUNCS = {'acos': acos, 'acosh': acosh, 'asin': asin, 'asinh': asinh, 'atan': atan, 'atanh': atanh,
         'cos': cos, 'cosh': cosh, 'exp': exp, 'log': log, 'log10': log10, 'sin': sin, 'sinh': sinh,
         'sqrt': sqrt, 'tan': tan, 'tanh': tanh}
need = json.load(open('need_truth.json'))
out = []
for k, p in enumerate(need):
    def unb(h):
        return struct.unpack('>d', bytes.fromhex(h))[0]
    z = mpc(mpf(unb(p['reb'])), mpf(unb(p['imb'])))
    name = p['func']
    try:
        if name == 'phase':
            r = [bits(atan2(z.imag, z.real))]
        elif name == 'polar':
            r = [bits(abs(z)), bits(atan2(z.imag, z.real))]
        else:
            v = FUNCS[name](z)
            r = [bits(v.real), bits(v.imag)]
    except Exception as e:
        r = None
    out.append(r)
    if k % 1000 == 0: print(k, flush=True)
json.dump(out, open('truth800.json', 'w'))
print('done', len(out))
