import dis, json
OPARGS = [None, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 16, 100, 1000, 65535, 100000]
JUMPS = [None, True, False]
rows = {}
for op in range(256):
    key = str(op)
    rows[key] = {}
    for oparg in OPARGS:
        for jump in JUMPS:
            try:
                if oparg is None and jump is None: r = dis.stack_effect(op)
                elif jump is None: r = dis.stack_effect(op, oparg)
                elif oparg is None: r = dis.stack_effect(op, jump=jump)
                else: r = dis.stack_effect(op, oparg, jump=jump)
                rows[key][f'{oparg}|{jump}'] = r
            except Exception as e:
                rows[key][f'{oparg}|{jump}'] = 'exc:' + type(e).__name__
json.dump(rows, open('cpython_stack.json', 'w'))
# 範囲外・型エラー系
extra = {}
for expr in ['dis.stack_effect(256)', 'dis.stack_effect(-1)', 'dis.stack_effect(100.0)', 'dis.stack_effect("a")',
             'dis.stack_effect(100, -1)', 'dis.stack_effect(100, 2**40)', 'dis.stack_effect(True)', 'dis.stack_effect()',
             'dis.stack_effect(100, 1, True)', 'dis.stack_effect(100, jump=1)', 'dis.stack_effect(100, oparg=3)']:
    try: extra[expr] = repr(eval(expr))
    except Exception as e: extra[expr] = 'exc:' + type(e).__name__ + ': ' + str(e)
json.dump(extra, open('cpython_stack_extra.json', 'w'), indent=1)
for k, v in extra.items(): print(k, '=>', v)
# oparg 依存性の要約
dep = [op for op in range(256) if len({rows[str(op)][f'{o}|None'] for o in OPARGS if isinstance(rows[str(op)][f'{o}|None'], int)}) > 1]
print('oparg-dependent ops:', dep)
jdep = [op for op in range(256) if rows[str(op)]['None|True'] != rows[str(op)]['None|False']]
print('jump-dependent ops:', jdep)
excops = [op for op in range(256) if isinstance(rows[str(op)]['None|None'], str)]
print('ops raising without oparg:', excops)
