import cmath, math, random, struct, json

def bits(x):
    if x != x: return 'nan'
    return struct.pack('>d', x).hex()
def unbits(h):
    if h == 'nan': return float('nan')
    return struct.unpack('>d', bytes.fromhex(h))[0]

# 入力コーパス（決定的）
SPECIALS = [0.0, -0.0, 1.0, -1.0, 2.0, -2.0, 0.5, -0.5, float('inf'), float('-inf'), float('nan')]
inputs = []
for re in SPECIALS:
    for im in SPECIALS:
        inputs.append((re, im))
GRID = [0.1, -0.1, 0.25, 1.5, -1.5, 3.7, -3.7, 10.0, -10.0, 123.456, -987.654, 1e-5, -1e-5, 1e5, -1e5, 1e150, -1e150, 1e-150, 5e-324, -5e-324, 2.2250738585072014e-308, 1.7976931348623157e308, -1.7976931348623157e308, math.pi, math.e, 0.9999999999999999, 1.0000000000000002]
for re in GRID:
    for im in GRID:
        inputs.append((re, im))
random.seed(20261119)
for i in range(3000):
    kind = i % 3
    if kind == 0:
        re = random.uniform(-10, 10); im = random.uniform(-10, 10)
    elif kind == 1:
        re = random.uniform(-1, 1) * 10 ** random.uniform(-30, 30); im = random.uniform(-1, 1) * 10 ** random.uniform(-30, 30)
    else:
        re = random.uniform(-1, 1) * 10 ** random.uniform(-300, 300); im = random.uniform(-1, 1) * 10 ** random.uniform(-300, 300)
    inputs.append((re, im))
# 実数引数（虚部 0 の複素数としてではなく float/int として渡すケースは別途）
UNARY = ['acos','acosh','asin','asinh','atan','atanh','cos','cosh','exp','isfinite','isinf','isnan','log','log10','phase','polar','sin','sinh','sqrt','tan','tanh']
out = {'inputs': [[bits(re), bits(im)] for (re, im) in inputs], 'unary': {}}
for fn in UNARY:
    f = getattr(cmath, fn)
    rows = []
    for (re, im) in inputs:
        z = complex(re, im)
        try:
            r = f(z)
            if isinstance(r, bool): rows.append(['bool', r])
            elif isinstance(r, float): rows.append(['float', bits(r)])
            elif isinstance(r, tuple): rows.append(['tuple', [bits(r[0]), bits(r[1])]])
            else: rows.append(['complex', [bits(r.real), bits(r.imag)]])
        except Exception as e:
            rows.append(['exc', type(e).__name__])
    out['unary'][fn] = rows
json.dump(out, open('cpython_cmath.json', 'w'))
print('inputs', len(inputs), 'unary funcs', len(UNARY))
