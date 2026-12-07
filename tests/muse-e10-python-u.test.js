/* 拡張フェーズ E10（Python u 群の対応化）：対応化した 460 件の example を
 * CPython 3.12.3 実走の期待結果（muse-e10-expected.js）と差分照合する。
 * 比較規則は E1 と同一：出力はアドレス正規化のうえ完全一致、例外は
 * クラス名一致、未検証注記（UNK の関与）が無いこと。
 * あわせて監査プローブ（ファズ／操作列／構築／エラー部位：example とは
 * 別手法）でも全範囲を再照合し、未対応のままにした代表項目が正直に
 * 未対応で停止することも確認する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { E10_EXPECTED, E10_AUDIT } from './muse-e10-expected.js';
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

test('E10 対応化項目：example の実走照合（CPython 3.12.3 実測）', async () => {
  const names = Object.keys(E10_EXPECTED);
  assert.equal(names.length, 460);
  // tempfile.tempdir は gettempdir() のモジュール属性上書き（実物でも同じ
  // プロセス内では値が残る）より前に単独で測る。実側の期待値はプロセスを
  // 分けて生成しているため、初期値 None が正しい順序になるよう先頭へ移す。
  names.sort((a, b) => (a === 'tempfile.tempdir' ? -1 : b === 'tempfile.tempdir' ? 1 : 0));
  const failures = [];
  for (const name of names) {
    const exp = E10_EXPECTED[name];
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

test('E10 監査プローブ：別手法による再照合（ファズ／操作列／構築／エラー部位）', async () => {
  assert.equal(E10_AUDIT.length, 19);
  const failures = [];
  for (const probe of E10_AUDIT) {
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

test('E10 残置項目：未対応は正直に未対応で停止する（代表点検）', async () => {
  const cases = [
    ['os.getpid()', "import os\nos.getpid()"],
    ['os.uname()', "import os\nos.uname()"],
    ['os.statvfs()', "import os\nos.statvfs('/')"],
    ['os.walk()', "import os\nlist(os.walk('/'))"],
    ['os.environ', "import os\nprint(os.environ)"],
    ['os.statx()', "import os\nos.statx('f')"],
    ['shutil.which()', "import shutil\nshutil.which('ls')"],
    ['shutil.disk_usage()', "import shutil\nshutil.disk_usage('/')"],
    ['fileinput.hook_compressed()', "import fileinput\nfileinput.hook_compressed('x', 'r')"],
    ['import asyncio', "import asyncio"],
    ['import socket', "import socket"],
    ['import tkinter', "import tkinter"],
    ['import subprocess', "import subprocess"],
  ];
  const failures = [];
  for (const [label, code] of cases) {
    const r = await py.simulate(code, structuredClone(py.model.defaults));
    const p = r.paths[0];
    const msg = p && p.error ? p.error.message : '';
    // 実環境オブジェクト（os.environ）とプラットフォーム不在関数（os.statx）は
    // 属性自体を提供しない形で停止する（報告書に開示）。それ以外は未対応停止。
    const attrStop = label === 'os.environ' || label === 'os.statx()';
    if (attrStop ? !msg.includes('AttributeError') : !msg.includes('未対応')) failures.push(label + ': 停止しない（' + msg + '）');
  }
  assert.deepEqual(failures, []);
});
