import importlib, json, types, builtins, warnings
warnings.filterwarnings('ignore')
base = '/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/'
rows = json.load(open(base + 'items.json'))
exist = json.load(open(base + 'real_exist.json'))
def resolve_parent(name):
    parts = name.split('.')
    obj = None; used = 0
    if hasattr(builtins, parts[0]) and not isinstance(getattr(builtins, parts[0], None), types.ModuleType):
        obj = getattr(builtins, parts[0]); used = 1
    else:
        for i in range(len(parts), 0, -1):
            try: obj = importlib.import_module('.'.join(parts[:i])); used = i; break
            except Exception: obj = None
        if obj is None: return None, None
    for p in parts[used:-1]:
        if not hasattr(obj, p): return None, None
        obj = getattr(obj, p)
    return obj, parts[-1]
out = {}
for r in rows:
    n = r['name']
    if r['status'] != 'supported': continue
    if exist.get(n, {}).get('real') != 'yes': continue
    if '.' not in n: continue
    parent, last = resolve_parent(n)
    if parent is None or not isinstance(parent, type): continue
    try: v = getattr(parent, last)
    except Exception as e:
        out[n] = {'real_class': 'raise:' + type(e).__name__}; continue
    if callable(v) or isinstance(v, (type, types.ModuleType)): continue
    out[n] = {'real_class': 'ok', 'vtype': type(v).__name__, 'mod': n.rsplit('.', 1)[0] if False else None}
json.dump(out, open(base + 'classattr.json', 'w'))
print('class data-attr items:', len(out))
