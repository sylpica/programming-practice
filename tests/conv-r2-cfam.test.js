// 収束判定ラウンド2（CFAMレーン：C／C++／C#）の回帰テスト。
// 期待値はすべて実ランタイム（g++ 13.3.0／.NET SDK 8.0.428）の実走で
// 採取した一次情報に基づく。
// CFAM-1: using namespace std::placeholders; ／ using std::placeholders::_N;
//   が黙って無効で、裸の _N が「未定義の名前」になる虚偽原因停止だった。
// CFAM-2: TimeSpan.From* が倍精度ミリ秒経由で Ticks 未確定化し、
//   Equals／Compare／加算まで実 .NET とずれていた（厳密ティック統一）。
//   あわせて FromTicks の安全整数と DateTime.TimeOfDay の正確ティック。
// CFAM-3: 古典アルゴリズムの比較子・述語つき形式が汎用の arity 失敗
//   （「引数の数が違います」）という虚偽原因で止まっていた。sort 等の
//   先例と同じ「比較関数や演算を指定する形式は未対応です」で止める。
// CFAM-4: F5（未宣言変数へのメソッド呼び出しの誤帰属）の再裁定ピン。
//   未宣言であることが真の原因のケースは NameError で止まること。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";

const run = async (lang, code) => {
  const d = getDefinition(lang);
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean)
    .map((e) => (typeof e === "string" ? e : `${e.category}:${e.message}`));
const outputs = (r) => (r.paths || []).flatMap((p) => p.outputs.map((o) => o.text));
const expectOut = async (lang, code, expected) => {
  const r = await run(lang, code);
  assert.deepEqual(errors(r), [], `${code} -> errors`);
  assert.deepEqual(outputs(r), expected, code);
};
const expectErr = async (lang, code, pattern) => {
  const r = await run(lang, code);
  const es = errors(r);
  assert.ok(es.some((e) => pattern.test(e)), `${code} -> ${JSON.stringify(es)} (expected ${pattern})`);
};

const CPP_H = "#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n";
const CPP_T = "\n return 0;\n}";
const cpp = (body) => CPP_H + body + CPP_T;
const cs = (body) => `using System;\nclass Program {\n static void Main() {\n${body}\n }\n}`;

/* ---------------- CFAM-1: placeholders の using 指令 ---------------- */

test("CFAM-1: using namespace std::placeholders で裸の _1 が使える", async () => {
  await expectOut("cpp",
    "#include <bits/stdc++.h>\nusing namespace std;\nusing namespace std::placeholders;\nint main() { auto f = bind(plus<int>(), _1, 10); cout << f(5); return 0; }",
    ["15"]);
});

test("CFAM-1: using std::placeholders::_2 はその番号だけを導入する", async () => {
  const head = "#include <bits/stdc++.h>\nusing namespace std;\nusing std::placeholders::_2;\nint main() { ";
  await expectOut("cpp", head + "auto f = bind(minus<int>(), _2, 3); cout << f(100, 10); return 0; }", ["7"]);
  await expectErr("cpp", head + "auto f = bind(minus<int>(), _1, 3); cout << f(100, 10); return 0; }",
    /未定義の名前：_1/);
});

test("CFAM-1: _N を変数宣言している場合は宣言が優先される", async () => {
  await expectOut("cpp",
    "#include <bits/stdc++.h>\nusing namespace std;\nusing namespace std::placeholders;\nint main() { int _1 = 42; cout << _1; return 0; }",
    ["42"]);
});

test("CFAM-1: using が無い裸の _1 は従来どおり未定義（実 C++ でもエラー）", async () => {
  await expectErr("cpp",
    cpp("auto f = bind(plus<int>(), _1, 10); cout << f(5);"),
    /未定義の名前：_1/);
});

/* ---------------- CFAM-2: TimeSpan の厳密ティック ---------------- */

test("CFAM-2: From* は double 積のゼロ方向切り捨てでティック化する", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(TimeSpan.FromSeconds(0.0000001).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(0.00000019).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(0.29999999999).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(-0.00000015).Ticks);
    Console.WriteLine(TimeSpan.FromMilliseconds(100).Ticks);
    Console.WriteLine(TimeSpan.FromMinutes(1.5).Ticks);`),
    ["1", "1", "2999999", "-1", "1000000", "900000000"]);
});

test("CFAM-2: From* 由来の値の Equals／Compare／==／加算が実 .NET と一致する", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(TimeSpan.FromSeconds(0.0000001) == TimeSpan.FromTicks(1));
    Console.WriteLine(TimeSpan.FromSeconds(0.0000001).Equals(TimeSpan.FromTicks(1)));
    Console.WriteLine(TimeSpan.Compare(TimeSpan.FromSeconds(0.0000001), TimeSpan.FromTicks(1)));
    Console.WriteLine((TimeSpan.FromSeconds(0.0000001) + TimeSpan.FromSeconds(0.0000001)).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(0.0000001) < TimeSpan.FromTicks(2));`),
    ["True", "True", "0", "2", "True"]);
});

test("CFAM-2: FromTicks の安全整数と境界（MaxValue 飽和・Overflow）", async () => {
  await expectOut("csharp", cs(`
    Console.WriteLine(TimeSpan.FromTicks(3).Ticks);
    Console.WriteLine(TimeSpan.FromTicks(29).Ticks);
    Console.WriteLine(TimeSpan.FromDays(10675199.116730064).Ticks);
    Console.WriteLine(TimeSpan.FromSeconds(922337203685.4775807).Ticks);`),
    ["3", "29", "9223372036854775807", "9223372036854775807"]);
  await expectErr("csharp", cs("Console.WriteLine(TimeSpan.FromSeconds(922337203686).Ticks);"),
    /OverflowException/);
  await expectErr("csharp", cs("Console.WriteLine(TimeSpan.FromDays(10675199.12).Ticks);"),
    /OverflowException/);
});

test("CFAM-2: DateTime.TimeOfDay がサブミリ秒のティックを保持する", async () => {
  await expectOut("csharp", cs(`
    DateTime d = DateTime.Parse("2026-01-01 00:00:00.0000001");
    Console.WriteLine(d.TimeOfDay.Ticks);`),
    ["1"]);
});

/* ---------------- CFAM-3: 比較子・述語つき形式の名指し停止 ---------------- */

const NO_COMP = /比較関数や演算を指定する形式は未対応です/;

test("CFAM-3: 比較子つき形式は arity 失敗ではなく未対応で止まる", async () => {
  await expectErr("cpp", cpp("cout << min(3, 7, greater<int>());"), NO_COMP);
  await expectErr("cpp", cpp("vector<int> v{1,2,3}; auto it = lower_bound(v.begin(), v.end(), 2, less<int>());"), NO_COMP);
  await expectErr("cpp", cpp("vector<int> a{1,2}, b{2,3}, o(4); set_union(a.begin(), a.end(), b.begin(), b.end(), o.begin(), less<int>());"), NO_COMP);
  await expectErr("cpp", cpp("vector<int> v{1,2,3}; cout << reduce(v.begin(), v.end(), 0, plus<int>());"), NO_COMP);
  await expectErr("cpp", cpp("vector<int> v{3,1,2}; make_heap(v.begin(), v.end(), less<int>());"), NO_COMP);
});

test("CFAM-3: equal の述語形は未対応、二範囲形は動作する", async () => {
  await expectErr("cpp", cpp("vector<int> a{1,2,3}, b{1,2,3}; cout << equal(a.begin(), a.end(), b.begin(), equal_to<int>());"), NO_COMP);
  await expectErr("cpp", cpp("vector<int> a{1,2,3}, b{1,2,3}; cout << equal(a.begin(), a.end(), b.begin(), b.end(), equal_to<int>());"), NO_COMP);
  await expectOut("cpp", cpp("vector<int> a{1,2,3}, b{1,2,3}; cout << equal(a.begin(), a.end(), b.begin(), b.end());"), ["1"]);
});

test("CFAM-3: mismatch の二範囲形は組み合わせ未対応、基本形は動作する", async () => {
  await expectErr("cpp", cpp("vector<int> a{1,2,3}, b{1,9,3}; auto p = mismatch(a.begin(), a.end(), b.begin(), b.end());"),
    /mismatch の引数の組み合わせが未対応の形式です/);
  await expectOut("cpp", cpp("vector<int> a{1,2,3}, b{1,9,3}; auto p = mismatch(a.begin(), a.end(), b.begin()); cout << *p.first << \" \" << *p.second;"),
    ["2 9"]);
});

test("CFAM-3: 基本形は従来どおり動作する", async () => {
  await expectOut("cpp", cpp("vector<int> v{3,1,2}; cout << *min_element(v.begin(), v.end()) << \" \" << *max_element(v.begin(), v.end()) << \" \" << min(3, 7) << \" \" << clamp(15, 0, 10);"),
    ["1 3 3 10"]);
});

/* ---------------- CFAM-4: F5 再裁定のピン ---------------- */

test("CFAM-4: 未宣言変数へのメソッド呼び出しは NameError（F5 再現せず）", async () => {
  await expectErr("cpp", "int main() { v.push_back(1); return 0; }", /未定義の名前：v/);
  await expectErr("cpp", "int main() { cout << s.size(); return 0; }", /未定義の名前：s/);
  await expectErr("cpp", cpp("for (int x : v) cout << x;"), /未定義の名前：v/);
});

test("CFAM-4: 宣言済み変数の未知メソッドは従来の名指し停止のまま", async () => {
  await expectErr("cpp", cpp("vector<int> v; v.nonexistent_method(1);"),
    /この関数は説明に対応していません：v\.nonexistent_method/);
});
