/* 修正バッチ45（収束判定ラウンド第2試行の統合）で統合側が裁定・実施した
 * 是正の回帰テスト。期待値は一次情報・実ランタイム実測に基づく。
 * 詳細は docs/audit/MUSE-CONV-R3-INTEGRATION-45.md。
 *
 * (i) D-VBA-1: 簡易VBAで未宣言変数（Empty の暗黙 Variant）へのメンバー
 *     アクセスが「プロパティ <名前>」へ誤帰属していた。実 VBA では受け手が
 *     オブジェクトでないことが真因で、読み取り・書き込み・メソッド呼び出し
 *     のいずれも実行時エラー424「オブジェクトが必要です」になる
 *     （Nothing の受け手は従来どおり91）。
 * (ii) PY-REF D6: dict()／{**...}／f(**...)／dict.update が dict 以外の
 *     マッピング（Counter／OrderedDict／ChainMap／defaultdict／
 *     mappingproxy）を認識しなかった。実 CPython 3.12.3 の答えを先に
 *     記録してから是正した（ChainMap のキー順・優先値を含む）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';

/* ---------------- (i) VBA D-VBA-1 ---------------- */
const vba = getDefinition('vba');
const vrun = async (code) =>
  vba.simulate(`Sub Main()\n${code}\nEnd Sub`, structuredClone(vba.model.defaults));
const vErr = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> top ${JSON.stringify(r.error)}`);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].error;
};
const vOuts = async (code) => {
  const r = await vrun(code);
  assert.ok(!r.error, `${code} -> ${JSON.stringify(r.error)}`);
  assert.ok(!r.paths[0].error, `${code} -> ${JSON.stringify(r.paths[0].error)}`);
  return r.paths[0].outputs.map((o) => o.text);
};

test('統合45 (i): 未宣言変数のメンバー読み取りは 424（プロパティへの誤帰属を是正）', async () => {
  const e = await vErr('Debug.Print s.Value');
  assert.equal(e.code, 424);
  assert.equal(e.message, 'オブジェクトが必要です');
});

test('統合45 (i): 未代入 Variant のメンバー読み取りも 424', async () => {
  const e = await vErr('Dim v As Variant\nDebug.Print v.Value');
  assert.equal(e.code, 424);
});

test('統合45 (i): 未宣言変数へのメンバー書き込み・メソッド呼び出し・入れ子も 424', async () => {
  assert.equal((await vErr('s.Value = 3')).code, 424);
  assert.equal((await vErr('Dim x\nx = s.Items(1)')).code, 424);
  assert.equal((await vErr('Debug.Print s.Value.Value')).code, 424);
});

test('統合45 (i): Nothing の受け手は従来どおり 91（読み取り・メソッド呼び出し）', async () => {
  assert.equal((await vErr('Dim w As Object\nDebug.Print w.Value')).code, 91);
  assert.equal((await vErr('Dim w As Object\nDim x\nx = w.Foo()')).code, 91);
  assert.equal((await vErr('Dim w As Object\nw.Value = 3')).code, 91);
});

test('統合45 (i): 未宣言変数の素の読み取りと Range メンバーは不変', async () => {
  assert.deepEqual(await vOuts('Debug.Print t'), ['']);
  assert.deepEqual(await vOuts('Dim x\nx = Range("A1").Value\nDebug.Print x'), ['商品']);
});

/* ---------------- (iii) PowerShell 並置受理 ---------------- */
import { definition as psDef } from '../js/types/powershell/index.js';
import { applyAdvancedEngine } from '../js/types/powershell/advanced-engine.js';
applyAdvancedEngine(psDef);
const runPs = (code) => psDef.simulate(code, structuredClone(psDef.model.defaults));
const psErrors = (r) =>
  [r.error, ...r.paths.map((p) => p.error)].filter(Boolean).map((e) => e.message);
const psOut = (r) =>
  r.paths.map((p) => p.outputs.filter((o) => o.channel === 'pipeline').map((o) => o.text));

test('統合45 (iii): 式の並置は無言の二重出力でなく構文エラーで止まる（SMALL §6）', () => {
  for (const code of [
    '1 (2)',
    "'a' (2)",
    '$x = 5\n$x (2)',
    '(1) (2)',
    '$a = @(10, 20)\n$a[0](1)',
    '$h = @{k = 7}\n($h.k)(1)',
    '$x = (1) (2)',
  ]) {
    const r = runPs(code);
    assert.ok(
      psErrors(r).some((m) => m.includes('文の区切り')),
      `${code} -> ${JSON.stringify(psErrors(r))}`,
    );
    // パース段階で止まるため、出力は一切出ない（二重出力の解消）
    assert.deepEqual(psOut(r).flat(), [], code);
  }
});

test('統合45 (iii): コマンド引数の正当な隣接と区切りありの文列は不変', () => {
  assert.deepEqual(psOut(runPs('Write-Output (1) (2)')), [['1', '2']]);
  assert.deepEqual(psOut(runPs('Write-Output 1 2')), [['1', '2']]);
  assert.deepEqual(psOut(runPs('(1) + (2)')), [['3']]);
  assert.deepEqual(psOut(runPs('1\n2')), [['1', '2']]);
  assert.deepEqual(psOut(runPs('1; 2')), [['1', '2']]);
  // param 文は自己完結する宣言で、直後の文に区切りは要らない（実PSどおり）
  assert.deepEqual(psOut(runPs('function Add {param($a,$b) $a+$b}\nAdd 2 3')), [['5']]);
  // if の本体の後の区切りは、if 側の else 探索に先食いされても有効
  assert.deepEqual(psOut(runPs('if ($true) { 1 }; 2')), [['1', '2']]);
});

/* ---------------- (iv) CATALOG 観察2件 ---------------- */
async function runPy(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  assert.ok(p, code);
  return {
    out: (p.outputs || []).map((o) => o.text).join('\n'),
    err: p.error ? p.error.message : null,
  };
}

test('統合45 (iv)(a): register／captureWarnings の None は真の戻り値として裁定済み（完走を維持）', async () => {
  assert.equal((await runPy("import argparse\np = argparse.ArgumentParser()\nprint(p.register('type', 'x', int))")).out, 'None');
  assert.equal((await runPy('import logging\nprint(logging.captureWarnings(True))')).out, 'None');
});

test('統合45 (iv)(b): 名指し停止は両経路で項目名を挙げる（from_number）', async () => {
  const cls = await runPy("from decimal import Decimal\nprint(Decimal.from_number(1.5))");
  assert.match(cls.err, /未対応：decimal\.Decimal\.from_number/);
  const inst = await runPy("from decimal import Decimal\nd = Decimal('1.5')\nprint(d.from_number(2))");
  assert.match(inst.err, /未対応：decimal\.Decimal\.from_number/);
});

test('統合45 (iv)(b): クラス経由呼び出しは「属性がありません」と虚偽を言わない', async () => {
  // 引数なしのクラス経由呼び出しは実 Python でも TypeError（self 欠落）。
  // メソッド名を挙げて止まること（AttributeError の虚偽帰属の解消）。
  const r = await runPy('import argparse\nprint(argparse.Action.format_usage())');
  assert.match(r.err, /TypeError：メソッド「format_usage」/);
  assert.ok(!/属性「format_usage」がありません/.test(r.err));
  // インスタンスを第1引数に渡す非束縛呼び出しは項目名の名指し停止になる
  const u = await runPy("import argparse\np = argparse.ArgumentParser()\na = p.add_argument('--x')\nprint(argparse.Action.format_usage(a))");
  assert.match(u.err, /未対応：argparse\.Action\.format_usage/);
  // 実装済みメソッドの非束縛呼び出しは実物どおり動く
  const ok = await runPy("import datetime\nd = datetime.date(2024, 1, 2)\nprint(datetime.date.strftime(d, '%Y'))");
  assert.equal(ok.out, '2024');
});

/* ---------------- (vi) R data.frame caution 文面 ---------------- */
import { readFileSync } from 'node:fs';

test('統合45 (vi): data.frame caution は行名引き継ぎの実装範囲と一致し、個票と同期する', async () => {
  const rd = getDefinition('r');
  const row = rd.reference.find((r) => r.name === 'data.frame');
  assert.match(row.caution, /行名はデータフレーム・行列の部品から引き継ぎます/);
  assert.match(row.caution, /row\.names への列番号の指定と因子の詳細は未対応/);
  const rows = JSON.parse(
    readFileSync(new URL('../docs/audit/reference-r2.json', import.meta.url), 'utf8'),
  );
  const rec = rows.find((r) => r.kind === 'r' && r.name === 'data.frame');
  assert.equal(rec.fields.caution, row.caution);
  // names 項目も R-JS レーンの開示追加に個票を同期済み（片側変更の是正）
  const namesRow = rd.reference.find((r) => r.name === 'names');
  const namesRec = rows.find((r) => r.kind === 'r' && r.name === 'names');
  assert.equal(namesRec.fields.caution, namesRow.caution);
});

/* ---------------- (ii) Python dict(mapping) ---------------- */
const py = getDefinition('python');
await loadAdvanced(py);
async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  assert.ok(p, code);
  assert.ok(!p.error, `${code} -> ${p.error && p.error.message}`);
  return (p.outputs || []).map((o) => o.text).join('\n');
}

test('統合45 (ii): dict() は dict 以外のマッピングを通常の dict に変換する（実 3.12.3 実測）', async () => {
  assert.equal(await runApp("from collections import Counter\nprint(dict(Counter('abbc')))"), "{'a': 1, 'b': 2, 'c': 1}");
  assert.equal(await runApp("from collections import OrderedDict\nprint(dict(OrderedDict([('x', 1), ('y', 2)])))"), "{'x': 1, 'y': 2}");
  assert.equal(await runApp("from collections import defaultdict\nprint(dict(defaultdict(int, {'a': 5})))"), "{'a': 5}");
  assert.equal(await runApp("from types import MappingProxyType\nprint(dict(MappingProxyType({'k': 3})))"), "{'k': 3}");
});

test('統合45 (ii): dict(ChainMap) は実物のキー順（末尾のマップから）と優先値で変換する', async () => {
  assert.equal(
    await runApp("from collections import ChainMap\nprint(dict(ChainMap({'a': 1}, {'b': 2, 'a': 9})))"),
    "{'b': 2, 'a': 1}",
  );
  assert.equal(
    await runApp("from collections import ChainMap\nprint(dict(ChainMap({'x': 1, 'y': 2}, {'z': 3, 'x': 8})))"),
    "{'z': 3, 'x': 1, 'y': 2}",
  );
});

test('統合45 (ii): {**...} 展開と f(**...) もマッピングを受け付ける', async () => {
  assert.equal(await runApp("from collections import defaultdict\nprint({**defaultdict(int, {'a': 5}), 'b': 1})"), "{'a': 5, 'b': 1}");
  assert.equal(await runApp("from collections import Counter\nprint({**Counter('ab')})"), "{'a': 1, 'b': 1}");
  assert.equal(await runApp("from collections import ChainMap\nprint({**ChainMap({'a': 1}, {'b': 2})})"), "{'b': 2, 'a': 1}");
  assert.equal(await runApp("from collections import Counter\ndef f(a=0, b=0):\n    return (a, b)\nprint(f(**Counter({'a': 1})))"), '(1, 0)');
});

test('統合45 (ii): 変換結果は通常の dict（型名・変更可能性）で、update もマッピングを受ける', async () => {
  assert.equal(
    await runApp("from collections import Counter\nd = dict(Counter('abbc'))\nd['z'] = 0\nprint(type(d).__name__, d)"),
    "dict {'a': 1, 'b': 2, 'c': 1, 'z': 0}",
  );
  assert.equal(
    await runApp("from collections import Counter\nd = {'x': 0}\nd.update(Counter('ab'))\nprint(d)"),
    "{'x': 0, 'a': 1, 'b': 1}",
  );
  assert.equal(
    await runApp("from collections import Counter\nprint(dict(Counter('ab'), z=9))"),
    "{'a': 1, 'b': 1, 'z': 9}",
  );
});

test('統合45 (ii): impl 側のコンストラクタ・update も ChainMap を供給源にできる', async () => {
  assert.equal(
    await runApp("from collections import Counter, ChainMap\nprint(Counter(ChainMap({'a': 2}, {'b': 1})))"),
    "Counter({'a': 2, 'b': 1})",
  );
  assert.equal(
    await runApp("from collections import OrderedDict, ChainMap\nprint(OrderedDict(ChainMap({'a': 2}, {'b': 1})))"),
    "OrderedDict({'b': 1, 'a': 2})",
  );
});
