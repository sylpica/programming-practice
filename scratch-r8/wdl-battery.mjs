import { wdl } from "./wdlprobe.mjs";
// [式, 期待値] 期待値は Learn (WDL リファレンス) の規則による。"OBSERVE" は観察のみ。
const cases = [
  // 文字列
  ["substring('hello', 1, 3)", "ell"],
  ["substring('hello', 10)", "ERR:"],           // Learn: 範囲外はエラー
  ["indexOf('hello', 'L')", 2],                  // 大小不区別
  ["lastIndexOf('hello hello', 'hello')", 6],
  ["contains('hello', 'ELL')", false],           // contains は大小区別（非対称仕様）
  ["startsWith('hello', 'HE')", true],
  ["endsWith('hello', 'LO')", true],
  ["replace('aaa', 'a', 'b')", "bbb"],           // 全置換
  ["split('a,b,c', ',')", ["a", "b", "c"]],
  ["join(createArray('a', 'b'), '-')", "a-b"],
  ["trim('  hi  ')", "hi"],
  ["toLower('AbC')", "abc"], ["toUpper('aBc')", "ABC"],
  ["length('')", 0], ["length(createArray(1, 2))", 2],
  ["base64('hello')", "aGVsbG8="],
  ["base64ToString('aGVsbG8=')", "hello"],
  ["string(12.5)", "12.5"], ["string(true)", "true"],
  ["uriComponent('a b&c')", "a%20b%26c"],
  ["uriComponentToString('a%20b')", "a b"],
  // 数学
  ["add(2, 3)", 5], ["sub(5, 2)", 3], ["mul(3, 4)", 12],
  ["div(7, 2)", 3],                              // 整数除算（WDL は整数同士では整数）
  ["div(7.0, 2)", 3.5],
  ["mod(-7, 2)", -1],                             // .NET % は被除数符号
  ["mod(7, -2)", 1],
  ["min(3, 1, 2)", 1], ["max(3, 1, 2)", 3],
  ["range(1, 3)", [1, 2, 3]],
  ["range(5, 0)", []],
  ["int('42')", 42], ["int(3.9)", 3],
  ["float('1.5')", 1.5],
  ["formatNumber(1234.567, '0.00')", "1234.57"],
  ["formatNumber(1234.5, 'C2')", "$1,234.50"],
  // 日付（モデル現在時刻は 2026-01-15T09:00:00Z）
  ["dayOfWeek('2026-01-15T09:00:00Z')", 4],       // 木曜=4（日曜=0）
  ["dayOfMonth('2026-01-15T09:00:00Z')", 15],
  ["dayOfYear('2026-01-15T09:00:00Z')", 15],
  ["startOfDay('2026-01-15T09:00:00Z')", "2026-01-15T00:00:00.0000000Z"],
  ["startOfMonth('2026-01-15T09:00:00Z')", "2026-01-01T00:00:00.0000000Z"],
  ["addDays('2026-01-15T09:00:00Z', 1)", "2026-01-16T09:00:00.0000000Z"],
  ["addToTime('2026-01-15T09:00:00Z', 2, 'Week')", "2026-01-29T09:00:00.0000000Z"],
  ["formatDateTime('2026-01-15T09:00:00Z', 'yyyy-MM-dd')", "2026-01-15"],
  ["ticks('2026-01-15T09:00:00Z')", "OBSERVE"],
  ["getPastTime(1, 'Day')", "2026-01-14T09:00:00.0000000Z"],
  ["getFutureTime(1, 'Day')", "2026-01-16T09:00:00.0000000Z"],
  // 論理・変換
  ["equals(1, '1')", "OBSERVE"],
  ["strongEquals(1, 1.0)", "OBSERVE"],
  ["equals(null, null)", true],
  ["empty('')", true], ["empty(createArray())", true], ["empty('x')", false],
  ["coalesce(null, null, 'z')", "z"],
  ["if(true, 1, div(1, 0))", 1],                  // 遅延評価（選ばれない分岐は評価しない）
  ["if(false, div(1, 0), 2)", 2],
  ["and(true, false)", false], ["or(false, true)", true], ["not(true)", false],
  ["isInt('42')", true], ["isInt('4.2')", false],
  ["isFloat('4.2')", true], ["isFloat('NaN')", "OBSERVE"],
  ["isString('x')", true], ["isArray(createArray())", true], ["isObject(json('{}'))", true],
  ["bool('true')", true], ["bool(1)", true],
  ["less(1, 2)", true], ["greaterOrEquals(2, 2)", true],
  // コレクション
  ["first(createArray(7, 8))", 7],
  ["last(createArray(7, 8))", 8],
  ["first(createArray())", "OBSERVE"],            // 実物はエラー
  ["take(createArray(1, 2, 3), 2)", [1, 2]],
  ["skip(createArray(1, 2, 3), 1)", [2, 3]],
  ["reverse(createArray(1, 2, 3))", [3, 2, 1]],
  ["intersection(createArray(1, 2), createArray(2, 3))", [2]],
  ["union(createArray(1, 2), createArray(2, 3))", [1, 2, 3]],
  ["contains(createArray('a', 'b'), 'A')", "OBSERVE"],
  ["createArray(1, 'a', true)", [1, "a", true]],
  // オブジェクト
  ["addProperty(json('{\"a\":1}'), 'b', 2)", { a: 1, b: 2 }],
  ["removeProperty(json('{\"a\":1,\"b\":2}'), 'b')", { a: 1 }],
  ["setProperty(json('{\"a\":1}'), 'a', 9)", { a: 9 }],
  ["json('{\"a\":1}')", { a: 1 }],
  ["json('not json')", "ERR:"],
];
let bad = 0, obs = 0;
for (const [expr, exp] of cases) {
  const got = await wdl(expr);
  if (exp === "OBSERVE") { obs++; console.log("OBSERVE", expr, "=>", JSON.stringify(got, (k, v) => typeof v === "bigint" ? v.toString() + "n" : v)); continue; }
  let ok;
  if (typeof exp === "string" && exp.startsWith("ERR:")) ok = typeof got === "string" && got.startsWith("ERR:");
  else ok = JSON.stringify(got, (k, v) => typeof v === "bigint" ? v.toString() + "n" : v) === JSON.stringify(exp);
  if (!ok) { bad++; console.log("MISMATCH", expr, "\n  exp:", JSON.stringify(exp), "\n  got:", JSON.stringify(got, (k, v) => typeof v === "bigint" ? v.toString() + "n" : v)); }
}
console.log(`wdl battery: ${cases.length} cases, ${bad} mismatches, ${obs} observations`);
