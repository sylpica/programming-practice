/* 収束判定ラウンド第7試行 PYREF-A レーン（Python リファレンス表面）で発見・修正した
 * 欠陥の回帰テスト。いずれも実 CPython 3.12.3（Linux）の実走と公式ドキュメントで
 * 裏付け、その実態に固定する。
 * - N1：クラス既定値の欠落（第6試行 Fix G／ast.type_comment と同族）。インスタンス
 *   経由では正しく読めるのに、クラス経由では AttributeError になっていた plain-data
 *   クラス属性19件（cmd.Cmd 9件／csv.Dialect 7件／logging.StreamHandler.terminator／
 *   unittest.TestCase 2件）に classAttrs を追加。あわせて cmd.Cmd.use_rawinput の
 *   インスタンス経路も実物どおり int 1 に是正（実物はクラス属性 int 1 のみ）。
 * - T1：codecs.unregister の説明文の虚偽2件（追加は 3.15 でなく 3.10／未登録の関数
 *   では ValueError でなく「何も起きない」。公式ドキュメント全版一致＋3.12.3 実測）。
 * - T2：zipfile.ZipFile.mkdir の「3.14 で追加」は誤り（公式 3.12 ドキュメント：
 *   Added in version 3.11。3.12.3 実在も実測）。
 * - T3：zipfile.Path.is_symlink の「3.14 で追加」は誤り（3.12 で追加、3.12.3 では
 *   常時 False、実評価は 3.13 以降）。
 * - T4：array.typecodes の説明文が「裏付けできないため未検証」と虚偽の主張
 *   （status は supported で、caution 自身が実測値 'bBuhHiIlLqQfd' を記載）。
 *   returns の tuple 表記も 3.12.3 の実態（str）に是正。
 * - T5：codecs.codecs.escape_decode／escape_encode の caution の「ため未検証」が
 *   陳腐化（B7-R2 で supported に裁定済み・動作検証済み）。文面を実態に是正。
 * - T6：re.PatternError の caution に不在開示が無い（3.13 追加名で 3.12.3 には
 *   存在しない。実在する re.error と同一クラスの両名解決は維持）。
 * - T7：zipfile.ZIP_ZSTANDARD の caution に不在開示が無い（3.14 追加定数）。
 * - D8：base64.a85decode の syntax の引数名 ignore_chars は 3.12.3 に存在しない
 *   （実名 ignorechars。ignore_chars= は TypeError を実測。既定値も bytes 形に是正）。
 * - D9：pathlib.Path.is_dir／is_file の syntax が 3.13 追加の follow_symlinks 引数を
 *   無開示で提示（3.12.3 の実シグネチャは引数なし。公式ドキュメント：
 *   Changed in version 3.13 で追加）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';
import { loadAdvanced } from '../js/core/advanced-loader.js';
import { mergeCatalog, countByStatus } from '../js/core/catalog.js';

const py = getDefinition('python');

async function runApp(code) {
  const r = await py.simulate(code, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', raw: r.error ? String(r.error.message || r.error) : '' };
  const out = (p.outputs || []).map((o) => o.text).join('\n');
  const m = p.error ? /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(p.error.message) : null;
  return { out, exc: m ? m[1].split('.').pop() : null, raw: p.error ? p.error.message : '' };
}

async function mergedRef() {
  return mergeCatalog(py, await loadAdvanced(py)).reference;
}

/* ---------------- N1：クラス経路の既定値（実 CPython 3.12.3 実測値） ---------------- */

test('R8-A N1: cmd.Cmd のクラス属性9件がクラス経由で実値どおり読める', async () => {
  const r = await runApp(`import cmd
print(repr(cmd.Cmd.prompt), repr(cmd.Cmd.intro), repr(cmd.Cmd.lastcmd), repr(cmd.Cmd.ruler))
print(repr(cmd.Cmd.doc_header))
print(repr(cmd.Cmd.misc_header), repr(cmd.Cmd.undoc_header))
print(repr(cmd.Cmd.identchars))
print(repr(cmd.Cmd.use_rawinput), type(cmd.Cmd.use_rawinput).__name__)`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, [
    "'(Cmd) ' None '' '='",
    "'Documented commands (type help <topic>):'",
    "'Miscellaneous help topics:' 'Undocumented commands:'",
    "'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_'",
    '1 int',
  ].join('\n'));
});

test('R8-A N1: cmd.Cmd のインスタンス経路も実値どおり（use_rawinput は int 1）', async () => {
  const r = await runApp(`import cmd
c = cmd.Cmd()
print(repr(c.prompt), repr(c.intro), repr(c.ruler), repr(c.use_rawinput), type(c.use_rawinput).__name__)`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "'(Cmd) ' None '=' 1 int");
});

test('R8-A N1: csv.Dialect のクラス属性7件がクラス経由で None どおり読める', async () => {
  const r = await runApp(`import csv
print(repr(csv.Dialect.delimiter), repr(csv.Dialect.doublequote), repr(csv.Dialect.escapechar), repr(csv.Dialect.lineterminator), repr(csv.Dialect.quotechar), repr(csv.Dialect.quoting), repr(csv.Dialect.skipinitialspace))`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'None None None None None None None');
});

test('R8-A N1: logging.StreamHandler.terminator がクラス経由で読める', async () => {
  const r = await runApp(`import logging
print(repr(logging.StreamHandler.terminator))`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, "'\\n'");
});

test('R8-A N1: unittest.TestCase のクラス属性2件がクラス経由で実値どおり読める', async () => {
  const r = await runApp(`import unittest
print(repr(unittest.TestCase.longMessage), repr(unittest.TestCase.maxDiff))`);
  assert.equal(r.exc, null, r.raw);
  assert.equal(r.out, 'True 640');
});

/* ---------------- T1〜T7・D8・D9：項目文面の正確性 ---------------- */

test('R8-A T1: codecs.unregister の説明文は 3.10 追加・未登録時は何も起きない', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'codecs.unregister');
  assert.ok(it);
  assert.match(it.description, /3\.10 で追加/);
  assert.match(it.description, /何も起きない/);
  assert.doesNotMatch(it.description, /3\.15 で追加/);
  assert.doesNotMatch(it.description, /ValueError/);
});

test('R8-A T2/T3: zipfile の版帰属（mkdir は 3.11、Path.is_symlink は 3.12）', async () => {
  const ref = await mergedRef();
  const mkdir = ref.find((x) => x.name === 'zipfile.ZipFile.mkdir');
  assert.match(mkdir.description, /3\.11 で追加/);
  assert.doesNotMatch(mkdir.description, /3\.14 で追加/);
  const isl = ref.find((x) => x.name === 'zipfile.Path.is_symlink');
  assert.match(isl.description, /3\.12 で追加/);
  assert.match(isl.description, /3\.12\.3 では常時 False/);
  assert.doesNotMatch(isl.description, /3\.14 で追加/);
});

test('R8-A T4: array.typecodes は未検証の虚偽主張が無く returns は str', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'array.typecodes');
  assert.equal(it.status, 'supported');
  assert.doesNotMatch(it.description, /裏付けできないため未検証/);
  assert.match(it.description, /実測で裏付け済み/);
  assert.equal(it.returns, 'str');
});

test('R8-A T5: codecs.codecs.escape_* の caution は supported の実態と矛盾しない', async () => {
  const ref = await mergedRef();
  for (const name of ['codecs.codecs.escape_decode', 'codecs.codecs.escape_encode']) {
    const it = ref.find((x) => x.name === name);
    assert.equal(it.status, 'supported', name);
    assert.match(it.caution, /実在しない/, name);
    assert.doesNotMatch(it.caution, /ため未検証/, name);
    assert.match(it.caution, /状態は対応/, name);
  }
});

test('R8-A T6/T7: re.PatternError と zipfile.ZIP_ZSTANDARD に不在開示がある', async () => {
  const ref = await mergedRef();
  const pe = ref.find((x) => x.name === 're.PatternError');
  assert.match(pe.caution, /3\.12\.3 には存在しません/);
  assert.match(pe.caution, /re\.error/);
  const zz = ref.find((x) => x.name === 'zipfile.ZIP_ZSTANDARD');
  assert.match(zz.caution, /3\.12\.3 には存在しません/);
  assert.match(zz.caution, /93/);
});

test('R8-A D8: base64.a85decode の syntax は 3.12.3 の実引数名 ignorechars', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'base64.a85decode');
  assert.match(it.syntax, /ignorechars=b' \\t\\n\\r\\x0b'/);
  assert.doesNotMatch(it.syntax, /ignore_chars/);
  assert.match(it.caution, /ignorechars/);
});

test('R8-A D9: pathlib.Path.is_dir/is_file の syntax は 3.12.3 形で版開示がある', async () => {
  const ref = await mergedRef();
  const d = ref.find((x) => x.name === 'pathlib.Path.is_dir');
  assert.equal(d.syntax, 'path.is_dir()');
  assert.match(d.description, /3\.13 で追加/);
  assert.match(d.description, /3\.12\.3/);
  const f = ref.find((x) => x.name === 'pathlib.Path.is_file');
  assert.equal(f.syntax, 'path.is_file()');
  assert.match(f.description, /3\.13 で追加/);
  assert.match(f.description, /3\.12\.3/);
});

/* ---------------- F-02：Python 分の再導出（状態は不変） ---------------- */

test('R8-A F-02: Python 項目総数と状態内訳は不変（11,170 = 4,956/6,014/200。バッチ60の inspect 3型14件新設で +14、バッチ61の inspect 関数2件（unsupported）新設で総数 +2／未対応 +2）', async () => {
  // 収束R9 CATALOG 前提更新：tarfile.FilterError.tarinfo を対応へ反転
  // （対応 +1／未対応 -1。docs/audit/CONV-R9-CATALOG.md）。
  // 修正バッチ58：Python リファレンス新規29件（全て supported、実 CPython
  // 3.12.3 検証済み）を追加（総数 +29／対応 +29）。
  const counts = countByStatus(await mergedRef());
  assert.deepEqual(counts, { total: 11170, supported: 4956, unsupported: 6014, unverified: 200 });
});

/* ---------------- フィニッシャー追加分：R7-V 再走査の開示強化とキーワード名是正 ----------------
 * - V1：版ゲート再走査（実 CPython 3.12.3 の hasattr 実測＋項目文面の開示分類）。
 *   第6試行で「維持」と裁定された家族のうち、caution が版タグ止まりで不在開示を
 *   欠いていた9件（heapq *_max の短文形4件＋ast.TemplateStr／Interpolation／
 *   ast.compare）を明示形へ強化し、heapq.heapify_max と fractions.Fraction.
 *   from_number も家族内の明示形へ統一した。いずれも status は supported のまま。
 * - K1：collections.UserList の syntax の引数名 iterable は 3.12.3 に存在しない
 *   （実名 initlist。iterable= は TypeError を実測）。D8 と同族。
 * - K2：functools.lru_cache の syntax の user_function=None は、公式ドキュメントの
 *   2形提示（裸デコレータ形／maxsize・typed 形）を合成したもので、user_function=
 *   というキーワードは実 CPython 3.12.3 で TypeError（実測）。D8 と同族。 */

test('R8-A V1: heapq *_max 5件の caution は不在開示の明示形で統一', async () => {
  const ref = await mergedRef();
  for (const name of ['heapq.heapify_max', 'heapq.heappop_max', 'heapq.heappush_max', 'heapq.heappushpop_max', 'heapq.heapreplace_max']) {
    const it = ref.find((x) => x.name === name);
    assert.equal(it.status, 'supported', name);
    assert.match(it.caution, /3\.12\.3 には存在せず/, name);
    assert.match(it.caution, /AttributeError/, name);
  }
});

test('R8-A V1: ast の 3.14 追加3件に不在開示がある', async () => {
  const ref = await mergedRef();
  for (const name of ['ast.TemplateStr', 'ast.Interpolation', 'ast.compare']) {
    const it = ref.find((x) => x.name === name);
    assert.equal(it.status, 'supported', name);
    assert.match(it.caution, /3\.12\.3 には存在(しません|せず)/, name);
    assert.match(it.caution, /AttributeError/, name);
  }
});

test('R8-A V1: fractions.Fraction.from_number の caution は兄弟（float／complex）と同形の不在開示', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'fractions.Fraction.from_number');
  assert.equal(it.status, 'supported');
  assert.match(it.caution, /3\.12\.3 には存在しない/);
  assert.match(it.caution, /AttributeError/);
});

test('R8-A K1: collections.UserList の syntax は 3.12.3 の実引数名 initlist', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'collections.UserList');
  assert.equal(it.syntax, 'UserList(initlist=None)');
  assert.doesNotMatch(it.syntax, /iterable/);
  assert.match(it.caution, /initlist/);
  assert.match(it.caution, /TypeError/);
});

test('R8-A K2: functools.lru_cache の syntax に user_function= のキーワード形が無い', async () => {
  const it = (await mergedRef()).find((x) => x.name === 'functools.lru_cache');
  assert.equal(it.syntax, 'functools.lru_cache(maxsize=128, typed=False)');
  assert.doesNotMatch(it.syntax, /user_function/);
  assert.match(it.caution, /user_function= というキーワード引数は無く/);
});
