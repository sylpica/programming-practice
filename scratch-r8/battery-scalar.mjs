// スカラー行家族の全数スイープ: [式, 期待値(JSON同値)] 。期待値は実 Power Fx の
// 規則（単一列テーブル＝Value 列）に基づく。ERR: で始まる期待値は停止を期待。
import { val, show } from "./fxprobe.mjs";

const S = "[12, 23, 34]";
const T = '["apple", "apricot", "banana"]';
const R = "Table({N: 3, W: \"c\"}, {N: 1, W: \"a\"}, {N: 2, W: \"b\"})";
const cases = [
  // First/Last/Index/FirstN/LastN
  [`First(${S}).Value`, 12], [`Last(${S}).Value`, 34], [`Index(${S}, 2).Value`, 23],
  [`Index(${S}, 0)`, "ERR:"], [`Index(${S}, 4)`, "ERR:"],
  [`First(FirstN(${S}, 2)).Value`, 12], [`Last(LastN(${S}, 2)).Value`, 34],
  [`CountRows(FirstN(${S}, 2))`, 2], [`CountRows(LastN(${S}, 5))`, 3],
  [`FirstN(${S}, 0)`, []], [`First(${T}).Value`, "apple"],
  // Filter / LookUp / ForAll
  [`Filter(${S}, Value > 20)`, [23, 34]],
  [`Filter(${S}, Value > 20, Value < 30)`, [23]],
  [`Filter(${T}, StartsWith(Value, "ap"))`, ["apple", "apricot"]],
  [`LookUp(${S}, Value > 20)`, { Value: 23 }],
  [`LookUp(${S}, Value > 20, Value)`, 23],
  [`LookUp(${S}, Value > 99)`, null],
  [`ForAll(${S}, Value * 2)`, [{ Value: 24 }, { Value: 46 }, { Value: 68 }]],
  [`ForAll(${S}, ThisRecord.Value + 1)`, [{ Value: 13 }, { Value: 24 }, { Value: 35 }]],
  // 集計
  [`Sum(${S}, Value)`, 69], [`Sum(${S}, ThisRecord.Value)`, 69],
  [`Average(${S}, Value)`, 23], [`Max(${S}, Value)`, 34], [`Min(${S}, Value)`, 12],
  [`StDevP([2, 4, 4, 4, 5, 5, 7, 9], Value)`, 2], [`VarP([2, 4, 4, 4, 5, 5, 7, 9], Value)`, 4],
  [`Sum(${R}, N)`, 6], [`Average(${R}, N)`, 2],
  // カウント
  [`Count(${S})`, 3], [`CountA(${S})`, 3], [`CountA(["a", "", Blank()])`, 2],
  [`CountIf(${S}, Value > 20)`, 2], [`CountRows(${S})`, 3],
  [`Count(Table({N: 1}, {N: 2}))`, "ERR:"], // Count は単一列専用（名前指し停止が申告）
  // Sort / SortByColumns
  [`Sort([3, 1, 2], Value)`, [1, 2, 3]],
  [`Sort([3, 1, 2], Value, "Descending")`, [3, 2, 1]],
  [`SortByColumns([3, 1, 2], "Value")`, [1, 2, 3]],
  [`SortByColumns([3, 1, 2], "value")`, [1, 2, 3]],
  [`SortByColumns([3, 1, 2], "Nope")`, [3, 1, 2]],
  [`SortByColumns(${R}, "N")`, [{ N: 1, W: "a" }, { N: 2, W: "b" }, { N: 3, W: "c" }]],
  [`SortByColumns(${R}, "W", "Descending")`, [{ N: 3, W: "c" }, { N: 2, W: "b" }, { N: 1, W: "a" }]],
  // Search
  [`CountRows(Search(${S}, "2", "Value"))`, 2],
  [`CountRows(Search(${S}, "2", "Nope"))`, 0],
  [`Search(${S}, "", "Value")`, [12, 23, 34]],
  [`CountRows(Search(${T}, "an", "Value"))`, 1],
  [`CountRows(Search(${R}, "a", "W", "N"))`, 1],
  // Distinct
  [`Distinct([1, 2, 2, 3, 1], Value)`, [{ Value: 1 }, { Value: 2 }, { Value: 3 }]],
  [`Distinct(["a", "A", "b"], Value)`, [{ Value: "a" }, { Value: "b" }]],
  [`Distinct(${R}, W)`, [{ Value: "c" }, { Value: "a" }, { Value: "b" }]],
  // 列操作
  [`AddColumns([1, 2], "D", Value * 2)`, [{ Value: 1, D: 2 }, { Value: 2, D: 4 }]],
  [`DropColumns([1, 2], "Value")`, [{}, {}]],
  [`ShowColumns([1, 2], "Value")`, [{ Value: 1 }, { Value: 2 }]],
  [`RenameColumns([1, 2], "Value", "V")`, [{ V: 1 }, { V: 2 }]],
  [`ColumnNames([1, 2])`, [{ Value: "Value" }]],
  [`ColumnNames(${R})`, [{ Value: "N" }, { Value: "W" }]],
  [`AddColumns(${R}, "M", N * 10)`, [{ N: 3, W: "c", M: 30 }, { N: 1, W: "a", M: 10 }, { N: 2, W: "b", M: 20 }]],
  // GroupBy / Ungroup / Summarize
  [`CountRows(GroupBy([12, 23, 12], "Value", "G"))`, 2],
  [`First(GroupBy([12, 23, 12], "Value", "G")).Value`, 12],
  [`CountRows(First(GroupBy([12, 23, 12], "Value", "G")).G)`, 2],
  [`Ungroup(GroupBy([12, 23, 12], "Value", "G"), "G")`, [{ Value: 12 }, { Value: 23 }, { Value: 12 }]],
  [`Summarize(Table({V: 1}, {V: 2}, {V: 1}), "V", Total, Sum(ThisGroup, V))`, [{ V: 1, Total: 2 }, { V: 2, Total: 2 }]],
  // Concat
  [`Concat([1, 2, 3], Value & "-")`, "1-2-3-"],
  [`Concat(${T}, Value & ",")`, "apple,apricot,banana,"],
  [`Concat(${R}, W)`, "cab"],
  // その他
  [`IsEmpty(${S})`, false], [`IsEmpty(Table())`, true],
  [`Sum(Sequence(3), Value)`, 6],
  [`First(Split("a,b", ",")).Value`, "a"],
  [`CountRows(Split("a,b,c", ","))`, 3],
];
let bad = 0;
for (const [expr, exp] of cases) {
  const got = await val(expr);
  let ok;
  if (typeof exp === "string" && exp.startsWith("ERR:")) ok = typeof got === "string" && got.startsWith("ERR:");
  else ok = JSON.stringify(got) === JSON.stringify(exp);
  if (!ok) { bad++; console.log("MISMATCH", expr, "\n  exp:", show(exp), "\n  got:", show(got)); }
}
console.log(`scalar battery: ${cases.length} cases, ${bad} mismatches`);
