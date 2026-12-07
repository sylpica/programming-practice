import fs from "node:fs";
const path = "docs/audit/reference-r2.json";
const rows = JSON.parse(fs.readFileSync(path, "utf8"));
const row = rows.find((r) => r.kind === "powerapps" && r.name === "Value");
if (!row) {
  console.error("row not found");
  process.exit(1);
}
row.fields.description =
  "明示した10進数文字列を数値へ変換します。指数表記（1e3）と百分率（10%→0.1）も変換します。en-USの書式として、桁区切りのカンマ（1,234→1234）と先頭の通貨記号（$12.34→12.34）も変換します（通貨記号と%の併用は変換できません）。真偽値はtrue→1、false→0に変換します。入力がBlankまたは空文字列の場合はBlankを返します。";
row.fields.caution =
  "言語タグはen-USのみ対応します。en-US以外の地域依存書式は未対応です。";
fs.writeFileSync("/tmp/r2-new.json", JSON.stringify(rows, null, 1) + "\n");
console.log("temp written, rows:", rows.length);
