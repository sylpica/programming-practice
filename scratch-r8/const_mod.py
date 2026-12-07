import importlib, json, warnings
warnings.filterwarnings('ignore')
base = '/home/hatch/workspace/programming-practice-audit/work/conv-r8-pyref-a/scratch-r8/'
consts = json.load(open(base + 'real_consts.json'))
out = {}
for n in consts:
    parts = n.split('.')
    mod = parts[0]
    for i in range(len(parts) - 1, 0, -1):
        try: importlib.import_module('.'.join(parts[:i])); mod = '.'.join(parts[:i]); break
        except Exception: continue
    out[n] = {**consts[n], 'mod': mod}
json.dump(out, open(base + 'real_consts.json', 'w'))
print('ok', len(out))
