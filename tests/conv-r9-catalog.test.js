/* 収束判定ラウンド第8試行 CATALOG レーンで発見・修正した欠陥の回帰テスト。
 * いずれも一次情報（実 CPython 3.12.3／実 R 4.3.3）との照合で確認した
 * 実態に固定する。詳細は docs/audit/CONV-R9-CATALOG.md。
 *
 * 欠陥1（R 項目 ** の状態・理由文が実態と矛盾）：
 *   第7試行 R レーンが ** を ^ の文書化された別名として字句受理を是正
 *   したが、項目 ** は「共有パーサが ** 演算子を受理しないため」という
 *   理由で未対応のまま残っていた。実 R 4.3.3 とアプリの両方で ** が
 *   ^ と完全同等に動作する（下の電池で固定）ため、項目を対応へ反転し
 *   理由文を削除した（兄弟項目 * ／ + ／ - と同一文面）。
 *
 * 欠陥2（tarfile FilterError.tarinfo の生成経路欠落）：
 *   対応項目 tarfile.FilterError の説明は「tarinfo 属性に問題の TarInfo
 *   が入ります」と明記し data_filter も対応だが、フィルタ送出の例外に
 *   tarinfo が無く AttributeError になっていた（実 CPython 3.12.3 では
 *   各サブクラスの __init__ が self.tarinfo を設定する）。送出5経路を
 *   ctx.errAttrs で配線し、項目を対応へ反転した。対照：FilterError 自体
 *   を直接送出した場合は実物でも属性が無く AttributeError が正。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, itemStatus } from '../js/core/catalog.js';
import '../js/types/python/advanced-engine.js';

async function makeDef(type) {
  const d = getDefinition(type);
  const loaded = await loadAdvanced(d);
  const merged = mergeCatalog(
    { reference: d.reference, templates: d.templates, glossary: d.glossary || [] },
    loaded,
  );
  d.__catalogReference = merged.reference;
  const em = loaded.engineModule;
  if (em && typeof em.applyAdvancedEngine === 'function') {
    const hooked = em.applyAdvancedEngine(d, merged);
    if (hooked && hooked !== d) {
      if (typeof hooked.scan === 'function') d.scan = hooked.scan;
      if (typeof hooked.simulate === 'function') d.simulate = hooked.simulate;
    }
  }
  return { d, merged };
}

async function runApp(d, code) {
  const r = await d.simulate(code, structuredClone(d.model.defaults));
  const p = (r.paths || [])[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

/* ---------------- R：項目 ** ---------------- */

const { d: dR, merged: mergedR } = await makeDef('r');
const rByName = new Map(mergedR.reference.map((it) => [it.name, it]));

test('R9 CATALOG：R 項目 ** は対応で、未対応理由を含まない', () => {
  const it = rByName.get('**');
  assert.equal(itemStatus(it), 'supported');
  assert.ok(!it.description.includes('未対応の理由'), it.description);
  assert.equal(it.description, rByName.get('*').description);
});

const STAR_CASES = [
  ['print(2 ** 3)', 'c(8)'],
  ['print(-2 ** 2)', 'c(-4)'],
  ['print(2 ** -3)', 'c(0.125)'],
  ['print(2 ** (3 ** 2))', 'c(512)'],
  ['print((2 ** 3) ** 2)', 'c(64)'],
  ['print(2 ** 3 ** 2)', 'c(512)'],
  ['print(c(2, 3) ** 2)', 'c(4, 9)'],
  ['print(2 ** c(2, 3))', 'c(4, 8)'],
  ['print(4 ** 0.5)', 'c(2)'],
];
for (const [code, expected] of STAR_CASES) {
  test(`R9 CATALOG：R の ** は実 R 4.3.3 と同値 ${code}`, async () => {
    const r = await runApp(dR, code);
    assert.equal(r.exc, null, r.raw);
    assert.equal(r.out, expected);
    const caret = await runApp(dR, code.replace('**', '^'));
    assert.equal(r.out, caret.out, 'same as ^');
  });
}

test('R9 CATALOG：R 項目 ** の例文が停止せず実行できる', async () => {
  const it = rByName.get('**');
  const r = await runApp(dR, it.example);
  assert.equal(r.exc, null, r.raw);
});

/* ---------------- Python：tarfile.FilterError.tarinfo ---------------- */

const { d: dPy, merged: mergedPy } = await makeDef('python');
const pyByName = new Map(mergedPy.reference.map((it) => [it.name, it]));

test('R9 CATALOG：tarfile.FilterError.tarinfo は対応で、未対応を主張しない', () => {
  const it = pyByName.get('tarfile.FilterError.tarinfo');
  assert.equal(itemStatus(it), 'supported');
  assert.ok(!it.caution.includes('未対応です'), it.caution);
});

test('R9 CATALOG：tarfile.FilterError.tarinfo の例文が実 CPython と同じく ../evil を出す', async () => {
  const it = pyByName.get('tarfile.FilterError.tarinfo');
  const r = await runApp(dPy, it.example);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, '../evil');
});

const TARINFO_CASES = [
  ['OutsideDestinationError（data_filter の ../ 脱出）',
    "import tarfile\ntry:\n    tarfile.data_filter(tarfile.TarInfo('../evil'), '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'OutsideDestinationError ../evil'],
  ['AbsoluteLinkError（絶対リンク）',
    "import tarfile\nt = tarfile.TarInfo('link')\nt.type = tarfile.SYMTYPE\nt.linkname = '/etc/passwd'\ntry:\n    tarfile.data_filter(t, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'AbsoluteLinkError link'],
  ['LinkOutsideDestinationError（相対リンクの脱出）',
    "import tarfile\nt = tarfile.TarInfo('mylink')\nt.type = tarfile.SYMTYPE\nt.linkname = '../evil2'\ntry:\n    tarfile.data_filter(t, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'LinkOutsideDestinationError mylink'],
  ['SpecialFileError（特殊ファイル）',
    "import tarfile\nt = tarfile.TarInfo('dev0')\nt.type = tarfile.CHRTYPE\ntry:\n    tarfile.data_filter(t, '/dest')\nexcept tarfile.FilterError as e:\n    print(type(e).__name__, e.tarinfo.name)",
    'SpecialFileError dev0'],
];
for (const [label, code, expected] of TARINFO_CASES) {
  test(`R9 CATALOG：フィルタ送出の例外は tarinfo を持つ ${label}`, async () => {
    const r = await runApp(dPy, code);
    assert.equal(r.exc, null, r.raw);
    assert.equal(r.out, expected);
  });
}

test('R9 CATALOG：FilterError 自体の直接送出では tarinfo が無く AttributeError（実物対照）', async () => {
  const r = await runApp(dPy, "import tarfile\ntry:\n    raise tarfile.FilterError('bad')\nexcept tarfile.FilterError as e:\n    print(e.tarinfo)");
  assert.equal(r.exc, 'AttributeError', r.raw);
});

test('R9 CATALOG：tarinfo 配線後も str(e) は従来どおり', async () => {
  const r = await runApp(dPy, "import tarfile\ntry:\n    tarfile.data_filter(tarfile.TarInfo('../evil'), '/dest')\nexcept tarfile.FilterError as e:\n    print(str(e))");
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "'../evil' would be extracted to '/evil', which is outside the destination");
});
