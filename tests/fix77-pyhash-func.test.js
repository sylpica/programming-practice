import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// 修正バッチ77「fix77-pyhash-func」の回帰テスト
// （HASH-FUNC F2-01：set.pop 戻り値変数 x 経由の確定不在の未接続、
//  GF2-G04-03：pop＋二項再代入後の set(list(s)) 等イテラブル経由再構築での
//  台帳喪失）。期待値はすべて実 CPython 3.12.3 の意味論で全分岐不変な
//  事実だけを固定する（pop がどの要素を取るかには依存しない）。
// 是正方式は到達経路行列（発生形3×後続操作32×台帳状態2＝192セル＋
//  検証用2セル）の全セル実測に基づく（証跡はレーン報告参照）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const errors = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const out1 = async (code) => {
  const r = await run(code);
  assert.deepEqual(errors(r), [], code);
  assert.equal(r.paths.length, 1, code);
  return r.paths[0].outputs.map((o) => o.text).join("\n");
};
const REMX = "try:\n    s.remove(x)\n    print('removed')\nexcept KeyError:\n    print('KeyError')";
const REM2 = "try:\n    s.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')";

test("F2-01: pop 戻り値変数への remove は全分岐 KeyError（虚偽成功の是正）", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\n" + REMX), "KeyError");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.discard(x)\n" + REMX), "KeyError");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s-{x}\n" + REMX), "KeyError");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s-{2}\n" + REMX), "KeyError");
  // 別名経由でも同一性で届く
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ny=x\ntry:\n    s.remove(y)\n    print('removed')\nexcept KeyError:\n    print('KeyError')"), "KeyError");
});

test("F2-01: 二重 pop の戻り値2つとも確定不在", async () => {
  const code = "s={1,2,3}\nx=s.pop()\ny=s.pop()\n" + REMX + "\ntry:\n    s.remove(y)\n    print('removedY')\nexcept KeyError:\n    print('KeyErrorY')";
  assert.equal(await out1(code), "KeyError\nKeyErrorY");
});

test("F2-01 弱形: pop 戻り値の in は確定 False、discard は集合を汚染しない", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nprint(x in s)"), "False");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.discard(x)\nprint(len(s), x in s)"), "2 False");
  // 無関係な集合（候補が重ならない）への in も確定 False
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\nt={7,8,9}\nprint(x in t)"), "False");
});

test("F2-01 弱形: 再追加→remove 後の in は確定 False（P6 形）", async () => {
  const code = "s={1,2,3}\nx=s.pop()\ns=s|{x}\n" + REMX + "\nprint(x in s)";
  assert.equal(await out1(code), "removed\nFalse");
  const code2 = "s={1,2,3}\nx=s.pop()\ns=s.union({x})\n" + REMX + "\nprint(x in s)";
  assert.equal(await out1(code2), "removed\nFalse");
});

test("F2-01 対照: 再追加した pop 戻り値は存在が確定する（^／add／update）", async () => {
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns=s^{x}\n" + REMX), "removed");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(x)\nprint(x in s)\n" + REMX + "\nprint(x in s)"), "True\nremoved\nFalse");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.update({x})\nprint(x in s)"), "True");
});

test("F2-01 弱形: 汚染集合へのメソッド連鎖 difference→union の確定性（P9 形）", async () => {
  const code = "s={1,2,3}\ns.pop()\ns=s.difference({2})\nprint(2 in s)\ns=s.union({2})\nprint(2 in s)\ns.remove(2)\nprint(2 in s)";
  assert.equal(await out1(code), "False\nTrue\nFalse");
});

test("F2-01: copy 経由の pop でも戻り値は確定不在", async () => {
  const code = "s={1,2,3}\nt=s.copy()\nx=t.pop()\ntry:\n    t.remove(x)\n    print('removed')\nexcept KeyError:\n    print('KeyError')\nprint(x in t)";
  assert.equal(await out1(code), "KeyError\nFalse");
});

test("F2-01: 後続操作を経ても pop 戻り値の確定不在が保たれる（行列スポット）", async () => {
  const ops = [
    "s = s & {2, 9}", "s = s.intersection({2, 9})",
    "s = set(s)", "s = set(frozenset(s))", "s = {*s}", "s &= {2, 9}",
    "s.intersection_update({2, 9})", "s = s.copy()",
  ];
  for (const op of ops) {
    assert.equal(await out1("s={1,2,3}\nx=s.pop()\n" + op + "\n" + REMX), "KeyError", op);
    assert.equal(await out1("s={1,2,3}\nx=s.pop()\n" + op + "\nprint(x in s)"), "False", op);
  }
  /* バッチ78（HASH-FUNC F3-03 是正に伴うピン追随）：s = s ^ {2, 9} は
   * 候補値 2 のトグルであり、実 CPython の分岐列挙では x=2 の分岐で
   * 2 が集合へ戻る（x in s の分岐集合は {True, False}）。バッチ77時点
   * の「確定不在」ピンは値ベース再追加カバー未接続時の過少確定を
   * 固定したものであり、F3-03 の是正で分岐依存（未確定）が正しい
   * 形になったため、専用 assertions へ分離する。remove(x) は
   * add(1) の部分カバーと同じ作法（代表パスで進み、所属は未確定） */
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s ^ {2, 9}\nprint(x in s)"), "実行時に決まる：値");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns = s ^ {2, 9}\n" + REMX), "removed");
});

test("GF2-G04-03: pop＋二項再代入後のイテラブル経由再構築でも台帳が保たれる", async () => {
  const base = "s={1,2,3}\nv=s.pop()\ns=s-{2}\n";
  assert.equal(await out1(base + "s=set(list(s))\n" + REM2), "KeyError2");
  assert.equal(await out1(base + "s=set(tuple(s))\n" + REM2), "KeyError2");
  assert.equal(await out1(base + "s=set(sorted(s))\n" + REM2), "KeyError2");
  assert.equal(await out1(base + "t=set(list(s))\ntry:\n    t.remove(2)\n    print('removed2')\nexcept KeyError:\n    print('KeyError2')"), "KeyError2");
  // 対照：set(s) 直接形は従来どおり不変
  assert.equal(await out1(base + "s=set(s)\n" + REM2), "KeyError2");
  // 二重 pop 後の再構築でも pop 戻り値は確定不在
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ny=s.pop()\ns=set(list(s))\n" + REMX), "KeyError");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ny=s.pop()\ns=set(tuple(s))\n" + REMX), "KeyError");
});

test("GF2-G04-03: 汚染（taint）状態からの再構築でも台帳が保たれる", async () => {
  // add(1) の候補接触で未確定化した集合への list 経由再構築
  const code = "s={1,2,3}\nv=s.pop()\ns=s-{2}\ns.add(1)\ns=set(list(s))\n" + REM2 + "\nprint(2 in s)";
  assert.equal(await out1(code), "KeyError2\nFalse");
  // fin-g06fix 是正（検証レーン G-06 検出）：code2 の所属は分岐依存であり
  // 「全分岐不変な事実だけを固定する」という本ファイル冒頭の宣言に従い
  // 未確定表示を固定する。実 CPython 3.12.3 は小さい int 集合のテーブル
  // 配置で決定的に 1 を pop するため True を返すが、これは配置依存の
  // 偶然であり、宣言モデル（pop の選択は未知、UC-PYENGINE-R23-01）では
  // x=1 の分岐だけ True、x=2／3 の分岐は False（分岐シミュレーション
  // 実測）。従来の期待値 "False" は、候補値リテラル add(1) の再追加が
  // pop 台帳へ届かず所属が過少確定していた製品側の同値追随だった。
  const code2 = "s={1,2,3}\nx=s.pop()\ns.add(1)\ns=set(sorted(s))\nprint(x in s)";
  assert.equal(await out1(code2), "実行時に決まる：値");
  // 再構築の経路によらず同じく未確定（set(s) 直接／list 経由）
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns=set(s)\nprint(x in s)"), "実行時に決まる：値");
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns=set(list(s))\nprint(x in s)"), "実行時に決まる：値");
  // 対照（全分岐不変）：候補でない値の add では確定不在のまま
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(9)\ns=set(sorted(s))\nprint(x in s)"), "False");
  // 対照（全分岐不変）：候補を全て値として再追加すれば確定存在
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns.add(2)\ns.add(3)\ns=set(sorted(s))\nprint(x in s)"), "True");
  // 対照（全分岐不変）：再追加したリテラル自体の所属は確定存在
  assert.equal(await out1("s={1,2,3}\nx=s.pop()\ns.add(1)\ns=set(sorted(s))\nprint(1 in s)"), "True");
});
