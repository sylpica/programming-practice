/* 修正バッチ115 len1555 レーン（RG-1555／捏造方向7形＋LOSS 6形）の
 * 回帰テスト。期待値はいずれも実 CPython 3.12.3 の世界列挙（前文 SU の
 * 世界：x∈{1,2,3}（s={1,2,3} の pop）、u∈{1,2,3,5,9}（入力サンプル））
 * を新規実走して取得したもので、アプリ出力・既存テストからは作っていない。
 * M27 だけは標本オラクル {0,2} と実 CPython の全世界列挙が食い違う
 * （u=7 の世界で合計1が到達可能だが標本 SAMP=(1,2,3,5,9) に 7 が無い）
 * ため、テストでは実 CPython の全世界側の値 {0,1,2} を期待値とし、
 * その旨をテスト名に明記する。M24 は3値基数（{1,2,3}）で2値帰着が
 * できない存続形のため、ベース挙動 {0,1}（世界2の喪失のみ・捏造なし）
 * を現状固定として記録する。
 * ※M24 の現状固定はバッチ117で解消され、是正後形 {0,1,2} へ更新した
 * （裁定経緯は M24 テスト内のコメントと work/fix117/len117-report.md）。
 *
 * 是正機構（いずれも js/types/python/engine.js 内）：
 * - 中継集合の基数注記は、変更系メソッド呼び出しが無い場合に限り
 *   合同検査の対象とする（__relayMut115 による鮮度ゲート。M04／M07）。
 * - boolop 合成値へ肢の関係注記リスト（__relEqList115）を伝播し、
 *   and 成立／or 不成立の分岐で各肢の制約を登録する（M09）。
 * - relCons111 の合同検査に等値要求の推移閉包（合同クラス）検査を
 *   追加する（M23）。
 * - dictSetIndet94 が同一キーへの書込み（エントリ集合不変）を記録し
 *   （__wrIdent115）、dictCardRelAmb113 の書込み曖昧ガードから外す（M15）。
 * - 星型複数対の基数注記 dictCardMulti115＋選言注記 __relAnyEq115
 *   （同一選言命題への主張一致検査つき。M14／M18／M19／M21／M22／M27）。
 * - 削除後の基数関係注記 dictDelRel115（M16）。
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import '../js/types/python/advanced-engine.js';

const py = getDefinition('python');
const PRE = "s = {1, 2, 3}\nx = s.pop()\nu = int(input())\n";
const PREW = PRE + "w = int(input())\n";

async function worlds(code, pre) {
  const r = await py.simulate((pre || PRE) + code, structuredClone(py.model.defaults));
  const s = (r.paths || []).map((p) => (p.error ? 'ERR:' + String(p.error.message || p.error).split('：')[0].split(':')[0] : p.outputs.map((o) => o.text).join('\n'))).sort();
  return [...new Set(s)].sort();
}

/* ---- 捏造方向7形のうち解消した6形 ---- */

test('M04: 集合リテラルの len 再呼出が相関する（中継集合・変更なし）', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x, u}) == 1 else 0) + (1 if len({x, u}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('M07: 集合変数の len 再呼出が相関する（中継集合・変更なし）', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\nprint((1 if len(t) == 1 else 0) + (1 if len(t) == 1 else 0))"),
    ['0', '2'],
  );
});

test('M25保持: 中継集合への add を挟むと注記は古くなり合同検査に使わない', async () => {
  assert.deepEqual(
    await worlds("t = {x, u}\na = (1 if len(t) == 1 else 0)\nt.add(9)\nprint(a + (1 if len(t) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

test('M09: and 表面の len==1 と len==2 は同時成立しない', async () => {
  assert.deepEqual(
    await worlds("print(1 if (len({x: 1, u: 2}) == 1 and len({x: 1, u: 2}) == 2) else 0)"),
    ['0'],
  );
});

test('M09対照: or 表面の不成立側は両肢の不一致を登録する', async () => {
  assert.deepEqual(
    await worlds("print(1 if (len({x: 1, u: 2}) == 1 or len({x: 1, u: 2}) == 1) else 0)"),
    ['0', '1'],
  );
});

test('M15: 同一キーへの setitem は基数を変えず相関が保持される', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd[u] = 9\nprint(a + (1 if len(d) == 1 else 0))"),
    ['0', '2'],
  );
});

test('M16: pop(格納キー) 後の基数は削除キーと残存キーの等値へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd.pop(x)\nprint(a + (1 if len(d) == 1 else 0))"),
    ['1'],
  );
});

test('M23: 再代入で別 dict へ差し替えても推移的な等値矛盾を落とす', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd = {u: 1, 5: 2}\nprint(a + (1 if len(d) == 1 else 0))"),
    ['0', '1'],
  );
});

test('M27: 第2 dict の基数は星型対の選言へ帰着する（実 CPython 全世界では u=7 で合計1が到達可能なため {0,1,2}。標本オラクル {0,2} との差は標本外世界のみ）', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 3, u: 4, 7: 5}) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

/* ---- LOSS のみ6形のうち解消した5形（星型複数対の基数注記） ---- */

test('M14: 具体キー追加後の基数が星型対へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd[9] = 3\nprint(a + (1 if len(d) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

test('M18: update 後の基数が星型対へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd.update({9: 9})\nprint(a + (1 if len(d) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

test('M19: 変更が両観測の前でも基数の選言が相関する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\nd[9] = 3\nprint((1 if len(d) == 2 else 0) + (1 if len(d) == 2 else 0))"),
    ['0', '2'],
  );
});

test('M21: 追加2回後の基数が星型対へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd[9] = 3\nd[8] = 4\nprint(a + (1 if len(d) == 3 else 0))"),
    ['0', '1', '2'],
  );
});

test('M22: 別名経由の変更でも基数が星型対へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\ne = d\na = (1 if len(d) == 1 else 0)\ne[9] = 3\nprint(a + (1 if len(d) == 2 else 0))"),
    ['0', '1', '2'],
  );
});

/* ---- 未解消形の現状固定（捏造方向への遷移が無いことの固定） ---- */

test('M24（バッチ117で解消・是正後形へ更新）: 原子キー追加後の3値基数を分割格子注記で保持し、全世界が一致する', async () => {
  /* バッチ117 len117 レーンの裁定経緯：本ピンはバッチ115時点で「キー集合
   * {x,u,w} の未確定対が三角形をなし基数が真に3値 {1,2,3} となり、現行の
   * 2値注記の表現力を超える」障壁により存続形 {0,1}（世界2の喪失のみ）を
   * 現状固定していた。バッチ117で基数の可能値集合を運ぶ分割格子注記
   * （lenParts117／__symLenGen117、engine.js 内）を導入し、等値分割ごとに
   * 基数を厳密に数えることで障壁を解消した。是正後は実 CPython 3.12.3 の
   * 標本世界列挙 {0,1,2} と完全一致するため、ピンを立てた本テストを
   * 確認のうえ是正後形へ更新する（経緯の正本は
   * work/fix117/len117-report.md） */
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2}\na = (1 if len(d) == 1 else 0)\nd[w] = 3\nprint(a + (1 if len(d) == 2 else 0))", PREW),
    ['0', '1', '2'],
  );
});

test('V-del-conc: 具体キー pop 後の基数は削除キーとの対を含む星型選言へ帰着する', async () => {
  assert.deepEqual(
    await worlds("d = {x: 1, u: 2, 9: 3}\na = (1 if len(d) == 2 else 0)\nd.pop(9)\nprint(a + (1 if len(d) == 2 else 0))"),
    ['1'],
  );
});

/* ---- RG-1543 解消保持 ---- */

test('RG-1543保持 E12: dict リテラルの len 再呼出', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 1 else 0))"),
    ['0', '2'],
  );
});

test('RG-1543保持 F10: len==1 と len==2 の同時成立なし', async () => {
  assert.deepEqual(
    await worlds("print((1 if len({x: 1, u: 2}) == 1 else 0) + (1 if len({x: 1, u: 2}) == 2 else 0))"),
    ['1'],
  );
});
