// 拡張フェーズ3・ブロックY5（小種別基盤スイープ）:
// ImageJ doCommand の格上げと AutoHotkey 未対応理由の是正。
//
// ImageJ: doCommand の未対応理由は「基礎の run() 相当の委譲経路が
// 高度ハンドラには公開されていないため」だったが、公式関数
// リファレンス（imagej.net/ij/developer/macro/functions.html）の
// doCommand 記述が示す run() との差は実行スレッドだけ（別スレッドで
// 実行し直ちに戻る）であり、その差はモデルの逐次実行では観測
// できない。委譲口 H.runCommand（基礎 simRunCmd）を追加し、
// run() と同一実行にした。期待値は run() との対照で導く。
//
// AutoHotkey: 未対応の停止理由（カタログ caution）の誤記を是正した。
// ComObj ファミリーはクリップボードではなく COM の実オブジェクト、
// Drive ファミリーはプロセス操作ではなく実ドライブ・ボリューム、
// MonitorGet／Sound／SysGet は主語の無い「操作を前提」だった。
// 一次情報は公式ドキュメント（autohotkey.com/docs/v2/lib）の
// 各関数の対象。状態（未対応）は変えていない。
import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { applyAdvancedEngine } from '../js/types/imagej/advanced-engine.js';
import { referenceAdvanced as ijReference } from '../js/types/imagej/reference-advanced.js';
import { referenceAdvanced as ahkReference } from '../js/types/autohotkey/reference-advanced.js';

const d = getDefinition('imagej');
applyAdvancedEngine(d);
const run = async (code) => d.simulate(code, structuredClone(d.model.defaults));
const firstPath = async (code) => {
  const r = await run(code);
  assert.equal(r.error, undefined, code + ' -> ' + (r.error && r.error.message));
  assert.equal(r.paths.length, 1, code);
  return r.paths[0];
};

/* ---------- ImageJ doCommand ---------- */

test('y5 imagej doCommand is supported in the advanced catalog', () => {
  const e = ijReference.find((x) => x.name === 'doCommand');
  assert.equal(e.status, 'supported');
  assert.match(e.caution, /run\(\)/);
});

test('y5 imagej doCommand executes exactly like run()', async () => {
  const setup = 'newImage("t", "8-bit black", 4, 4, 1);\n';
  const viaDo = await firstPath(setup + 'doCommand("Measure");\nprint("after");');
  const viaRun = await firstPath(setup + 'run("Measure");\nprint("after");');
  assert.deepEqual(viaDo.outputs.map((o) => o.text), viaRun.outputs.map((o) => o.text));
  assert.deepEqual(viaDo.outputs.map((o) => o.text), ['after']);
  // 画素を無効化するコマンドでも run() と同じ扱いになる。
  const pixDo = await firstPath(setup + 'setPixel(0, 0, 200);\ndoCommand("Gaussian Blur");\nv = getPixel(0, 0);');
  const pixRun = await firstPath(setup + 'setPixel(0, 0, 200);\nrun("Gaussian Blur");\nv = getPixel(0, 0);');
  assert.deepEqual(pixDo.vars, pixRun.vars);
  assert.match(String(pixDo.vars.v), /実行時に決まる/, 'コマンド後の画素値は run() と同じく未確定');
});

test('y5 imagej doCommand keeps run()-identical honest stops', async () => {
  const setup = 'newImage("t", "8-bit black", 4, 4, 1);\n';
  const r1 = await run(setup + 'doCommand("No Such Command");');
  const r2 = await run(setup + 'run("No Such Command");');
  assert.equal(r1.paths[0].error.message, r2.paths[0].error.message);
  assert.match(r1.paths[0].error.message, /未対応：メニューコマンド/);
  const r3 = await run('doCommand(42);');
  assert.match(r3.paths[0].error.message, /未確認：doCommand のコマンド名が未確定です/);
});

/* ---------- AutoHotkey caution 是正 ---------- */

const ahk = (n) => ahkReference.find((x) => x.name === n);

test('y5 ahk ComObj family reasons name COM objects, not the clipboard', () => {
  for (const n of ['ComCall', 'ComObjActive', 'ComObjArray', 'ComObjConnect', 'ComObject', 'ComObjFlags', 'ComObjFromPtr', 'ComObjGet', 'ComObjQuery', 'ComObjType', 'ComObjValue', 'ComValue']) {
    assert.equal(ahk(n).status, 'unsupported', n);
    assert.match(ahk(n).caution, /COM/, n);
    assert.doesNotMatch(ahk(n).caution, /クリップボード/, n);
  }
  // 本来クリップボード前提の項目は従来の理由のまま。
  for (const n of ['ClipboardAll', 'ClipWait', 'OnClipboardChange'])
    assert.match(ahk(n).caution, /クリップボード/, n);
});

test('y5 ahk Drive family reasons name real drives, not process operations', () => {
  for (const n of ['DriveEject', 'DriveGetCapacity', 'DriveGetFileSystem', 'DriveGetLabel', 'DriveGetList', 'DriveGetSerial', 'DriveGetSpaceFree', 'DriveGetStatus', 'DriveGetStatusCD', 'DriveGetType', 'DriveLock', 'DriveRetract', 'DriveSetLabel', 'DriveUnlock']) {
    assert.equal(ahk(n).status, 'unsupported', n);
    assert.match(ahk(n).caution, /実ドライブ・ボリューム/, n);
  }
});

test('y5 ahk Monitor/Sound/SysGet reasons name their real subjects', () => {
  for (const n of ['MonitorGet', 'MonitorGetCount', 'MonitorGetName', 'MonitorGetPrimary', 'MonitorGetWorkArea'])
    assert.match(ahk(n).caution, /実モニター/, n);
  for (const n of ['SoundBeep', 'SoundGetInterface', 'SoundGetMute', 'SoundGetName', 'SoundGetVolume', 'SoundPlay', 'SoundSetMute', 'SoundSetVolume'])
    assert.match(ahk(n).caution, /実サウンドデバイス/, n);
  for (const n of ['SysGet', 'SysGetIPAddresses'])
    assert.match(ahk(n).caution, /実システム/, n);
  // 主語の無い空虚な理由が対象ファミリーに残っていないこと。
  for (const n of ['MonitorGet', 'SoundPlay', 'SysGet'])
    assert.doesNotMatch(ahk(n).caution, /^未対応：操作を前提とするため未対応です。$/, n);
});
