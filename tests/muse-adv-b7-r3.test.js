/* 高度モード B7 R3 追補テスト：
 * 1) ast.AST の位置属性（lineno／col_offset／end_lineno／end_col_offset）
 * 2) io の基底クラス属性2件の unverified 化
 * 3) xml.is_valid_name／xml.is_valid_text（Python 3.15 新規）
 * 期待値は CPython 3.12.3 の ast 実走で裏付けた。
 * 収束R7 PY-REF（R7-V）是正：xml の2件は 3.15 追加でモデル対象の CPython
 * 3.12.3 には存在しない（公式ドキュメントで 3.15 追加を確認、実走でも不在）。
 * 当時は開示が版タグ止まりのまま実装されていたため、項目を未対応へ反転し
 * 実装登録を除去した。第3節は不在の固定に書き換えた（import xml 自体は成功する）。
 * 実行：node --test tests/muse-adv-b7-r3.test.js */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';

await import('../js/types/python/impl-advanced-ast.js');
await import('../js/types/python/impl-advanced-io.js');
await import('../js/types/python/impl-advanced-xml.js');
const refAst = (await import('../js/types/python/reference-advanced-ast.js')).referenceAdvanced;
const refIo = (await import('../js/types/python/reference-advanced-io.js')).referenceAdvanced;
const refXml = (await import('../js/types/python/reference-advanced-xml.js')).referenceAdvanced;

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);
async function check(code, want) {
  const r = await run(code);
  assert.deepEqual(errs(r), [], code);
  assert.deepEqual(outs(r), [want], code);
}

/* ---------- 1. ast 位置属性 ---------- */
test('R3 ast: 位置属性4件は supported のまま（収載確認）', () => {
  for (const n of ['ast.AST.lineno', 'ast.AST.col_offset', 'ast.AST.end_lineno', 'ast.AST.end_col_offset']) {
    const it = refAst.find((i) => i.name === n);
    assert.ok(it, n);
    assert.equal(it.status, 'supported', n);
  }
});

test('R3 ast: 位置属性の読み取り（生成時 kwargs・CPython どおり）', async () => {
  // リファレンス例題そのもの
  await check("import ast\nC = ast.Constant\nnode = C(value=1, lineno=3)\nprint(node.lineno)", '3');
  await check("import ast\nC = ast.Constant\nnode = C(value=1, col_offset=3)\nprint(node.col_offset)", '3');
  await check("import ast\nC = ast.Constant\nnode = C(value=1, end_lineno=3)\nprint(node.end_lineno)", '3');
  await check("import ast\nC = ast.Constant\nnode = C(value=1, end_col_offset=3)\nprint(node.end_col_offset)", '3');
  // parse 結果と同形の値（x = 1 の Assign ノード：1, 0, 1, 5）
  await check("import ast\na = ast.Assign(targets=[ast.Name(id='x', ctx=ast.Store())], value=ast.Constant(1), lineno=1, col_offset=0, end_lineno=1, end_col_offset=5)\nprint(a.lineno, a.col_offset, a.end_lineno, a.end_col_offset)", '1 0 1 5');
});

test('R3 ast: 位置属性の代入・削除（是正した配線）', async () => {
  // 代入した値が読み戻せる（是正前は AttributeError になっていた）
  await check("import ast\nc = ast.Constant(1)\nc.lineno = 5\nprint(c.lineno)", '5');
  await check("import ast\nc = ast.Constant(1)\nc.col_offset = 2\nc.end_lineno = 3\nc.end_col_offset = 4\nprint(c.col_offset, c.end_lineno, c.end_col_offset)", '2 3 4');
  // 生成時に与えた値の上書き
  await check("import ast\nc = ast.Constant(value=1, lineno=1)\nc.lineno = 9\nprint(c.lineno)", '9');
  // 削除後は AttributeError（CPython どおり）
  await check("import ast\nc = ast.Constant(1)\nc.lineno = 5\ndel c.lineno\ntry:\n    print(c.lineno)\nexcept AttributeError:\n    print('attr-error')", 'attr-error');
  // フィールド代入・任意属性も CPython どおり保持される
  await check("import ast\nc = ast.Constant(value=1, custom=9)\nprint(c.custom)", '9');
});

test('R3 ast: 未設定の位置属性は AttributeError（捏造値を返さない）', async () => {
  await check("import ast\nc = ast.Constant(1)\ntry:\n    print(c.lineno)\nexcept AttributeError:\n    print('attr-error')", 'attr-error');
  await check("import ast\ntry:\n    print(ast.AST().lineno)\nexcept AttributeError:\n    print('attr-error')", 'attr-error');
});

test('R3 ast: ast.parse は未検証のまま（位置を捏造しない）', async () => {
  const it = refAst.find((i) => i.name === 'ast.parse');
  assert.equal(it.status, 'unverified');
  const r = await run("import ast\nprint(ast.parse('x = 1'))");
  assert.deepEqual(errs(r), []);
  assert.ok(outs(r)[0].includes('未検証'), outs(r)[0]);
});

/* ---------- 2. io 基底クラス属性 ---------- */
test('R3 io: BufferedIOBase.raw／TextIOBase.buffer は X1 で supported（基底では AttributeError が実測どおり出る）', () => {
  assert.equal(refIo.length, 79); // 収束R5 PY-REF：io.SEEK_SET／SEEK_CUR／SEEK_END の追加で 76→79
  for (const n of ['io.BufferedIOBase.raw', 'io.TextIOBase.buffer']) {
    const it = refIo.find((i) => i.name === n);
    assert.ok(it, n);
    assert.equal(it.status, 'supported', n); // X1：属性が存在し基底クラスでは AttributeError（CPython 3.12.3 実測）＝例題で実証できるため対応化
    assert.ok(it.caution.includes('AttributeError'), n + ' の caution に実測事実');
  }
});

/* ---------- 3. xml.is_valid_name／is_valid_text ---------- */
test('R3 xml: リファレンス構造（2件・未対応＋不在の明記）', () => {
  assert.equal(refXml.length, 2);
  const allowed = new Set(['name', 'category', 'syntax', 'description', 'example', 'caution', 'status', 'returns', 'source']);
  for (const it of refXml) {
    for (const k of Object.keys(it)) assert.ok(allowed.has(k), it.name + ' の追加フィールド ' + k);
    assert.equal(it.category, '標準ライブラリ', it.name);
    // 収束R7 PY-REF（R7-V）：3.15 追加で 3.12.3 に存在しないため未対応
    assert.equal(it.status, 'unsupported', it.name);
    assert.ok((it.caution || '').includes('存在しないため'), it.name + ' の caution に不在の明記');
  }
  assert.deepEqual(refXml.map((i) => i.name), ['xml.is_valid_name', 'xml.is_valid_text']);
});

test('R3 xml: 例題は実物どおり AttributeError で停止する', async () => {
  for (const it of refXml) {
    const r = await run(it.example);
    assert.ok(errs(r).some((e) => e.startsWith('AttributeError')), it.name + ' は不在のため AttributeError のはず: ' + errs(r).join(' | '));
  }
});

test('R3 xml: 不在の固定（属性アクセス・from import・import 自体は成功）', async () => {
  await check("import xml\nprint('import-ok')", 'import-ok');
  await check("import xml\ntry:\n    xml.is_valid_name('a')\nexcept AttributeError:\n    print('attr-error')", 'attr-error');
  await check("import xml\ntry:\n    xml.is_valid_text('a')\nexcept AttributeError:\n    print('attr-error')", 'attr-error');
  await check("try:\n    from xml import is_valid_name\nexcept ImportError:\n    print('import-error')", 'import-error');
});
