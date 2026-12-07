/* 収束判定ラウンド第3試行 PY-ENGINE レーンの回帰テスト。
 * バッチ45残件1「ChainMap×Counter／defaultdict の __missing__ 相互作用」の
 * 裁定と是正を固定する。期待値はいずれも実 CPython 3.12.3（Linux）の
 * 実走で先に記録した値（ブラインド実測）。
 *
 * 裁定の根拠：実 CPython の ChainMap.__getitem__ は 'key in mapping' では
 * なく mapping[key] を順に試し、KeyError のときだけ次のマップへ進む
 * （CPython ソースのコメント "can't use 'key in mapping' with defaultdict"
 * のとおり）。したがって部品の __missing__ が効く：Counter は不足キーでも
 * 0 を返して探索を止め、defaultdict は factory の値を生成してそのマップ
 * 自身へ挿入する（factory が None のときだけ KeyError で次へ進む）。
 * 従来のアプリは存在ベースの検索だったため、無言で誤値（後方マップの値や
 * KeyError）を返していた。是正は (a) impl 側の ChainMap 検索を
 * __getitem__ 意味論へ、(b) 取り込み経路（dict()／{**}／f(**)／update と
 * impl 側コンストラクタ・update）は keys()＋__getitem__ で解決する形へ。
 * __contains__ は実物どおり存在ベース、get は存在で門をかけてから
 * __getitem__ 解決、keys()/len() は値を見ない（副作用なし）ことも固定する。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function pathsOf(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  return (r.paths || []).map((p) => ({
    out: (p.outputs || []).map((o) => o.text).join('\n'),
    err: p.error ? p.error.message : null,
  }));
}
const outs = async (code) => (await pathsOf(code)).map((p) => p.out);
const errs = async (code) => (await pathsOf(code)).map((p) => p.err);

/* ============ Counter 部品：__missing__ の 0 が探索を止める ============ */

test('ChainMap(Counter, dict) の dict() は __missing__ 解決値（実 3.12.3）', async () => {
  const code = `from collections import ChainMap, Counter
print(list(dict(ChainMap(Counter('ab'), {'c': 3})).items()))`;
  assert.deepEqual(await outs(code), ["[('c', 0), ('a', 1), ('b', 1)]"]);
});

test('ChainMap(Counter, dict) の添字・get・items・values は 0 で解決する', async () => {
  const code = `from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print(cm['c'])
print(cm.get('c'))
print(list(cm.items()))
print(list(cm.values()))`;
  assert.deepEqual(await outs(code), ["0\n0\n[('c', 0), ('a', 1), ('b', 1)]\n[0, 1, 1]"]);
});

test('ChainMap のどこにも無いキーは Counter の __missing__ で 0（KeyError にならない）', async () => {
  const code = `from collections import ChainMap, Counter
print(ChainMap(Counter('ab'), {'c': 3})['z'])`;
  assert.deepEqual(await outs(code), ['0']);
});

test('ChainMap の __contains__ は存在ベースのまま（__missing__ は効かない）', async () => {
  const code = `from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print('c' in cm)
print('z' in cm)
print(cm.get('zz', 'D'))`;
  assert.deepEqual(await outs(code), ['True\nFalse\nD']);
});

test('ChainMap(Counter, Counter) と入れ子 ChainMap でも __missing__ が効く', async () => {
  const code = `from collections import ChainMap, Counter
print(ChainMap(Counter('ab'), Counter('cd'))['c'])
print(ChainMap(ChainMap(Counter('ab')), {'c': 3})['c'])`;
  assert.deepEqual(await outs(code), ['0\n0']);
});

test('ChainMap の {**} 展開と dict.update も __missing__ 解決値を使う', async () => {
  const code = `from collections import ChainMap, Counter
cm = ChainMap(Counter('ab'), {'c': 3})
print(list({**cm}.items()))
d = {}
d.update(cm)
print(list(d.items()))`;
  assert.deepEqual(await outs(code), ["[('c', 0), ('a', 1), ('b', 1)]\n[('c', 0), ('a', 1), ('b', 1)]"]);
});

test('impl 側の供給源（コンストラクタ・update）も __missing__ 解決値を使う', async () => {
  const code = `from collections import ChainMap, Counter, OrderedDict, defaultdict
from collections import UserDict
cm = ChainMap(Counter('ab'), {'c': 3})
print(list(defaultdict(int, cm).items()))
print(list(OrderedDict(cm).items()))
print(list(Counter(cm).items()))
print(list(UserDict(cm).items()))
od = OrderedDict()
od.update(cm)
print(list(od.items()))`;
  assert.deepEqual(await outs(code), [
    "[('c', 0), ('a', 1), ('b', 1)]\n[('c', 0), ('a', 1), ('b', 1)]\n[('c', 0), ('a', 1), ('b', 1)]\n[('c', 0), ('a', 1), ('b', 1)]\n[('c', 0), ('a', 1), ('b', 1)]",
  ]);
});

/* ============ defaultdict 部品：生成＋そのマップへの挿入 ============ */

test('ChainMap(defaultdict, dict) の添字は生成して defaultdict 側へ挿入する', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(cm['b'])
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["0\n[('a', 1), ('b', 0)]"]);
});

test('ChainMap(defaultdict, dict) の dict() は挿入込みで実物どおり', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(list(dict(cm).items()))
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["[('b', 0), ('a', 1)]\n[('a', 1), ('b', 0)]"]);
});

test('defaultdict の factory が None なら __missing__ は素通りする', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(None, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(cm['b'])`;
  assert.deepEqual(await outs(code), ['2']);
  const code2 = `from collections import ChainMap, defaultdict
dd = defaultdict(None, {'a': 1})
print(ChainMap(dd, {'b': 2})['z'])`;
  assert.match((await errs(code2))[0], /KeyError/);
});

test('ChainMap.get は不在キーで __missing__ を発火させない（実物の存在ゲート）', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(cm.get('zz', 'D'))
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["D\n[('a', 1)]"]);
});

test('ChainMap.get は後方マップのキーでも先頭 defaultdict の __missing__ で解決し挿入する', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(cm.get('b'))
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["0\n[('a', 1), ('b', 0)]"]);
});

test('ChainMap の keys()/len() は __missing__ の副作用を起こさない、values() は起こす', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(list(cm.keys()))
print(len(cm))
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["['b', 'a']\n2\n[('a', 1)]"]);
  const code2 = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(list(cm.values()))
print(list(dd.items()))`;
  assert.deepEqual(await outs(code2), ["[0, 1]\n[('a', 1), ('b', 0)]"]);
});

/* ============ 実行分離（F2 の規律が __missing__ の副作用にも及ぶ） ============ */

test('__missing__ の挿入は通ったパスにだけ残る（分岐パス分離）', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
x = input()
if x == "a":
    print(cm['b'])
print(list(dd.items()))`;
  assert.deepEqual(await outs(code), ["0\n[('a', 1), ('b', 0)]", "[('a', 1)]"]);
});

test('ChainMap の __missing__ 解決は simulate を跨いで漏れない', async () => {
  const code = `from collections import ChainMap, defaultdict
dd = defaultdict(int, {'a': 1})
cm = ChainMap(dd, {'b': 2})
print(cm['b'])
print(list(dd.items()))`;
  const first = await outs(code);
  const second = await outs(code);
  assert.deepEqual(first, ["0\n[('a', 1), ('b', 0)]"]);
  assert.deepEqual(second, first);
});

/* ============ バッチ45裁定(ii) dict(mapping) 4経路の保持（新規形状） ============ */

test('dict(mapping) 4経路：f(**ChainMap) も __missing__ 解決値で渡る', async () => {
  const code = `from collections import ChainMap, Counter
def f(**kw):
    return kw
print(list(f(**ChainMap(Counter('ab'), {'c': 3})).items()))`;
  assert.deepEqual(await outs(code), ["[('c', 0), ('a', 1), ('b', 1)]"]);
});

test('dict(ChainMap) の結果は変更可能で元と独立（裁定(ii) の保持）', async () => {
  const code = `from collections import ChainMap
cm = ChainMap({'a': 1}, {'b': 2, 'a': 9})
d = dict(cm)
d['b'] = 7
d['z'] = 99
print(list(d.items()))
print(cm['b'])`;
  assert.deepEqual(await outs(code), ["[('b', 7), ('a', 1), ('z', 99)]\n2"]);
});

/* ============ 保持確認（第2試行の是正・新規形状での再実測） ============ */

test('保持 sched の連番はインスタンス側（def 形の呼び出し可能オブジェクト）', async () => {
  const code = `import sched, time
def f():
    pass
s1 = sched.scheduler(time.time, time.sleep)
s2 = sched.scheduler(time.time, time.sleep)
e1 = s1.enter(100, 1, f)
e2 = s2.enter(100, 1, f)
print((e1.sequence, e2.sequence))`;
  assert.deepEqual(await outs(code), ['(0, 0)']);
});
