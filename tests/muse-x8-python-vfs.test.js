/* 拡張フェーズ2 X8（Python 残置の再棚卸し：仮想 FS 上のファイル API
 * 表面の対応化）：対応化した 76 件＋未検証に分類した contextlib.chdir の
 * example を CPython 3.12.3 実走の期待結果（muse-x8-expected.js）と
 * 差分照合する。比較規則は E10 と同一：出力はアドレス正規化のうえ
 * 完全一致、例外はクラス名一致、未検証注記（UNK の関与）が無いこと。
 * あわせて監査プローブ（エラー部位／モード／所有権／ロック競合／
 * 符号化境界など example とは別手法）でも再照合し、残置にした代表項目が
 * 正直に未対応で停止すること、3.14+ で追加された項目が存在しないこと
 * （hasattr が AttributeError 側に倒れること）を確認する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { X8_EXPECTED, X8_AUDIT } from './muse-x8-expected.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const ADDR = /0x[0-9a-fA-F]+/g;
const norm = (s) => (s || '').replace(ADDR, '0xADDR');

function appExcClass(message) {
  if (!message) return null;
  const m = /^([A-Za-z_][A-Za-z0-9_.]*)/.exec(message);
  return m ? m[1].split('.').pop() : null;
}

async function runApp(example) {
  const r = await py.simulate(example, structuredClone(py.model.defaults));
  const p = r.paths[0];
  if (!p) return { out: '', exc: 'NO_PATH', unk: false };
  const out = norm((p.outputs || []).map((o) => o.text).join('\n'));
  const steps = JSON.stringify(r.paths.flatMap((x) => x.steps || []));
  const unk = steps.includes('未検証です。結果を確定しません') || (p.outputs || []).some((o) => o.text.includes('実行時に決まる'));
  return { out, exc: appExcClass(p.error ? p.error.message : null), unk };
}

test('X8 対応化項目：example の実走照合（CPython 3.12.3 実測）', async () => {
  const names = Object.keys(X8_EXPECTED);
  assert.equal(names.length, 77);
  const failures = [];
  for (const name of names) {
    const exp = X8_EXPECTED[name];
    let got;
    try {
      got = await runApp(exp.example);
    } catch (e) {
      failures.push(name + ': simulate 例外 ' + e.message);
      continue;
    }
    const expOut = norm((exp.stdout || '').replace(/\n+$/, ''));
    if (got.out !== expOut) failures.push(name + `: 出力 real=${JSON.stringify(expOut)} app=${JSON.stringify(got.out)}`);
    if (got.exc !== (exp.exc || null)) failures.push(name + `: 例外 real=${exp.exc} app=${got.exc}`);
    if (got.unk) failures.push(name + ': 未検証注記（UNK）が関与');
  }
  assert.deepEqual(failures, []);
});

test('X8 監査プローブ：別手法による再照合（エラー部位／モード／所有権／ロック／境界）', async () => {
  assert.equal(X8_AUDIT.length, 17);
  const failures = [];
  for (const probe of X8_AUDIT) {
    let got;
    try {
      got = await runApp(probe.program);
    } catch (e) {
      failures.push(probe.id + ': simulate 例外 ' + e.message);
      continue;
    }
    const expOut = norm((probe.stdout || '').replace(/\n+$/, ''));
    if (got.out !== expOut) failures.push(probe.id + `: 出力 real=${JSON.stringify(expOut)} app=${JSON.stringify(got.out)}`);
    if (got.exc !== (probe.exc || null)) failures.push(probe.id + `: 例外 real=${probe.exc} app=${got.exc}`);
    if (got.unk) failures.push(probe.id + ': 未検証注記（UNK）が関与');
  }
  assert.deepEqual(failures, []);
});

test('X8 残置項目：未対応は正直に未対応で停止する（代表点検）', async () => {
  const cases = [
    // 生成器の再開時意味論（dirnames の書き換え＝剪定）が要るため残置
    ['os.walk()', "import os\nlist(os.walk('/'))"],
    ['os.fwalk()', "import os\nlist(os.fwalk('/'))"],
    ['pathlib.Path.walk()', "from pathlib import Path\nlist(Path('/').walk())"],
    // リンクはモデルの前提外
    ['pathlib.Path.symlink_to()', "from pathlib import Path\nPath('l').symlink_to('t')"],
    ['pathlib.Path.hardlink_to()', "from pathlib import Path\nPath('l').hardlink_to('t')"],
    // HOME／ユーザ DB がモデルに無いため確定不能
    ['pathlib.Path.home()', "from pathlib import Path\nPath.home()"],
    // 構造体（flock 構造体）の受け渡しが要るため残置
    ['fcntl.ioctl()', "import fcntl\nfcntl.ioctl(0, 0x5401)"],
    // ホスト必須（E10 裁定の維持）
    ['os.getpid()', "import os\nos.getpid()"],
    ['os.statvfs()', "import os\nos.statvfs('/')"],
  ];
  const failures = [];
  for (const [label, code] of cases) {
    const r = await py.simulate(code, structuredClone(py.model.defaults));
    const p = r.paths[0];
    const msg = p && p.error ? p.error.message : '';
    if (!msg.includes('未対応')) failures.push(label + ': 未対応で停止しない（' + msg + '）');
  }
  assert.deepEqual(failures, []);
});

test('X8 3.14+ 項目：存在しない理由（3.14 以降で追加）を明示して未対応で停止する', async () => {
  // 土台（B7）の設計：プラットフォームに存在しない項目は、存在しない
  // 理由を明示する未対応スタブとして登録する（os.statx のような属性
  // 不在方式と並ぶ、土台の既存テストが期待する方式）。対応済みとは
  // 数えず、呼び出しは必ず理由付きで停止することを確認する。
  const cases = [
    ['pathlib.Path.copy', "from pathlib import Path\nPath('x').copy('y')"],
    ['pathlib.Path.copy_into', "from pathlib import Path\nPath('x').copy_into('y')"],
    ['pathlib.Path.move', "from pathlib import Path\nPath('x').move('y')"],
    ['pathlib.Path.move_into', "from pathlib import Path\nPath('x').move_into('y')"],
    ['pathlib.Path.info', "from pathlib import Path\nPath('x').info"],
    ['pathlib.types.PathInfo', "import pathlib.types\npathlib.types.PathInfo()"],
  ];
  const failures = [];
  for (const [label, code] of cases) {
    const r = await py.simulate(code, structuredClone(py.model.defaults));
    const p = r.paths[0];
    const msg = p && p.error ? p.error.message : '';
    if (!msg.includes('未対応') || !msg.includes('3.14')) failures.push(label + ': 3.14 理由付き未対応で停止しない（' + msg + '）');
  }
  assert.deepEqual(failures, []);
});

test('X8 欠落属性：本当に存在しない属性は実物どおり AttributeError', async () => {
  const r = await py.simulate("from pathlib import Path\nPath('x').nonexistent_xyz", structuredClone(py.model.defaults));
  const p = r.paths[0];
  const msg = p && p.error ? p.error.message : '';
  assert.ok(msg.includes('AttributeError'), 'AttributeError で停止しない（' + msg + '）');
});
