import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import "../js/types/python/advanced-engine.js";

// バッチ107 クラスタB（第35試行 G-02 送り事項）：バッチ106是正群の
// 生き残り変異 M106-1〜M106-5b に対応する正本挙動を、リポジトリ内
// テストで固定する。製品挙動は変えない（テスト追加のみ）。
// 正本記述は第35試行 g01 レーン報告書 §5.2／§2／§3。期待値は全て
// 実 CPython 3.12.3 の実走出力と、処置前ツリー（18a8ddc）での
// 実エンジン実測の双方で突合済み（2026-12-07、fix107-b 証跡）。
// アプリのエラー文面は独自の日本語文面のため、エラー種別
// （IndexError／TypeError の接頭辞）で固定する（g01 §2 の裁定どおり
// 文面差は種別乖離ではない）。

const py = getDefinition("python");
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outTexts = (r) => (r.paths || []).flatMap((p) => (p.outputs || []).map((o) => o.text));
const allText = (r) => JSON.stringify(r);
const single = async (code, expect) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code + "\n" + allText(r));
  assert.deepEqual(outTexts(r), Array.isArray(expect) ? expect : [expect], code);
};
const singleErr = async (code, kind) => {
  const r = await run(code);
  assert.equal(r.paths.length, 1, code + "\n" + allText(r));
  const err = r.paths[0].error;
  assert.ok(err, code + "\n" + allText(r));
  assert.ok(
    String(err.message).includes(kind),
    `${code}\n期待: ${kind} を含む\n実際: ${err.message}`,
  );
  assert.deepEqual(outTexts(r), [], code);
};

// ---- M106-1：bisect の hi 超過形は IndexError（CPython: IndexError） ----
test("fix107-b M106-1 bisect_left hi=100 は IndexError", async () => {
  await singleErr("import bisect\nprint(bisect.bisect_left([1, 2, 3], 2, 0, 100))", "IndexError");
});
test("fix107-b M106-1 bisect_right hi=100 は IndexError", async () => {
  await singleErr("import bisect\nprint(bisect.bisect_right([1, 2, 3], 2, 0, 100))", "IndexError");
});
test("fix107-b M106-1 bisect hi=100 は IndexError", async () => {
  await singleErr("import bisect\nprint(bisect.bisect([1, 2, 3], 2, 0, 100))", "IndexError");
});
test("fix107-b M106-1 insort hi=100 は IndexError", async () => {
  await singleErr("import bisect\na = [1, 2, 3]\nbisect.insort(a, 2, 0, 100)\nprint(a)", "IndexError");
});

// ---- M106-2：bisect の hi=-1 センチネル形（CPython: left=1／right=2） ----
test("fix107-b M106-2 bisect_left hi=-1 は 1", async () => {
  await single("import bisect\nprint(bisect.bisect_left([1, 2, 3], 2, 0, -1))", "1");
});
test("fix107-b M106-2 bisect_right hi=-1 は 2", async () => {
  await single("import bisect\nprint(bisect.bisect_right([1, 2, 3], 2, 0, -1))", "2");
});
test("fix107-b M106-2 bisect_left hi=-2 は 0／insort hi=-1 は位置1へ挿入", async () => {
  await single("import bisect\nprint(bisect.bisect_left([1, 2, 3], 2, 0, -2))", "0");
  await single("import bisect\na = [1, 2, 3]\nbisect.insort(a, 2, 0, -1)\nprint(a)", "[1, 2, 2, 3]");
});

// ---- M106-3：bisect の float 範囲は TypeError ----
test("fix107-b M106-3 bisect_left hi=2.5 は TypeError", async () => {
  await singleErr("import bisect\nprint(bisect.bisect_left([1, 2, 3], 2, 0, 2.5))", "TypeError");
});
test("fix107-b M106-3 bisect_right hi=2.5／lo=0.5 は TypeError", async () => {
  await singleErr("import bisect\nprint(bisect.bisect_right([1, 2, 3], 2, 0, 2.5))", "TypeError");
  await singleErr("import bisect\nprint(bisect.bisect_left([1, 2, 3], 2, 0.5))", "TypeError");
});

// ---- M106-4：正確整数の等値（PY-BIGCMP-01 境界形） ----
test("fix107-b M106-4 10**30 と 1e30 は等しくない（< のみ真）", async () => {
  await single("print(10**30 == 1e30)\nprint(10**30 < 1e30)\nprint(10**30 > 1e30)", [
    "False",
    "True",
    "False",
  ]);
});
test("fix107-b M106-4 2^53／2^61／2^64 の±1 の等号・大小", async () => {
  const code = [
    "print(2**53-1 == float(2**53-1))", // True（正確に表せる）
    "print(2**53 == float(2**53))", // True（正確に表せる）
    "print(2**53+1 == float(2**53+1))", // False
    "print(2**53+1 > float(2**53+1))", // True
    "print(2**61-1 == float(2**61-1))", // False
    "print(2**61-1 < float(2**61-1))", // True
    "print(2**61+1 == float(2**61+1))", // False
    "print(2**61+1 > float(2**61+1))", // True
    "print(2**64-1 == float(2**64-1))", // False
    "print(2**64-1 < float(2**64-1))", // True
    "print(2**64+1 == float(2**64+1))", // False
    "print(2**64+1 > float(2**64+1))", // True
    "print(2**100 == float(2**100))", // True（正確に表せる）
    "print(9007199254740993 == 9007199254740992.0)", // False
  ].join("\n");
  await single(code, [
    "True", "True", "False", "True", "False", "True", "False",
    "True", "False", "True", "False", "True", "True", "False",
  ]);
});
test("fix107-b M106-4 min/max/sorted の正確整数順序", async () => {
  const code = [
    "print(min(10**30, 1e30))",
    "print(max(2**53+1, float(2**53+1)))",
    "print(sorted([1e30, 10**30]))",
    "print(min(2**61-1, float(2**61-1)))",
    "print(sorted([2**61-1, float(2**61-1)]))",
  ].join("\n");
  await single(code, [
    "1000000000000000000000000000000",
    "9007199254740993",
    "[1000000000000000000000000000000, 1e+30]",
    "2305843009213693951",
    "[2305843009213693951, 2.305843009213694e+18]",
  ]);
});
test("fix107-b M106-4 dict/set/in 経由の等値（int↔float は引けない）", async () => {
  const code = [
    "print(10**30 in [1e30])",
    "print(1e30 in [10**30])",
    "print({10**30: 'x'}.get(1e30))",
    "print({1e30: 'y'}.get(10**30))",
    "print(10**30 in {1e30})",
    "print(1e30 in {10**30})",
  ].join("\n");
  await single(code, ["False", "False", "None", "None", "False", "False"]);
});

// ---- M106-5：dict／set の KeyError の e.args は具体タプル（keyErr106） ----
test("fix107-b M106-5 dict 添字の KeyError e.args は ('k',)", async () => {
  await single(
    "try:\n    {}['k']\nexcept KeyError as e:\n    print(e.args)\n    print(repr(e))",
    ["('k',)", "KeyError('k')"],
  );
});
test("fix107-b M106-5 del／pop の KeyError e.args は ('k',)", async () => {
  await single(
    "d = {'a': 1}\ntry:\n    del d['k']\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
  await single(
    "d = {'a': 1}\ntry:\n    d.pop('k')\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
});
test("fix107-b M106-5 set.remove の KeyError e.args は ('k',)／数値キーは (5,)", async () => {
  await single(
    "try:\n    {1, 2}.remove('k')\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
  await single(
    "try:\n    {}[5]\nexcept KeyError as e:\n    print(e.args)",
    "(5,)",
  );
});

// ---- M106-5b：impl モジュール側（collections 系）の KeyError e.args（ctx.keyErr） ----
test("fix107-b M106-5b OrderedDict の KeyError e.args は ('k',)", async () => {
  await single(
    "from collections import OrderedDict\ntry:\n    OrderedDict()['k']\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
  await single(
    "from collections import OrderedDict\ntry:\n    OrderedDict().pop('k')\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
  await single(
    "from collections import OrderedDict\nd = OrderedDict()\ntry:\n    del d['k']\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
});
test("fix107-b M106-5b UserDict／ChainMap の KeyError e.args は ('k',)", async () => {
  await single(
    "from collections import UserDict\ntry:\n    UserDict()['k']\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
  await single(
    "from collections import ChainMap\ntry:\n    ChainMap()['k']\nexcept KeyError as e:\n    print(e.args)",
    "('k',)",
  );
});

// ---- PY-BIGHASH-01：hash 縮約の境界形（正確値で返る形のみ固定する） ----
// CPython の int ハッシュは 2^61-1 を法とする縮約。2^61／2^64 境界は
// 実 CPython 3.12.3 とアプリ実測が一致した正確値で固定する。
// hash(2**53)／hash(10**30)／hash(1e30) 等は精度残余として正直な
// 未確定（「実行時に決まる：ハッシュ値」）が現行の正本挙動であり、
// 正確値では固定しない（統合報告書106 §6 の精度残余）。
test("fix107-b BIGHASH 2^61／2^64 境界の hash 縮約値", async () => {
  const code = [
    "print(hash(2**53-1))",
    "print(hash(2**61-1))",
    "print(hash(2**61))",
    "print(hash(2**61+1))",
    "print(hash(2**64-1))",
    "print(hash(2**64))",
    "print(hash(2**64+1))",
    "print(hash(2**100))",
  ].join("\n");
  await single(code, [
    "9007199254740991",
    "0",
    "1",
    "2",
    "7",
    "8",
    "9",
    "549755813888",
  ]);
});
test("fix107-b BIGHASH 負数の hash（-1 は -2 へ寄せる規則を含む）", async () => {
  await single("print(hash(-1))\nprint(hash(-(2**61)))\nprint(hash(-(2**61)-1))", [
    "-2",
    "-2",
    "-2",
  ]);
});
test("fix107-b BIGHASH int/float の hash 一致と dict 引きの一貫性", async () => {
  await single("print(hash(2))\nprint(hash(2.0))\nprint({2: 'i'}.get(2.0))", [
    "2",
    "2",
    "i",
  ]);
});
