import importlib, json, types, builtins, inspect, warnings
warnings.filterwarnings('ignore')
base = '/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/'
rows = json.load(open(base + 'items.json'))
def resolve(name):
    parts = name.split('.')
    obj = None; used = 0
    if hasattr(builtins, parts[0]) and not isinstance(getattr(builtins, parts[0], None), types.ModuleType):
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
    if r['status'] != 'supported': continue
    syn = r.get('syntax') or ''
    if '(' not in syn or '...' in syn or syn.startswith('def ') or syn.startswith('class '): continue
    try: obj = resolve(r['name'])
    except Exception: continue
    if obj is None or not callable(obj): continue
    # Python-level callables only: functions defined in .py, or classes whose __init__ is Python-level
    is_py = isinstance(obj, types.FunctionType)
    if isinstance(obj, type):
        init = obj.__init__
        is_py = isinstance(init, types.FunctionType)
    if not is_py: continue
    try: sig = inspect.signature(obj)
    except (ValueError, TypeError): continue
    params = [{'name': p.name, 'kind': str(p.kind), 'required': p.default is inspect.Parameter.empty and 'VAR_' not in str(p.kind)} for p in sig.parameters.values()]
    out[r['name']] = {'params': params, 'syntax': syn}
json.dump(out, open(base + 'real_sigs2.json', 'w'))
print('python-level signatures:', len(out))
