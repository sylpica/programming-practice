/* 修正バッチ185 変異ピンテスト（グラフ機能バッチ／変異ピンレーン）。
 *
 * §A maybeGone98 台帳複写引き継ぎピン（必須作業）:
 * 修正バッチ181で是正した maybeGone98 の台帳複写引き継ぎ5箇所
 * （{*s} 集合リテラル／set()／list()・tuple()／sorted()／frozenset() の
 * 各 __popTaint 複写）について、記録工程183 §1／184 §1 で
 * 「5箇所一括無効化変異が SURVIVED（fix181＋fix177 の239件で fail 0）」
 * と確定した検出ピン欠落への回帰ピン。
 * 機構: pop 残余集合への未確定引数 discard(u) は、候補のどれかと
 * 一致する世界でその要素が消えるため台帳へ maybeGone98 を残す
 * （バッチ98）。この記録が唯一の遮断要因になる形（候補・追加が
 * 全て具体値）では、複写で記録が落ちると popTaintDeterminedSet が
 * 確定集合を再構成し、到達可能なはずの別世界（u が残余要素と一致
 * して要素数が1つ減る世界）が提示から落ちる（LOSS）。
 * 真値: 実 CPython  semantics の全世界列挙による。
 *   discard形: pop後の残余は2要素。u がその1つと一致すれば
 *   discard で1要素減り len は 1、一致しなければ 2。
 *   discard+add(5)形: 5 は元の集合に無いため、len は 2／3。
 * kind 'safe'（rg1662 と同作法）: 具体提示は全て到達可能真値であり、
 * 未確定提示があるか真値が全列挙されていること。変異時は提示が
 * 単一の具体値（'2'／'3'）へ潰れるため fail する。
 *
 * §B setCrossIndet181 update 部位ピン（裁定作業で追加と裁定）:
 * 部位別変異の実測（work/fix185/ の crossprobe: 閉包2,120＋列挙
 * 2,000 のメソッド該当ケース＋候補家族3種）で、update 部位のみ
 * 提示差分（6件）が実在した。他部位（union／intersection／
 * difference／symmetric_difference）は全測定空間で提示差分0件
 * （冗長カバー実在）ためピンを追加しない裁定（報告書参照）。
 * update の第1ガードは setDeepIndet168 の深部条件を要求するため、
 * トップレベル素 UNK 原子×具体値の交差対（{u, 5}.update({5}) の
 * (u, 5) 対）は setCrossIndet181 だけが毒化へ接続する。バッチ181の
 * 是正提示は未確定であり、変異時は具体値（True／False）へ戻る。
 * kind 'undet': 提示が全て未確定提示であること（バッチ181で確定した
 * 精度代償を含む是正提示そのもののピン）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errKind = (e) => 'ERR:' + String((e && e.message) || e).split(/[：:]/)[0];
const presented = (r) => {
  const vals = (r.paths || []).map((p) => (p.error
    ? errKind(p.error)
    : (p.outputs || []).filter((o) => o.channel === 'print').map((o) => o.text).join('|')));
  if (r.error) vals.push('TOPERR:' + String(r.error.message || r.error));
  return [...new Set(vals)].sort();
};
const isUndet = (s) => s.includes('実行時に決まる') || s.includes('省略します');

const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\nw = int(input())\n";

const MG_COPIES = [
  { route: 'star', make: 't = {*s}\n' },
  { route: 'set', make: 't = set(s)\n' },
  { route: 'list', make: 't = list(s)\n' },
  { route: 'tuple', make: 't = tuple(s)\n' },
  { route: 'sorted', make: 't = sorted(s)\n' },
  { route: 'frozenset', make: 't = frozenset(s)\n' },
];
const MG_SOURCES = [
  { src: 'discardU', body: "s.discard(u)\n", truth: ['1', '2'] },
  { src: 'discardU-add5', body: "s.discard(u)\ns.add(5)\n", truth: ['2', '3'] },
];
for (const s of MG_SOURCES) {
  for (const c of MG_COPIES) {
    test(`fix185 maybeGone98 copy ${s.src} via ${c.route} len`, async () => {
      const code = PRE + s.body + c.make + "print(len(t))\n";
      const pres = presented(await run(code));
      const det = pres.filter((v) => !isUndet(v));
      for (const v of det) assert.ok(s.truth.includes(v), `到達不能な提示 ${v} (提示=${JSON.stringify(pres)}, 真値=${JSON.stringify(s.truth)})`);
      const missing = s.truth.filter((v) => !det.includes(v));
      assert.ok(pres.some(isUndet) || missing.length === 0, `LOSS 残存／maybeGone98 複写落ちの疑い (提示=${JSON.stringify(pres)}, 欠落=${JSON.stringify(missing)})`);
    });
  }
}

const UPD_RECEIVERS = ['{u, 5}', '{w, 5}', '{u, w, 5}'];
const UPD_CONSUMERS = [
  { name: 'bool', code: "print(bool(t))\n" },
  { name: 'eqempty', code: "print(t == set())\n" },
  { name: 'in5', code: "print(5 in t)\n" },
];
for (const recv of UPD_RECEIVERS) {
  for (const cons of UPD_CONSUMERS) {
    test(`fix185 setCross update ${recv} ${cons.name} undet-pin`, async () => {
      const code = PRE + `s2 = ${recv}\ns2.update({5})\nt = s2\n` + cons.code;
      const pres = presented(await run(code));
      assert.ok(pres.length > 0, '提示が空');
      assert.ok(pres.every(isUndet), `setCrossIndet181 update 接続落ちの疑い: 提示が未確定でない (提示=${JSON.stringify(pres)})`);
    });
  }
}
