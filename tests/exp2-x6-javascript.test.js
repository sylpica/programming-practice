// EXP2-X6（拡張フェーズ2ブロックX6）：JavaScript ロケール6項目の格上げ。
// ロケールは ja-JP 固定（裁定済み規約、項目内開示）。期待値はすべて
// Node v24.22.1（ICU 78.3）の ja-JP 実測であり、実装との差分検証
// （数値・配列・オブジェクト 1,539 ケース、日付・比較・大小変換
// 2,472 ケース、西暦999年の LMT を除き全件一致）で裏付けた。
// 曜日だけ＋時刻の併用など、ICU のパターン選択が組合せ依存で安定
// しない範囲は、名前付きの未確認停止であることをここで固定する。
import { test } from "node:test";
import assert from "node:assert/strict";
import { getDefinition } from "../js/types/registry.js";
import { referenceAdvanced } from "../js/types/javascript/reference-advanced.js";

const run = async (code) => {
  const d = getDefinition("javascript");
  return d.simulate(code, structuredClone(d.model.defaults));
};
const errors = (r) =>
  [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean);
const outputs = (r) => (r.paths?.[0]?.outputs || []).map((o) => o.text);
const ok = async (code, expected) => {
  const r = await run(code);
  assert.deepEqual(errors(r).map((e) => e.message), [], code);
  if (expected) assert.deepEqual(outputs(r), expected, code);
};
const fails = async (code, pattern, category) => {
  const r = await run(code);
  assert.ok(errors(r).length > 0, code);
  if (pattern) assert.match(errors(r)[0].message, pattern, code);
  if (category) assert.equal(errors(r)[0].category, category, code);
};
const L = "'ja-JP'";
// JST 2026-01-05（月）13:07:09.123 / 同 04:04:03.005（火） / 00:00 / 12:00
const T1 = 1767586029123, T2 = 1784574243005, T3 = 1767625200000, T4 = 1767582000000;

test("X6-JS1: Number.prototype.toLocaleString の既定と区切り", async () => {
  await ok(`console.log((1234567.891).toLocaleString(${L}));`, ["1,234,567.891"]);
  await ok(`console.log((1234567.891).toLocaleString());`, ["1,234,567.891"]);
  await ok(`console.log((1000).toLocaleString(${L}), (0.1).toLocaleString(${L}), (1/3).toLocaleString(${L}));`, ["1,000 0.1 0.333"]);
  await ok(`console.log((1e21).toLocaleString(${L}), (1e-7).toLocaleString(${L}));`, ["1,000,000,000,000,000,000,000 0"]);
  await ok(`console.log((1234567.891).toLocaleString(${L}, {useGrouping: false}));`, ["1234567.891"]);
  await ok(`console.log((1234).toLocaleString(${L}, {useGrouping: 'min2'}), (12345).toLocaleString(${L}, {useGrouping: 'min2'}));`, ["1234 12,345"]);
  await ok(`console.log((5).toLocaleString(${L}, {minimumIntegerDigits: 3}), (1234).toLocaleString(${L}, {minimumIntegerDigits: 6}));`, ["005 001,234"]);
});

test("X6-JS2: 丸めは最短10進表現への halfExpand（実測の決め手ケース）", async () => {
  await ok(`console.log((1.005).toLocaleString(${L}, {minimumFractionDigits: 2, maximumFractionDigits: 2}));`, ["1.01"]);
  await ok(`console.log((2.675).toLocaleString(${L}, {minimumFractionDigits: 2, maximumFractionDigits: 2}));`, ["2.68"]);
  await ok(`console.log((0.0005).toLocaleString(${L}), (2.5).toLocaleString(${L}, {maximumFractionDigits: 0}));`, ["0.001 3"]);
  await ok(`console.log((2.5).toLocaleString(${L}, {maximumFractionDigits: 0, roundingMode: 'halfEven'}), (3.5).toLocaleString(${L}, {maximumFractionDigits: 0, roundingMode: 'halfEven'}));`, ["2 4"]);
  await ok(`console.log((-2.9).toLocaleString(${L}, {maximumFractionDigits: 0, roundingMode: 'trunc'}), (-2.1).toLocaleString(${L}, {maximumFractionDigits: 0, roundingMode: 'floor'}));`, ["-2 -3"]);
  await ok(`console.log((123.456).toLocaleString(${L}, {maximumSignificantDigits: 4}), (5).toLocaleString(${L}, {minimumSignificantDigits: 3}));`, ["123.5 5.00"]);
  await fails(`console.log((1.5).toLocaleString(${L}, {minimumFractionDigits: 3, maximumFractionDigits: 2}));`, /maximumFractionDigits/, "RangeError");
});

test("X6-JS3: パーセントと通貨（実測36通貨の代表）", async () => {
  await ok(`console.log((0.1234).toLocaleString(${L}, {style: 'percent'}), (1).toLocaleString(${L}, {style: 'percent'}), (-0.5).toLocaleString(${L}, {style: 'percent'}));`, ["12% 100% -50%"]);
  await ok(`console.log((0.12345).toLocaleString(${L}, {style: 'percent', maximumFractionDigits: 2}));`, ["12.35%"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'JPY'}));`, ["￥1,235"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'USD'}));`, ["$1,234.50"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'CNY'}));`, ["元\u00A01,234.50"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'CNY', currencyDisplay: 'narrowSymbol'}));`, ["￥1,234.50"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'USD', currencyDisplay: 'code'}));`, ["USD\u00A01,234.50"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'USD', currencyDisplay: 'name'}));`, ["1,234.50米ドル"]);
  await ok(`console.log((-1234.5).toLocaleString(${L}, {style: 'currency', currency: 'USD', currencySign: 'accounting'}));`, ["($1,234.50)"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'KWD'}));`, ["KWD\u00A01,234.500"]);
  await ok(`console.log((1234.5).toLocaleString(${L}, {style: 'currency', currency: 'XXX'}));`, ["XXX\u00A01,234.50"]);
  await fails(`console.log((1).toLocaleString(${L}, {style: 'currency'}));`, /currency/, "TypeError");
  await fails(`console.log((1).toLocaleString(${L}, {style: 'currency', currency: 'US'}));`, /通貨コード/, "RangeError");
  await fails(`console.log((1).toLocaleString(${L}, {style: 'currency', currency: 'AFN'}));`, /未検証/, "未確認");
  await fails(`console.log((1).toLocaleString(${L}, {notation: 'compact'}));`, /未検証/, "未確認");
});

test("X6-JS4: signDisplay と特殊値", async () => {
  await ok(`console.log((5).toLocaleString(${L}, {signDisplay: 'always'}), (0).toLocaleString(${L}, {signDisplay: 'always'}));`, ["+5 +0"]);
  await ok(`console.log((1).toLocaleString(${L}, {signDisplay: 'exceptZero'}), (-0.0001).toLocaleString(${L}, {signDisplay: 'exceptZero'}));`, ["+1 0"]);
  await ok(`console.log((-0.0001).toLocaleString(${L}), (-5).toLocaleString(${L}, {signDisplay: 'never'}));`, ["-0 5"]);
  await ok(`console.log((0/0).toLocaleString(${L}), (1/0).toLocaleString(${L}), (-1/0).toLocaleString(${L}));`, ["NaN ∞ -∞"]);
  await ok(`console.log((0/0).toLocaleString(${L}, {style: 'currency', currency: 'JPY', signDisplay: 'always'}));`, ["+￥NaN"]);
});

test("X6-JS5: BigInt／配列／型付き配列／Object の toLocaleString", async () => {
  await ok(`console.log((123456789012345678901234567890n).toLocaleString(${L}));`, ["123,456,789,012,345,678,901,234,567,890"]);
  await ok(`console.log((12n).toLocaleString(${L}, {style: 'percent'}), (123n).toLocaleString(${L}, {minimumFractionDigits: 2}));`, ["1,200% 123.00"]);
  await ok(`console.log([1000, 2000, 300000].toLocaleString(${L}));`, ["1,000,2,000,300,000"]);
  await ok(`console.log([1, 'a', null, undefined, true].toLocaleString(${L}));`, ["1,a,,,true"]);
  await ok(`console.log([[1000, 2], [3]].toLocaleString(${L}));`, ["1,000,2,3"]);
  await ok(`console.log([1.5, 2.25].toLocaleString(${L}, {minimumFractionDigits: 2}));`, ["1.50,2.25"]);
  await ok(`console.log(new Float64Array([1234.5, 2]).toLocaleString(${L}));`, ["1,234.5,2"]);
  await ok(`console.log(new BigInt64Array([1234567n]).toLocaleString(${L}));`, ["1,234,567"]);
  await ok(`console.log({}.toLocaleString());`, ["[object Object]"]);
  await ok(`console.log(new Map().toLocaleString(), RegExp('a').toLocaleString(), Error('e').toLocaleString());`, ["[object Map] /a/ Error: e"]);
});

test("X6-JS6: Date の既定とスタイル", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは Date(数値) を構築済み Date として
  // ja-JP 整形の確定値を固定していた。R33-15 是正後は Date() 呼び出し形は
  // 実行時に決まる文字列であり、実 JS どおり toLocaleString は文字列自身の
  // メソッドとして未確定文字列を返し、Date 専用の toLocaleDateString／
  // toLocaleTimeString は文字列に存在せず TypeError になる（オプションの
  // 検証に到達しない）。ja-JP 整形の実測グリッド自体は Date 値が構築不能に
  // なったため到達不能であり、本テストは新意味論の帰結を固定する。
  const U = "実行時に決まる：実行時のオブジェクトのメソッド toLocaleString の結果";
  await ok(`console.log(Date(${T1}).toLocaleString(${L}));`, [U]);
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}), Date(${T1}).toLocaleTimeString(${L}));`, /は関数ではありません（文字列にそのメソッドはありません）/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {dateStyle: 'full'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {dateStyle: 'long'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {dateStyle: 'medium'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {timeStyle: 'full'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {timeStyle: 'long'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {timeStyle: 'short'}));`, /は関数ではありません/, "TypeError");
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {dateStyle: 'long', timeStyle: 'short'}));`, [U]);
  await ok(`console.log(Date(0/0).toLocaleString(${L}));`, [U]);
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {year: 'numeric'}));`, [U]);
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {timeStyle: 'medium'}));`, [U]);
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {timeStyle: 'full'}));`, /は関数ではありません/, "TypeError");
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {dateStyle: 'full', hour: 'numeric'}));`, [U]);
});

test("X6-JS7: Date コンポーネント（実測グリッドの代表）", async () => {
  // FIX95-A2F（(i) 類ピン更新）：JS6 と同根。コンポーネント指定の整形は
  // Date 専用メソッド（toLocaleDateString／toLocaleTimeString）への呼び
  // 出しであり、Date() の文字列には存在しないため全形が TypeError で
  // 止まる。唯一 toLocaleString（文字列自身のメソッド）への timeZone
  // 指定だけは未確定文字列が返る。
  const U = "実行時に決まる：実行時のオブジェクトのメソッド toLocaleString の結果";
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {year: '2-digit', month: '2-digit', day: '2-digit'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {month: 'long'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {weekday: 'long', year: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {weekday: 'short', year: 'numeric', month: 'numeric', day: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {weekday: 'long', year: 'numeric', month: 'numeric', day: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {era: 'short', year: 'numeric', month: 'numeric', day: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {era: 'narrow', year: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T2}).toLocaleTimeString(${L}, {hour: '2-digit', minute: '2-digit'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {minute: 'numeric', second: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', second: 'numeric', fractionalSecondDigits: 2}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', timeZoneName: 'longOffset'}));`, /は関数ではありません/, "TypeError");
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {timeZone: 'UTC'}));`, [U]);
  await fails(`console.log(Date(-1).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', timeZoneName: 'short'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(0).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', timeZoneName: 'short'}));`, /は関数ではありません/, "TypeError");
});

test("X6-JS8: 時刻サイクル（h11／h12／h24 と hour12 の実測差）", async () => {
  // FIX95-A2F（(i) 類ピン更新）：JS6 と同根。時刻サイクル指定は全て
  // toLocaleTimeString への呼び出しであり、Date() の文字列には存在
  // しないため、サイクルの解釈に到達する前に TypeError で止まる。
  await fails(`console.log(Date(${T3}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', hour12: true}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T3}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', hourCycle: 'h12'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T4}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', hourCycle: 'h12'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T3}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', hourCycle: 'h24'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {hour: 'numeric', minute: 'numeric', hour12: true}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {timeStyle: 'medium', hourCycle: 'h12'}));`, /は関数ではありません/, "TypeError");
});

test("X6-JS9: Date の名前付き停止（確定できない範囲）", async () => {
  // FIX95-A2F（(i) 類ピン更新）：旧ピンは構築済み Date へのオプション
  // 未検証範囲を名前付き「未確認」停止として固定していた。R33-15 是正後は
  // Date 専用メソッド自体が文字列に存在しないため TypeError が先に立ち、
  // toLocaleString（文字列自身のメソッド）はロケール・オプションを
  // 解釈せず未確定文字列を返す（実 JS どおり String の toLocaleString は
  // 引数を無視する）。
  const U = "実行時に決まる：実行時のオブジェクトのメソッド toLocaleString の結果";
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {weekday: 'long'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleDateString(${L}, {year: 'numeric', day: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {hour: 'numeric', second: 'numeric'}));`, /は関数ではありません/, "TypeError");
  await fails(`console.log(Date(${T1}).toLocaleTimeString(${L}, {dayPeriod: 'long'}));`, /は関数ではありません/, "TypeError");
  await ok(`console.log(Date(${T1}).toLocaleString('en-US'));`, [U]);
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {timeZone: 'America/New_York'}));`, [U]);
  await ok(`console.log(Date(${T1}).toLocaleString(${L}, {calendar: 'japanese'}));`, [U]);
});

test("X6-JS10: localeCompare（ASCII 英数字の照合）", async () => {
  await ok(`console.log('a'.localeCompare('b', ${L}), 'A'.localeCompare('a', ${L}), 'a'.localeCompare('A', ${L}));`, ["-1 1 -1"]);
  await ok(`console.log('9'.localeCompare('a', ${L}), 'Z'.localeCompare('a', ${L}), 'apple'.localeCompare('Apple', ${L}));`, ["-1 1 -1"]);
  await ok(`console.log('a2'.localeCompare('a10', ${L}), 'a2'.localeCompare('a10', ${L}, {numeric: true}));`, ["1 -1"]);
  await ok(`console.log('a02'.localeCompare('a2', ${L}, {numeric: true}), 'A'.localeCompare('a', ${L}, {sensitivity: 'base'}));`, ["0 0"]);
  await ok(`console.log('a'.localeCompare('A', ${L}, {caseFirst: 'upper'}));`, ["1"]);
  await fails(`console.log('あ'.localeCompare('い', ${L}));`, /ASCII 英数字以外/, "未確認");
  await fails(`console.log('a'.localeCompare('b', 'en-US'));`, /ロケール "en-US" は未検証/, "未確認");
});

test("X6-JS11: toLocaleLowerCase／toLocaleUpperCase は ja-JP で既定変換と一致", async () => {
  await ok(`console.log('ABC'.toLocaleLowerCase(${L}), 'abc'.toLocaleUpperCase(${L}));`, ["abc ABC"]);
  await ok(`console.log('İ'.toLocaleLowerCase(${L}) === 'İ'.toLowerCase(), 'ß'.toLocaleUpperCase(${L}));`, ["true SS"]);
  await ok(`console.log('ΣΣ'.toLocaleLowerCase(${L}));`, ["σς"]);
  await fails(`console.log('I'.toLocaleLowerCase('tr'));`, /ロケール "tr" は未検証/, "未確認");
});

test("X6-JS12: リファレンス6項目が supported", () => {
  // FIX95-A2F 状態追随：Date.prototype.toLocaleDateString／
  // toLocaleTimeString は項目2（Date.prototype.* 41件の unsupported 化）
  // で unsupported になった（Date インスタンスの構築経路が無いため）。
  // 残り4項目は従来どおり supported＋ja-JP 開示を維持する。
  for (const name of [
    "Array.prototype.toLocaleString",
    "String.prototype.localeCompare",
    "String.prototype.toLocaleLowerCase", "String.prototype.toLocaleUpperCase",
  ]) {
    const it = referenceAdvanced.find((x) => x.name === name);
    assert.ok(it, name);
    assert.equal(it.status, "supported", name);
    assert.match(it.caution, /ja-JP/, name);
  }
  for (const name of [
    "Date.prototype.toLocaleDateString",
    "Date.prototype.toLocaleTimeString",
  ]) {
    const it = referenceAdvanced.find((x) => x.name === name);
    assert.ok(it, name);
    assert.equal(it.status, "unsupported", name);
    assert.match(it.caution, /new Date/, name);
  }
  assert.equal(referenceAdvanced.filter((x) => x.status === "unverified").length, 0);
});
