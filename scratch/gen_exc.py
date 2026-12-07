import cmath, math, struct, json
def bits(x):
    if x != x: return 'nan'
    return struct.pack('>d', x).hex()
def show(expr):
    try:
        r = eval(expr)
        if isinstance(r, bool): return ['bool', r]
        if isinstance(r, float): return ['float', bits(r)]
        if isinstance(r, tuple): return ['tuple', [bits(v) if isinstance(v, float) else v for v in r]]
        if isinstance(r, complex): return ['complex', [bits(r.real), bits(r.imag)]]
        return ['other', repr(r)]
    except Exception as e:
        return ['exc', type(e).__name__ + ': ' + str(e)]
CASES = [
 # log の base 付き・境界
 'cmath.log(0)', 'cmath.log(0+0j)', 'cmath.log(-0.0+0j)', 'cmath.log10(0)', 'cmath.log(8, 2)', 'cmath.log(8, 1)',
 'cmath.log(8, 0)', 'cmath.log(8, -2)', 'cmath.log(8, 0.5)', 'cmath.log(1+1j, 2)', 'cmath.log(1+1j, 1+1j)',
 'cmath.log(0, 2)', 'cmath.log(100, 10)', 'cmath.log(1e300, 10)', 'cmath.log(-8, 2)',
 # exp のオーバーフロー等
 'cmath.exp(1000)', 'cmath.exp(1000+1000j)', 'cmath.exp(709)', 'cmath.exp(710)', 'cmath.exp(-1000)',
 'cmath.exp(0+1000j)', 'cmath.exp(0+1e308j)', 'cmath.exp(float("inf"))', 'cmath.exp(float("-inf"))',
 'cmath.exp(complex(float("inf"), 0))', 'cmath.exp(complex(0, float("inf")))', 'cmath.exp(complex(float("nan"), 0))',
 # sin/cos/tan の特殊
 'cmath.sin(complex(float("inf"), 0))', 'cmath.cos(complex(float("inf"), 0))', 'cmath.tan(complex(float("inf"), 0))',
 'cmath.sin(complex(0, float("inf")))', 'cmath.sinh(complex(float("inf"), 0))', 'cmath.sinh(1000)', 'cmath.cosh(1000)',
 'cmath.sinh(710)', 'cmath.tanh(1000+1000j)',
 # asin/acos/atanh の特異点
 'cmath.atanh(1)', 'cmath.atanh(-1)', 'cmath.atanh(1+0j)', 'cmath.atanh(complex(1, -0.0))', 'cmath.atanh(0+1j)',
 'cmath.acosh(0)', 'cmath.acosh(1)', 'cmath.asin(1)', 'cmath.acos(1)', 'cmath.asin(2)', 'cmath.acos(2)',
 'cmath.sqrt(0)', 'cmath.sqrt(-1)', 'cmath.sqrt(complex(-1, -0.0))', 'cmath.sqrt(complex(0, -0.0))', 'cmath.sqrt(complex(-0.0, -0.0))',
 # rect / polar / phase の特殊
 'cmath.rect(1, 0)', 'cmath.rect(2, 0.5)', 'cmath.rect(-1, 0)', 'cmath.rect(float("inf"), 0)', 'cmath.rect(float("inf"), 0.5)',
 'cmath.rect(1, float("inf"))', 'cmath.rect(1, float("nan"))', 'cmath.rect(0, float("inf"))', 'cmath.rect(float("nan"), 0)',
 'cmath.rect(float("inf"), float("nan"))', 'cmath.rect(2.5, -0.0)', 'cmath.polar(complex(float("inf"), 1))',
 'cmath.phase(complex(-1, -0.0))', 'cmath.phase(complex(-1, 0.0))', 'cmath.phase(complex(0, -0.0))',
 # isclose
 'cmath.isclose(1+1j, 1+1j)', 'cmath.isclose(1+1j, 1.0000001+1j)', 'cmath.isclose(0, 0)', 'cmath.isclose(0, 1e-9)',
 'cmath.isclose(0, 1e-9, abs_tol=1e-8)', 'cmath.isclose(1+1j, 1+1j, rel_tol=-0.1)', 'cmath.isclose(1+1j, 1+1j, abs_tol=-1.0)',
 'cmath.isclose(complex(float("inf"),0), complex(float("inf"),0))', 'cmath.isclose(complex(float("nan"),0), complex(float("nan"),0))',
 'cmath.isclose(1e100+0j, 1.0000001e100+0j)',
 # 型変換・型エラー
 'cmath.sqrt(4)', 'cmath.sqrt(0.25)', 'cmath.sqrt(True)', 'cmath.phase(3)', 'cmath.log(100)',
 'cmath.sqrt("a")', 'cmath.sqrt(None)', 'cmath.sqrt([1])', 'cmath.rect(1+1j, 0)', 'cmath.rect(1, 0, 3)',
 'cmath.isfinite(1.5)', 'cmath.isinf(1)', 'cmath.isnan(0)',
]
out = {c: show(c) for c in CASES}
json.dump(out, open('cpython_exc.json', 'w'), indent=1, ensure_ascii=False)
for c, r in out.items(): print(c, '=>', r)
