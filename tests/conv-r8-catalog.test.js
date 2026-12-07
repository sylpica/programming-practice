/* 収束判定ラウンド第7試行 CATALOG レーンで発見・修正した欠陥の回帰テスト。
 * いずれも実 CPython 3.12.3（Linux）との照合で確認した実態に固定する。
 *
 * - ast ノードクラスのクラス既定値 None：実 CPython 3.12.3 では、任意
 *   フィールド（AnnAssign.value、FunctionDef.returns、Constant.kind 等）と
 *   end_lineno／end_col_offset（既定値を持つクラスのみ）にはクラス既定値
 *   None があり、クラス参照でも未設定インスタンスでも None が返る。
 *   本アプリは type_comment（CONV-R7-PYREF 是正）以外の全てについて
 *   「属性がありません」という AttributeError で停止しており、実在する
 *   属性の不在を主張する虚偽原因停止だった（C-11 逆照合の存在オラクルが
 *   「値 None ＝ 不在」と誤判定していたため、従来の照合では stop_notreal
 *   に隠れていた。オラクル是正で stop_real 147 件として顕在化）。
 *   対照（実機）：lineno／col_offset、Match 系・TypeVar の end_*、
 *   FunctionDef.type_params にはクラス既定値が無く、AttributeError が正。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

const CLASS_NONE = [
  'ast.BinOp.end_lineno', 'ast.BinOp.end_col_offset', 'ast.AnnAssign.value',
  'ast.AsyncFunctionDef.returns', 'ast.Constant.kind', 'ast.Assert.msg',
  'ast.Return.value', 'ast.Slice.lower', 'ast.Raise.exc', 'ast.alias.asname',
  'ast.arguments.vararg', 'ast.keyword.arg', 'ast.ExceptHandler.type',
  'ast.FunctionDef.type_comment', 'ast.AsyncFor.type_comment',
];
for (const name of CLASS_NONE) {
  test(`R8 CATALOG：クラス参照 ${name} はクラス既定値 None を返す`, async () => {
    const r = await runApp(`import ast\nprint(${name})`);
    assert.equal(r.exc, null, r.raw);
    assert.equal(r.out, 'None');
  });
}

const CLASS_NEG = [
  'ast.BinOp.lineno', 'ast.BinOp.col_offset', 'ast.MatchAs.end_lineno',
  'ast.TypeVar.end_lineno', 'ast.FunctionDef.type_params',
];
for (const name of CLASS_NEG) {
  test(`R8 CATALOG：クラス参照 ${name} はクラス既定値が無く AttributeError（対照）`, async () => {
    const r = await runApp(`import ast\nprint(${name})`);
    assert.equal(r.exc, 'AttributeError', r.raw);
  });
}

test('R8 CATALOG：未設定インスタンスの任意フィールドはクラス既定値 None（AnnAssign.value）', async () => {
  const r = await runApp('import ast\nn = ast.AnnAssign(target=None, annotation=None, simple=1)\nprint(n.value)');
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'None');
  const h = await runApp("import ast\nn = ast.AnnAssign(target=None, annotation=None, simple=1)\nprint(hasattr(n, 'value'))");
  assert.equal(h.exc, null, h.raw);
  assert.equal(h.out, 'True');
});

test('R8 CATALOG：未設定インスタンスの Return.value／Slice.lower は None', async () => {
  const r1 = await runApp('import ast\nprint(ast.Return().value)');
  assert.equal(r1.exc, null, r1.raw);
  assert.equal(r1.out, 'None');
  const r2 = await runApp('import ast\nprint(ast.Slice().lower)');
  assert.equal(r2.exc, null, r2.raw);
  assert.equal(r2.out, 'None');
});

test('R8 CATALOG：未設定インスタンスの end_lineno は既定値を持つクラスでは None、持たないクラスでは AttributeError', async () => {
  const pos = await runApp('import ast\nn = ast.BinOp(left=None, op=None, right=None)\nprint(n.end_lineno)');
  assert.equal(pos.exc, null, pos.raw);
  assert.equal(pos.out, 'None');
  const neg = await runApp('import ast\nn = ast.MatchAs()\nprint(n.end_lineno)');
  assert.equal(neg.exc, 'AttributeError', neg.raw);
});

test('R8 CATALOG：設定済みの値はクラス既定値に優先する（AnnAssign.value=3）', async () => {
  const r = await runApp('import ast\nn = ast.AnnAssign(target=None, annotation=None, value=3, simple=1)\nprint(n.value)');
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '3');
});

/* minidom ownerDocument：実 CPython 3.12.3 では Document 自身の
 * ownerDocument は None（クラス参照 Node.ownerDocument も None）。
 * 本アプリは文書データに自分自身への参照を持たせるため、Document の
 * ownerDocument が文書自身を返していた（誤値）。Element の ownerDocument
 * が文書を返すのは実物どおりで、そちらは保持する。 */
test('R8 CATALOG：minidom Document.ownerDocument は None（文書自身を返さない）', async () => {
  const r = await runApp("from xml.dom.minidom import parseString\nd = parseString('<r/>')\nprint(d.ownerDocument)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'None');
});

test('R8 CATALOG：minidom Node.ownerDocument のクラス参照は None', async () => {
  const r = await runApp('import xml.dom.minidom\nprint(xml.dom.minidom.Node.ownerDocument)');
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'None');
});

test('R8 CATALOG：minidom Element.ownerDocument は所有文書を返す（保持）', async () => {
  const r = await runApp("from xml.dom.minidom import parseString\nd = parseString('<r/>')\nprint(d.documentElement.ownerDocument is d)");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'True');
});
