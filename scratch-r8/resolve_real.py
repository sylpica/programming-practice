import importlib, json, sys, types, builtins, warnings
warnings.filterwarnings('ignore')
rows = json.load(open('/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/items.json'))
out = {}
def resolve(name):
    parts = name.split('.')
    obj = None; used = 0
    # builtin type / builtin name as head
    if hasattr(builtins, parts[0]) and not _is_module(parts[0]):
        obj = getattr(builtins, parts[0]); used = 1
    else:
        for i in range(len(parts), 0, -1):
            try:
                obj = importlib.import_module('.'.join(parts[:i])); used = i; break
            except Exception:
                obj = None
        if obj is None:
            return {'real': 'nomodule'}
    for j, p in enumerate(parts[used:]):
        try:
            hit = hasattr(obj, p)
        except Exception:
            hit = False
        if hit:
            try: obj = getattr(obj, p)
            except Exception: return {'real': 'getattr-raise', 'at': '.'.join(parts[:used+j+1])}
        else:
            kind = 'class' if isinstance(obj, type) else ('module' if isinstance(obj, types.ModuleType) else 'object')
            return {'real': 'missing', 'parent_kind': kind, 'at': '.'.join(parts[:used+j+1])}
    return {'real': 'yes', 'type': type(obj).__name__, 'callable': callable(obj)}
def _is_module(n):
    return n in sys.modules and isinstance(sys.modules[n], types.ModuleType)
for r in rows:
    n = r['name']
    if not all(ord(c) < 128 for c in n):
        out[n] = {'real': 'skip-nonascii'}; continue
    try:
        out[n] = resolve(n)
    except Exception as e:
        out[n] = {'real': 'error', 'err': type(e).__name__}
json.dump(out, open('/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/real_exist.json','w'))
from collections import Counter
print(Counter(v['real'] for v in out.values()))
print(Counter((v['real'], v.get('parent_kind')) for v in out.values() if v['real']=='missing'))
