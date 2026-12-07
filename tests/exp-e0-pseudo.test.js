// EXP-E0-PSEUDO: 擬似言語の完全性スイープ（拡張フェーズ第1ブロック E0）
// 層B（令和8年度FE科目B＋応用情報技術者試験 令和6・7年度 午後問3）で実例が
// 確認できた形の対応化と、層C（対象外リスト）の名指し停止の回帰テスト。
// 根拠の詳細は docs/audit/EXP-E0-PSEUDO.md。
import test from "node:test";
import assert from "node:assert/strict";
import { pseudoDefinition as pseudo } from "../js/types/pseudo/index.js";

const run = (code, model) => pseudo.simulate(code, model || { globals: {}, args: [] });

// ---- ずつ減らす（FE 令和8年度 問1、解答例で正解エと確認） ----

test("E0 ずつ減らす：降順に繰り返す", () => {
  const r = run("整数型: total ← 0\nfor (i を 10 から 1 まで 3 ずつ減らす)\n  total ← total + i\nendfor");
  assert.equal(r.error, undefined);
  assert.equal(r.paths[0].vars.total, 10 + 7 + 4 + 1);
  const empty = run("整数型: total ← 0\nfor (i を 1 から 5 まで 1 ずつ減らす)\n  total ← total + 1\nendfor");
  assert.equal(empty.paths[0].vars.total, 0);
});

test("E0 ずつ減らす：令和8年度 問1 のプログラム（正解エを当てはめた形）", () => {
  const r = run(`整数型の配列: data ← {1, 2, 3, 4, 5, 6, 7, 8, 9}
整数型: top, i
整数型: len ← dataの要素数
top ← data[len]
for (i を len から 2 まで 1 ずつ減らす)
  data[i] ← data[i − 1]
endfor
data[1] ← top`);
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].vars.data, [9, 1, 2, 3, 4, 5, 6, 7, 8]);
});

// ---- かつ（AP 令和7年度春期 図7・令和6年度春期 図2） ----

test("E0 かつ：日本語条件句をつなぐ（AP 令和7年度春期 図7 の条件）", () => {
  const r = run(`整数型の二次元配列: direction ← {{1, 0}, {0, −1}, {−1, 0}, {0, 1}}
整数型の配列: space ← {2, 2}
整数型: i ← 1
整数型: board_size ← 3
論理型: ok ← false
if ((space[1] + direction[i][1] が 1 以上) かつ (space[1] + direction[i][1] が board_size 以下) かつ (space[2] + direction[i][2] が 1 以上) かつ (space[2] + direction[i][2] が board_size 以下))
  ok ← true
endif`);
  assert.equal(r.error, undefined);
  assert.equal(r.paths[0].vars.ok, true);
});

test("E0 かつ：and と同じ短絡評価（左が偽なら右の 0 除算を評価しない）", () => {
  const r = run("整数型: x ← 0\n論理型: b ← (x が 1 以上) かつ (10 ÷ x = 0)");
  assert.equal(r.error, undefined);
  assert.equal(r.paths[0].error, undefined);
  assert.equal(r.paths[0].vars.b, false);
});

test("E0 または：実例未確認のため未対応のまま（エラーになる）", () => {
  const r = run("整数型: x ← 5\n論理型: b ← (x が 1 以上) または (x が 9 以下)");
  assert.ok(r.error || (r.paths.length && r.paths[0].error));
});

// ---- が 未定義（FE 令和8年度 問4） ----

test("E0 が未定義：令和8年度 問4 orderList（解答エを当てはめた形）", () => {
  const r = run(`大域: 整数型の配列: dataList ← {10, 30, 20, 40, 未定義の値}
大域: 整数型の配列: pointerList ← {3, 4, 2, 未定義の値, 未定義の値}
○整数型の配列: orderList()
  整数型: i, p ← 1
  整数型の配列: linearList ← {}
  for (i を 1 から dataListの要素数 まで 1 ずつ増やす)
    linearListの末尾 に dataList[p]の値 を追加する
    if (pointerList[p] が 未定義)
      繰返し処理を終了する
    endif
    p ← pointerList[p]
  endfor
  return linearList
整数型の配列: result ← orderList()`);
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].vars.result, [10, 20, 30, 40]);
});

// ---- 未満（AP 令和6年度秋期 図1） ----

test("E0 未満：令和6年度秋期 prime1 のプログラム", () => {
  const r = run(`○整数型の配列: prime1(整数型: N)
  整数型の配列: primes ← {}
  論理型: isPrime
  整数型: d ← 2
  整数型: t
  while (d が N 以下)
    isPrime ← true
    t ← 2
    while (t が d 未満)
      if (d mod t が 0 と等しい)
        isPrime ← false
      endif
      t ← t + 1
    endwhile
    if (isPrime が true と等しい)
      primes の末尾に d の値を追加する
    endif
    d ← d + 1
  endwhile
  return primes
整数型の配列: result ← prime1(10)`);
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].vars.result, [2, 3, 5, 7]);
});

// ---- が＋値（AP 令和6年度春期 図2） ----

test("E0 が＋値：接尾辞なしの等値条件（AP 令和6年度春期 図2 の形）", () => {
  const r = run(`整数型の配列: done ← {0, 1, 0}
整数型の配列: dist ← {5, 9, 3}
整数型: minDist ← 9
整数型: k ← 3
論理型: b ← false
if (done[k]が 0 かつ dist[k] が minDist より小さい)
  b ← true
endif`);
  assert.equal(r.error, undefined);
  assert.equal(r.paths[0].vars.b, true);
});

test("E0 が＋値：条件の終わり以外では等値として読まない", () => {
  const r = run("整数型: x ← 3\nif (x が 3 回)\nendif");
  assert.ok(r.error);
  assert.match(r.error.message, /「〜 が 〜」の条件は/);
});

// ---- 所属の句（FE 令和8年度 問5） ----

test("E0 所属の句：令和8年度 問5 oneHotEncoding（解答イを当てはめた形）", () => {
  const r = run(`○整数型配列の配列: oneHotEncoding(文字列型の配列: colors)
  整数型: i, j, k
  文字列型の配列: colorVector ← {}
  整数型の配列: tempVector
  整数型配列の配列: oneHotVector ← {}
  for (i を 1 から colorsの要素数 まで 1 ずつ増やす)
    if (colorVector の要素のいずれにも colors[i]の値 が格納されていない)
      colorVectorの末尾 に colors[i]の値 を追加する
    endif
  endfor
  for (j を 1 から colorsの要素数 まで 1 ずつ増やす)
    tempVector ← {}
    for (k を 1 から colorVectorの要素数 まで 1 ずつ増やす)
      if (colors[j] が colorVector[k] と等しい)
        tempVectorの末尾 に 1 を追加する
      else
        tempVectorの末尾 に 0 を追加する
      endif
    endfor
    oneHotVectorの末尾 に tempVector を追加する
  endfor
  return oneHotVector
整数型配列の配列: result ← oneHotEncoding({"Red", "Green", "Blue", "Red"})`);
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].vars.result, [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 0, 0]]);
});

test("E0 所属の句：真偽と、実行時に決まる値での分岐", () => {
  const yes = run("文字列型の配列: a ← {\"Red\", \"Blue\"}\n論理型: b ← a の要素のいずれかに \"Blue\"の値 が格納されている");
  assert.equal(yes.paths[0].vars.b, true);
  const no = run("文字列型の配列: a ← {\"Red\"}\n論理型: b ← a の要素のいずれかに \"Blue\"の値 が格納されている");
  assert.equal(no.paths[0].vars.b, false);
  const fork = run(`整数型の配列: a ← {1, 2}
整数型: y ← 0
if (a の要素のいずれかに unknownFn() が格納されている)
  y ← 1
else
  y ← 2
endif`);
  assert.equal(fork.paths.length, 2);
  assert.deepEqual(fork.paths.map((p) => p.vars.y).sort(), [1, 2]);
});

test("E0 所属の句：実例に無い組合せは名指しで止める", () => {
  const r = run("整数型の配列: a ← {1}\n論理型: b ← a の要素のいずれかに 1 が格納されていない");
  assert.ok(r.error);
  assert.match(r.error.message, /格納されている/);
});

// ---- 埋込みのカンマ形（AP 令和7年度秋期 図4） ----

test("E0 サイズ指定生成：行と列の間にカンマが入る形", () => {
  const r = run("整数型: s ← 2\n整数型: t ← 3\n整数型の二次元配列: m ← {(s + 1)行, (t + 1)列の 未定義の値}");
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].vars.m, [
    [null, null, null, null],
    [null, null, null, null],
    [null, null, null, null],
  ]);
});

// ---- を出力（AP 令和6年度春期 図4） ----

test("E0 を出力：1つの式の出力（AP 令和6年度春期 図4 の形）", () => {
  const r = run("整数型: GOAL ← 5\n整数型の配列: viaNode ← {3}\n整数型: j ← 1\nGOAL を出力\nviaNode[j]を出力");
  assert.equal(r.error, undefined);
  assert.deepEqual(r.paths[0].outputs.map((o) => o.text), ["5", "3"]);
});

test("E0 を出力：文章の指示行は出力文として名指して止める", () => {
  const r = run("整数型: x ← 1\nゴールの盤面に至る駒の移動方法がない旨のメッセージを出力");
  assert.ok(r.error);
  assert.match(r.error.message, /文章で書かれた出力の指示行には対応していません/);
});

test("E0 出力の案内文が「式 を出力」を含む", () => {
  const r = run("整数型: x ← 1\nx を出力する");
  assert.ok(r.error);
  assert.match(r.error.message, /式 を出力/);
});

test("E0 を出力：「A と B を出力」（する無しの2値形）は実例が無いため単独形として奪わず案内して止める", () => {
  const r = run("整数型: a ← 1\n整数型: b ← 2\na と b を出力");
  assert.ok(r.error);
  assert.equal(r.error.category, "未対応");
  assert.match(r.error.message, /出力文には対応していません/);
});

// ---- 層C：対象外の名指し停止 ----

test("E0 名指し停止：定数宣言・switch・case・クラス定義", () => {
  const cst = run("定数: x ← 1");
  assert.ok(cst.error);
  assert.match(cst.error.message, /定数/);
  const sw = run("整数型: x ← 1\nswitch (x)\n  case 1\nendswitch");
  assert.ok(sw.error);
  assert.match(sw.error.message, /switch／case/);
  const cls = run("クラス Node\n  整数型: v");
  assert.ok(cls.error);
  assert.match(cls.error.message, /クラスを定義する構文は記述形式にありません/);
});

test("E0 名指し停止：++・--・複合代入", () => {
  const pp = run("整数型: x ← 1\nx++");
  assert.ok(pp.error);
  assert.match(pp.error.message, /\+\+/);
  const mm = run("整数型: x ← 1\nx--");
  assert.ok(mm.error);
  assert.match(mm.error.message, /--/);
  const comp = run("整数型: x ← 1\nx +← 2");
  assert.ok(comp.error);
  assert.match(comp.error.message, /複合代入/);
});

test("E0 名指し停止の維持：の値を減らす（実例なし）", () => {
  const r = run("整数型: x ← 5\nxの値を 2 減らす");
  assert.ok(r.error);
  assert.match(r.error.message, /の値を〜減らす/);
});

test("E0 値を増やす：「の値 を」の空白を許容する", () => {
  const r = run("整数型: x ← 1\nxの値 を 2 増やす");
  assert.equal(r.error, undefined);
  assert.equal(r.paths[0].vars.x, 3);
});

// ---- 演算子の優先順位（項目の新設とエンジンの一致） ----

test("E0 優先順位：リファレンス項目があり、エンジンの計算順序と一致する", () => {
  const item = pseudo.reference.find((it) => it.name === "演算子の優先順位");
  assert.ok(item && item.supported);
  assert.equal(run("整数型: x ← 2 + 3 × 4").paths[0].vars.x, 14);
  assert.equal(run("整数型: x ← (2 + 3) × 4").paths[0].vars.x, 20);
  assert.equal(run("整数型: x ← 10 mod 3 × 2").paths[0].vars.x, 2); // mod と × は同順位で左から
  assert.equal(run("論理型: b ← not true or true").paths[0].vars.b, true);
  assert.equal(run("論理型: b ← 1 < 2 and 3 < 4").paths[0].vars.b, true);
});

test("E0 新規項目がリファレンスに存在し、scan が実在項目だけを返す", () => {
  for (const name of ["ずつ減らす", "かつ", "要素のいずれかに格納されている"]) {
    assert.ok(pseudo.reference.some((it) => it.name === name && it.supported), name);
  }
  const code = `整数型の配列: a ← {3, 1}
整数型: total ← 0
for (i を 2 から 1 まで 1 ずつ減らす)
  total ← total + a[i]
endfor
論理型: b ← (total が 1 以上) かつ (a の要素のいずれかに 1 が格納されている)
total を出力`;
  const scanned = pseudo.scan(code);
  const names = new Set(pseudo.reference.map((it) => it.name));
  assert.ok(scanned.every((n) => names.has(n)));
  for (const n of ["ずつ減らす", "かつ", "要素のいずれかに格納されている", "出力する"]) {
    assert.ok(scanned.includes(n), n);
  }
});

// ---- C3 の維持（要素番号は1始まり） ----

test("E0 C3維持：0始まり添字は範囲外として名指しで止まる（AP 令和7年度秋期の0始まり表は問題固有の約束）", () => {
  const r = run("整数型の二次元配列: m ← {{1, 2}, {3, 4}}\n整数型: x ← m[1, 0]");
  assert.ok(r.paths[0].error);
  assert.match(r.paths[0].error.message, /要素番号 0 は範囲外/);
});
