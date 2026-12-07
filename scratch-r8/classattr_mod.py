import importlib, json, warnings
warnings.filterwarnings('ignore')
base = '/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/'
d = json.load(open(base + 'classattr.json'))
for n in d:
    parts = n.split('.')
    mod = parts[0]
    for i in range(len(parts), 0, -1):
        try: importlib.import_module('.'.join(parts[:i])); mod = '.'.join(parts[:i]); break
        except Exception: continue
    d[n]['mod'] = mod
json.dump(d, open(base + 'classattr.json', 'w'))
print('ok')
