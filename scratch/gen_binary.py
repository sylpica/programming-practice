import cmath, math, random, struct, json
def bits(x):
    if x != x: return 'nan'
    return struct.pack('>d', x).hex()
SP = [0.0, -0.0, 1.0, -1.0, 2.0, -2.0, 0.5, -0.5, float('inf'), float('-inf'), float('nan')]
out = {}
# rect: r × phi 全特殊組合せ
rows = []
for r in SP:
    for p in SP:
        try:
            z = cmath.rect(r, p); rows.append([bits(r), bits(p), 'complex', [bits(z.real), bits(z.imag)]])
        except Exception as e: rows.append([bits(r), bits(p), 'exc', type(e).__name__])
out['rect_special'] = rows
random.seed(7)
rows = []
for i in range(800):
    r = random.uniform(-1, 1) * 10 ** random.uniform(-20, 20)
    p = random.uniform(-20, 20)
    z = cmath.rect(r, p); rows.append([bits(r), bits(p), 'complex', [bits(z.real), bits(z.imag)]])
out['rect_random'] = rows
# log base grid
rows = []
for xv in [0.0, -0.0, 1.0, 8.0, -8.0, 100.0]:
    for xc in [(xv, 0.0), (xv, -0.0), (xv, 1.0)]:
        for bv in [0.0, 1.0, 2.0, -2.0, 0.5, 10.0, float('inf'), float('nan'), -1.0]:
            for bc in [(bv, 0.0), (bv, 1.0)]:
                x = complex(*xc); b = complex(*bc)
                try:
                    z = cmath.log(x, b); rows.append([[bits(x.real), bits(x.imag)], [bits(b.real), bits(b.imag)], 'complex', [bits(z.real), bits(z.imag)]])
                except Exception as e: rows.append([[bits(x.real), bits(x.imag)], [bits(b.real), bits(b.imag)], 'exc', type(e).__name__])
out['log_base'] = rows
# isclose ペア
pairs = []
base_vals = [0.0, -0.0, 1.0, -1.0, 1e-9, 100.0, 1e100, float('inf'), float('-inf'), float('nan')]
for a_re in base_vals:
    for b_re in base_vals:
        pairs.append((complex(a_re, 0.0), complex(b_re, 0.0)))
        pairs.append((complex(a_re, a_re), complex(b_re, b_re)))
rows = []
for (a, b) in pairs:
    for kw in [{}, {'rel_tol': 1e-6}, {'abs_tol': 0.5}, {'rel_tol': 0.0, 'abs_tol': 0.0}]:
        try:
            r = cmath.isclose(a, b, **kw); rows.append([[bits(a.real), bits(a.imag)], [bits(b.real), bits(b.imag)], kw, 'bool', r])
        except Exception as e: rows.append([[bits(a.real), bits(a.imag)], [bits(b.real), bits(b.imag)], kw, 'exc', type(e).__name__])
out['isclose'] = rows
json.dump(out, open('cpython_binary.json', 'w'))
print('rect_special', len(out['rect_special']), 'rect_random', len(out['rect_random']), 'log_base', len(out['log_base']), 'isclose', len(out['isclose']))
