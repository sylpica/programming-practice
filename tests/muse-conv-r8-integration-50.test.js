// 修正バッチ50（収束判定ラウンド第7試行の統合）回帰テスト。
// 統合側で裁定・是正した申し送り事項を固定する。
// [R-REPEAT] 第7試行 R レーン §2 の未修正欠陥：R の繰り返し（repeat／
//   while／for）を式の位置で使えるようにした（値は NULL。実 R 4.3.3 実測）。
//   従来は print(repeat {...}) が虚偽原因の構文エラー、代入右辺は汎用の
//   名指し停止で、カタログ項目 repeat の使用例自体が動かなかった。
// [EMAIL-SURFACE] 第7試行 XDATA 申し送り：email.message_from_bytes 等の
//   未対応3名が import 表面に露出せず虚偽原因の ImportError になっていた
//   ものを、名前を名指す未対応停止に揃えた。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog } from '../js/core/catalog.js';

const runR = async (code) => {
  const d = getDefinition('r');
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = r.paths && r.paths[0];
  return {
    out: p ? (p.outputs || []).map((o) => o.text) : [],
    error: p && p.error ? p.error.message : (r.error ? r.error.message : ''),
    paths: (r.paths || []).length,
  };
};

test('batch50 R-REPEAT: print(repeat {...}) は NULL を表示し本体が実行される', async () => {
  const r = await runR('x <- 0\nprint(repeat { x <- x + 1; if (x >= 3) { break } })\nprint(x)');
  assert.equal(r.error, '');
  assert.deepEqual(r.out, ['NULL', 'c(3)']);
});

test('batch50 R-REPEAT: 代入右辺の repeat／while／for は NULL を返す', async () => {
  const a = await runR('x <- 0\ny <- repeat { x <- x + 1; if (x >= 3) { break } }\nprint(y)\nprint(x)');
  assert.equal(a.error, '');
  assert.deepEqual(a.out, ['NULL', 'c(3)']);
  const b = await runR('x <- 0\ny <- while (x < 3) { x <- x + 1 }\nprint(y)\nprint(x)');
  assert.equal(b.error, '');
  assert.deepEqual(b.out, ['NULL', 'c(3)']);
  const c = await runR('s <- 0\nprint(for (i in 1:3) { s <- s + i })\nprint(s)');
  assert.equal(c.error, '');
  assert.deepEqual(c.out, ['NULL', 'c(6)']);
});

test('batch50 R-REPEAT: 本体のエラーは式の値で誤魔化されず伝播する', async () => {
  const r = await runR('print(repeat { stop("boom") })');
  assert.equal(r.error, 'boom');
  assert.deepEqual(r.out, []);
});

test('batch50 R-REPEAT: 文位置の繰り返しは従来どおり', async () => {
  const r = await runR('x <- 0\nrepeat { x <- x + 1; if (x >= 3) { break } }\nprint(x)');
  assert.equal(r.error, '');
  assert.deepEqual(r.out, ['c(3)']);
});

const pyReady = (async () => {
  const py = getDefinition('python');
  const loaded = await loadAdvanced(py);
  mergeCatalog(py, loaded);
  return py;
})();
const runPy = async (code) => {
  const py = await pyReady;
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths && r.paths[0];
  return {
    out: p ? (p.outputs || []).map((o) => o.text) : [],
    error: p && p.error ? p.error.message : '',
  };
};

test('batch50 XPARSE O-R8-1: C# using の無言受理を是正', async () => {
  const cs = getDefinition('csharp');
  const runCs = async (code) => {
    const r = await cs.simulate(code, structuredClone(cs.model.defaults));
    const p = r.paths && r.paths[0];
    return {
      out: p ? (p.outputs || []).map((o) => o.text) : [],
      error: p && p.error ? p.error.message : (r.error ? r.error.message : ''),
    };
  };
  const bad = await runCs('using 123;\nConsole.WriteLine(1);');
  assert.ok(bad.error.includes('using 文'), bad.error);
  assert.deepEqual(bad.out, []);
  const late = await runCs('class A {}\nusing System;\nConsole.WriteLine(1);');
  assert.ok(late.error.includes('using 文'), late.error);
  const ok = await runCs('using System;\nConsole.WriteLine(1);');
  assert.equal(ok.error, '');
  assert.deepEqual(ok.out, ['1']);
});

test('batch50 XPARSE O-R8-2: JS のラベル付き break は名指しで停止する', async () => {
  const d = getDefinition('javascript');
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const r = await d.simulate('while (false) { break nosuch; }', structuredClone(d.model.defaults));
  const e = r.error ?? (r.paths && r.paths[0] && r.paths[0].error);
  assert.ok(e && e.message.includes('ラベル付き break'), e && e.message);
  const okRun = await d.simulate('let i = 0;\nwhile (i < 3) { i++; if (i === 2) { break; } }\nconsole.log(i);', structuredClone(d.model.defaults));
  assert.deepEqual((okRun.paths[0].outputs || []).map((o) => o.text), ['2']);
});

test('batch50 XPARSE O-R8-4: C のラベル文はラベルを名指して停止する', async () => {
  const c = getDefinition('c');
  const r = await c.simulate('int x = 1;\ntop:\nx = 2;\nprintf("%d", x);', structuredClone(c.model.defaults));
  const e = r.error ?? (r.paths && r.paths[0] && r.paths[0].error);
  assert.ok(e && e.message.includes('ラベル（top:）'), e && e.message);
});

test('batch50 EMAIL-SURFACE: 未対応の email 便利関数は名前を名指して停止する', async () => {
  const imp = await runPy('from email import message_from_bytes');
  assert.equal(imp.error, '');
  const call = await runPy("from email import message_from_bytes\nmessage_from_bytes(b'Subject: x\\n\\nbody')");
  assert.ok(call.error.includes('未対応'), call.error);
  assert.ok(call.error.includes('email.message_from_bytes'), call.error);
  assert.ok(!call.error.includes('その名前はありません'), call.error);
  const f = await runPy('from email import message_from_file\nmessage_from_file(None)');
  assert.ok(f.error.includes('email.message_from_file'), f.error);
  const bf = await runPy('from email import message_from_binary_file\nmessage_from_binary_file(None)');
  assert.ok(bf.error.includes('email.message_from_binary_file'), bf.error);
});
