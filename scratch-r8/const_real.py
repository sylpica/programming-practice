import importlib, json, types, builtins, warnings
warnings.filterwarnings('ignore')
base = '/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/'
rows = json.load(open(base + 'items.json'))
exist = json.load(open(base + 'real_exist.json'))
SCALARS = (int, float, str, bool, bytes, complex, type(None))
def resolve(name):
    parts = name.split('.')
    obj = None; used = 0
    if hasattr(builtins, parts[0]):
        obj = getattr(builtins, parts[0]); used = 1
    else:
        for i in range(len(parts), 0, -1):
            try: obj = importlib.import_module('.'.join(parts[:i])); used = i; break
            except Exception: obj = None
        if obj is None: return None
    for p in parts[used:]:
        if not hasattr(obj, p): return None
        obj = getattr(obj, p)
    return obj
out = {}
for r in rows:
    n = r['name']
    if r['status'] != 'supported': continue
    if exist.get(n, {}).get('real') != 'yes': continue
    try: v = resolve(n)
    except Exception: continue
    if v is None and exist[n].get('type') != 'NoneType': continue
    t = type(v)
    if t in SCALARS:
        out[n] = {'form': repr(v) if t is bytes else str(v), 'type': t.__name__}
    elif t is tuple and all(type(x) in SCALARS and type(x) is not bytes for x in v) and len(v) <= 12:
        out[n] = {'form': str(v), 'type': 'tuple'}
json.dump(out, open(base + 'real_consts.json', 'w'))
print('scalar constants:', len(out))
